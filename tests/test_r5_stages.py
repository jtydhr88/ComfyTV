"""Roadmap-5 sprint: schema + execute coverage for the new stages."""
from pathlib import Path

import pytest

av = pytest.importorskip("av")
np = pytest.importorskip("numpy")

from conftest import needs_torch  # noqa: E402
from test_media_concat import _write_clip  # noqa: E402

NEW_CLASSES = [
    "Video360Stage", "CDLStage", "HistogramEqStage", "AudioDuckStage",
]


@pytest.fixture()
def clip():
    from ComfyTV.runners import media
    import folder_paths
    src_dir = Path(folder_paths.get_output_directory()) / 'r5-src'
    src_dir.mkdir(parents=True, exist_ok=True)
    p = src_dir / 'r5_clip.mp4'
    if not p.exists():
        _write_clip(p, w=320, h=240, fps=24, seconds=1.5, with_audio=True)
    return media.path_to_view_url(p)


@pytest.fixture()
def voice_clip():
    from ComfyTV.runners import media
    import folder_paths
    src_dir = Path(folder_paths.get_output_directory()) / 'r5-src'
    src_dir.mkdir(parents=True, exist_ok=True)
    p = src_dir / 'r5_voice.mp4'
    if not p.exists():
        _write_clip(p, w=160, h=120, fps=24, seconds=1.0, with_audio=True)
    return media.path_to_view_url(p)


def _classes():
    from ComfyTV.nodes.stages import (
        video_optics, video_color, audio_edit,
    )
    import inspect
    out = {}
    for mod in (video_optics, video_color, audio_edit):
        for name, obj in inspect.getmembers(mod):
            if inspect.isclass(obj) and hasattr(obj, "define_schema") \
                    and obj.__module__ == mod.__name__:
                out[name] = obj
    return out


def _chain(video):
    from ComfyTV.nodes.stages.fx_chain import FXChainStage
    return FXChainStage.execute(project_id='p1', video=video)


def _unpack(value):
    from ComfyTV.nodes.stages.common import unpack_fx_video
    return unpack_fx_video(value)


def _frames_mean(view_url, n=8):
    from ComfyTV.runners.media import localize
    vals = []
    with av.open(str(localize(view_url))) as c:
        for frame in c.decode(c.streams.video[0]):
            vals.append(float(frame.to_ndarray(format='rgb24').mean()))
            if len(vals) >= n:
                break
    assert vals
    return sum(vals) / len(vals)


@pytest.mark.parametrize("cls_name", NEW_CLASSES)
def test_define_schema(cls_name):
    classes = _classes()
    assert cls_name in classes
    classes[cls_name].define_schema()


class TestVideo360:
    def test_identity_when_same_projection(self, clip):
        cls = _classes()["Video360Stage"]
        out = cls.execute(project_id='p1', proj_in='flat', proj_out='flat',
                          video=clip)
        _url, entries = _unpack(out.values[0])
        assert entries == []

    def test_projection_renders(self, clip):
        cls = _classes()["Video360Stage"]
        v = cls.execute(project_id='p1', proj_in='equirect', proj_out='flat',
                        v360_yaw=30.0, video=clip).values[0]
        _url, entries = _unpack(v)
        assert entries and entries[0]['specs'][0][0] == 'v360'
        out = _chain(v)
        assert out.values[0].startswith('/view?')


class TestCDL:
    def test_neutral_is_identity(self, clip):
        cls = _classes()["CDLStage"]
        out = cls.execute(project_id='p1', video=clip)
        _url, entries = _unpack(out.values[0])
        assert entries == []

    @needs_torch
    def test_slope_changes_mean(self, clip):
        cls = _classes()["CDLStage"]
        v = cls.execute(project_id='p1', slope_r=0.3, slope_g=0.3,
                        slope_b=0.3, video=clip).values[0]
        out = _chain(v)
        assert _frames_mean(out.values[0]) < _frames_mean(clip) - 5

    @needs_torch
    def test_cdl_frame_formula(self):
        import torch
        from ComfyTV.runners.video_color_ops import cdl_frame
        img = torch.full((4, 4, 3), 0.25)
        out = cdl_frame(img, [2.0, 1.0, 1.0], [0.0, 0.1, 0.0],
                        [1.0, 1.0, 2.0], 1.0)
        assert out[0, 0, 0].item() == pytest.approx(0.5, abs=1e-5)
        assert out[0, 0, 1].item() == pytest.approx(0.35, abs=1e-5)
        assert out[0, 0, 2].item() == pytest.approx(0.0625, abs=1e-5)

    @needs_torch
    def test_saturation_zero_is_gray(self):
        import torch
        from ComfyTV.runners.video_color_ops import cdl_frame
        img = torch.rand(8, 8, 3)
        out = cdl_frame(img, [1, 1, 1], [0, 0, 0], [1, 1, 1], 0.0)
        assert (out[..., 0] - out[..., 1]).abs().max() < 1e-5
        assert (out[..., 1] - out[..., 2]).abs().max() < 1e-5


class TestHistogramEq:
    def test_zero_strength_identity(self, clip):
        cls = _classes()["HistogramEqStage"]
        out = cls.execute(project_id='p1', strength=0.0, video=clip)
        _url, entries = _unpack(out.values[0])
        assert entries == []

    @needs_torch
    def test_equalize_renders(self, clip):
        cls = _classes()["HistogramEqStage"]
        v = cls.execute(project_id='p1', strength=1.0, video=clip).values[0]
        out = _chain(v)
        assert out.values[0].startswith('/view?')

    @needs_torch
    def test_flat_image_stays_flat(self):
        import torch
        from ComfyTV.runners.video_color_ops import histeq_frame
        img = torch.full((16, 16, 3), 0.5)
        out = histeq_frame(img, strength=1.0)
        assert torch.isfinite(out).all()
        assert (out >= 0).all() and (out <= 1).all()


