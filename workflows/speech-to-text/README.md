**English** | [简体中文](README.zh.md)

# `speech-to-text/` workflows

Workflows in this folder appear in the **Subtitles · Speech-to-Text** dropdown. The stage takes an upstream audio or video, recognizes the speech and outputs SRT text, ready for the **Subtitles** burn-in stage.

## Stage inputs

- **Audio** or **video** from upstream. When both are wired, the audio is used.
- No prompt.

## What your workflow needs

- A node that outputs the SRT text as a string; set it as the **Result** (`graph_output_first`).
- A `LoadAudio` bound to **Upstream audio** and/or a `LoadVideo` bound to **Upstream video**.

To add your own workflow see [docs/custom-workflows.md](../../docs/custom-workflows.md).

## What's here today

- **Whisper Subtitles** (`whisper-subtitles.json` + `.api.json` + `_preset.json`): `LoadAudio` or `LoadVideo` → `easy recognizeSubtitle` (Whisper Large V3, SRT, up to 20 characters per line) → `PreviewAny`. The branch without an upstream is pruned at run time.

## Required plugin + model

**Plugin:** [yolain/ComfyUI-Easy-Media](https://github.com/yolain/ComfyUI-Easy-Media), plus the `openai-whisper` package. A video input also needs `ffmpeg` on PATH; the node uses it to pull out the soundtrack.

```bash
cd ComfyUI/custom_nodes
git clone https://github.com/yolain/ComfyUI-Easy-Media.git
pip install openai-whisper
```

**Model:** [whisper_large_v3_fp16.safetensors (3.1 GB)](https://huggingface.co/Comfy-Org/HuMo_ComfyUI/resolve/main/split_files/audio_encoders/whisper_large_v3_fp16.safetensors) → `models/audio_encoders/`

Restart ComfyUI after both are in place.
