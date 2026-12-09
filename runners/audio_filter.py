from fractions import Fraction

from .media import localize, fresh_output_path, path_to_view_url, _AUDIO_RATE, _AAC_FRAME
from ._avfilter import _build_audio_graph, _drain, make_progress, require_filters



def process_audio_array(arr, audio_specs):
    import av
    import numpy as np

    audio_specs = list(audio_specs or [])
    require_filters(*[n for n, _ in audio_specs])
    graph = av.filter.Graph()
    src = graph.add_abuffer(format='fltp', layout='stereo',
                            sample_rate=_AUDIO_RATE,
                            time_base=Fraction(1, _AUDIO_RATE))
    prev = src
    for name, args in audio_specs:
        f = graph.add(name, args) if args else graph.add(name)
        prev.link_to(f)
        prev = f
    fmt = graph.add(
        'aformat',
        f'sample_fmts=fltp:sample_rates={_AUDIO_RATE}:channel_layouts=stereo')
    prev.link_to(fmt)
    sink = graph.add('abuffersink')
    fmt.link_to(sink)
    graph.configure()

    chunks = []
    pos = 0
    total = arr.shape[1]
    while pos < total:
        n = min(_AAC_FRAME, total - pos)
        af = av.AudioFrame.from_ndarray(
            np.ascontiguousarray(arr[:, pos:pos + n].astype(np.float32)),
            format='fltp', layout='stereo')
        af.sample_rate = _AUDIO_RATE
        af.pts = pos
        af.time_base = Fraction(1, _AUDIO_RATE)
        pos += n
        src.push(af)
        for f in _drain(sink):
            chunks.append(f.to_ndarray().astype(np.float32, copy=False))
    src.push(None)
    for f in _drain(sink):
        chunks.append(f.to_ndarray().astype(np.float32, copy=False))
    if not chunks:
        return np.zeros((2, 0), dtype=np.float32)
    return np.concatenate(chunks, axis=1)


def atempo_specs(factor: float):
    if not factor or factor <= 0:
        raise ValueError(f"atempo: factor must be positive ({factor})")
    specs = []
    remain = float(factor)
    while remain > 2.0 + 1e-9:
        specs.append(('atempo', '2.0'))
        remain /= 2.0
    while remain < 0.5 - 1e-9:
        specs.append(('atempo', '0.5'))
        remain /= 0.5
    specs.append(('atempo', f'{remain:.6f}'))
    return specs


def filter_audio(view_url: str, audio_specs, out_codec: str = 'wav',
                 progress=None, label: str = 'audio') -> str:
    import av

    audio_specs = list(audio_specs or [])
    require_filters(*[n for n, _ in audio_specs])
    src_path = localize(view_url)

    if out_codec == 'mp3':
        out = fresh_output_path('.mp3', subfolder='comfytv/audio')
        codec, container = 'libmp3lame', 'mp3'
    else:
        out = fresh_output_path('.wav', subfolder='comfytv/audio')
        codec, container = 'pcm_s16le', 'wav'

    with av.open(str(src_path)) as inp:
        if not inp.streams.audio:
            raise RuntimeError("filter_audio: source has no audio stream")
        in_a = inp.streams.audio[0]

        graph = av.filter.Graph()
        asrc, asink = _build_audio_graph(graph, in_a, audio_specs)
        graph.configure()

        with av.open(str(out), 'w', format=container) as outp:
            out_a = outp.add_stream(codec, rate=_AUDIO_RATE)
            out_a.layout = 'stereo'
            pts = 0

            def _write(frame):
                nonlocal pts
                frame.pts = pts
                frame.time_base = Fraction(1, _AUDIO_RATE)
                pts += frame.samples
                for pkt in out_a.encode(frame):
                    outp.mux(pkt)

            report = None
            total_est = 1
            n_dec = 0
            for frame in inp.decode(in_a):
                n_dec += 1
                if report is None:
                    dur = float(inp.duration) / av.time_base \
                        if inp.duration else 0.0
                    total_est = max(1, int(dur * (in_a.rate or _AUDIO_RATE)
                                           / max(1, frame.samples)))
                    report = make_progress(progress, total_est, label)
                asrc.push(frame)
                for f in _drain(asink):
                    _write(f)
                report(min(n_dec, total_est - 1))
            asrc.push(None)
            for f in _drain(asink):
                _write(f)
            for pkt in out_a.encode():
                outp.mux(pkt)
            if report is not None:
                report(total_est)

    return path_to_view_url(out)


