"""Alpha (yuva) video outputs survive both render lanes.

Note: ffmpeg's native vp9 decoder ignores the alpha side-band; decoding
with the libvpx-vp9 codec is the only way to see it from PyAV.
"""
from fractions import Fraction
from pathlib import Path

import pytest

av = pytest.importorskip("av")
np = pytest.importorskip("numpy")

from conftest import needs_torch  # noqa: E402


def _write_green_clip(p: Path, w=64, h=64, fps=8, n=12):
    with av.open(str(p), 'w') as outp:
        enc = outp.add_stream('libx264', rate=fps)
        enc.width, enc.height = w, h
        enc.pix_fmt = 'yuv420p'
        enc.codec_context.time_base = Fraction(1, fps)
        for i in range(n):
            arr = np.zeros((h, w, 3), np.uint8)
            arr[..., 1] = 200
            arr[8:24, 8:24] = 255
            f = av.VideoFrame.from_ndarray(arr, format='rgb24')
            f = f.reformat(format='yuv420p')
            f.pts = i
            f.time_base = Fraction(1, fps)
            for pkt in enc.encode(f):
                outp.mux(pkt)
        for pkt in enc.encode():
            outp.mux(pkt)


def _transparent_frac(view_url) -> float:
    from ComfyTV.runners.media import localize
    with av.open(str(localize(view_url))) as c:
        s = c.streams.video[0]
        ctx = av.CodecContext.create('libvpx-vp9', 'r')
        if s.codec_context.extradata:
            ctx.extradata = s.codec_context.extradata
        for pkt in c.demux(s):
            for f in ctx.decode(pkt):
                if 'a' not in f.format.name:
                    return 0.0
                a = f.to_ndarray(format='rgba')[..., 3]
                return float((a < 128).mean())
    return 0.0


@pytest.fixture()
def green_clip():
    from ComfyTV.runners import media
    import folder_paths
    p = Path(folder_paths.get_output_directory()) / 'fx-src' / 'green.mp4'
    p.parent.mkdir(parents=True, exist_ok=True)
    if not p.exists():
        _write_green_clip(p)
    return media.path_to_view_url(p)


def test_chroma_key_alpha_survives_filter_lane(green_clip):
    from ComfyTV.runners.media_filter import chroma_key_video
    out = chroma_key_video(green_clip, key_color='#00C800',
                           similarity=0.25, blend=0.05)
    frac = _transparent_frac(out)
    assert 0.3 < frac < 0.99


@needs_torch
def test_keyer_alpha_survives_torch_lane(green_clip):
    from ComfyTV.runners.keying import keyer_video
    out = keyer_video(green_clip, mode='screen', key_color='#00C800',
                      output='alpha')
    frac = _transparent_frac(out)
    assert 0.3 < frac < 0.99


@pytest.fixture(params=[('libvpx-vp9', '.webm', 'yuva420p'), ('qtrle', '.mov', 'argb')])
def overlay_clip(request):
    from ComfyTV.runners import media
    codec, suffix, pixels = request.param
    path = media.fresh_output_path(suffix)
    picture = np.zeros((48, 64, 4), np.uint8)
    picture[:, 32:] = (255, 0, 0, 255)
    with av.open(str(path), 'w') as out:
        stream = out.add_stream(codec, rate=8)
        stream.width, stream.height, stream.pix_fmt = 64, 48, pixels
        for _ in range(16):
            out.mux(stream.encode(av.VideoFrame.from_ndarray(picture, format='rgba').reformat(format=pixels)))
        out.mux(stream.encode())
    return media.path_to_view_url(path)


def _seen(block):
    import base64
    import io
    from PIL import Image
    return Image.open(io.BytesIO(base64.b64decode(block['data']))).convert('RGB')


def _is_gray(pixel):
    return max(abs(v - 128) for v in pixel) < 8


async def test_the_bot_sees_a_transparent_frame_over_gray(overlay_clip, reset_db):
    from PIL import Image
    from ComfyTV.api.bot_media import _render_attachment
    from ComfyTV.api.mcp_tools import _media_frame, _view_image
    from ComfyTV.runners.media import localize
    url = (await _media_frame({'url': overlay_clip, 'position': 'middle'}))['image']
    with Image.open(localize(url)) as im:
        assert im.mode == 'RGBA' and im.getpixel((8, 24))[3] < 8 and im.getpixel((56, 24))[3] > 247
    out = await _view_image({'url': url})
    assert out['transparent'] is True
    for picture in (_seen(out['_images'][0]), _seen(_render_attachment(url))):
        assert _is_gray(picture.getpixel((8, 24))) and picture.getpixel((56, 24))[0] > 200


async def test_the_timeline_shows_a_transparent_video_over_gray(overlay_clip, reset_db):
    from PIL import Image
    from ComfyTV.api.mcp_tools import _media_timeline
    from ComfyTV.runners.media import localize
    out = await _media_timeline({'url': overlay_clip, 'n_frames': 2})
    assert out['transparent'] is True
    with Image.open(localize(out['url'])) as im:
        assert _is_gray(im.getpixel((270, 100))) and im.getpixel((500, 100))[0] > 200


async def test_an_opaque_frame_is_the_decoded_picture(green_clip, reset_db):
    from PIL import Image
    from ComfyTV.api.mcp_tools import _media_frame, _media_timeline, _view_image
    from ComfyTV.runners.media import localize
    url = (await _media_frame({'url': green_clip, 'position': 'first'}))['image']
    with av.open(str(localize(green_clip))) as c, Image.open(localize(url)) as im:
        assert im.mode == 'RGB' and im.tobytes() == next(c.decode(video=0)).to_image().tobytes()
    assert 'transparent' not in await _view_image({'url': url})
    assert 'transparent' not in await _media_timeline({'url': green_clip})


def test_the_contact_sheet_of_a_transparent_video_is_transparent(overlay_clip, reset_db):
    from PIL import Image
    from ComfyTV.runners.contact_sheet import contact_sheet_image
    from ComfyTV.runners.media import localize
    with Image.open(localize(contact_sheet_image(overlay_clip, cols=2, rows=1, sheet_width=400))) as im:
        assert im.mode == 'RGBA'
        for x in (2, 204):
            assert im.getpixel((x + 25, 75))[3] < 8
            assert im.getpixel((x + 175, 75))[0] > 200 and im.getpixel((x + 175, 75))[3] > 247
            assert im.getpixel((x + 3, 144))[3] == 255
        assert im.getpixel((203, 75)) == (16, 16, 16, 255)


def test_the_contact_sheet_of_an_opaque_video_is_the_decoded_picture(green_clip, reset_db):
    from PIL import Image
    from ComfyTV.runners.contact_sheet import contact_sheet_image
    from ComfyTV.runners.media import localize
    sheet = contact_sheet_image(green_clip, cols=1, rows=1, sheet_width=320, timecode=False)
    with av.open(str(localize(green_clip))) as c, Image.open(localize(sheet)) as im:
        frame = [f for f in c.decode(video=0)][6].to_image().resize((320, 320))
        assert im.mode == 'RGB' and im.crop((2, 2, 322, 322)).tobytes() == frame.tobytes()
