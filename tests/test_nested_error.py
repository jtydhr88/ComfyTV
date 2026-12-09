class _Run:
    def __init__(self, messages):
        self.status_messages = messages
        self.success = False


def test_error_carries_node_and_exception_from_the_sub_prompt():
    from ComfyTV.runners._nested_exec import NestedWorkflowError, last_execution_error
    ex = _Run([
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
    assert last_execution_error(_Run([])) is None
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


async def test_success_returns_the_run_from_execute_and_the_executor_caches(monkeypatch):
    import sys
    import types

    import execution
    import server
    from comfy.cli_args import args
    from ComfyTV.runners import _nested_exec

    async def validate_inputs(prompt_id, prompt, item, validated, visiting=None):
        validated[item] = (True, [], item)
        return validated[item]

    run = _Run([])
    run.success = True
    run.history_result = {"outputs": {"3": {"images": [{"filename": "a.png"}]}}}

    class _Executor:
        caches = object()

        def execute(self, prompt, prompt_id, extra_data={}, execute_outputs=[]):
            return run

    monkeypatch.setattr(execution, "validate_inputs", validate_inputs, raising=False)
    monkeypatch.setattr(server, "BinaryEventTypes", types.SimpleNamespace(), raising=False)
    monkeypatch.setattr(args, "preview_method", types.SimpleNamespace(value="auto"), raising=False)
    monkeypatch.setitem(sys.modules, "comfy_execution", types.ModuleType("comfy_execution"))
    monkeypatch.setitem(sys.modules, "comfy_execution.progress", types.ModuleType("comfy_execution.progress"))
    monkeypatch.setattr(_nested_exec, "_get_nested_executor", _Executor)
    got_run, caches = await _nested_exec._run_subprompt(
        {"3": {"class_type": "SaveImage", "inputs": {}}}, "comfytv-6", execute_outputs=["3"])
    assert got_run is run
    assert caches is _Executor.caches


async def test_failed_run_raises_with_the_run_status_messages(monkeypatch):
    import sys
    import types

    import execution
    import pytest
    import server
    from comfy.cli_args import args
    from ComfyTV.runners import _nested_exec
    from ComfyTV.runners._nested_exec import NestedWorkflowError

    async def validate_inputs(prompt_id, prompt, item, validated, visiting=None):
        validated[item] = (True, [], item)
        return validated[item]

    run = _Run([("execution_error", {
        "node_id": "3", "node_type": "SaveImage",
        "exception_type": "OSError", "exception_message": "disk full",
    })])

    class _Executor:
        caches = None

        def execute(self, prompt, prompt_id, extra_data={}, execute_outputs=[]):
            return run

    monkeypatch.setattr(execution, "validate_inputs", validate_inputs, raising=False)
    monkeypatch.setattr(server, "BinaryEventTypes", types.SimpleNamespace(), raising=False)
    monkeypatch.setattr(args, "preview_method", types.SimpleNamespace(value="auto"), raising=False)
    monkeypatch.setitem(sys.modules, "comfy_execution", types.ModuleType("comfy_execution"))
    monkeypatch.setitem(sys.modules, "comfy_execution.progress", types.ModuleType("comfy_execution.progress"))
    monkeypatch.setattr(_nested_exec, "_get_nested_executor", _Executor)
    with pytest.raises(NestedWorkflowError, match="SaveImage #3 raised OSError: disk full"):
        await _nested_exec._run_subprompt(
            {"3": {"class_type": "SaveImage", "inputs": {}}}, "comfytv-7", execute_outputs=["3"])