AFADE_CURVES = [
    'tri', 'qsin', 'hsin', 'esin', 'log', 'ipar', 'qua', 'cub', 'squ', 'cbr',
    'par', 'exp', 'iqsin', 'ihsin', 'dese', 'desi', 'losi', 'sinc', 'isinc',
    'nofade',
]


def crossfade_audios(url_a: str, url_b: str, duration: float = 1.0,
                     curve1: str = 'tri', curve2: str = 'tri',
                     overlap: bool = True, out_codec: str = 'wav') -> str:
    import av

    require_filters('acrossfade', 'aformat')
    if curve1 not in AFADE_CURVES:
        raise RuntimeError(f"acrossfade: unknown curve {curve1!r}")
    if curve2 not in AFADE_CURVES:
        raise RuntimeError(f"acrossfade: unknown curve {curve2!r}")
    duration = min(max(float(duration or 1.0), 0.01), 60.0)

    src_a = localize(url_a)
    src_b = localize(url_b)
    if out_codec == 'mp3':
        out = fresh_output_path('.mp3', subfolder='comfytv/audio')
        codec, container = 'libmp3lame', 'mp3'
    else:
        out = fresh_output_path('.wav', subfolder='comfytv/audio')
        codec, container = 'pcm_s16le', 'wav'

    with av.open(str(src_a)) as ca, av.open(str(src_b)) as cb, \
            av.open(str(out), 'w', format=container) as outp:
        if not ca.streams.audio:
            raise RuntimeError("acrossfade: input A has no audio stream")
        if not cb.streams.audio:
            raise RuntimeError("acrossfade: input B has no audio stream")
        in_a = ca.streams.audio[0]
        in_b = cb.streams.audio[0]

        graph = av.filter.Graph()
        buf_a = graph.add_abuffer(template=in_a)
        buf_b = graph.add_abuffer(template=in_b)
        xf = graph.add('acrossfade',
                       f'd={duration}:c1={curve1}:c2={curve2}'
                       f':o={1 if overlap else 0}')
        buf_a.link_to(xf, 0, 0)
        buf_b.link_to(xf, 0, 1)
        fmt = graph.add(
            'aformat',
            f'sample_fmts=fltp:sample_rates={_AUDIO_RATE}:channel_layouts=stereo')
        xf.link_to(fmt)
        sink = graph.add('abuffersink')
        fmt.link_to(sink)
        graph.configure()

        out_a = outp.add_stream(codec, rate=_AUDIO_RATE)
        out_a.layout = 'stereo'
        pts = 0

        def _write(frame):
            nonlocal pts
            frame.pts = pts
            frame.time_base = Fraction(1, _AUDIO_RATE)
            pts += frame.samples
            for pkt in out_a.encode(frame):
                outp.mux(pkt)

        for frame in ca.decode(in_a):
            buf_a.push(frame)
            for f in _drain(sink):
                _write(f)
        buf_a.push(None)
        for frame in cb.decode(in_b):
            buf_b.push(frame)
            for f in _drain(sink):
                _write(f)
        buf_b.push(None)
        for f in _drain(sink):
            _write(f)
        for pkt in out_a.encode():
            outp.mux(pkt)

    return path_to_view_url(out)


