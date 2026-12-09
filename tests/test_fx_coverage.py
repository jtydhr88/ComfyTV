"""Branch coverage for the FX stages and the LUT endpoints — exercises the
method/effect variants and error paths the smoke tests don't reach."""
from fractions import Fraction
from pathlib import Path

import pytest

av = pytest.importorskip("av")
np = pytest.importorskip("numpy")

from test_media_concat import _write_clip  # noqa: E402


@pytest.fixture()
def clip():
    import folder_paths
    from ComfyTV.runners import media
    d = Path(folder_paths.get_output_directory()) / 'cov-src'
    d.mkdir(parents=True, exist_ok=True)
    p = d / 'clip.mp4'
    if not p.exists():
        _write_clip(p, w=96, h=96, fps=12, seconds=0.6, with_audio=True)
    return media.path_to_view_url(p)


@pytest.fixture()
def cut_clip():
    import folder_paths
    from ComfyTV.runners import media
    d = Path(folder_paths.get_output_directory()) / 'cov-src'
    d.mkdir(parents=True, exist_ok=True)
    p = d / 'cuts.mp4'
    if not p.exists():
        with av.open(str(p), 'w') as out:
            v = out.add_stream('libx264', rate=12)
            v.width, v.height = 96, 96
            v.pix_fmt = 'yuv420p'
            rng = np.random.default_rng(3)
            a = rng.integers(0, 60, (96, 96, 3), dtype=np.uint8)
            b = rng.integers(180, 255, (96, 96, 3), dtype=np.uint8)
            for i in range(24):
                arr = a if i < 12 else b
                f = av.VideoFrame.from_ndarray(arr, format='rgb24').reformat(format='yuv420p')
                f.pts = i
                f.time_base = Fraction(1, 12)
                for pkt in v.encode(f):
                    out.mux(pkt)
            for pkt in v.encode():
                out.mux(pkt)
    return media.path_to_view_url(p)


def _vfx(name):
    from ComfyTV.nodes import stages
    return getattr(stages, name)


def _afx(name):
    from ComfyTV.nodes import stages
    return getattr(stages, name)


class TestColorBranches:
    def test_temperature_only(self, clip):
        _vfx('VideoColorStage').execute(project_id='p1', temperature=8000, video=clip)

    def test_no_video_rejected(self):
        with pytest.raises(RuntimeError, match="upstream video"):
            _vfx('VideoColorStage').execute(project_id='p1', exposure=1.0)


class TestCurvesBranches:
    def test_bad_points_json_is_identity(self, clip):
        out = _vfx('VideoCurvesStage').execute(project_id='p1',
                                               master_pts='not json',
                                               video=clip)
        assert out.values[0] == clip

    def test_single_point_is_identity(self, clip):
        out = _vfx('VideoCurvesStage').execute(project_id='p1',
                                               master_pts='[[0.5,0.5]]',
                                               video=clip)
        assert out.values[0] == clip

    def test_points_collapsing_to_one_is_identity(self, clip):
        out = _vfx('VideoCurvesStage').execute(project_id='p1',
                                               master_pts='[[1.2,0.3],[1.5,0.9]]',
                                               video=clip)
        assert out.values[0] == clip


class TestBlurBranches:
    def test_box(self, clip):
        _vfx('VideoBlurSharpenStage').execute(project_id='p1', mode='box',
                                              amount=3, video=clip)

    def test_bilateral(self, clip):
        _vfx('VideoBlurSharpenStage').execute(project_id='p1', mode='bilateral',
                                              amount=2, edge_preserve=0.2, video=clip)

    def test_zero_amount_rejected(self, clip):
        with pytest.raises(RuntimeError, match="amount"):
            _vfx('VideoBlurSharpenStage').execute(project_id='p1',
                                                  mode='gaussian', amount=0, video=clip)

    def test_unknown_mode(self, clip):
        with pytest.raises(RuntimeError, match="unknown mode"):
            _vfx('VideoBlurSharpenStage').execute(project_id='p1',
                                                  mode='motion', video=clip)


