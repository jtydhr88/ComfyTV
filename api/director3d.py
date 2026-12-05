import asyncio
import io
import json
import uuid
from fractions import Fraction

import av
from aiohttp import web
from av.video.reformatter import ColorRange, Colorspace

from ._common import routes

MAX_JOBS = 4
MAX_SIDE = 4096
BT709 = 1
SRGB_TRANSFER = 13

JOBS: dict[str, "Encoding"] = {}


def bad_request(message: str) -> web.HTTPBadRequest:
    return web.HTTPBadRequest(text=json.dumps({"error": message}), content_type="application/json")


async def json_body(request: web.Request) -> dict:
    try:
        body = await request.json()
    except ValueError:
        raise bad_request("invalid JSON body")
    if not isinstance(body, dict):
        raise bad_request("body must be an object")
    return body

class Encoding:
    def __init__(self, width: int, height: int, fps: int, bitrate: int):
        self.buffer = io.BytesIO()
        self.container = av.open(self.buffer, "w", format="mp4")
        stream = self.container.add_stream("libx264", rate=fps)
        stream.width = width
        stream.height = height
        stream.pix_fmt = "yuv420p"
        stream.bit_rate = bitrate
        stream.options = {"profile": "high"}
        context = stream.codec_context
        context.gop_size = fps * 2
        context.colorspace = BT709
        context.color_primaries = BT709
        context.color_trc = SRGB_TRANSFER
        context.color_range = ColorRange.MPEG
        self.stream = stream
        self.tick = Fraction(1, fps)
        self.frames = 0

    def add(self, image: bytes) -> None:
        with av.open(io.BytesIO(image)) as source:
            frame = next(source.decode(video=0))
        frame = frame.reformat(self.stream.width, self.stream.height, "yuv420p", dst_colorspace=Colorspace.ITU709, dst_color_range=ColorRange.MPEG)
        frame.pts = self.frames
        frame.time_base = self.tick
        self.frames += 1
        for packet in self.stream.encode(frame):
            self.container.mux(packet)

    def finish(self) -> bytes:
        for packet in self.stream.encode():
            self.container.mux(packet)
        self.container.close()
        return self.buffer.getvalue()


def whole(body: dict, name: str, most: int) -> int:
    value = body.get(name)
    if not isinstance(value, int) or isinstance(value, bool) or not 0 < value <= most:
        raise bad_request(f"{name} must be a whole number from 1 to {most}")
    return value


def job(request: web.Request) -> Encoding:
    found = JOBS.get(request.match_info["id"])
    if found is None:
        raise web.HTTPNotFound()
    return found


@routes.post("/comfytv/director3d/encode")
async def start_encoding(request: web.Request) -> web.Response:
    body = await json_body(request)
    width, height = whole(body, "width", MAX_SIDE), whole(body, "height", MAX_SIDE)
    if width % 2 or height % 2:
        raise bad_request("width and height must be even")
    while len(JOBS) >= MAX_JOBS:
        JOBS.pop(next(iter(JOBS))).container.close()
    key = uuid.uuid4().hex
    JOBS[key] = Encoding(width, height, whole(body, "fps", 240), whole(body, "bitrate", 500_000_000))
    return web.json_response({"id": key})


@routes.post("/comfytv/director3d/encode/{id}/frame")
async def add_frame(request: web.Request) -> web.Response:
    encoding = job(request)
    image = await request.read()
    try:
        await asyncio.to_thread(encoding.add, image)
    except (av.FFmpegError, StopIteration) as e:
        raise bad_request(f"frame could not be read: {e}")
    return web.json_response({"frames": encoding.frames})


@routes.post("/comfytv/director3d/encode/{id}/finish")
async def finish_encoding(request: web.Request) -> web.Response:
    encoding = job(request)
    del JOBS[request.match_info["id"]]
    return web.Response(body=await asyncio.to_thread(encoding.finish), content_type="video/mp4")


@routes.delete("/comfytv/director3d/encode/{id}")
async def drop_encoding(request: web.Request) -> web.Response:
    encoding = JOBS.pop(request.match_info["id"], None)
    if encoding:
        encoding.container.close()
    return web.json_response({"ok": True})
