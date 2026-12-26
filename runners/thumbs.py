import hashlib
import os
import threading
import urllib.parse
import uuid
from pathlib import Path

import folder_paths

from .media import has_vp9_alpha, view_url_to_path

THUMB_SIZES = (256, 512, 1024)
THUMB_SUBFOLDER = 'comfytv/thumbs'
THUMB_SKIP_FACTOR = 1.25
THUMB_QUALITY = 85
IMAGE_EXTS = {'.png', '.jpg', '.jpeg', '.webp', '.bmp'}
_MAKING = [threading.Lock() for _ in range(16)]
VIDEO_EXTS = {'.3g2', '.3gp', '.avi', '.m4v', '.mkv', '.mov', '.mp4',
              '.mpeg', '.mpg', '.ogv', '.webm'}


def thumb_dir() -> Path:
    d = Path(folder_paths.get_output_directory()) / THUMB_SUBFOLDER
    d.mkdir(parents=True, exist_ok=True)
    return d


def snap_size(max_edge: int) -> int:
    for size in THUMB_SIZES:
        if max_edge <= size:
            return size
    return THUMB_SIZES[-1]


def _thumb_dest(src: Path, size: int, kind: str) -> Path:
    st = src.stat()
    key = hashlib.sha1(
        f'{kind}|{src}|{st.st_size}|{st.st_mtime_ns}|{size}'.encode()).hexdigest()
    return thumb_dir() / f'{key}.webp'


def _making(dest: Path) -> threading.Lock:
    return _MAKING[hash(dest) % len(_MAKING)]


def _save_webp(im, dest: Path) -> None:
    tmp = dest.with_name(f'{dest.stem}.{uuid.uuid4().hex[:8]}.tmp')
    im.save(tmp, format='webp', quality=THUMB_QUALITY)
    os.replace(tmp, dest)


def _cover_of(view_url: str) -> float:
    try:
        return float(urllib.parse.parse_qs(urllib.parse.urlparse(view_url).query)['cover'][0])
    except (KeyError, ValueError):
        return 0.0


def _video_frame(container, cover: float):
    import av
    stream = container.streams.video[0]
    if cover > 0:
        container.seek(int(cover / stream.time_base), stream=stream)
    if has_vp9_alpha(stream):
        decoder = av.CodecContext.create('libvpx-vp9', 'r')
        frames = (f for p in container.demux(stream) for f in decoder.decode(p))
    else:
        frames = container.decode(stream)
    frame = None
    for frame in frames:
        if frame.pts is None or float(frame.pts * frame.time_base) >= cover - 1e-3:
            break
    return frame


def _video_thumb(src: Path, size: int, cover: float = 0.0) -> Path:
    dest = _thumb_dest(src, size, f'video@{cover:g}' if cover else 'video')
    with _making(dest):
        if not dest.is_file():
            _make_video_thumb(src, size, cover, dest)
    return dest


def _make_video_thumb(src: Path, size: int, cover: float, dest: Path) -> None:
    import av
    from PIL import Image

    im = None
    try:
        with av.open(str(src)) as container:
            frame = _video_frame(container, cover)
            if frame is not None and 'yuva' in frame.format.name:
                im = Image.fromarray(frame.to_ndarray(format='rgba'))
            elif frame is not None:
                im = frame.to_image().convert('RGB')
    except Exception as e:
        raise FileNotFoundError(f'no decodable video frame in {src}') from e
    if im is None:
        raise FileNotFoundError(f'no decodable video frame in {src}')

    im.thumbnail((size, size), Image.LANCZOS)
    _save_webp(im, dest)


def resolve_thumb(view_url: str, max_edge: int) -> Path:
    src = view_url_to_path(view_url)
    if src is None:
        raise FileNotFoundError(view_url)
    return thumb_for_path(src, max_edge, _cover_of(view_url))


def thumb_for_path(src: Path, max_edge: int, cover: float = 0.0) -> Path:
    suffix = src.suffix.lower()
    if suffix in VIDEO_EXTS:
        return _video_thumb(src, snap_size(max_edge), cover)
    if suffix not in IMAGE_EXTS:
        return src

    size = snap_size(max_edge)
    st = src.stat()
    key = hashlib.sha1(
        f'{src}|{st.st_size}|{st.st_mtime_ns}|{size}'.encode()).hexdigest()
    dest = thumb_dir() / f'{key}.webp'
    with _making(dest):
        return dest if dest.is_file() else _make_image_thumb(src, size, dest)


def _make_image_thumb(src: Path, size: int, dest: Path) -> Path:
    from PIL import Image, ImageOps

    with Image.open(src) as im:
        if getattr(im, 'is_animated', False):
            return src
        if max(im.size) <= size * THUMB_SKIP_FACTOR:
            return src
        im = ImageOps.exif_transpose(im)
        has_alpha = ('A' in im.getbands()) or ('transparency' in im.info)
        im = im.convert('RGBA' if has_alpha else 'RGB')
        im.thumbnail((size, size), Image.LANCZOS)
    _save_webp(im, dest)
    return dest


__all__ = ['resolve_thumb', 'thumb_for_path', 'snap_size', 'thumb_dir', 'THUMB_SIZES',
           'THUMB_SUBFOLDER', 'THUMB_SKIP_FACTOR', 'THUMB_QUALITY',
           'IMAGE_EXTS', 'VIDEO_EXTS']


_WARM_POOL = None


def warm_thumbs(view_urls, sizes=(512, 1024)) -> None:
    global _WARM_POOL
    urls = [u for u in view_urls if isinstance(u, str) and u.startswith('/view')]
    if not urls:
        return
    if _WARM_POOL is None:
        from concurrent.futures import ThreadPoolExecutor
        _WARM_POOL = ThreadPoolExecutor(max_workers=2, thread_name_prefix='ctv-thumb')

    def one(url: str, size: int) -> None:
        try:
            resolve_thumb(url, size)
        except Exception:
            pass

    for url in urls:
        for size in sizes:
            _WARM_POOL.submit(one, url, size)
