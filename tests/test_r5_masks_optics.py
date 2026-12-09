from pathlib import Path

import pytest

av = pytest.importorskip("av")
np = pytest.importorskip("numpy")

from conftest import needs_cv2, needs_torch  # noqa: E402
from test_r5_stages import _chain, _classes, _frames_mean, _unpack, clip  # noqa: E402,F401


@needs_torch
class TestShapeMask:
    def test_chain_stencil(self, clip):
        classes = _classes()
        from ComfyTV.nodes.stages.video_masking import ShapeMaskStage
        v = ShapeMaskStage.execute(
            project_id='p1', map_kind='radial', threshold=0.4,
            video=clip).values[0]
        _url, entries = _unpack(v)
        assert entries and entries[0]['op'] == 'shape_mask'
        out = _chain(v)
        assert _frames_mean(out.values[0]) < _frames_mean(clip)

    def test_matte_output_gray(self, clip):
        from ComfyTV.nodes.stages.video_masking import ShapeMaskStage
        v = ShapeMaskStage.execute(
            project_id='p1', map_kind='linear_x', output='matte',
            video=clip).values[0]
        out = _chain(v)
        from ComfyTV.runners.media import localize
        with av.open(str(localize(out.values[0]))) as c:
            frame = next(c.decode(c.streams.video[0]))
            arr = frame.to_ndarray(format='rgb24').astype(np.float32)
        assert abs(arr[..., 0].mean() - arr[..., 1].mean()) < 3

    def test_side_image_local_render(self, clip):
        from PIL import Image
        import folder_paths
        from ComfyTV.runners import media
        from ComfyTV.nodes.stages.video_masking import ShapeMaskStage
        d = Path(folder_paths.get_output_directory()) / 'r5-src'
        d.mkdir(parents=True, exist_ok=True)
        p = d / 'shape_map.png'
        if not p.exists():
            arr = np.tile(np.linspace(0, 255, 64, dtype=np.uint8), (48, 1))
            Image.fromarray(arr, mode='L').save(p)
        out = ShapeMaskStage.execute(
            project_id='p1', threshold=0.5, video=clip,
            shape_image=media.path_to_view_url(p))
        assert out.values[0].startswith('/view?')


@needs_torch
class TestOptics:
    def test_lens_identity_grid(self):
        import torch
        from ComfyTV.runners.optics import build_lens_grid, sample_with_grid
        img = torch.rand(48, 64, 3)
        grid = build_lens_grid(48, 64, k1=0.0, k2=0.0)
        out = sample_with_grid(img, grid)
        assert (out - img).abs().max() < 1e-4

    def test_lens_barrel_moves_pixels(self):
        import torch
        from ComfyTV.runners.optics import build_lens_distort_fn
        img = torch.zeros(64, 64, 3)
        img[28:36, 28:36] = 1.0
        img[2:6, 2:6] = 1.0
        fn = build_lens_distort_fn({'k1': 0.4, 'direction': 'undistort'})
        out = fn(img, 0.0)
        assert (out[30:34, 30:34] > 0.5).all()
        assert (out - img).abs().mean() > 0.001

    def test_lens_distort_roundtrip(self):
        import torch
        from ComfyTV.runners.optics import build_lens_distort_fn
        img = torch.rand(1, 1, 3).repeat(64, 64, 1)
        ys = torch.linspace(0, 1, 64).unsqueeze(1).repeat(1, 64)
        img[..., 0] = ys
        fwd = build_lens_distort_fn({'k1': 0.2, 'direction': 'undistort'})
        inv = build_lens_distort_fn({'k1': 0.2, 'direction': 'distort'})
        out = inv(fwd(img, 0), 0)
        center = (slice(16, 48), slice(16, 48))
        assert (out[center] - img[center]).abs().mean() < 0.02

    def test_chroma_ab_splits_channels(self):
        import torch
        from ComfyTV.runners.optics import build_chroma_ab_fn
        img = torch.zeros(64, 64, 3)
        img[:, 40:44] = 1.0
        fn = build_chroma_ab_fn({'amount': 0.03})
        out = fn(img, 0.0)
        assert (out[..., 0] - out[..., 2]).abs().max() > 0.1

    def test_lens_flare_adds_light(self):
        import torch
        from ComfyTV.runners.optics import build_lens_flare_fn
        img = torch.zeros(48, 64, 3)
        fn = build_lens_flare_fn({'pos_x': 0.7, 'pos_y': 0.3,
                                  'intensity': 1.0})
        out = fn(img, 0.0)
        assert out.max() > 0.5
        assert out.mean() > 0.001

    def test_optics_nodes_chain(self, clip):
        from ComfyTV.nodes.stages.video_optics import (
            ChromaticAberrationStage, LensDistortStage, LensFlareStage,
        )
        v = LensDistortStage.execute(project_id='p1', k1=0.3,
                                     video=clip).values[0]
        v = ChromaticAberrationStage.execute(project_id='p1', amount=0.02,
                                             video=v).values[0]
        v = LensFlareStage.execute(project_id='p1', intensity=1.0,
                                   video=v).values[0]
        _url, entries = _unpack(v)
        assert [e['op'] for e in entries] == \
            ['lens_distort', 'chroma_ab', 'lens_flare']
        out = _chain(v)
        assert out.values[0].startswith('/view?')
        assert _frames_mean(out.values[0]) > _frames_mean(clip)


