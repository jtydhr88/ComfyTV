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
    err = NestedWorkflowError(last_execution_error(ex))
    assert str(err) == ("Local workflow failed — Sam3Segment #3 raised ZeroDivisionError: "
                        "division by zero")
    assert err.inner_traceback.endswith("ZeroDivisionError: division by zero\n")


def test_missing_model_reads_as_a_missing_model():
    from ComfyTV.runners._nested_exec import NestedWorkflowError
    err = NestedWorkflowError({
        "node_id": "12", "node_type": "UNETLoader", "exception_type": "FileNotFoundError",
        "exception_message": "Model in folder 'diffusion_models' with filename 'q.safetensors' not found.",
    })
    assert "UNETLoader #12 raised FileNotFoundError: Model in folder" in str(err)


def test_without_detail_the_old_message_survives():
    from ComfyTV.runners._nested_exec import NestedWorkflowError, last_execution_error
    assert last_execution_error(_Run([])) is None
    assert str(NestedWorkflowError(None)) == "Local workflow failed"


def test_exec_errors_keep_the_inner_traceback():
    from ComfyTV.runners import exec_errors
    from ComfyTV.runners._nested_exec import NestedWorkflowError
    err = NestedWorkflowError({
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
        "loras.0.lora_name: '3' not in ['styleA.safetensors']"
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
            host.last_prompt_id, host.last_node_id = prompt_id, None
            host.send_sync("progress_state", {"prompt_id": prompt_id, "nodes": {"3": {"state": "finished"}}})
            return run

    host, sent = server.PromptServer.instance, []
    monkeypatch.setattr(host, "last_prompt_id", "outer", raising=False)
    monkeypatch.setattr(host, "last_node_id", "71", raising=False)
    monkeypatch.setattr(host, "send_sync", lambda event, data, sid=None: sent.append((event, data)), raising=False)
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
    assert sent == [("progress", {"value": 1.0, "max": 1.0, "prompt_id": "outer", "node": "71"})]
    assert (host.last_prompt_id, host.last_node_id) == ("outer", "71")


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


def test_nested_errors_carry_a_code_and_the_raw_node_message():
    from ComfyTV.runners._nested_exec import NestedWorkflowError
    err = NestedWorkflowError({"node_id": "3", "node_type": "KSampler", "exception_type": "RuntimeError",
                               "exception_message": "CUDA out of memory\n"})
    assert (err.code, err.params, err.detail) == (
        "node_failed", {"node": "KSampler", "node_type": "KSampler"}, "CUDA out of memory")
    assert NestedWorkflowError(None).code == "workflow_failed"


def _validation_stub(monkeypatch, reason, cache=None):
    import os
    import sys
    import types

    import execution
    import folder_paths
    import nodes

    models_dir = os.path.join(os.sep, "comfy", "models")

    async def validate_inputs(prompt_id, prompt, item, validated, visiting=None):
        validated["1"] = (False, [reason], "1")
        validated[item] = validated.get(item, (True, [], item))
        return validated[item]

    options = {
        "UNETLoader": ("unet_name", ["a.safetensors", "b.safetensors"]),
        "VAELoader": ("vae_name", ["ae.safetensors", "taesd", "taesdxl", "pixel_space"]),
        "UnetLoaderGGUF": ("unet_name", ["q4.gguf"]),
    }

    def make_class(name, spec):
        return type(name, (), {"INPUT_TYPES": classmethod(lambda cls: {"required": {
            spec[0]: (spec[1],), "sampler_name": (["euler"],)}})})

    looked_up = []

    def get_input_info(class_def, name):
        looked_up.append(name)
        spec = class_def.INPUT_TYPES()["required"].get(name)
        return (spec[0], "required", {}) if spec else (None, None, None)

    def no_scan(name):
        raise AssertionError(f"get_filename_list({name!r}) would rescan the disk")

    graph = types.ModuleType("comfy_execution.graph")
    graph.get_input_info = get_input_info
    monkeypatch.setitem(sys.modules, "comfy_execution.graph", graph)
    monkeypatch.setattr(execution, "validate_inputs", validate_inputs, raising=False)
    for name, spec in options.items():
        monkeypatch.setitem(nodes.NODE_CLASS_MAPPINGS, name, make_class(name, spec))
    monkeypatch.setitem(nodes.NODE_DISPLAY_NAME_MAPPINGS, "UNETLoader", "Load Diffusion Model")
    monkeypatch.setitem(nodes.NODE_DISPLAY_NAME_MAPPINGS, "VAELoader", "Load VAE")
    pt = {".safetensors"}
    paths = {
        "checkpoints": ([os.path.join(models_dir, "checkpoints")], pt),
        "diffusion_models": ([os.path.join(models_dir, "diffusion_models")], pt),
        "vae": ([os.path.join(models_dir, "vae")], pt),
        "unet_gguf": ([os.path.join(models_dir, "unet"), os.path.join(models_dir, "diffusion_models")], {".gguf"}),
        "custom_nodes": ([os.path.join(os.path.dirname(models_dir), "custom_nodes")], set()),
        "classifiers": ([os.path.join(models_dir, "classifiers")], {""}),
    }
    if cache is None:
        cache = {"checkpoints": ["c.safetensors"], "diffusion_models": ["b.safetensors", "a.safetensors"],
                 "vae": ["ae.safetensors"], "unet_gguf": ["q4.gguf"]}
    monkeypatch.setattr(folder_paths, "folder_names_and_paths", paths, raising=False)
    monkeypatch.setattr(folder_paths, "filename_list_cache",
                        {k: (v, {}, 0.0) for k, v in cache.items()}, raising=False)
    monkeypatch.setattr(folder_paths, "get_folder_paths", lambda name: paths[name][0][:], raising=False)
    monkeypatch.setattr(folder_paths, "models_dir", models_dir, raising=False)
    monkeypatch.setattr(folder_paths, "get_filename_list", no_scan)
    monkeypatch.setattr(folder_paths, "supported_pt_extensions", pt, raising=False)
    return looked_up


def _not_in_list(input_name, value):
    return {
        "type": "value_not_in_list", "message": "Value not in list",
        "details": f"{input_name}: {value!r} not in [...]",
        "extra_info": {"input_name": input_name, "received_value": value},
    }


async def _validation_failure(class_type, prompt_id="comfytv-8"):
    import pytest
    from ComfyTV.runners._nested_exec import NestedWorkflowError, _run_subprompt
    prompt = {"1": {"class_type": class_type, "inputs": {}}, "2": {"class_type": "SaveImage", "inputs": {}}}
    with pytest.raises(NestedWorkflowError) as err:
        await _run_subprompt(prompt, prompt_id, execute_outputs=["2"])
    return err.value


async def test_a_missing_model_names_the_file_and_its_folder(monkeypatch):
    _validation_stub(monkeypatch, _not_in_list("unet_name", "z.safetensors"))
    err = await _validation_failure("UNETLoader")
    assert err.code == "missing_model"
    assert err.params == {"node": "Load Diffusion Model", "node_type": "UNETLoader",
                          "file": "z.safetensors", "folder": "diffusion_models"}
    assert "comfytv-8" not in str(err)


async def test_a_loader_with_extra_options_still_finds_its_folder(monkeypatch):
    _validation_stub(monkeypatch, _not_in_list("vae_name", "flux_vae.safetensors"))
    err = await _validation_failure("VAELoader")
    assert (err.code, err.params["file"], err.params["folder"]) == ("missing_model", "flux_vae.safetensors", "vae")


async def test_an_empty_model_folder_falls_back_to_the_generic_hint(monkeypatch):
    _validation_stub(monkeypatch, _not_in_list("vae_name", "flux_vae.safetensors"),
                     cache={"vae": [], "checkpoints": ["c.safetensors"]})
    err = await _validation_failure("VAELoader")
    assert (err.code, err.params["folder"]) == ("missing_model", "")


async def test_folders_not_listed_yet_are_never_scanned(monkeypatch):
    _validation_stub(monkeypatch, _not_in_list("unet_name", "z.safetensors"), cache={"checkpoints": ["c.safetensors"]})
    err = await _validation_failure("UNETLoader")
    assert (err.code, err.params["folder"]) == ("missing_model", "")


async def test_the_hint_names_the_folder_on_disk_not_the_registry_key(monkeypatch):
    _validation_stub(monkeypatch, _not_in_list("unet_name", "z.gguf"))
    err = await _validation_failure("UnetLoaderGGUF")
    assert (err.code, err.params["file"], err.params["folder"]) == ("missing_model", "z.gguf", "unet")


async def test_a_folder_outside_the_models_dir_is_named_by_its_basename(monkeypatch):
    import os
    import folder_paths
    _validation_stub(monkeypatch, _not_in_list("vae_name", "x.safetensors"))
    folder_paths.folder_names_and_paths["vae"] = ([os.path.join(os.sep, "nas", "shared", "vae_models")], {".safetensors"})
    err = await _validation_failure("VAELoader")
    assert err.params["folder"] == "vae_models"


async def test_a_bad_value_that_is_not_a_model_is_an_invalid_input(monkeypatch):
    looked_up = _validation_stub(monkeypatch, _not_in_list("sampler_name", "x"))
    err = await _validation_failure("UNETLoader", "comfytv-9")
    assert err.code == "invalid_input"
    assert err.detail == "Value not in list: sampler_name: 'x' not in [...]"
    assert looked_up == []


def _stage_error_stub(monkeypatch, registries):
    import sys
    import types

    import server

    sent = []
    utils = types.ModuleType("comfy_execution.utils")
    utils.get_executing_context = lambda: types.SimpleNamespace(prompt_id="p1", node_id="7")
    progress = types.ModuleType("comfy_execution.progress")
    progress.progress_registries = registries
    monkeypatch.setitem(sys.modules, "comfy_execution.utils", utils)
    monkeypatch.setitem(sys.modules, "comfy_execution.progress", progress)
    monkeypatch.setattr(server.PromptServer.instance, "send_sync", lambda *a: sent.append(a))
    return sent


def test_stage_errors_with_a_code_reach_the_card_of_the_running_node(monkeypatch):
    import types

    import pytest
    from ComfyTV.runners import exec_errors

    sent = _stage_error_stub(monkeypatch, {"p1": types.SimpleNamespace(client_id="tab-1"),
                                           "p2": types.SimpleNamespace(client_id="tab-2")})

    class Stage:
        @classmethod
        def execute(cls, **kwargs):
            raise exec_errors.CodedError("score: bad", "score_parse", detail="bad")

    exec_errors.install_exec_error_recorder(Stage, "score")
    with pytest.raises(exec_errors.CodedError):
        Stage.execute(project_id="")
    assert sent == [("comfytv-stage-error", {"prompt_id": "p1", "node_id": "7", "code": "score_parse",
                                             "params": {}, "detail": "bad"}, "tab-1")]

    sent.clear()
    exec_errors.send_coded_error(RuntimeError("plain"))
    assert sent == []


def test_stage_errors_are_not_broadcast_without_the_prompt_client(monkeypatch):
    import types

    from ComfyTV.runners import exec_errors

    sent = _stage_error_stub(monkeypatch, {"p1": types.SimpleNamespace(client_id=None)})
    exec_errors.send_coded_error(exec_errors.CodedError("x", "invalid_input"))
    assert sent == []

    sent = _stage_error_stub(monkeypatch, {})
    exec_errors.send_coded_error(exec_errors.CodedError("x", "invalid_input"))
    assert sent == []
