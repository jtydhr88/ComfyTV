import logging
from fractions import Fraction
from pathlib import Path

from .media import (
    localize, fresh_output_path, path_to_view_url, get_video_info,
    _new_aac_stream, _AUDIO_RATE, _AAC_FRAME,
)
from .media_info import IMAGE_EXT
from ._avfilter import (  # noqa: F401
    FilterSpec,
    _OUT_TB,
    _CS_FILTER_FORMATS,
    _CS_FILTER_NAMES,
    _COLOR_BT709,
    _COLOR_UNSPECIFIED,
    _build_audio_graph,
    _build_video_graph,
    _drain,
    _frame_time,
    _patch_colorspace_specs,
    _scope_input,
    _spec_str,
    _tag_from_frame,
    _tag_unspecified_color,
    available_filters,
    copy_color_tags,
    has_encoder,
    has_filter,
    make_progress,
    require_filters,
    tag_bt709,
)

_log = logging.getLogger(__name__)


def filter_video(view_url: str,
                 video_specs=None,
                 audio_specs=None,
                 *,
                 out_fps=None,
                 out_ext='.mp4',
                 vcodec='libx264',
                 pix_fmt='yuv420p',
                 vcodec_options=None,
                 keep_audio=True,
                 out_colorspace='bt709',
                 progress=None,
                 start=None,
                 end=None) -> str:
    import av

    video_specs = list(video_specs or [])
    audio_specs = list(audio_specs or [])
    windowed = start is not None or end is not None
    win_start = max(0.0, float(start)) if start is not None else 0.0
    win_end = float(end) if end is not None else None
    if win_end is not None and win_end <= win_start:
        raise RuntimeError(f"filter_video: bad window [{win_start}, {win_end}]")
    win_len = (win_end - win_start) if win_end is not None else None
    if windowed and not video_specs:
        video_specs = [('null', None)]
    require_filters(*[n for n, _ in video_specs + audio_specs])
    if not video_specs and not audio_specs:
        raise RuntimeError("filter_video: no filters given")
    delivery = out_colorspace or 'bt709'
    if delivery != 'bt709':
        require_filters('colorspace')
    needs_color_tags = delivery != 'bt709' \
        or any(n == 'colorspace' for n, _ in video_specs)

    src_path = localize(view_url)
    info = get_video_info(view_url)
    out = fresh_output_path(out_ext)
    total_est = max(1, int(info['duration'] * info['fps']))
    if win_len is not None:
        total_est = max(1, min(total_est, int(win_len * info['fps']) + 1))
    report_progress = make_progress(progress, total_est, "filtering")

    with av.open(str(src_path)) as inp, av.open(str(out), 'w') as outp:
        in_v = inp.streams.video[0] if inp.streams.video else None
        in_a = inp.streams.audio[0] if (
            keep_audio and inp.streams.audio and (audio_specs or not windowed)
        ) else None
        if in_v is None:
            raise RuntimeError("filter_video: source has no video stream")
        if win_start > 0 and in_v.time_base:
            try:
                inp.seek(int(win_start / float(in_v.time_base)),
                         stream=in_v, any_frame=False, backward=True)
            except Exception:
                pass

        vgraph = vsrc = vsink = None
        out_v = None
        if video_specs:
            vgraph = av.filter.Graph()
            vsrc, vsink = _build_video_graph(vgraph, in_v, video_specs,
                                             pix_fmt, delivery)
            vgraph.configure()
        else:
            out_v = outp.add_stream_from_template(in_v)

        agraph = asrc = asink = None
        out_a = None
        pending_chunks = []
        audio_pts = 0
        if audio_specs and in_a is not None:
            agraph = av.filter.Graph()
            asrc, asink = _build_audio_graph(agraph, in_a, audio_specs)
            agraph.configure()
            out_a = _new_aac_stream(outp)
        elif in_a is not None:
            out_a = outp.add_stream_from_template(in_a)

        enc_v = None
        held = []

        def _mux(pkt):
            if video_specs and enc_v is None:
                held.append(pkt)
                return
            while held:
                outp.mux(held.pop(0))
            outp.mux(pkt)

        def _encode_filtered(frame):
            nonlocal enc_v
            if enc_v is None:
                rate = out_fps or info['fps'] or 24
                enc_v = outp.add_stream(vcodec, rate=round(rate),
                                        options=dict(vcodec_options or {}))
                enc_v.width = frame.width - (frame.width % 2)
                enc_v.height = frame.height - (frame.height % 2)
                enc_v.pix_fmt = pix_fmt
                enc_v.codec_context.time_base = _OUT_TB
                if 'yuva' not in pix_fmt:
                    if delivery != 'bt709':
                        _tag_from_frame(enc_v.codec_context, frame)
                    else:
                        tag_bt709(enc_v.codec_context)
            t = _frame_time(frame, in_v.time_base)
            if t is None:
                return
            if windowed:
                if t < win_start - 1e-6:
                    return
                t -= win_start
                if win_len is not None and t > win_len + 1e-6:
                    return
            if frame.width != enc_v.width or frame.height != enc_v.height:
                frame = frame.reformat(width=enc_v.width, height=enc_v.height,
                                       format=pix_fmt)
            frame.pts = int(round(t / _OUT_TB))
            frame.time_base = _OUT_TB
            for pkt in enc_v.encode(frame):
                _mux(pkt)

        def _emit_filtered_audio(flush=False):
            nonlocal pending_chunks, audio_pts
            import numpy as np
            if not pending_chunks:
                return
            arr = np.concatenate(pending_chunks, axis=1)
            pending_chunks = []
            pos = 0
            while arr.shape[1] - pos >= _AAC_FRAME or (flush and pos < arr.shape[1]):
                n = min(_AAC_FRAME, arr.shape[1] - pos)
                chunk = np.ascontiguousarray(arr[:, pos:pos + n])
                af = av.AudioFrame.from_ndarray(chunk, format='fltp', layout='stereo')
                af.sample_rate = _AUDIO_RATE
                af.pts = audio_pts
                af.time_base = Fraction(1, _AUDIO_RATE)
                audio_pts += n
                pos += n
                for pkt in out_a.encode(af):
                    _mux(pkt)
            if pos < arr.shape[1]:
                pending_chunks = [arr[:, pos:]]

        n_in = 0
        video_done = False
        audio_done = agraph is None
        for packet in inp.demux():
            if packet.dts is None and (vgraph if packet.stream is in_v else agraph) is None:
                continue
            if windowed and video_done and audio_done:
                break
            if packet.stream is in_v:
                if vgraph is not None:
                    if video_done:
                        continue
                    for frame in packet.decode():
                        t = _frame_time(frame, in_v.time_base)
                        if windowed and t is not None:
                            if t < win_start:
                                continue
                            if win_end is not None and t > win_end:
                                video_done = True
                                break
                        if needs_color_tags:
                            _tag_unspecified_color(frame)
                        vsrc.push(frame)
                        for f in _drain(vsink):
                            _encode_filtered(f)
                        n_in += 1
                        report_progress(n_in)
                else:
                    packet.stream = out_v
                    outp.mux(packet)
            elif in_a is not None and packet.stream is in_a:
                if agraph is not None:
                    if audio_done:
                        continue
                    for frame in packet.decode():
                        t = _frame_time(frame, in_a.time_base)
                        if windowed and t is not None:
                            if t < win_start:
                                continue
                            if win_end is not None and t >= win_end:
                                audio_done = True
                                break
                        asrc.push(frame)
                        for f in _drain(asink):
                            pending_chunks.append(
                                f.to_ndarray().astype('float32', copy=False))
                    _emit_filtered_audio()
                elif out_a is not None and audio_specs == []:
                    packet.stream = out_a
                    _mux(packet)

        if vgraph is not None:
            vsrc.push(None)
            for f in _drain(vsink):
                _encode_filtered(f)
            if enc_v is not None:
                for pkt in enc_v.encode():
                    outp.mux(pkt)
        if agraph is not None:
            asrc.push(None)
            for f in _drain(asink):
                pending_chunks.append(f.to_ndarray().astype('float32', copy=False))
            _emit_filtered_audio(flush=True)
            for pkt in out_a.encode():
                _mux(pkt)

        if progress is not None:
            progress(total_est, total_est, "finalizing")

    return path_to_view_url(out)