class TestZDefocus:
    @needs_torch
    def test_focus_zone_stays_sharp(self):
        import torch
        from ComfyTV.runners.zdefocus import build_zdefocus_fn
        img = torch.zeros(64, 64, 3)
        img[:, ::4] = 1.0
        depth = torch.zeros(64, 64)
        depth[:, 32:] = 1.0

        def depth_for(i, t):
            return depth

        fn = build_zdefocus_fn(depth_for, focus_depth=0.0, focus_range=0.2,
                               max_radius=10)
        out = fn(img, 0.0)
        left_diff = (out[:, :24] - img[:, :24]).abs().mean()
        right_diff = (out[:, 40:] - img[:, 40:]).abs().mean()
        assert left_diff < 0.01
        assert right_diff > 0.05

    @needs_torch
    def test_node_with_depth_image(self, clip):
        from PIL import Image
        import folder_paths
        from ComfyTV.runners import media
        from ComfyTV.nodes.stages.video_optics import ZDefocusStage
        d = Path(folder_paths.get_output_directory()) / 'r5-src'
        d.mkdir(parents=True, exist_ok=True)
        p = d / 'depth_ramp.png'
        if not p.exists():
            arr = np.tile(np.linspace(0, 255, 320, dtype=np.uint8), (240, 1))
            Image.fromarray(arr, mode='L').save(p)
        out = ZDefocusStage.execute(
            project_id='p1', focus_depth=0.2, max_radius=8, layers=5,
            video=clip, depth_image=media.path_to_view_url(p))
        assert out.values[0].startswith('/view?')

    def test_node_requires_depth(self, clip):
        from ComfyTV.nodes.stages.video_optics import ZDefocusStage
        with pytest.raises(RuntimeError, match="depth"):
            ZDefocusStage.execute(project_id='p1', video=clip)

    @needs_torch
    def test_occlusion_order_with_inverted_depth(self):
        import torch
        from ComfyTV.runners.zdefocus import build_zdefocus_fn
        img = torch.zeros(64, 64, 3)
        img[24:40, 24:40] = 1.0
        depth = torch.zeros(64, 64)
        depth[24:40, 24:40] = 0.5

        def depth_for(i, t):
            return depth

        fn = build_zdefocus_fn(depth_for, focus_depth=0.0, focus_range=0.1,
                               max_radius=8, layers=6, invert_depth=True)
        out = fn(img, 0.0)
        assert out[30:34, 30:34].mean().item() > 0.4


class TestFaceAndSpot:
    @needs_cv2
    @needs_torch
    def test_face_blur_renders(self, clip):
        from ComfyTV.nodes.stages.video_masking import FaceBlurStage
        out = FaceBlurStage.execute(project_id='p1', mode='pixelate',
                                    recheck=6, video=clip)
        assert out.values[0].startswith('/view?')

    @needs_cv2
    @needs_torch
    def test_spot_remover_edge_blend(self, clip):
        from ComfyTV.nodes.stages.video_masking import SpotRemoverStage
        out = SpotRemoverStage.execute(
            project_id='p1', rect_x=0.4, rect_y=0.4, rect_w=0.2, rect_h=0.2,
            video=clip)
        assert out.values[0].startswith('/view?')

    @needs_torch
    def test_spot_remover_flattens_region(self):
        import torch
        from ComfyTV.runners.face_tools import spot_remove_video  # noqa: F401
        import cv2
        arr = np.zeros((64, 64, 3), dtype=np.uint8)
        arr[28:36, 28:36] = 255
        img = torch.from_numpy(arr.astype(np.float32) / 255.0)
        from ComfyTV.runners import face_tools as ft
        fn_holder = {}

        def fake_process(url, fn, progress=None):
            fn_holder['fn'] = fn
            return '/view?ok'

        orig = ft.torch_process_video if hasattr(ft, 'torch_process_video') \
            else None
        import ComfyTV.runners.media_torch as mt
        real = mt.torch_process_video
        mt.torch_process_video = fake_process
        try:
            ft.spot_remove_video('mem://x', rect=(0.4, 0.4, 0.2, 0.2),
                                 feather=0.0)
        finally:
            mt.torch_process_video = real
        del orig, cv2
        out = fn_holder['fn'](img, 0.0)
        assert out[30, 30].max().item() < 0.2
