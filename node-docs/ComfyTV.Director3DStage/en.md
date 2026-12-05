# 3D Director

> A full-screen 3D stage inside a node: place people, props, lights and cameras, frame the shot, and take pictures of it for your pipeline.

## What this node does

**3D Director** opens a full-screen editor with a live 3D viewport. You dress a stage with posable people, geometry, props and lights, add one or more cameras, and take shots through them. The node card shows a cover picture of the stage, and that picture is the node's **image** output.

The whole stage is saved with the node, so it comes back as you left it when you reopen the editor or reload the workflow.

## When to use it

- Block out a shot (who stands where, which lens, which angle) before generating it.
- Take a clean reference picture from an exact camera position for an image or video stage.
- Try several camera angles on the same staging and send each shot to the canvas.
- Surround the stage with a real place by connecting a 360° panorama.

## The editor

Click **Open director** on the card (or double-click the card). The editor has three columns.

**Left column** — a strip of panels:

- **Scene** — the list of everything on the stage. Click a row to select it, use the eye and lock buttons to hide or lock it, right-click for more actions, and search by name. The **Templates** tab holds ready-made stagings.
- **Character** — add a person by body type, upload your own model, or add geometry, props and lights.
- **Camera** — add a camera.
- **Panorama** — upload a 2:1 panorama picture as the backdrop, pick one from the generation history, or make one from a reference picture with **AI generate**.
- **Aspect** — the picture's aspect ratio.
- **Code** — a script editor for the stage (see *Code* below).
- **AI scene import** — rebuild the staging of a picture on the stage (see *Building a scene with the agent* below).
- **Help** (bottom) — the shortcut list and a short guide.

**Viewport** — orbit, pan and zoom with the mouse; fly with `W` `A` `S` `D` `Q` `E`. Click an object to select it and drag the handles to place it. The switch at the top changes between **Director view** (free view) and **Camera view** (look through the active camera, with a frame guide and an optional thirds grid). The ball in the corner shows the orientation; click it to reset the view. The toolbar at the bottom picks the handle mode, takes a shot and opens the timeline. Next to it is a box where you describe a scene for the agent to build.

**Right column** — properties of the selection:

- Nothing selected: stage settings (lighting, ground, backdrop).
- A person: name, body type, position, rotation, scale, colour; the **Pose** tab has ready poses and per-joint sliders.
- A prop or light: transform and its own settings.
- A camera: lens and position, a live preview, the **Motion** tab (camera moves, **AI camera move** and the phone **Virtual Camera**), and the **Shots** tab with every shot taken from it.

## Shortcuts

| Key | Action |
|---|---|
| `V` / `R` / `F` | Move / rotate / scale handles |
| `W` `A` `S` `D` `Q` `E` | Fly through the stage |
| `T` / `Y` / `H` | Top view / front view / reset view |
| `C` | Move the selected camera to the current view |
| `X` | Snapping on or off |
| `Ctrl+G` / `Ctrl+Shift+D` | Group / ungroup |
| `Ctrl+C` / `Ctrl+V` | Copy / paste |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Undo / redo |
| `Del` | Delete the selection |

## Workflow / step by step

1. **Add Node → ComfyTV → Input → 3D Director**, then click **Open director**.
2. The stage starts with one person in front of a camera. Add more people, props and lights from the **Character** panel.
3. Select a person and choose a pose in the **Pose** tab.
4. Frame the picture in the viewport, select the camera and press `C` to move it there. Switch to **Camera view** to check the framing.
5. Click the camera button in the bottom toolbar to take a shot. Shots are listed in the camera's **Shots** tab, where you can send one to the canvas as a **Load Image** node.
6. Close the editor. The card shows the cover picture, and **image** carries it downstream.

## Timeline and video export

The third button of the bottom toolbar opens the timeline. Give a person, prop or camera a track, draw a path for it or add keyframes, and press play. A five-step guide walks you through it the first time.

The tools on the right of the timeline:

- **30 / 60 fps** — the playback frame rate.
- **Export settings** — duration, aspect ratio and frame rate of the exported video.
- **Export video to canvas** — renders the timeline to an MP4. The video becomes the node's **video** output; while that output is unconnected it is also added to the canvas as a **Load Video** node.
- **Motion reference** — renders the camera and figure move as a depth video and adds it to the canvas, together with the first frame rendered as a picture and a **Video Stage** that follows both.
- **Precise** — see the next section.

## From a shot to a picture or a video

Each shot in the **Shots** tab has two generation buttons:

