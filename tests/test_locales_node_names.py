import json
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent / 'locales'


@pytest.mark.parametrize('lang', ['en', 'zh'])
def test_every_registered_node_has_display_name(lang):
    from ComfyTV.nodes.stages import registered_stage_names
    defs = json.loads((ROOT / lang / 'nodeDefs.json').read_text('utf-8'))
    missing = sorted(n for n in registered_stage_names() if not defs.get(f'ComfyTV_{n}', {}).get('display_name'))
    assert not missing
