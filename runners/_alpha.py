from PIL import Image

from ..bot.media_sheet import UNDER_ALPHA


def over_gray(im: Image.Image) -> tuple[Image.Image, bool]:
    if 'A' not in im.getbands() and 'transparency' not in im.info:
        return im, False
    im = im.convert('RGBA')
    if im.getextrema()[3][0] == 255:
        return im, False
    return Image.alpha_composite(Image.new('RGBA', im.size, UNDER_ALPHA), im), True