class TestDenoiseBranches:
    @pytest.mark.parametrize("method", ['nlmeans', 'fftdnoiz', 'deband', 'gradfun'])
    def test_methods(self, clip, method):
        _vfx('VideoDenoiseStage').execute(project_id='p1', method=method,
                                          strength=0.3, video=clip)

    def test_unknown(self, clip):
        with pytest.raises(RuntimeError, match="unknown method"):
            _vfx('VideoDenoiseStage').execute(project_id='p1', method='wavelet',
                                              strength=0.3, video=clip)

    def test_zero_strength(self, clip):
        with pytest.raises(RuntimeError, match="strength"):
            _vfx('VideoDenoiseStage').execute(project_id='p1', strength=0, video=clip)


class TestChromaKeyBranches:
    def test_alpha_webm(self, clip):
        from ComfyTV.runners.media_filter import has_encoder
        if not has_encoder('libvpx-vp9'):
            pytest.skip("no libvpx-vp9 encoder in this build")
        out = _vfx('VideoChromaKeyStage').execute(
            project_id='p1', key_color='#00FF00', output='alpha', video=clip)
        assert out is not None

    def test_bad_color(self, clip):
        with pytest.raises(RuntimeError, match="bad color"):
            _vfx('VideoChromaKeyStage').execute(project_id='p1',
                                                key_color='#XY', video=clip)

    def test_non_hex_color(self, clip):
        with pytest.raises(RuntimeError, match="bad color"):
            _vfx('VideoChromaKeyStage').execute(project_id='p1',
                                                key_color='#GGHHII', video=clip)


class TestAnnotateBranches:
    def test_fillborders_oversized_clamped(self, clip):
        from ComfyTV.nodes.stages import video_masking
        video_masking.AnnotateStage.execute(project_id='p1', mode='fillborders',
                                       border_px=512, video=clip)

    def test_box_bad_color_falls_back(self, clip):
        from ComfyTV.nodes.stages import video_masking
        video_masking.AnnotateStage.execute(project_id='p1', mode='box',
                                       color='not-a-color', video=clip)


class TestTransitionBranches:
    def test_missing_inputs(self, clip):
        with pytest.raises(RuntimeError, match="two upstream videos"):
            _vfx('VideoTransitionStage').execute(project_id='p1', video_a=clip)


class TestInterpolateExecute:
    def test_retime(self, clip):
        _vfx('VideoInterpolateStage').execute(project_id='p1', mode='retime_fps',
                                              target_fps=24, mi_mode='blend',
                                              video=clip)

    def test_slowmo(self, clip):
        _vfx('VideoInterpolateStage').execute(project_id='p1', mode='slowmo',
                                              slow_factor=2.0, mi_mode='blend',
                                              video=clip)


class TestDeinterlaceBranches:
    def test_w3fdif(self, clip):
        _vfx('VideoDeinterlaceStage').execute(project_id='p1', method='w3fdif',
                                              video=clip)

    def test_unknown(self, clip):
        with pytest.raises(RuntimeError, match="unknown method"):
            _vfx('VideoDeinterlaceStage').execute(project_id='p1',
                                                  method='qtgmc', video=clip)


class TestStylizeBranches:
    @pytest.mark.parametrize("effect", ['grain', 'pixelize', 'edge',
                                        'sepia', 'monochrome'])
    def test_effects(self, clip, effect):
        _vfx('VideoStylizeStage').execute(project_id='p1', effect=effect,
                                          strength=0.5, block=4, video=clip)

    def test_unknown(self, clip):
        with pytest.raises(RuntimeError, match="unknown effect"):
            _vfx('VideoStylizeStage').execute(project_id='p1', effect='vhs',
                                              video=clip)


class TestScopesBranches:
    @pytest.mark.parametrize("scope", ['waveform_parade', 'histogram'])
    def test_scopes(self, clip, scope):
        _vfx('VideoScopesStage').execute(project_id='p1', scope=scope,
                                         at_seconds=0.2, video=clip)

    def test_unknown(self, clip):
        with pytest.raises(RuntimeError, match="unknown scope"):
            _vfx('VideoScopesStage').execute(project_id='p1', scope='rgbparade',
                                             video=clip)