def chroma_key_video(view_url: str, key_color: str = '#00FF00',
                     similarity: float = 0.1, blend: float = 0.05,
                     despill_mix: float = 0.5, despill_expand: float = 0.0,
                     mode: str = 'alpha', progress=None) -> str:
    color = (key_color or '#00FF00').strip().lstrip('#')
    try:
        if len(color) != 6:
            raise ValueError(color)
        r, g, b = (int(color[i:i + 2], 16) for i in (0, 2, 4))
    except ValueError:
        raise RuntimeError(f"chroma key: bad color {key_color!r}")

    specs = [('chromakey',
              f'color=0x{color}:similarity={min(max(float(similarity), 0.01), 1.0)}'
              f':blend={min(max(float(blend), 0.0), 1.0)}')]

    if mode == 'matte':
        require_filters('alphaextract')
        specs.append(('format', 'pix_fmts=yuva444p'))
        specs.append(('alphaextract', None))
        return filter_video(view_url, specs, keep_audio=False, progress=progress)

    if float(despill_mix or 0) > 0 and (g >= b or b > g):
        despill_type = 'green' if g >= b else 'blue'
        specs.append(('despill',
                      f'type={despill_type}:mix={min(max(float(despill_mix), 0.0), 1.0)}'
                      f':expand={min(max(float(despill_expand), 0.0), 1.0)}'))

    if not has_encoder('libvpx-vp9'):
        raise RuntimeError(
            "chroma key: this PyAV build lacks the libvpx-vp9 encoder needed "
            "for alpha output — use mode='matte' instead."
        )
    return filter_video(
        view_url, specs,
        out_ext='.webm', vcodec='libvpx-vp9', pix_fmt='yuva420p',
        vcodec_options={'crf': '32', 'b': '0', 'row-mt': '1',
                        'cpu-used': '4', 'auto-alt-ref': '0'},
        keep_audio=False, progress=progress,
    )


