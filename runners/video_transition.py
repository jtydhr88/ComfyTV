from typing import Optional

from .media import (
    localize, fresh_output_path, path_to_view_url, get_video_info,
    _decode_audio_to_array, _encode_audio_array, _new_aac_stream, _AUDIO_RATE,
)
from ._avfilter import (
    _OUT_TB, _CS_FILTER_NAMES, _drain, _frame_time, copy_color_tags, make_progress, require_filters,
)



XFADE_TRANSITIONS = [
    'fade', 'dissolve', 'fadeblack', 'fadewhite', 'fadegrays', 'fadefast', 'fadeslow',
    'wipeleft', 'wiperight', 'wipeup', 'wipedown',
    'wipetl', 'wipetr', 'wipebl', 'wipebr',
    'slideleft', 'slideright', 'slideup', 'slidedown',
    'smoothleft', 'smoothright', 'smoothup', 'smoothdown',
    'circlecrop', 'rectcrop', 'circleopen', 'circleclose',
    'vertopen', 'vertclose', 'horzopen', 'horzclose',
    'diagtl', 'diagtr', 'diagbl', 'diagbr',
    'hlslice', 'hrslice', 'vuslice', 'vdslice',
    'hlwind', 'hrwind', 'vuwind', 'vdwind',
    'coverleft', 'coverright', 'coverup', 'coverdown',
    'revealleft', 'revealright', 'revealup', 'revealdown',
    'squeezeh', 'squeezev', 'zoomin', 'distance', 'pixelize', 'radial', 'hblur',
]


def xfade_videos(url_a: str, url_b: str, transition: str = 'fade',
                 duration: float = 1.0, offset: Optional[float] = None,
                 progress=None) -> str:
    import av
    import numpy as np

    require_filters('xfade', 'scale', 'fps', 'settb', 'format')
    if transition not in XFADE_TRANSITIONS:
        raise RuntimeError(f"xfade: unknown transition {transition!r}")

    info_a = get_video_info(url_a)
    info_b = get_video_info(url_b)
    dur_a = float(info_a['duration'] or 0.0)
    dur_b = float(info_b['duration'] or 0.0)
    duration = max(0.1, min(float(duration or 1.0), max(0.1, dur_a), max(0.1, dur_b)))
    if offset is None or offset <= 0:
        offset = max(0.0, dur_a - duration)
    offset = max(0.0, min(float(offset), max(0.0, dur_a - duration)))

    w = info_a['width'] - (info_a['width'] % 2)
    h = info_a['height'] - (info_a['height'] % 2)
    fps = info_a['fps'] or 24
    src_a = localize(url_a)
    src_b = localize(url_b)
    out = fresh_output_path('.mp4')
    total_est = max(1, int((dur_a + dur_b) * fps))
    report_progress = make_progress(progress, total_est, "transition")

    with av.open(str(src_a)) as ca, av.open(str(src_b)) as cb, \
            av.open(str(out), 'w') as outp:
        va, vb = ca.streams.video[0], cb.streams.video[0]

        graph = av.filter.Graph()

        out_matrix = _CS_FILTER_NAMES.get(
            getattr(va.codec_context, 'colorspace', None), 'bt709')

        def _norm_chain(stream):
            in_matrix = _CS_FILTER_NAMES.get(
                getattr(stream.codec_context, 'colorspace', None), out_matrix)
            buf = graph.add_buffer(template=stream)
            chain = buf
            for name, args in (
                ('scale', f'{w}:{h}:flags=bicubic:'
                          f'in_color_matrix={in_matrix}:out_color_matrix={out_matrix}'),
                ('fps', f'{fps}'),
                ('format', 'yuv420p'),
                ('settb', 'AVTB'),
            ):
                f = graph.add(name, args)
                chain.link_to(f)
                chain = f
            return buf, chain

        buf_a, tail_a = _norm_chain(va)
        buf_b, tail_b = _norm_chain(vb)
        xf = graph.add('xfade',
                       f'transition={transition}:duration={duration}:offset={offset}')
        tail_a.link_to(xf, 0, 0)
        tail_b.link_to(xf, 0, 1)
        sink = graph.add('buffersink')
        xf.link_to(sink)
        graph.configure()

        out_v = outp.add_stream('libx264', rate=round(fps))
        out_v.width, out_v.height = w, h
        out_v.pix_fmt = 'yuv420p'
        out_v.codec_context.time_base = _OUT_TB
        copy_color_tags(va.codec_context, out_v.codec_context)

        has_audio = bool(ca.streams.audio) or bool(cb.streams.audio)
        out_a = _new_aac_stream(outp) if has_audio else None

        dec_a = ca.decode(va)
        dec_b = cb.decode(vb)
        next_b = None
        a_done = b_done = False
        fed_a_t = 0.0
        n_out = 0

        def _emit():
            nonlocal n_out
            for f in _drain(sink):
                t = _frame_time(f, None)
                if t is None:
                    continue
                f.pts = int(round(t / _OUT_TB))
                f.time_base = _OUT_TB
                for pkt in out_v.encode(f):
                    outp.mux(pkt)
                n_out += 1
                report_progress(n_out)

        while not (a_done and b_done):
            if not a_done:
                try:
                    fa = next(dec_a)
                    ft = _frame_time(fa, va.time_base)
                    if ft is not None:
                        fed_a_t = ft
                    buf_a.push(fa)
                except StopIteration:
                    buf_a.push(None)
                    a_done = True
            while not b_done:
                if next_b is None:
                    try:
                        next_b = next(dec_b)
                    except StopIteration:
                        buf_b.push(None)
                        b_done = True
                        break
                t_b = _frame_time(next_b, vb.time_base)
                if t_b is None:
                    t_b = 0.0
                if a_done or (t_b + offset <= fed_a_t + 0.5):
                    buf_b.push(next_b)
                    next_b = None
                else:
                    break
            _emit()

        _emit()
        for pkt in out_v.encode():
            outp.mux(pkt)

        if out_a is not None:
            arr_a = _decode_audio_to_array(src_a)
            arr_b = _decode_audio_to_array(src_b)

            def _fit(arr, seconds):
                target = int(round(seconds * _AUDIO_RATE))
                if arr.shape[1] >= target:
                    return arr[:, :target]
                pad = np.zeros((2, target - arr.shape[1]), dtype=np.float32)
                return np.concatenate([arr, pad], axis=1)

            arr_a = _fit(arr_a, offset + duration)
            arr_b = _fit(arr_b, dur_b)
            n_x = int(round(duration * _AUDIO_RATE))
            n_x = min(n_x, arr_a.shape[1], arr_b.shape[1])
            head = arr_a[:, :arr_a.shape[1] - n_x]
            ramp_out = arr_a[:, arr_a.shape[1] - n_x:] * np.linspace(1.0, 0.0, n_x, dtype=np.float32)
            ramp_in = arr_b[:, :n_x] * np.linspace(0.0, 1.0, n_x, dtype=np.float32)
            mixed = np.clip(ramp_out + ramp_in, -1.0, 1.0)
            full = np.concatenate([head, mixed, arr_b[:, n_x:]], axis=1)
            _encode_audio_array(outp, out_a, full.astype(np.float32, copy=False))

    return path_to_view_url(out)
