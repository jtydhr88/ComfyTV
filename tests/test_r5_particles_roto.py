import json
from pathlib import Path

import pytest

av = pytest.importorskip("av")
np = pytest.importorskip("numpy")

from conftest import needs_scipy, needs_torch  # noqa: E402
from test_r5_stages import _chain, _frames_mean, _unpack, clip, voice_clip  # noqa: E402,F401


class TestParticles:
    def test_sim_deterministic(self):
        from ComfyTV.runners.particles import ParticleSim
        p = {'rate': 200.0, 'seed': 11, 'warmup': 0.5}
        a = ParticleSim(p, 160, 120, 24)
        b = ParticleSim(dict(p), 160, 120, 24)
        a.advance_to(1.0)
        b.advance_to(1.0)
        assert a.parts['x'].size == b.parts['x'].size > 10
        assert np.allclose(a.parts['x'], b.parts['x'])
        la = a.render_layer(120, 160)
        lb = b.render_layer(120, 160)
        assert np.allclose(la, lb)
        assert la.max() > 0.2

    def test_sim_gravity_pulls_down(self):
        from ComfyTV.runners.particles import ParticleSim
        p = {'rate': 100.0, 'seed': 3, 'warmup': 0.0, 'gravity': 400.0,
             'speed': 0.0, 'lifetime': 5.0, 'e_y0': 0.2}
        sim = ParticleSim(p, 100, 100, 24)
        sim.advance_to(0.0)
        sim.advance_to(0.3)
        assert sim.parts['y'].size > 0
        y_early = sim.parts['y'].mean()
        sim.advance_to(1.5)
        assert sim.parts['y'].mean() > y_early + 5

    @needs_torch
    def test_particles_chain_render(self, clip):
        from ComfyTV.nodes.stages.video_particles import ParticlesStage
        v = ParticlesStage.execute(
            project_id='p1', rate=150.0, size=10.0, warmup=0.5,
            video=clip).values[0]
        _url, entries = _unpack(v)
        assert entries and entries[0]['op'] == 'particles'
        out = _chain(v)
        assert _frames_mean(out.values[0]) > _frames_mean(clip) + 0.5

    def test_zero_rate_identity(self, clip):
        from ComfyTV.nodes.stages.video_particles import ParticlesStage
        out = ParticlesStage.execute(project_id='p1', rate=0.0, video=clip)
        _url, entries = _unpack(out.values[0])
        assert entries == []

    def test_attractor_pulls(self):
        from ComfyTV.runners.particles import ParticleSim
        base = {'rate': 150.0, 'seed': 5, 'warmup': 0.0, 'gravity': 0.0,
                'speed': 0.0, 'lifetime': 6.0, 'e_x0': 0.2, 'e_y0': 0.5,
                'drag': 0.0, 'turbulence': 0.0}
        free = ParticleSim(dict(base), 200, 100, 24)
        free.advance_to(0.0)
        free.advance_to(2.0)
        pulled = ParticleSim(dict(base, attract_strength=400.0,
                                  attract_x=0.9, attract_y=0.5,
                                  attract_radius=1.5), 200, 100, 24)
        pulled.advance_to(0.0)
        pulled.advance_to(2.0)
        assert pulled.parts['x'].mean() > free.parts['x'].mean() + 5

    def test_floor_bounce_keeps_above(self):
        from ComfyTV.runners.particles import ParticleSim
        p = {'rate': 100.0, 'seed': 2, 'warmup': 0.0, 'gravity': 500.0,
             'speed': 0.0, 'lifetime': 8.0, 'e_y0': 0.1,
             'collide': 'bounce', 'floor_y': 0.5, 'bounce': 0.6,
             'turbulence': 0.0}
        sim = ParticleSim(p, 100, 100, 24)
        sim.advance_to(0.0)
        sim.advance_to(3.0)
        assert sim.parts['y'].size > 0
        assert sim.parts['y'].max() <= 51.0

    def test_sub_on_death_spawns(self):
        from ComfyTV.runners.particles import ParticleSim
        p = {'rate': 40.0, 'seed': 9, 'warmup': 0.0, 'lifetime': 0.3,
             'sub_mode': 'on_death', 'sub_count': 6, 'sub_lifetime': 2.0,
             'turbulence': 0.0}
        sim = ParticleSim(p, 100, 100, 24)
        sim.advance_to(0.0)
        sim.advance_to(1.0)
        assert (sim.parts['kind'] >= 0.5).sum() > 5

    def test_circle_emitter_on_ring(self):
        from ComfyTV.runners.particles import ParticleSim
        p = {'rate': 300.0, 'seed': 4, 'warmup': 0.0, 'speed': 0.0,
             'gravity': 0.0, 'turbulence': 0.0, 'lifetime': 5.0,
             'emitter': 'circle', 'e_x0': 0.5, 'e_y0': 0.5,
             'e_x1': 0.8, 'e_y1': 0.5}
        sim = ParticleSim(p, 200, 200, 24)
        sim.advance_to(0.0)
        sim.advance_to(0.3)
        d = np.hypot(sim.parts['x'] - 100, sim.parts['y'] - 100)
        assert abs(d.mean() - 60) < 2

    def test_size_curve_applies(self):
        from ComfyTV.runners.particles import ParticleSim
        curve = json.dumps([{'t': 0, 'v': 0.1}, {'t': 0.5, 'v': 2.0},
                            {'t': 1, 'v': 0.1}])
        p = {'rate': 60.0, 'seed': 3, 'warmup': 0.0, 'lifetime': 2.0,
             'size_curve': curve, 'turbulence': 0.0}
        sim = ParticleSim(p, 100, 100, 24)
        sim.advance_to(0.0)
        sim.advance_to(1.0)
        frac, sizes, _o, _c = sim.snapshot()
        mid = (frac > 0.4) & (frac < 0.6)
        young = frac < 0.1
        if mid.any() and young.any():
            assert sizes[mid].mean() > sizes[young].mean()

    @needs_torch
    def test_mask_edge_local_render(self, clip):
        from PIL import Image
        import folder_paths
        from ComfyTV.runners import media
        from ComfyTV.nodes.stages.video_particles import ParticlesStage
        d = Path(folder_paths.get_output_directory()) / 'r5-src'
        d.mkdir(parents=True, exist_ok=True)
        p = d / 'pmask.png'
        if not p.exists():
            arr = np.zeros((240, 320), dtype=np.uint8)
            arr[80:160, 100:220] = 255
            Image.fromarray(arr, mode='L').save(p)
        out = ParticlesStage.execute(
            project_id='p1', rate=200.0, warmup=0.5, video=clip,
            mask_image=media.path_to_view_url(p))
        assert out.values[0].startswith('/view?')

    def test_mask_edge_points_on_border(self):
        from ComfyTV.runners.particles import mask_edge_points
        m = np.zeros((60, 80), dtype=np.float32)
        m[20:40, 30:50] = 1.0
        pts = mask_edge_points(m)
        assert pts is not None and len(pts) > 20
        on_border = ((pts[:, 0] == 30) | (pts[:, 0] == 49)
                     | (pts[:, 1] == 20) | (pts[:, 1] == 39))
        assert on_border.mean() > 0.9

    def test_renderers_render(self, clip):
        from ComfyTV.runners.particles import ParticleSim
        for renderer in ('stretched', 'trail'):
            p = {'rate': 80.0, 'seed': 6, 'warmup': 0.5, 'speed': 200.0,
                 'renderer': renderer}
            sim = ParticleSim(p, 160, 120, 24)
            sim.advance_to(0.5)
            layer = sim.render_layer(120, 160)
            assert layer.max() > 0.1, renderer