def duck_audio(main_url: str, side_url: str, *,
               threshold: float = 0.05, ratio: float = 8.0,
               attack: float = 20.0, release: float = 400.0,
               makeup: float = 1.0, mix_back: bool = True,
               side_gain: float = 1.0) -> str:
    import av

    require_filters('sidechaincompress', 'aformat', 'amix', 'asplit', 'apad')
    threshold = min(max(float(threshold), 0.001), 1.0)
    ratio = min(max(float(ratio), 1.0), 20.0)
    attack = min(max(float(attack), 0.01), 2000.0)
    release = min(max(float(release), 0.01), 9000.0)
    makeup = min(max(float(makeup), 1.0), 64.0)
    side_gain = min(max(float(side_gain), 0.0), 4.0)

    src_m = localize(main_url)
    src_s = localize(side_url)
    out = fresh_output_path('.wav', subfolder='comfytv/audio')

    with av.open(str(src_m)) as cm, av.open(str(src_s)) as cs, \
            av.open(str(out), 'w', format='wav') as outp:
        if not cm.streams.audio:
            raise RuntimeError("duck: main input has no audio stream")
        if not cs.streams.audio:
            raise RuntimeError("duck: sidechain input has no audio stream")
        in_m = cm.streams.audio[0]
        in_s = cs.streams.audio[0]

        graph = av.filter.Graph()
        buf_m = graph.add_abuffer(template=in_m)
        buf_s = graph.add_abuffer(template=in_s)
        pad_s = graph.add('apad')
        buf_s.link_to(pad_s)
        sc = graph.add(
            'sidechaincompress',
            f'threshold={threshold}:ratio={ratio}:attack={attack}'
            f':release={release}:makeup={makeup}')
        if mix_back:
            split = graph.add('asplit', '2')
            pad_s.link_to(split)
            split.link_to(sc, 0, 1)
            buf_m.link_to(sc, 0, 0)
            side_fmt = graph.add(
                'aformat',
                f'sample_fmts=fltp:sample_rates={_AUDIO_RATE}'
                f':channel_layouts=stereo')
            split.link_to(side_fmt, 1, 0)
            duck_fmt = graph.add(
                'aformat',
                f'sample_fmts=fltp:sample_rates={_AUDIO_RATE}'
                f':channel_layouts=stereo')
            sc.link_to(duck_fmt)
            vol = graph.add('volume', f'volume={side_gain}')
            side_fmt.link_to(vol)
            amix = graph.add('amix', 'inputs=2:normalize=0:duration=first')
            duck_fmt.link_to(amix, 0, 0)
            vol.link_to(amix, 0, 1)
            tail = amix
        else:
            buf_m.link_to(sc, 0, 0)
            pad_s.link_to(sc, 0, 1)
            tail = sc
        fmt = graph.add(
            'aformat',
            f'sample_fmts=fltp:sample_rates={_AUDIO_RATE}'
            f':channel_layouts=stereo')
        tail.link_to(fmt)
        sink = graph.add('abuffersink')
        fmt.link_to(sink)
        graph.configure()

        out_a = outp.add_stream('pcm_s16le', rate=_AUDIO_RATE)
        out_a.layout = 'stereo'
        pts = 0

        def _write(frame):
            nonlocal pts
            frame.pts = pts
            frame.time_base = Fraction(1, _AUDIO_RATE)
            pts += frame.samples
            for pkt in out_a.encode(frame):
                outp.mux(pkt)

        dec_m = cm.decode(in_m)
        dec_s = cs.decode(in_s)
        done_m = done_s = False
        while not (done_m and done_s):
            if not done_m:
                try:
                    buf_m.push(next(dec_m))
                except StopIteration:
                    buf_m.push(None)
                    done_m = True
            if not done_s:
                try:
                    buf_s.push(next(dec_s))
                except StopIteration:
                    buf_s.push(None)
                    done_s = True
            for f in _drain(sink):
                _write(f)
        for f in _drain(sink):
            _write(f)
        for pkt in out_a.encode():
            outp.mux(pkt)

    return path_to_view_url(out)


def analyze_audio(view_url: str, audio_specs) -> list:
    import gc

    import av
    import av.logging

    audio_specs = list(audio_specs or [])
    require_filters(*[n for n, _ in audio_specs])
    src_path = localize(view_url)

    prev_level = av.logging.get_level()
    av.logging.set_level(av.logging.INFO)
    try:
        with av.logging.Capture(local=True) as logs:
            with av.open(str(src_path)) as inp:
                if not inp.streams.audio:
                    raise RuntimeError(
                        "analyze_audio: source has no audio stream")
                in_a = inp.streams.audio[0]
                graph = av.filter.Graph()
                asrc, asink = _build_audio_graph(graph, in_a, audio_specs)
                graph.configure()
                for frame in inp.decode(in_a):
                    asrc.push(frame)
                    _drain(asink)
                asrc.push(None)
                _drain(asink)
            del graph, asrc, asink
            gc.collect()
    finally:
        av.logging.set_level(prev_level)

    return [msg for _level, _name, msg in logs if msg]


def audio_image(view_url: str, filter_name: str, args=None) -> str:
    import av

    require_filters(filter_name, 'format')
    src_path = localize(view_url)
    out = fresh_output_path('.png', subfolder='comfytv/audio')

    with av.open(str(src_path)) as inp:
        if not inp.streams.audio:
            raise RuntimeError("audio_image: source has no audio stream")
        in_a = inp.streams.audio[0]

        graph = av.filter.Graph()
        asrc = graph.add_abuffer(template=in_a)
        f = graph.add(filter_name, args) if args else graph.add(filter_name)
        asrc.link_to(f)
        fmt = graph.add('format', 'rgb24')
        f.link_to(fmt)
        sink = graph.add('buffersink')
        fmt.link_to(sink)
        graph.configure()

        for frame in inp.decode(in_a):
            asrc.push(frame)
        asrc.push(None)
        outs = _drain(sink)
        if not outs:
            raise RuntimeError(f"audio_image: {filter_name} produced no frame")
        outs[-1].to_image().save(str(out), 'PNG')

    return path_to_view_url(out)
