import json
from typing import Optional

FILM_MARK = ("film", "film_values", "film_labels")


def without_film_mark(meta_json: Optional[str]) -> Optional[str]:
    meta = json.loads(meta_json or "{}")
    if not any(key in meta for key in FILM_MARK):
        return meta_json
    return json.dumps({k: v for k, v in meta.items() if k not in FILM_MARK}, ensure_ascii=False)