@needs_torch
class TestRotoPaintUpgrades:
    def test_stroke_lifespan(self, clip):
        from ComfyTV.nodes.stages.video_masking import PaintStrokeStage
        strokes = json.dumps([{
            'mode': 'color', 'color': '#00FF00', 'radius': 60,
            'points': [{'x': 80, 'y': 60}, {'x': 240, 'y': 180}],
            'life_start': 0.0, 'life_end': 0.3,
        }])
        out = PaintStrokeStage.execute(project_id='p1', strokes=strokes,
                                       video=clip)
        from ComfyTV.runners.media import localize
        greens = []
        with av.open(str(localize(out.values[0]))) as c:
            for frame in c.decode(c.streams.video[0]):
                arr = frame.to_ndarray(format='rgb24').astype(np.float32)
                greens.append(arr[..., 1].mean() - arr[..., 0].mean())
        assert greens[0] > greens[-1] + 3

    def test_reveal_stroke(self, clip, voice_clip):
        from ComfyTV.nodes.stages.video_masking import PaintStrokeStage
        strokes = json.dumps([{
            'mode': 'reveal', 'radius': 80,
            'points': [{'x': 100, 'y': 80}, {'x': 200, 'y': 160}],
        }])
        out = PaintStrokeStage.execute(project_id='p1', strokes=strokes,
                                       video=clip, reveal_video=voice_clip)
        assert out.values[0].startswith('/view?')

    def test_reveal_requires_source(self, clip):
        from ComfyTV.nodes.stages.video_masking import PaintStrokeStage
        strokes = json.dumps([{
            'mode': 'reveal', 'radius': 40,
            'points': [{'x': 50, 'y': 50}],
        }])
        with pytest.raises(RuntimeError, match="reveal"):
            PaintStrokeStage.execute(project_id='p1', strokes=strokes,
                                     video=clip)

    @needs_scipy
    def test_per_point_feather(self):
        from ComfyTV.runners.roto import rasterize_mask
        pts = [
            {'x': 40, 'y': 20, 'f': 2.0},
            {'x': 120, 'y': 20, 'f': 30.0},
            {'x': 120, 'y': 100, 'f': 30.0},
            {'x': 40, 'y': 100, 'f': 2.0},
        ]
        m = rasterize_mask(pts, 160, 120)
        left_band = ((m[50:70, 30:50] > 0.05) & (m[50:70, 30:50] < 0.95)).mean()
        right_band = ((m[50:70, 110:130] > 0.05)
                      & (m[50:70, 110:130] < 0.95)).mean()
        assert right_band > left_band
