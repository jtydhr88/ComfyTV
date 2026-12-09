import json
from pathlib import Path

FONTS = Path(__file__).resolve().parent.parent / "assets" / "fonts"


def test_unknown_font_ids_fall_back_to_a_font_with_chinese_glyphs():
    manifest = json.loads((FONTS / "manifest.json").read_text(encoding="utf-8"))
    assert manifest[0]["id"] == "noto-sans-sc"
    assert all((FONTS / Path(f["url"]).name).is_file() for f in manifest)
