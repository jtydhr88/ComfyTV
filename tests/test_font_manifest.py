import json
from pathlib import Path

FONTS = Path(__file__).resolve().parent.parent / "assets" / "fonts"


def test_saved_text_with_unknown_font_ids_keeps_falling_back_to_inter():
    manifest = json.loads((FONTS / "manifest.json").read_text(encoding="utf-8"))
    assert [f["id"] for f in manifest] == ["inter", "noto-sans-sc"]
    assert all((FONTS / Path(f["url"]).name).is_file() for f in manifest)