def scene_detect(view_url: str, threshold: float = 0.4,
                 min_gap_s: float = 1.0, max_scenes: int = 48,
                 progress=None) -> list:
    import av

    require_filters('select', 'scale')
    threshold = min(max(float(threshold or 0.4), 0.01), 1.0)
    src_path = localize(view_url)
    info = get_video_info(view_url)
    total_est = max(1, int(info['duration'] * info['fps']))
    report_progress = make_progress(progress, total_est, "scanning")

    cuts: list = []
    with av.open(str(src_path)) as inp:
        in_v = inp.streams.video[0]
        graph = av.filter.Graph()
        buf = graph.add_buffer(template=in_v)
        sel = graph.add('select', f'gt(scene,{threshold})')
        sink = graph.add('buffersink')
        buf.link_to(sel)
        sel.link_to(sink)
        graph.configure()

        n = 0
        last = -1e9
        for frame in inp.decode(in_v):
            buf.push(frame)
            n += 1
            report_progress(n)
            for f in _drain(sink):
                t = _frame_time(f, in_v.time_base)
                if t is not None and t - last >= max(0.0, float(min_gap_s or 0.0)):
                    cuts.append(round(t, 3))
                    last = t
        buf.push(None)
        for f in _drain(sink):
            t = _frame_time(f, in_v.time_base)
            if t is not None and t - last >= max(0.0, float(min_gap_s or 0.0)):
                cuts.append(round(t, 3))
                last = t

    if len(cuts) > max_scenes:
        cuts = cuts[:max_scenes]
    return cuts


def filter_frame_image(view_url: str, position, video_specs) -> str:
    import av

    from .media import _resolve_position

    video_specs = list(video_specs or [])
    require_filters(*[n for n, _ in video_specs])
    src_path = localize(view_url)
    info = get_video_info(view_url)
    target_s = _resolve_position(position, info['duration'])
    out_path = fresh_output_path('.png', subfolder='comfytv/frames')

    with av.open(str(src_path)) as c:
        in_v = c.streams.video[0]
        if in_v.time_base and target_s >= in_v.time_base:
            try:
                c.seek(int(target_s / float(in_v.time_base)),
                       stream=in_v, any_frame=False, backward=True)
            except Exception:
                pass
        picked = None
        for frame in c.decode(in_v):
            picked = frame
            if frame.pts is not None and in_v.time_base and \
                    frame.pts * float(in_v.time_base) >= target_s:
                break
        if picked is None:
            raise RuntimeError(f"no decodable frame at {position!r}")

        picked, convert = _scope_input(
            picked, src_path.suffix.lower() in IMAGE_EXT)
        graph = av.filter.Graph()
        buf = graph.add_buffer(width=picked.width, height=picked.height,
                               format=picked.format, time_base=in_v.time_base)
        prev = buf
        for name, args in convert + video_specs:
            f = graph.add(name, args) if args else graph.add(name)
            prev.link_to(f)
            prev = f
        fmt = graph.add('format', 'rgb24')
        prev.link_to(fmt)
        sink = graph.add('buffersink')
        fmt.link_to(sink)
        graph.configure()

        buf.push(picked)
        buf.push(None)
        outs = _drain(sink)
        if not outs:
            raise RuntimeError("scope filter produced no output frame")
        outs[0].to_image().save(str(out_path), 'PNG')

    return path_to_view_url(out_path)


__all__ = [
    'available_filters', 'has_filter', 'require_filters', 'has_encoder',
    'filter_video', 'chroma_key_video', 'scene_detect', 'filter_frame_image',
]
