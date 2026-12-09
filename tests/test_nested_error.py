class _Executor:
    def __init__(self, messages):
        self.status_messages = messages
        self.success = False


def test_error_carries_node_and_exception_from_the_sub_prompt():
    from ComfyTV.runners._nested_exec import NestedWorkflowError, last_execution_error
    ex = _Executor([
        ("execution_start", {"prompt_id": "comfytv-1"}),
        ("execution_error", {
            "prompt_id": "comfytv-1", "node_id": "3", "node_type": "Sam3Segment",
            "exception_type": "ZeroDivisionError", "exception_message": "division by zero",
            "traceback": ["Traceback (most recent call last):\n", "  File x\n",
                          "ZeroDivisionError: division by zero\n"],
        }),
    ])
    err = NestedWorkflowError("comfytv-1", last_execution_error(ex))
    assert str(err) == ("Local workflow failed — Sam3Segment #3 raised ZeroDivisionError: "
                        "division by zero (sub_prompt_id=comfytv-1)")
    assert err.inner_traceback.endswith("ZeroDivisionError: division by zero\n")


def test_missing_model_reads_as_a_missing_model():
    from ComfyTV.runners._nested_exec import NestedWorkflowError
    err = NestedWorkflowError("comfytv-2", {
        "node_id": "12", "node_type": "UNETLoader", "exception_type": "FileNotFoundError",
        "exception_message": "Model in folder 'diffusion_models' with filename 'q.safetensors' not found.",
    })
    assert "UNETLoader #12 raised FileNotFoundError: Model in folder" in str(err)


def test_without_detail_the_old_message_survives():
    from ComfyTV.runners._nested_exec import NestedWorkflowError, last_execution_error
    assert last_execution_error(_Executor([])) is None
    assert str(NestedWorkflowError("comfytv-3", None)) == "Local workflow failed (sub_prompt_id=comfytv-3)"


def test_exec_errors_keep_the_inner_traceback():
    from ComfyTV.runners import exec_errors
    from ComfyTV.runners._nested_exec import NestedWorkflowError
    err = NestedWorkflowError("comfytv-4", {
        "node_id": "3", "node_type": "Sam3Segment", "exception_type": "ZeroDivisionError",
        "exception_message": "division by zero",
        "traceback": ["ZeroDivisionError: division by zero\n"],
    })
    exec_errors.record_exec_error(kind="split-part", label="SplitPartStage", error=err)
    entry = exec_errors.list_exec_errors(1)[0]
    assert entry["error_type"] == "NestedWorkflowError"
    assert "Sam3Segment #3" in entry["error_text"]
    assert entry["traceback_tail"].startswith("ZeroDivisionError: division by zero")
    assert "--- ComfyTV wrapper ---" in entry["traceback_tail"]


async def test_invalid_inputs_fail_before_execution(monkeypatch):
    import execution
    import pytest
    from ComfyTV.runners._nested_exec import NestedWorkflowError, _run_subprompt

    async def validate_inputs(prompt_id, prompt, item, validated, visiting=None):
        validated["1"] = (True, [], "1")
        validated["2"] = (False, [{
            "type": "value_not_in_list", "message": "Value not in list",
            "details": "loras.0.lora_name: '3' not in ['styleA.safetensors']",
        }], "2")
        validated[item] = validated.get(item, (False, [], item))
        return validated[item]

    monkeypatch.setattr(execution, "validate_inputs", validate_inputs, raising=False)
    prompt = {"1": {"class_type": "UNETLoader", "inputs": {}},
              "2": {"class_type": "LoadLoraModel", "inputs": {"model": ["1", 0]}},
              "3": {"class_type": "SaveImage", "inputs": {}}}
    with pytest.raises(NestedWorkflowError) as err:
        await _run_subprompt(prompt, "comfytv-5", execute_outputs=["3"])
    assert str(err.value) == (
        "Local workflow failed — LoadLoraModel #2 raised ValidationError: Value not in list: "
        "loras.0.lora_name: '3' not in ['styleA.safetensors'] (sub_prompt_id=comfytv-5)"
    )


class _Run:
    """Stands in for execution.PromptRun (newer ComfyUI: state lives here)."""

    def __init__(self, success=True, messages=None, history=None):
        self.success = success
        self.status_messages = list(messages or [])
        self.history_result = dict(history or {})


class _BareExecutor:
    """Stands in for the newer PromptExecutor: no success / status_messages."""

    def __init__(self):
        self.caches = object()


def test_result_reads_state_from_the_returned_run():
    from ComfyTV.runners._nested_exec import _PromptResult
    ex = _BareExecutor()
    run = _Run(success=True, history={"outputs": {"9": {"images": []}}})
    res = _PromptResult(ex, run)
    assert res.success is True
    assert res.history_result == {"outputs": {"9": {"images": []}}}
    assert res.caches is ex.caches


def test_result_reports_a_failed_run_and_keeps_its_error():
    from ComfyTV.runners._nested_exec import _PromptResult, last_execution_error
    detail = {"node_id": "3", "node_type": "SaveImage",
              "exception_type": "RuntimeError", "exception_message": "boom"}
    run = _Run(success=False, messages=[("execution_error", detail)])
    res = _PromptResult(_BareExecutor(), run)
    assert res.success is False
    assert last_execution_error(res) == detail


def test_result_falls_back_to_the_executor_on_older_comfyui():
    from ComfyTV.runners._nested_exec import _PromptResult
    ex = _Executor([("execution_error", {"node_id": "1"})])
    ex.history_result = {"outputs": {}}
    res = _PromptResult(ex, None)
    assert res.success is False
    assert res.status_messages == ex.status_messages
    assert res.history_result == {"outputs": {}}
