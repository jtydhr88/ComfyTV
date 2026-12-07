from . import _shared


async def _director_apply(args: dict) -> dict:
    commands = args.get("commands")
    if not isinstance(commands, list) or not commands:
        raise ValueError("commands must be a non-empty array of {op, ...} objects")
    payload = {"commands": commands}
    for key in ("base_revision", "target_node"):
        if args.get(key) is not None:
            payload[key] = str(args[key])
    return await _shared.submit_command("director_apply", payload, timeout=180.0)


async def _director_code(args: dict) -> dict:
    node = args.get("target_node")
    if not node:
        raise ValueError("target_node is required (a 3D director node id)")
    payload = {"target_node": str(node)}
    if args.get("code") is not None:
        payload["code"] = str(args["code"])
    return await _shared.submit_command("director_code", payload)


TOOLS: dict[str, dict] = {
    "director_apply": {
        "description": (
            "Build or edit a 3D director scene by running commands in order (characters, props, cameras, environment, "
            "animation) and optionally capture stills or record the animation onto the canvas. "
            "target_node: the director node to edit; omit it to create a new director node with a new scene. "
            "Editing a scene that has content needs base_revision = the current_revision returned by the last call (or by "
            "a revision_required error); never rebuild a scene to avoid this. "
            "Commands (op required): add_character {ref, body, at, facing, pose, sit_on, scale, "
            "color}: ref is your short name (letters, digits, _ or -, Chinese allowed, "
            "no spaces) used to refer to it later and shown as the name in the scene list, so write every ref "
            "(characters, props, cameras) in the language the user writes in; body mannequin|female|muscular|slim|teen|child|broad|chibi|wolf; "
            "pose stand|tpose|walk|run|sit|crouch|one_knee|two_knees|hands_hips|lean|bow|think|fight|kick|throw|push|wave|stretch|arms_crossed|phone; facing camera|away|left|right. "
            "sit_on: a chair, sofa or bench ref (instead of at and facing) seats the character on it facing its front, in the sit pose; "
            "use it for every seated character. "
            "add_prop {ref, asset, at, rotation_deg, scale, color, "
            "image_ref}: asset cube|sphere|cylinder|chair|sofa|square_table|round_table|wall_2m|wall_3m|column|staircase|tree|rock|bush|car|bicycle|street_lamp|bench|trash_can|arrow_marker|area_marker|image_board (image_board needs image_ref, an image node id). "
            "add_camera {ref, shot_size closeup|close|medium|full|long, angle level|bird_eye|worm_eye|over_shoulder, "
            "side front|left|right|back or azimuth_deg -180..180 around the subject for any angle in between "
            "(0 front, 90 right, -90 left, 180 back, e.g. 45 front-right), look_at ref, fov 20-90}. "
            "add_empty_object {ref, at}. "
            "add_group {ref, members: 2+ refs}. "
            "update {ref, fields to change}. "
            "remove {ref} (not the main camera). "
            "set_environment {sky_color #rrggbb, panorama_ref image node id}. "
            "set_duration {seconds 1-15}. "
            "animate_character {ref, keyframes: [{at_sec, at?, facing?, pose?}], walk_cycle?, path? line|ring|rectangle}. "
            "animate_camera {ref, keyframes: [{at_sec, shot_size?, angle?, look_at?, fov?}] or moves: [{from_sec, to_sec, "
            "preset orbit|half_arc|push_in|pull_out|pedestal_up|truck_right|spiral_up, follow?: character ref}]}. "
            "read {}: returns scene_summary. "
            "Output commands go last: capture {ref? camera, views current|4|12, "
            "aspect_ratio 1:1|3:4|4:3|9:16|16:9|21:9} adds image nodes; "
            "record {aspect_ratio, resolution 720p|1080p, "
            "continue_from? video node id} renders the timeline to an MP4 video node. "
            "at is a stage position {x, z}: x in [-1, 1] left to right, z in [0, 1] near to far from the camera. "
            "scale in (0, 10], color #rrggbb. "
            "Errors come back with a message and failed_command_index; fix that command and retry."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "commands": {"type": "array", "items": {"type": "object"}, "description": "commands run in order"},
                "base_revision": {"type": "string"},
                "target_node": {"type": "string", "description": "director node id; omit to create a new director node"},
            },
            "required": ["commands"],
            "additionalProperties": False,
        },
        "handler": _director_apply,
    },
    "director_code": {
        "description": (
            "Read or write the Code panel script of a 3D director node: JavaScript run in the open director as the body of "
            "function(director, THREE). "
            "director has scene, root, camera, renderer, group (a THREE.Group cleared on every reset; "
            "add effect objects there), composition() (the current scene document), find(name) (the scene object of a "
            "character, prop, camera or empty by the name shown in the scene list, e.g. 角色A or 机位1, or by id), names() "
            "(those names with their ids) and onFrame(fn(dt seconds)). Scene objects themselves carry model names, not these. "
            "Return a cleanup function if the code adds listeners. "
            "Omit code to read the saved code. "
            "Writing saves it and runs it right away when the user has trusted this project in the Code panel; "
            "otherwise it returns status storedUntrusted and runs after the user authorizes it. "
            "status error comes with the runtime error message: fix the code and write it again."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "target_node": {"type": "string"},
                "code": {"type": "string"},
            },
            "required": ["target_node"],
            "additionalProperties": False,
        },
        "handler": _director_code,
    },
}
