from __future__ import annotations

import folder_paths

FILES = {
    "diffusion_models": ["qwen/qwen_image_2.1_int8_convrot.safetensors", "z_image_turbo_bf16.safetensors", "old/z_image_turbo_bf16.safetensors"],
    "detection": ["sam3d/sam_3d_body_dinov3_bf16.safetensors"],
    "custom_nodes": ["SomePack/model.safetensors"],
    "configs": ["sub/model.yaml"],
}


async def test_subfolder_models_map_to_their_relative_path(bot_client, monkeypatch):
    monkeypatch.setattr(folder_paths, "supported_pt_extensions", {".safetensors", ".pt"}, raising=False)
    monkeypatch.setattr(folder_paths, "folder_names_and_paths", {
        "diffusion_models": ([], {".safetensors"}), "detection": ([], {".safetensors"}), "custom_nodes": ([], set()), "configs": ([], [".yaml"]),
    }, raising=False)
    monkeypatch.setattr(folder_paths, "get_filename_list", lambda folder: FILES[folder])
    paths = await (await bot_client.get("/comfytv/director3d/model-paths")).json()
    assert paths == {
        "qwen_image_2.1_int8_convrot.safetensors": "qwen/qwen_image_2.1_int8_convrot.safetensors",
        "sam_3d_body_dinov3_bf16.safetensors": "sam3d/sam_3d_body_dinov3_bf16.safetensors",
    }
