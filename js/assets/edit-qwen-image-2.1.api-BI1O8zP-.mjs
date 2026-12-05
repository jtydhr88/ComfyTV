const editQwenImage2_1_api = {
  "1": { "class_type": "UNETLoader", "inputs": { "unet_name": "qwen_image_2.1_int8_convrot.safetensors", "weight_dtype": "default" } },
  "2": { "class_type": "QwenImage21Cache", "inputs": { "device": "auto", "dtype": "default", "model": ["1", 0] } },
  "3": { "class_type": "CLIPLoader", "inputs": { "clip_name": "qwen3vl_8b_int8_convrot.safetensors", "type": "qwen_image", "device": "default" } },
  "4": { "class_type": "VAELoader", "inputs": { "vae_name": "qwen_image_2.1_vae_bf16.safetensors" } },
  "6": { "class_type": "TextEncodeQwenImage21", "inputs": { "prompt": "", "negative_prompt": "", "resolution": 0, "clip": ["3", 0], "vae": ["4", 0], "images.image_1": ["11", 0] }, "_meta": { "title": "@prompt" } },
  "7": { "class_type": "KSampler", "inputs": { "seed": 0, "steps": 25, "cfg": 1, "sampler_name": "euler", "scheduler": "simple", "denoise": 1, "model": ["2", 0], "positive": ["6", 0], "negative": ["6", 1], "latent_image": ["6", 2] }, "_meta": { "title": "@sampler" } },
  "8": { "class_type": "VAEDecode", "inputs": { "samples": ["7", 0], "vae": ["4", 0] }, "_meta": { "title": "@decode" } },
  "9": { "class_type": "SaveImage", "inputs": { "filename_prefix": "comfytv/edit", "images": ["8", 0] }, "_meta": { "title": "@save" } },
  "11": { "class_type": "LoadImage", "inputs": { "image": "example.png" }, "_meta": { "title": "@image" } }
};
export {
  editQwenImage2_1_api as default
};
//# sourceMappingURL=edit-qwen-image-2.1.api-BI1O8zP-.mjs.map
