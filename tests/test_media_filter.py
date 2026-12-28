"""Functional tests for runners.media_filter (Lane A: libavfilter graphs)."""
from pathlib import Path

import pytest

av = pytest.importorskip("av")
np = pytest.importorskip("numpy")

from test_media_concat import _write_clip  # noqa: E402


@pytest.fixture()
def clip_av():
    from ComfyTV.runners import media
    import folder_paths
    src_dir = Path(folder_paths.get_output_directory()) / 'filter-src'
    src_dir.mkdir(parents=True, exist_ok=True)
    p = src_dir / 'clip_av.mp4'
    if not p.exists():
        _write_clip(p, w=320, h=240, fps=24, seconds=2.0, with_audio=True)
    return media.path_to_view_url(p)


@pytest.fixture()
def clip_b():
    from ComfyTV.runners import media
    import folder_paths
    src_dir = Path(folder_paths.get_output_directory()) / 'filter-src'
    src_dir.mkdir(parents=True, exist_ok=True)
    p = src_dir / 'clip_b.mp4'
    if not p.exists():
        _write_clip(p, w=640, h=360, fps=30, seconds=1.5, with_audio=True)
    return media.path_to_view_url(p)


class TestAvailability:
    def test_core_filters_present(self):
        from ComfyTV.runners import media_filter as mf
        for name in ('gblur', 'curves', 'xfade', 'select', 'chromakey',
                     'loudnorm', 'acompressor', 'scale', 'format'):
            assert mf.has_filter(name), name

    def test_require_raises_on_unknown(self):
        from ComfyTV.runners import media_filter as mf
        with pytest.raises(RuntimeError, match="no_such_filter"):
            mf.require_filters('no_such_filter')


class TestFilterVideo:
    def test_video_only_chain(self, clip_av):
        from ComfyTV.runners import media, media_filter as mf
        calls = []
        out = mf.filter_video(clip_av, video_specs=[('gblur', 'sigma=2')],
                              progress=lambda v, t, s='': calls.append(v))
        info = media.get_video_info(out)
        assert (info['width'], info['height']) == (320, 240)
        assert info['has_audio'] is True
        assert 1.7 <= info['duration'] <= 2.4
        assert calls  # progress fired

    def test_audio_only_chain(self, clip_av):
        from ComfyTV.runners import media, media_filter as mf
        out = mf.filter_video(clip_av, audio_specs=[('atempo', '1.0')])
        info = media.get_video_info(out)
        assert info['has_audio'] is True
        assert 1.7 <= info['duration'] <= 2.4

    def test_both_chains(self, clip_av):
        from ComfyTV.runners import media, media_filter as mf
        out = mf.filter_video(
            clip_av,
            video_specs=[('vignette', None), ('unsharp', None)],
            audio_specs=[('acompressor', 'threshold=0.5')],
        )
        info = media.get_video_info(out)
        assert info['has_audio'] is True

    def test_geometry_changing_filter(self, clip_av):
        from ComfyTV.runners import media, media_filter as mf
        out = mf.filter_video(clip_av, video_specs=[('scale', '160:120')])
        info = media.get_video_info(out)
        assert (info['width'], info['height']) == (160, 120)

    def test_no_filters_rejected(self, clip_av):
        from ComfyTV.runners import media_filter as mf
        with pytest.raises(RuntimeError, match="no filters"):
            mf.filter_video(clip_av)


class TestFilterAudio:
    def test_wav_out(self, clip_av):
        from ComfyTV.runners import audio_filter as af
        out = af.filter_audio(clip_av, [('afade', 't=in:d=0.3')])
        assert out.startswith('/view?')
        assert 'wav' in out


class TestXfade:
    def test_fade_two_clips(self, clip_av, clip_b):
        from ComfyTV.runners import media, video_transition as vt
        out = vt.xfade_videos(clip_av, clip_b, transition='fade', duration=0.5)
        info = media.get_video_info(out)
        # duration ≈ dur_a + dur_b - overlap = 2.0 + 1.5 - 0.5 = 3.0
        assert 2.6 <= info['duration'] <= 3.4
        assert (info['width'], info['height']) == (320, 240)
        assert info['has_audio'] is True

    def test_unknown_transition(self, clip_av, clip_b):
        from ComfyTV.runners import video_transition as vt
        with pytest.raises(RuntimeError, match="unknown transition"):
            vt.xfade_videos(clip_av, clip_b, transition='sparkle')


