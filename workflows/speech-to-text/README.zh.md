[English](README.md) | **简体中文**

# `speech-to-text/` 工作流

这个文件夹里的工作流会出现在「语音转字幕」卡片的工作流下拉框里。卡片读取上游的音频或视频，识别出说话内容，输出 SRT 字幕，可以直接接到「字幕烧录」卡片。

## 卡片输入

- 上游的**音频**或**视频**。两个都接时用音频。
- 不需要提示词。

## 工作流要满足的条件

- 有一个节点把 SRT 文本作为字符串输出，并设为**结果**（`graph_output_first`）。
- 一个绑定到**上游音频**的 `LoadAudio`，或者一个绑定到**上游视频**的 `LoadVideo`，也可以两个都有。

自己添加工作流的方法见 [docs/custom-workflows.md](../../docs/custom-workflows.md)。

## 内置的工作流

- **Whisper Subtitles**（`whisper-subtitles.json` + `.api.json` + `_preset.json`）：`LoadAudio` 或 `LoadVideo` → `easy recognizeSubtitle`（Whisper Large V3，输出 SRT，每条最多 20 个字）→ `PreviewAny`。运行时会去掉没接上游的那一路。

## 需要的插件和模型

**插件：** [yolain/ComfyUI-Easy-Media](https://github.com/yolain/ComfyUI-Easy-Media)，另外要装 `openai-whisper`。上游接的是视频时，还要能在 PATH 里找到 `ffmpeg`，节点用它提取视频里的声音。

```bash
cd ComfyUI/custom_nodes
git clone https://github.com/yolain/ComfyUI-Easy-Media.git
pip install openai-whisper
```

**模型：** [whisper_large_v3_fp16.safetensors（3.1 GB）](https://huggingface.co/Comfy-Org/HuMo_ComfyUI/resolve/main/split_files/audio_encoders/whisper_large_v3_fp16.safetensors) → `models/audio_encoders/`

两样都装好后重启 ComfyUI。
