import json

import pytest

av = pytest.importorskip("av")
np = pytest.importorskip("numpy")

from test_fx_coverage import _afx, clip  # noqa: E402,F401


class TestAudioDynamicsBranches:
    def test_gate(self, clip):
        _afx('AudioDynamicsStage').execute(project_id='p1', mode='gate',
                                           threshold_db=-40, ratio=2, video=clip)

    def test_deesser(self, clip):
        _afx('AudioDynamicsStage').execute(project_id='p1', mode='deesser',
                                           intensity=0.4, video=clip)

    def test_unknown(self, clip):
        with pytest.raises(RuntimeError, match="unknown mode"):
            _afx('AudioDynamicsStage').execute(project_id='p1', mode='expander',
                                               video=clip)

    def test_no_source_emits_spec_only(self):
        import json
        out = _afx('AudioDynamicsStage').execute(project_id='p1')
        assert out.values[0] == ""
        assert json.loads(out.values[1])['domain'] == 'audio'


class TestAudioEQBranches:
    def test_pass_and_shelf_bands(self, clip):
        _afx('AudioEQStage').execute(
            project_id='p1',
            bands='[{"type":"lowpass","f":8000},'
                  '{"type":"lowshelf","f":150,"g":3},'
                  '{"type":"highshelf","f":6000,"g":-2}]',
            video=clip)

    def test_bad_json_passes_audio_through(self, clip):
        out = _afx('AudioEQStage').execute(project_id='p1', bands='oops', video=clip)
        assert json.loads(out.values[1])['domain'] == 'audio'

    def test_flat_eq_passes_audio_through(self, clip):
        out = _afx('AudioEQStage').execute(project_id='p1',
                                           bands='[{"type":"peak","f":1000,"g":0}]',
                                           video=clip)
        assert json.loads(out.values[1])['domain'] == 'audio'
        assert out.values[0]


class TestAudioLoudnessBranches:
    def test_dynamic(self, clip):
        _afx('AudioLoudnessStage').execute(project_id='p1', mode='dynamic',
                                           dyn_frame_ms=200, dyn_gauss=7,
                                           video=clip)


class TestAudioDenoiseBranches:
    def test_anlmdn(self, clip):
        _afx('AudioDenoiseStage').execute(project_id='p1', method='anlmdn',
                                          strength=0.3, video=clip)

    def test_silenceremove(self, clip):
        _afx('AudioDenoiseStage').execute(project_id='p1', method='silenceremove',
                                          silence_db=-60, min_silence_s=0.2,
                                          video=clip)

    def test_unknown(self, clip):
        with pytest.raises(RuntimeError, match="unknown method"):
            _afx('AudioDenoiseStage').execute(project_id='p1', method='rnnoise',
                                              video=clip)