class TestXfadeColorFidelity:
    @staticmethod
    def _write_tagged_clip(path):
        from fractions import Fraction
        with av.open(str(path), 'w') as out:
            v = out.add_stream('libx264', rate=24)
            v.width, v.height = 160, 120
            v.pix_fmt = 'yuv420p'
            v.codec_context.colorspace = 1
            v.codec_context.color_primaries = 1
            v.codec_context.color_trc = 1
            arr = np.full((120, 160, 3), (200, 140, 60), dtype=np.uint8)
            for i in range(36):
                f = av.VideoFrame.from_ndarray(arr, format='rgb24') \
                    .reformat(format='yuv420p')
                f.pts = i
                f.time_base = Fraction(1, 24)
                for pkt in v.encode(f):
                    out.mux(pkt)
            for pkt in v.encode():
                out.mux(pkt)

    @staticmethod
    def _head_chroma(view_url):
        from ComfyTV.runners.media import localize
        with av.open(str(localize(view_url))) as c:
            frame = next(c.decode(c.streams.video[0]))
            yuv = frame.to_ndarray(format='yuv420p').reshape(-1)
            n = frame.width * frame.height
            return (yuv[n:n + n // 4].astype(np.float64).mean(),
                    yuv[n + n // 4:].astype(np.float64).mean())

    def test_chroma_survives_repeated_transitions(self):
        from ComfyTV.runners import media, video_transition as vt
        import folder_paths
        src_dir = Path(folder_paths.get_output_directory()) / 'filter-src'
        src_dir.mkdir(parents=True, exist_ok=True)
        p = src_dir / 'tagged709.mp4'
        if not p.exists():
            self._write_tagged_clip(p)
        src = media.path_to_view_url(p)
        u0, v0 = self._head_chroma(src)
        gen1 = vt.xfade_videos(src, src, transition='fade', duration=0.3)
        gen2 = vt.xfade_videos(gen1, gen1, transition='fade', duration=0.3)
        u2, v2 = self._head_chroma(gen2)
        assert abs(u2 - u0) < 1.0, (u0, u2)
        assert abs(v2 - v0) < 1.0, (v0, v2)


class TestSceneDetect:
    def test_hard_cut_found(self):
        """Two visually distinct halves welded packet-wise → one cut ≈ 1.0s."""
        from ComfyTV.runners import media, media_filter as mf
        import folder_paths
        src_dir = Path(folder_paths.get_output_directory()) / 'filter-src'
        src_dir.mkdir(parents=True, exist_ok=True)
        p = src_dir / 'cutclip.mp4'
        if not p.exists():
            from fractions import Fraction
            with av.open(str(p), 'w') as out:
                v = out.add_stream('libx264', rate=24)
                v.width, v.height = 320, 240
                v.pix_fmt = 'yuv420p'
                rng = np.random.default_rng(7)
                noise_a = rng.integers(0, 60, (240, 320, 3), dtype=np.uint8)
                noise_b = rng.integers(180, 255, (240, 320, 3), dtype=np.uint8)
                for i in range(48):
                    arr = noise_a if i < 24 else noise_b
                    f = av.VideoFrame.from_ndarray(arr, format='rgb24').reformat(format='yuv420p')
                    f.pts = i
                    f.time_base = Fraction(1, 24)
                    for pkt in v.encode(f):
                        out.mux(pkt)
                for pkt in v.encode():
                    out.mux(pkt)
        cuts = mf.scene_detect(media.path_to_view_url(p), threshold=0.3)
        assert len(cuts) >= 1
        assert any(0.8 <= t <= 1.2 for t in cuts)


class TestScopes:
    def test_waveform_image(self, clip_av):
        from ComfyTV.runners import media_filter as mf
        out = mf.filter_frame_image(clip_av, 'middle', [('waveform', None)])
        assert out.startswith('/view?')

    @staticmethod
    def _still(name, codec, fmt, linear=False):
        from ComfyTV.runners import media
        import folder_paths
        src_dir = Path(folder_paths.get_output_directory()) / 'filter-src'
        src_dir.mkdir(parents=True, exist_ok=True)
        p = src_dir / name
        rgb = np.zeros((120, 160, 3), dtype=np.float32)
        rgb[:60] = np.linspace(0, 1, 160, dtype=np.float32)[None, :, None]
        rgb[60:, :80] = (0.75, 0.5, 0.25)
        rgb[60:, 80:] = 1.0
        if linear:
            rgb = np.where(rgb <= 0.04045, rgb / 12.92,
                           ((rgb + 0.055) / 1.055) ** 2.4).astype(np.float32)
            rgb[60:, 80:] = 8.0
            frame = av.VideoFrame.from_ndarray(rgb, format='gbrpf32le')
        else:
            frame = av.VideoFrame.from_ndarray(
                (rgb * 65535).round().astype(np.uint16), format='rgb48le')
        with av.open(str(p), 'w') as out:
            v = out.add_stream(codec, rate=24)
            v.width, v.height, v.pix_fmt = 160, 120, fmt
            for pkt in [*v.encode(frame.reformat(format=fmt)), *v.encode()]:
                out.mux(pkt)
        return media.path_to_view_url(p)

    @staticmethod
    def _scope(src, scope):
        from PIL import Image
        from ComfyTV.nodes.stages import video_analysis as va
        from ComfyTV.runners.media import localize
        out = va.VideoScopesStage.execute(project_id='p1', scope=scope, video=src)
        with Image.open(localize(out.values[0])) as im:
            return np.asarray(im.convert('RGB')).astype(np.int16)

    @pytest.mark.parametrize("scope", ['waveform', 'waveform_parade',
                                       'vectorscope', 'histogram', 'cie'])
    @pytest.mark.parametrize("name,codec,fmt,linear", [
        ('scope_rgb.exr', 'exr', 'gbrpf32le', True),
        ('scope_rgba.exr', 'exr', 'gbrapf32le', True),
        ('scope_gray.exr', 'exr', 'grayf32le', True),
        ('scope_rgb16.png', 'png', 'rgb48be', False),
        ('scope_rgba8.png', 'png', 'rgba', False),
        ('scope_yuv10.mkv', 'ffv1', 'yuv420p10le', False),
        ('scope_yuv16.mkv', 'ffv1', 'yuv444p16le', False),
    ])
    def test_input_formats(self, name, codec, fmt, linear, scope):
        assert self._scope(self._still(name, codec, fmt, linear), scope).max() > 0

    def test_linear_exr_reads_as_display_picture(self):
        exr = self._still('scope_rgb.exr', 'exr', 'gbrpf32le', True)
        png = self._still('scope_rgb16.png', 'png', 'rgb48be')
        diff = np.abs(self._scope(exr, 'waveform') - self._scope(png, 'waveform'))
        assert (diff.max(axis=2) > 0).mean() < 0.001

    @pytest.mark.parametrize("name,options", [
        ('scope_still.jpg', {'quality': 100, 'subsampling': 0}),
        ('scope_still.webp', {'quality': 100}),
        ('scope_still.bmp', {}),
        ('scope_still.tiff', {}),
    ])
    def test_still_reads_as_png(self, name, options):
        from PIL import Image
        from ComfyTV.runners import media
        import folder_paths
        src_dir = Path(folder_paths.get_output_directory()) / 'filter-src'
        src_dir.mkdir(parents=True, exist_ok=True)
        rgb = np.zeros((120, 160, 3), dtype=np.uint8)
        rgb[:, :80] = (200, 60, 20)
        rgb[:, 80:] = 255
        im = Image.fromarray(rgb)
        im.save(src_dir / 'scope_still.png')
        im.save(src_dir / name, **options)

        def levels(n):
            wave = self._scope(media.path_to_view_url(src_dir / n), 'waveform')
            return [int(wave[:, x].min(axis=1).argmax()) for x in (40, 120)]

        got, want = levels(name), levels('scope_still.png')
        assert max(abs(a - b) for a, b in zip(got, want)) <= 2

        for scope in ('waveform_parade', 'vectorscope', 'histogram', 'cie'):
            src = media.path_to_view_url(src_dir / name)
            assert self._scope(src, scope).max() > 0
