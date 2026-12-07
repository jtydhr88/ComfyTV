**English** | [简体中文](README.zh.md)

# `upscale/` workflows

Workflows in this folder appear in the **Upscale** dropdown. Wire an upstream image; get a higher-resolution version.

## Stage inputs

- **Source image** (required) — from upstream.
- **Scale** (`2x` / `4x`) — passed to workflows as the option `scale_by` (`2.0` / `4.0`).
- **Prompt** (optional) — pure GAN upscalers usually don't use it; only diffusion-refine variants consume it.

## What your workflow needs

- A `SaveImage` output node (auto-detected).
- A `LoadImage` for the source image.
- GAN upscale: `UpscaleModelLoader` + `ImageUpscaleWithModel`.
- (Optional) diffusion refine chain: `VAEEncode + KSampler + VAEDecode`, usually with a very low denoise (~0.2) for sharpening without altering content.
- (Optional) rescale to the stage's scale: `ImageScaleBy` on the source with `scale_by` bound to `option:scale_by`, `GetImageSize` on its result, and an `ImageScale` that resizes the GAN output to that width and height.

To add your own workflow see [docs/custom-workflows.md](../../docs/custom-workflows.md); to configure per-node bindings, select the stage on the canvas and open the left **ComfyTV** sidebar — see [docs/sidebar-config-editor.md](../../docs/sidebar-config-editor.md).

## What's here today

- **Ultrasharp 4x** (`ultrasharp-4x.json` + `_preset.json`) — GAN upscale using `4x-UltraSharp.pth`, resized to the stage's scale (2× or 4× the input). No diffusion, no prompt.

## Models referenced

- `4x-UltraSharp.pth` → `models/upscale_models/`, ~67 MB. Any other ESRGAN-style upscaler in the same folder works too (e.g. `RealESRGAN_x4plus.safetensors`); change the corresponding loader's model name in the sidebar.