class TestAudioDuck:
    def test_duck_renders(self, clip, voice_clip):
        cls = _classes()["AudioDuckStage"]
        out = cls.execute(project_id='p1', video=clip,
                          sidechain_video=voice_clip)
        url = out.values[0]
        from ComfyTV.runners.media import localize
        with av.open(str(localize(url))) as c:
            assert c.streams.audio
            dur = float(c.duration or 0) / 1_000_000
        assert dur > 0.5

    def test_duck_no_mixback(self, clip, voice_clip):
        cls = _classes()["AudioDuckStage"]
        out = cls.execute(project_id='p1', video=clip,
                          sidechain_video=voice_clip, mix_back=False)
        assert out.values[0].startswith('/view?')

    @pytest.mark.parametrize('mix_back', [True, False])
    def test_duck_keeps_main_length(self, clip, voice_clip, mix_back):
        cls = _classes()["AudioDuckStage"]
        out = cls.execute(project_id='p1', video=clip,
                          sidechain_video=voice_clip, mix_back=mix_back)
        from ComfyTV.runners.media import localize
        with av.open(str(localize(out.values[0]))) as c:
            dur = float(c.duration or 0) / 1_000_000
        assert 1.4 < dur < 1.7


@needs_torch
class TestHueCorrectDomains:
    def test_sat_vs_sat_desaturates(self):
        import torch
        from ComfyTV.runners.video_color_ops import (
            build_hue_luts, hue_correct_frame,
        )
        img = torch.tensor([[[0.9, 0.1, 0.1]]], dtype=torch.float32)
        luts = build_hue_luts({'sat_sat': [[0.0, 0.0], [1.0, 0.0]]})
        out = hue_correct_frame(img, luts)
        assert (out[0, 0, 0] - out[0, 0, 1]).abs() < 0.02

    def test_lum_vs_lum_brightens(self):
        import torch
        from ComfyTV.runners.video_color_ops import (
            build_hue_luts, hue_correct_frame,
        )
        img = torch.full((2, 2, 3), 0.25)
        luts = build_hue_luts({'lum_lum': [[0.0, 2.0], [1.0, 2.0]]})
        out = hue_correct_frame(img, luts)
        assert out.mean().item() == pytest.approx(0.5, abs=0.02)


class TestProcedural:
    def test_perlin_deterministic_and_bounded(self):
        from ComfyTV.runners.procedural import perlin3, perm_table
        ys, xs = np.mgrid[0:32, 0:32].astype(np.float64) / 8.0
        p1 = perm_table(7)
        a = perlin3(xs, ys, np.float64(0.3), p1)
        b = perlin3(xs, ys, np.float64(0.3), perm_table(7))
        c = perlin3(xs, ys, np.float64(0.3), perm_table(8))
        assert np.allclose(a, b)
        assert not np.allclose(a, c)
        assert np.abs(a).max() <= 1.0
        assert a.std() > 0.05

    def test_fbm_turbulence_nonnegative(self):
        from ComfyTV.runners.procedural import fbm3, perm_table
        ys, xs = np.mgrid[0:32, 0:32].astype(np.float64) / 8.0
        v = fbm3(xs, ys, 0.0, perm_table(3), octaves=4, turbulence=True)
        assert (v >= 0).all()

    def test_cellular_bounds(self):
        from ComfyTV.runners.procedural import cellular2
        ys, xs = np.mgrid[0:32, 0:32].astype(np.float64) / 6.0
        v = cellular2(xs, ys, 0.2, 5)
        assert (v >= 0).all() and (v <= 1).all()
        assert v.std() > 0.05

    @pytest.mark.parametrize("kind", ['perlin', 'turbulence', 'cellular',
                                      'plasma'])
    def test_pattern_kinds_render(self, kind):
        from ComfyTV.nodes.stages.video_generate import PatternStage
        out = PatternStage.execute(
            project_id='p1', kind=kind, width=96, height=64, fps=12,
            duration=0.5, noise_scale=24, noise_octaves=3, seed=3)
        assert out.values[0].startswith('/view?')
        assert _frames_mean(out.values[0]) > 1


class TestLumaMaps:
    def test_all_kinds_normalized(self):
        from ComfyTV.runners.luma_maps import LUMA_MAP_KINDS, luma_map
        for kind in LUMA_MAP_KINDS:
            m = luma_map(kind, 64, 48)
            assert m.shape == (48, 64), kind
            assert m.min() == pytest.approx(0.0, abs=1e-5), kind
            assert m.max() == pytest.approx(1.0, abs=1e-5), kind

    @needs_torch
    def test_transition_builtin_luma(self, clip, voice_clip):
        from ComfyTV.nodes.stages.video_timeline import VideoLumaWipeStage
        out = VideoLumaWipeStage.execute(
            project_id='p1', luma_map='clock', duration=0.5,
            video_a=clip, video_b=voice_clip)
        assert out.values[0].startswith('/view?')


class TestCieScope:
    def test_cie_scope_outputs_image(self, clip):
        from ComfyTV.nodes.stages.video_analysis import VideoScopesStage
        out = VideoScopesStage.execute(project_id='p1', scope='cie',
                                       video=clip)
        assert out.values[0].startswith('/view?')