- **Render as a picture** — adds the shot as a **Load Image** node wired into an **Image Edit** node whose prompt asks for a finished cinematic picture of the layout.
- **Render, then animate from it** — the same, followed by a **Video Stage** that starts from the rendered picture.

The nodes land on the canvas ready to run: pick the workflow you want on each one and run them there. With **Precise** on, an outline sheet of the shot goes into the Image Edit node as a second picture, so people and props keep the size and place they have in the layout; choose an edit workflow that takes several pictures for it. The **Precise** switch is remembered in the browser.

## Building a scene with the agent

These tools use the agent you set up for ComfyTV: in the sidebar settings turn on the MCP server and the bot, and have an agent such as Claude Code or Codex installed and logged in.

- **Describe a scene** — type what you want in the box at the bottom of the viewport ("two people talking at a round table, one camera over the shoulder"). The agent places people, props and cameras, and the history above the box shows each step. Add a reference picture with **+**, and keep typing to refine the scene.
- **AI camera move** (camera → **Motion** tab) — describe a move. The current view is sent as a reference picture and the result lands on the timeline as an editable path.
- **AI scene import** (left column) — upload a picture, pick one from the history or paste scene JSON. **Insert** adds the recognised staging as a layer; **Replace** swaps the people, props and cameras and keeps the panorama and environment.

Agents connected over MCP can also call `director_apply` (build or edit a stage, take shots, record the timeline) and `director_code` (read or write the stage script).

## Code

The **Code** panel holds a script that runs with the stage. It receives `THREE` and a `director` object: `director.group` is a group in the scene for your own objects, `director.find(name)` returns an object by its name in the scene list, `director.names()` lists them, and `director.onFrame((dt) => …)` runs every frame.

**Save and run** asks you to trust the project's code the first time. The script can reach the page and your ComfyUI, so run only code you trust. The other buttons restore the saved code, reset the runtime, disable the script and revoke the trust.

## AI panorama

**Panorama → AI generate** takes a reference picture and makes a 360° panorama of its setting, in its style and lighting and with the people removed. It runs on your ComfyUI with Qwen Image 2.1 and uses these files:

| Folder | File |
|---|---|
| `models/diffusion_models` | `qwen_image_2.1_int8_convrot.safetensors` |
| `models/text_encoders` | `qwen3vl_8b_int8_convrot.safetensors` |
| `models/vae` | `qwen_image_2.1_vae_bf16.safetensors` |

You can close the dialog while it runs. When the panorama is ready it is added to the canvas as a **Load Image** node and wired into the **panorama** input.

## Phone as a virtual camera

Select a camera and open its **Motion** tab. The **Virtual Camera** block shows a QR code; scan it with a phone on the same Wi-Fi. The phone page has two joysticks (move and look), up and down buttons, a gyroscope mode and a record button. While connected, the phone steers the selected camera, and **Start Recording** writes the take to the camera's track on the timeline.

- Start ComfyUI with `--listen 0.0.0.0` so the phone can reach it.
- The phone connects over HTTPS on the next free port after ComfyUI's own (8189 for 8188, for example); allow that port in the firewall. The page uses a certificate made on your computer, so the phone asks you to trust it once.
- The gyroscope works over this HTTPS connection; on iPhone, allow motion access when asked.

## Inputs and outputs

| Input | Type | Meaning |
|---|---|---|
| **panorama** | `COMFYTV_IMAGE` | Optional. A 360° panorama (2:1) used as the stage's backdrop. |

| Output | Type | Meaning |
|---|---|---|
| **image** | `COMFYTV_IMAGE` | The stage's cover picture. |
| **video** | `COMFYTV_VIDEO` | The last exported video. |

`COMFYTV_*` values are project references, not native ComfyUI tensors. To wire them into native nodes, add a **Bridge** — see the [bridges guide](https://github.com/jtydhr88/ComfyTV/blob/main/docs/bridges.md).

## Tips

- The editor needs hardware-accelerated graphics in the browser.
- A panorama must be an equirectangular 2:1 picture to wrap the stage correctly.
- Shots and exported videos are uploaded to ComfyUI's `input/comfytv/` folder.

## Related nodes

- **Load Image** — receives the shots you send to the canvas, and can feed the **panorama** input.
- **3D Scene** — a 3D workbench with depth, normal and OpenPose capture channels.
- **Load Video** — receives the exported timeline video.
- **Image Edit** / **Video Stage** — turn a shot into a finished picture or a video.
