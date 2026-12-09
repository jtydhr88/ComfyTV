var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
import { di as newCamera, D as DEFAULT_CAMERA_LOOK_AT, dc as lookAtRotation, bV as bodyPreset, n as DEFAULT_CAMERA_POSITION, c0 as cloneAngles, aQ as POSES, o as DEFAULT_JOINT_ANGLES, eD as upsertKey, e8 as shapePoints, dn as newId, dd as mainCamera, dj as newCameraTrack, ei as t, dY as sampleComposition, az as MAIN_CAMERA_TRACK_ID, i as CHARACTER_COLORS, b3 as SEATS$1, e1 as seatPlace, ay as MAIN_CAMERA_ID, dO as removeEntities, ej as timelineTimes, e0 as sceneRevision, d3 as isSceneEmpty, eg as summarizeScene, dr as nodeById, cj as currentOutput, eZ as useReel, dt as normalizeComposition, d5 as kindNode, x as DirectorEngine, dm as newComposition, eJ as useDirector, cH as freeSpot, ez as uploadFile, eb as shotSize, B as BASE } from "./main-xfWlry8R.mjs";
import { d as cameraMove, B as shortSide, A as ASPECT_RATIOS, P as Playback, u as recordAnimation, J as videoToCanvas, b as addChild } from "./cameraMoves-DCHaDZi-.mjs";
const DISTANCE = { closeup: 1.6, close: 2.6, medium: 4, full: 6, long: 9 };
const SHOT_FOV = { closeup: 35, close: 42, medium: 50, full: 55, long: 62 };
const LOOK_KINDS = /* @__PURE__ */ new Set(["character", "prop", "emptyObject", "group"]);
const ASPECT_16_9 = 16 / 9;
const r3 = (n) => {
  const v = Math.round(n * 1e3) / 1e3;
  return Object.is(v, -0) ? 0 : v;
};
const rv = (v) => ({ x: r3(v.x), y: r3(v.y), z: r3(v.z) });
const stageToWorld = (a) => ({ x: r3(4 * a.x), y: 0, z: r3(2 - 4 * a.z) });
const poseAngles = (pose) => cloneAngles(pose && POSES[pose] || DEFAULT_JOINT_ANGLES);
const mainCameraPos = (c) => {
  var _a;
  return ((_a = c.cameras[0]) == null ? void 0 : _a.position) ?? DEFAULT_CAMERA_POSITION;
};
function facingRotation(p, facing, camera) {
  const base = Math.atan2(camera.x - p.x, camera.z - p.z) * 180 / Math.PI;
  let y = (facing === "camera" ? base : facing === "away" ? base + 180 : facing === "left" ? base - 90 : base + 90) % 360;
  if (y > 180) y -= 360;
  if (y <= -180) y += 360;
  return { x: 0, y: r3(y), z: 0 };
}
function bodyPatch(body) {
  if (body === "wolf") return { bodyType: "mannequin", animalType: "wolf", modelUrl: void 0, modelName: void 0, scale: { x: 1.05, y: 1.05, z: 1.05 } };
  const s = bodyPreset(body).scale;
  return {
    bodyType: body,
    animalType: void 0,
    modelUrl: void 0,
    modelName: void 0,
    samSkinnedMesh: void 0,
    samBoneAdjustments: void 0,
    poseSkeleton: void 0,
    scale: { x: s, y: s, z: s }
  };
}
function point(c, id) {
  const ch = c.characters.find((e) => e.id === id);
  if (ch) return { x: ch.position.x, y: ch.position.y + 1.2, z: ch.position.z };
  const empty = c.emptyObjects.find((e) => e.id === id);
  if (empty) return { ...empty.position };
  const prop = c.props.find((e) => e.id === id);
  if (prop) return { x: prop.position.x, y: prop.position.y + 0.5, z: prop.position.z };
  const group = c.characterGroups.find((g) => g.id === id);
  if (!group) return void 0;
  const pts = group.members.map((m) => point(c, m.id)).filter((p) => !!p);
  if (!pts.length) return void 0;
  return rv({ x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length, z: pts.reduce((s, p) => s + p.z, 0) / pts.length });
}
const SIDE_AZIMUTH = { front: 0, right: 90, back: 180, left: -90 };
function groupFit(c, id, shot, az) {
  const group = c.characterGroups.find((g) => g.id === id);
  if (!group) return void 0;
  const pts = group.members.map((m) => point(c, m.id)).filter((p) => !!p);
  if (pts.length < 2) return void 0;
  const span = (v2) => Math.max(...v2) - Math.min(...v2);
  const width = span(pts.map((p) => p.x * Math.cos(az) - p.z * Math.sin(az)));
  const height = span(pts.map((p) => p.y)) + 2.8;
  const v = SHOT_FOV[shot] * Math.PI / 180;
  const h = 2 * Math.atan(ASPECT_16_9 * Math.tan(v / 2));
  return 1.15 * Math.max(width / 2 / Math.tan(h / 2), height / 2 / Math.tan(v / 2)) + 1;
}
function placeCamera(scope, cmd, i, current) {
  const c = scope.c;
  let targetId = (current == null ? void 0 : current.lookAtTarget) ?? "";
  let fixed;
  if (cmd.look_at) {
    const hit = scope.resolve(cmd.look_at, i, LOOK_KINDS);
    if (hit.kind === "prop") {
      targetId = "";
      fixed = point(c, hit.id);
    } else targetId = hit.id;
  } else if (!current && c.characters[0]) targetId = c.characters[0].id;
  const target = fixed ?? (targetId && targetId !== "__none__" ? point(c, targetId) : void 0) ?? (current == null ? void 0 : current.lookAt) ?? { ...DEFAULT_CAMERA_LOOK_AT };
  const base = current ?? newCamera("", { lookAtTarget: targetId, lookAt: target });
  const [dx, dy, dz] = [base.position.x - target.x, base.position.y - target.y, base.position.z - target.z];
  const d0 = Math.hypot(dx, dy, dz);
  const shot = cmd.shot_size ?? (d0 < 2 ? "closeup" : d0 < 3.2 ? "close" : d0 < 5 ? "medium" : d0 < 7.5 ? "full" : "long");
  const wasShoulder = !!current && Math.abs(dy - 0.55) < 0.01;
  const angle = cmd.angle ?? (wasShoulder ? "over_shoulder" : dy > 3 ? "bird_eye" : dy < -0.5 ? "worm_eye" : "level");
  const r = Math.hypot(dx, dz);
  const along = r <= Math.sqrt(26) ? r / Math.sqrt(1.04) : Math.sqrt(r * r - 1);
  const shoulder = wasShoulder ? Math.atan2(Math.min(1, 0.2 * along), along) : 0;
  const deg = cmd.azimuth_deg ?? (cmd.side ? SIDE_AZIMUTH[cmd.side] : current ? (Math.atan2(dx, dz) - shoulder) * 180 / Math.PI : 0);
  const az = deg * Math.PI / 180;
  const move = !current || !!(cmd.shot_size || cmd.angle || cmd.side || cmd.azimuth_deg !== void 0 || cmd.look_at);
  let position = base.position;
  if (move) {
    const fit = targetId ? groupFit(c, targetId, shot, az) : void 0;
    const d = fit === void 0 ? DISTANCE[shot] : Math.max(DISTANCE[shot], fit);
    const y = angle === "bird_eye" ? target.y + Math.max(5, 0.8 * d) : angle === "worm_eye" ? Math.max(0.25, target.y - 1) : angle === "over_shoulder" ? target.y + 0.55 : target.y + 0.25;
    const lateral = angle === "over_shoulder" ? Math.min(1, 0.2 * d) : 0;
    position = rv({ x: target.x + Math.sin(az) * d + Math.cos(az) * lateral, y, z: target.z + Math.cos(az) * d - Math.sin(az) * lateral });
  }
  return {
    ...base,
    position,
    cameraQuaternion: void 0,
    lookAtTarget: targetId,
    lookAt: rv(target),
    cameraRotation: lookAtRotation(position, target),
    fov: cmd.fov ?? (cmd.shot_size ? SHOT_FOV[shot] : base.fov)
  };
}
const MOVE_IDS = {
  orbit: "orbit",
  half_arc: "halfArc",
  push_in: "pushIn",
  pull_out: "pullOut",
  pedestal_up: "pedestalUp",
  truck_right: "truckRight",
  spiral_up: "spiralUp"
};
function animateCharacter(scope, cmd, i) {
  var _a, _b;
  const c = scope.c;
  const id = scope.resolve(cmd.ref, i, "character").id;
  const ch = c.characters.find((e) => e.id === id);
  const tl = c.animation;
  const existing = tl.characterTracks.find((tr) => tr.targetId === id);
  const keys = cmd.keyframes;
  let transform = [];
  const poses = [];
  for (const k of keys) {
    scope.timed.push({ time: k.at_sec, index: i });
    const position = k.at ? stageToWorld(k.at) : void 0;
    const rotation = k.facing ? facingRotation(position ?? ch.position, k.facing, mainCameraPos(c)) : void 0;
    if (position || rotation) transform = upsertKey(transform, { time: k.at_sec, position, rotation });
    if (k.pose) poses.push({ time: k.at_sec, jointAngles: poseAngles(k.pose) });
  }
  let [start, end] = [Math.min(...keys.map((k) => k.at_sec)), Math.max(...keys.map((k) => k.at_sec))];
  if (end <= start) [start, end] = [0, tl.duration];
  if (cmd.path) {
    const placed = transform.filter((k) => k.position);
    const origin = ((_a = placed[0]) == null ? void 0 : _a.position) ?? ch.position;
    const second = (_b = placed[1]) == null ? void 0 : _b.position;
    const yaw = ch.rotation.y * Math.PI / 180;
    const dir = second ? { x: second.x - origin.x, z: second.z - origin.z } : { x: Math.sin(yaw), z: Math.cos(yaw) };
    const anchors = shapePoints(cmd.path, origin, origin, dir).map((p) => p.anchor);
    anchors.forEach((p, j) => {
      const time = r3(start + (end - start) * j / Math.max(1, anchors.length - 1));
      transform = upsertKey(transform, { time, position: rv(p) });
      scope.timed.push({ time, index: i });
    });
  }
  const track = {
    id: (existing == null ? void 0 : existing.id) ?? newId(),
    targetId: id,
    transformKeyframes: transform,
    poseKeyframes: poses.sort((a, b) => a.time - b.time),
    motionClips: cmd.walk_cycle ? [{ id: newId(), motion: "walk", start, end }] : [],
    autoWalk: cmd.walk_cycle === true,
    interpolation: cmd.path === "ring" ? "catmullRom" : "linear"
  };
  tl.characterTracks = existing ? tl.characterTracks.map((tr) => tr.id === existing.id ? track : tr) : [...tl.characterTracks, track];
}
function cameraTrack(c) {
  const [tl, main] = [c.animation, mainCamera(c).id];
  const track = tl.cameraTracks.find((tr) => tr.id === tl.activeCameraTrackId) ?? tl.cameraTracks[0] ?? newCameraTrack(main, t("d3t.mainCamera"), MAIN_CAMERA_TRACK_ID);
  track.targetId = main;
  tl.cameraTracks = [track];
  tl.activeCameraTrackId = track.id;
  return track;
}
function animateCamera(scope, cmd, i) {
  var _a;
  const c = scope.c;
  const camId = scope.resolve(cmd.ref, i, "camera").id;
  const cam = c.cameras.find((e) => e.id === camId);
  const track = cameraTrack(c);
  let keys = ((_a = cmd.keyframes) == null ? void 0 : _a.length) ? [] : [...track.keyframes];
  let interpolation = track.interpolation;
  const poseAt = (time) => {
    var _a2, _b, _c;
    const before = keys.filter((k) => k.time <= time).sort((a, b) => b.time - a.time);
    return {
      position: { ...((_a2 = before.find((k) => k.position)) == null ? void 0 : _a2.position) ?? cam.position },
      lookAt: { ...((_b = before.find((k) => k.lookAt)) == null ? void 0 : _b.lookAt) ?? cam.lookAt },
      fov: ((_c = before.find((k) => k.fov !== void 0)) == null ? void 0 : _c.fov) ?? cam.fov
    };
  };
  for (const k of cmd.keyframes ?? []) {
    scope.timed.push({ time: k.at_sec, index: i });
    const placed = placeCamera(scope, { shot_size: k.shot_size, angle: k.angle, look_at: k.look_at, fov: k.fov }, i, { ...cam, ...poseAt(k.at_sec) });
    keys = upsertKey(keys, { time: k.at_sec, position: placed.position, lookAt: placed.lookAt, fov: placed.fov });
  }
  for (const m of cmd.moves ?? []) {
    scope.timed.push({ time: m.from_sec, index: i }, { time: m.to_sec, index: i });
    const start = poseAt(m.from_sec);
    const followId = m.follow ? scope.resolve(m.follow, i, "character").id : void 0;
    const head = (time) => {
      const sampled = sampleComposition(c, time).characters.find((e) => e.id === followId);
      return { x: sampled.position.x, y: sampled.position.y + 1.2, z: sampled.position.z };
    };
    const anchor = followId ? head(m.from_sec) : void 0;
    if (anchor) start.lookAt = anchor;
    const move = cameraMove(MOVE_IDS[m.preset], start, m.from_sec, m.to_sec - m.from_sec);
    for (const k of move.keyframes) {
      if (!anchor) keys = upsertKey(keys, k);
      else {
        const h = head(k.time);
        keys = upsertKey(keys, { ...k, position: rv({ x: k.position.x + h.x - anchor.x, y: k.position.y + h.y - anchor.y, z: k.position.z + h.z - anchor.z }), lookAt: rv(h) });
      }
    }
    interpolation = move.interpolation;
  }
  track.keyframes = keys;
  track.interpolation = interpolation;
}
const RADIUS = {
  mesh_cube: 0.5,
  mesh_sphere: 0.5,
  mesh_cylinder: 0.4,
  chair: 0.4,
  sofa: 0.9,
  square_table: 0.6,
  round_table: 0.6,
  wall_2m: 1,
  wall_3m: 1.5,
  column: 0.3,
  staircase: 0.9,
  tree_large: 0.5,
  rock: 0.45,
  bush: 0.45,
  car: 1.2,
  bicycle: 0.6,
  streetlamp: 0.15,
  bench: 0.8,
  trash_bin: 0.25
};
const SEATS = /* @__PURE__ */ new Set(["chair", "sofa", "bench"]);
const FLAT = /* @__PURE__ */ new Set(["arrow", "area_marker", "image_board"]);
function overlaps(c, touched) {
  if (!touched.size) return [];
  const bodies = [
    ...c.characters.map((e) => ({
      id: e.id,
      label: e.label || e.id,
      kind: "character",
      asset: void 0,
      position: e.position,
      radius: 0.4 * (e.uniformScale ?? 1)
    })),
    ...c.props.filter((p) => !FLAT.has(p.assetId)).map((p) => ({
      id: p.id,
      label: p.label || p.id,
      kind: "prop",
      asset: p.assetId,
      position: p.position,
      radius: (RADIUS[p.assetId] ?? 0.5) * (p.uniformScale ?? 1)
    }))
  ];
  const out = [];
  for (let a = 0; a < bodies.length && out.length < 5; a++) {
    for (let b = a + 1; b < bodies.length && out.length < 5; b++) {
      const [p, q] = [bodies[a], bodies[b]];
      if (!touched.has(p.id) && !touched.has(q.id) || p.kind === "prop" && q.kind === "prop") continue;
      const prop = p.kind === "prop" ? p : q.kind === "prop" ? q : void 0;
      if ((prop == null ? void 0 : prop.asset) && SEATS.has(prop.asset)) continue;
      const d = Math.hypot(p.position.x - q.position.x, p.position.z - q.position.z);
      if (d >= (p.radius + q.radius) * 0.75) continue;
      const who = !prop ? `characters "${p.label}" and "${q.label}"` : `character "${(p.kind === "character" ? p : q).label}" and prop "${prop.label}"`;
      out.push(
        `Placement overlap: ${who} are ~${r3(d)} world units apart but their bodies span ~${r3(p.radius + q.radius)} — they will visibly intersect. Respace with update ops (keep >= 0.25 stage units between entity centers).`
      );
    }
  }
  return out;
}
class DirectorError extends Error {
  constructor(code, message, commandIndex) {
    super(message);
    this.code = code;
    this.commandIndex = commandIndex;
  }
}
const set = (...v) => new Set(v);
const OPS = set(
  "add_character",
  "add_prop",
  "add_camera",
  "add_empty_object",
  "add_group",
  "update",
  "remove",
  "set_environment",
  "set_duration",
  "animate_character",
  "animate_camera",
  "capture",
  "record",
  "read"
);
const BODIES = set("mannequin", "female", "muscular", "slim", "teen", "child", "broad", "chibi", "wolf");
const FACINGS = set("camera", "away", "left", "right");
const POSE_NAMES = set(
  "stand",
  "tpose",
  "walk",
  "run",
  "sit",
  "crouch",
  "one_knee",
  "two_knees",
  "hands_hips",
  "lean",
  "bow",
  "think",
  "fight",
  "kick",
  "throw",
  "push",
  "wave",
  "stretch",
  "arms_crossed",
  "phone"
);
const ASSETS = set(
  "cube",
  "sphere",
  "cylinder",
  "chair",
  "sofa",
  "square_table",
  "round_table",
  "wall_2m",
  "wall_3m",
  "column",
  "staircase",
  "tree",
  "rock",
  "bush",
  "car",
  "bicycle",
  "street_lamp",
  "bench",
  "trash_can",
  "arrow_marker",
  "area_marker",
  "image_board"
);
const SHOTS = set("closeup", "close", "medium", "full", "long");
const ANGLES = set("level", "bird_eye", "worm_eye", "over_shoulder");
const SIDES = set("front", "left", "right", "back");
const PATHS = set("line", "ring", "rectangle");
const MOVES = set("orbit", "half_arc", "push_in", "pull_out", "pedestal_up", "truck_right", "spiral_up");
const VIEWS = set("current", "4", "12");
const ASPECTS = set("1:1", "3:4", "4:3", "9:16", "16:9", "21:9");
const RESOLUTIONS = set("720p", "1080p");
const FIELDS = set(
  "op",
  "ref",
  "body",
  "from_ref",
  "asset",
  "at",
  "facing",
  "pose",
  "sit_on",
  "scale",
  "rotation_deg",
  "color",
  "image_ref",
  "members",
  "shot_size",
  "angle",
  "side",
  "azimuth_deg",
  "look_at",
  "fov",
  "panorama_ref",
  "sky_color",
  "seconds",
  "keyframes",
  "walk_cycle",
  "path",
  "moves",
  "views",
  "aspect_ratio",
  "resolution",
  "continue_from"
);
const UPDATE = ["body", "from_ref", "asset", "at", "facing", "pose", "sit_on", "scale", "rotation_deg", "color", "image_ref", "members", "shot_size", "angle", "side", "azimuth_deg", "look_at", "fov"];
const OP_FIELDS = {
  add_character: set("op", "ref", "body", "from_ref", "at", "facing", "pose", "sit_on", "scale", "color"),
  add_prop: set("op", "ref", "asset", "at", "rotation_deg", "scale", "color", "image_ref"),
  add_camera: set("op", "ref", "shot_size", "angle", "side", "azimuth_deg", "look_at", "fov"),
  add_empty_object: set("op", "ref", "at"),
  add_group: set("op", "ref", "members"),
  update: set("op", "ref", ...UPDATE),
  remove: set("op", "ref"),
  set_environment: set("op", "panorama_ref", "sky_color"),
  set_duration: set("op", "seconds"),
  animate_character: set("op", "ref", "keyframes", "walk_cycle", "path"),
  animate_camera: set("op", "ref", "keyframes", "moves"),
  capture: set("op", "ref", "views", "aspect_ratio"),
  record: set("op", "aspect_ratio", "resolution", "continue_from"),
  read: set("op")
};
const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const present = (v) => v !== void 0 && v !== null;
function fail(i, message) {
  throw new DirectorError("invalid_command", message, i);
}
function str(v, name, i, ref = false) {
  if (typeof v !== "string" || !v.trim()) fail(i, `${name} must be a non-empty string.`);
  const s = v.trim();
  if (s.length > 256) fail(i, `${name} is too long.`);
  if (ref && !/^[\p{L}][\p{L}\p{N}_-]{0,63}$/u.test(s)) fail(i, `${name} must be a short name (letters/digits/_/-, no spaces or punctuation); Chinese is allowed.`);
  return s;
}
const optStr = (v, name, i) => present(v) ? str(v, name, i) : void 0;
function num(v, name, i) {
  if (typeof v !== "number" || !Number.isFinite(v)) fail(i, `${name} must be finite.`);
  return v;
}
const optNum = (v, name, i) => present(v) ? num(v, name, i) : void 0;
function pick(v, name, allowed, i, required = false) {
  if (!present(v)) {
    if (required) fail(i, `${name} is required.`);
    return void 0;
  }
  if (typeof v !== "string" || !allowed.has(v)) fail(i, `${name} is unsupported.`);
  return v;
}
function at(v, name, i, required = false) {
  if (!present(v)) {
    if (required) fail(i, `${name} is required.`);
    return void 0;
  }
  if (!isObject(v)) fail(i, `${name} must be an object.`);
  const extra = Object.keys(v).find((k) => k !== "x" && k !== "z");
  if (extra) fail(i, `${name}.${extra} is not supported.`);
  const x = num(v.x, `${name}.x`, i);
  const z = num(v.z, `${name}.z`, i);
  if (x < -1 || x > 1 || z < 0 || z > 1) fail(i, `${name} must stay within x [-1, 1] and z [0, 1].`);
  return { x, z };
}
function color(v, name, i) {
  if (!present(v)) return void 0;
  const s = str(v, name, i);
  if (!/^#[0-9a-f]{6}$/i.test(s)) fail(i, `${name} must be a six-digit hex color.`);
  return s;
}
function scale(v, i) {
  const s = optNum(v, "scale", i);
  if (s !== void 0 && (s <= 0 || s > 10)) fail(i, "scale must be within (0, 10].");
  return s;
}
function fov(v, i) {
  const f = optNum(v, "fov", i);
  if (f !== void 0 && (f < 20 || f > 90)) fail(i, "fov must be within [20, 90].");
  return f;
}
function keyframes(v, i, kind) {
  if (!Array.isArray(v) || !v.length) fail(i, "keyframes must be a non-empty array.");
  if (v.length > 50) fail(i, "keyframes cannot exceed 50 items.");
  const allowed = kind === "character" ? set("at_sec", "at", "facing", "pose") : set("at_sec", "shot_size", "angle", "look_at", "fov");
  return v.map((k, j) => {
    if (!isObject(k)) fail(i, `keyframes[${j}] must be an object.`);
    const extra = Object.keys(k).find((f) => !allowed.has(f) && present(k[f]));
    if (extra) fail(i, `keyframes[${j}].${extra} is not valid for ${kind}.`);
    const time = num(k.at_sec, `keyframes[${j}].at_sec`, i);
    if (time < 0 || time > 15) fail(i, "keyframe at_sec must be within [0, 15].");
    if (kind === "character") {
      const key2 = { at_sec: time, at: at(k.at, `keyframes[${j}].at`, i), facing: pick(k.facing, "facing", FACINGS, i), pose: pick(k.pose, "pose", POSE_NAMES, i) };
      if (!key2.at && !key2.facing && !key2.pose) fail(i, "Each character keyframe needs at, facing, or pose.");
      return key2;
    }
    const key = { at_sec: time, shot_size: pick(k.shot_size, "shot_size", SHOTS, i), angle: pick(k.angle, "angle", ANGLES, i), look_at: optStr(k.look_at, "look_at", i), fov: fov(k.fov, i) };
    if (!key.shot_size && !key.angle && !key.look_at && key.fov === void 0) fail(i, "Each camera keyframe needs shot_size, angle, look_at, or fov.");
    return key;
  });
}
function members(v, i) {
  if (!Array.isArray(v) || v.length < 2) fail(i, "members must contain at least two refs.");
  if (v.length > 50) fail(i, "members cannot exceed 50 items.");
  const refs = v.map((m, j) => str(m, `members[${j}]`, i));
  if (new Set(refs).size !== refs.length) fail(i, "members must be unique.");
  return refs;
}
function moves(v, i) {
  if (!Array.isArray(v) || !v.length) fail(i, "moves must be a non-empty array.");
  if (v.length > 50) fail(i, "moves cannot exceed 50 items.");
  return v.map((m, j) => {
    if (!isObject(m)) fail(i, `moves[${j}] must be an object.`);
    const extra = Object.keys(m).find((f) => !["from_sec", "to_sec", "preset", "follow"].includes(f) && present(m[f]));
    if (extra) fail(i, `moves[${j}].${extra} is not supported.`);
    const from = num(m.from_sec, `moves[${j}].from_sec`, i);
    const to = num(m.to_sec, `moves[${j}].to_sec`, i);
    if (from < 0 || to > 15 || to <= from) fail(i, "Each camera move requires 0 <= from_sec < to_sec <= 15.");
    return { from_sec: from, to_sec: to, preset: pick(m.preset, "preset", MOVES, i, true), follow: optStr(m.follow, "follow", i) };
  });
}
function command(raw, i) {
  var _a, _b;
  if (!isObject(raw)) fail(i, "Each command must be an object.");
  const op = pick(raw.op, "op", OPS, i, true);
  const unknown = Object.keys(raw).find((k) => !FIELDS.has(k));
  if (unknown) fail(i, `${unknown} is not a director_apply field.`);
  const invalid = Object.keys(raw).find((k) => present(raw[k]) && !OP_FIELDS[op].has(k));
  if (invalid) fail(i, `${invalid} is not valid for ${op}.`);
  const c = { op };
  if (op.startsWith("add_")) c.ref = str(raw.ref, "ref", i, true);
  else if (["update", "remove", "animate_character", "animate_camera"].includes(op)) c.ref = str(raw.ref, "ref", i);
  else if (op === "capture") c.ref = optStr(raw.ref, "ref", i);
  const placement = (required) => {
    c.at = at(raw.at, "at", i, required);
    c.scale = scale(raw.scale, i);
    c.color = color(raw.color, "color", i);
  };
  const character = () => {
    c.body = pick(raw.body, "body", BODIES, i);
    c.from_ref = optStr(raw.from_ref, "from_ref", i);
    c.facing = pick(raw.facing, "facing", FACINGS, i);
    c.pose = pick(raw.pose, "pose", POSE_NAMES, i);
    c.sit_on = optStr(raw.sit_on, "sit_on", i);
    if (c.sit_on && (present(raw.at) || present(raw.facing))) fail(i, "sit_on places and turns the character itself: leave out at and facing.");
    if (c.body === "wolf" && c.from_ref) fail(i, "from_ref cannot be combined with body=wolf.");
  };
  const camera = () => {
    c.shot_size = pick(raw.shot_size, "shot_size", SHOTS, i);
    c.angle = pick(raw.angle, "angle", ANGLES, i);
    c.side = pick(raw.side, "side", SIDES, i);
    c.azimuth_deg = optNum(raw.azimuth_deg, "azimuth_deg", i);
    if (c.azimuth_deg !== void 0 && (c.azimuth_deg < -180 || c.azimuth_deg > 180)) fail(i, "azimuth_deg must be within [-180, 180].");
    if (c.side && c.azimuth_deg !== void 0) fail(i, "Use side or azimuth_deg, not both.");
    c.look_at = optStr(raw.look_at, "look_at", i);
    c.fov = fov(raw.fov, i);
  };
  switch (op) {
    case "add_character":
      character();
      c.body ?? (c.body = "mannequin");
      placement(!c.sit_on);
      break;
    case "add_prop":
      c.asset = pick(raw.asset, "asset", ASSETS, i, true);
      placement(true);
      c.rotation_deg = optNum(raw.rotation_deg, "rotation_deg", i);
      c.image_ref = optStr(raw.image_ref, "image_ref", i);
      if (c.asset === "image_board" && !c.image_ref) fail(i, "image_board requires image_ref.");
      if (c.asset !== "image_board" && c.image_ref) fail(i, "image_ref is only valid for image_board.");
      break;
    case "add_camera":
      camera();
      break;
    case "add_empty_object":
      c.at = at(raw.at, "at", i, true);
      break;
    case "add_group":
      c.members = members(raw.members, i);
      break;
    case "update":
      character();
      placement(false);
      camera();
      c.asset = pick(raw.asset, "asset", ASSETS, i);
      c.rotation_deg = optNum(raw.rotation_deg, "rotation_deg", i);
      c.image_ref = optStr(raw.image_ref, "image_ref", i);
      c.members = present(raw.members) ? members(raw.members, i) : void 0;
      if (!UPDATE.some((k) => present(c[k]))) fail(i, "update requires at least one semantic field.");
      break;
    case "set_environment":
      c.panorama_ref = optStr(raw.panorama_ref, "panorama_ref", i);
      c.sky_color = color(raw.sky_color, "sky_color", i);
      if (!c.panorama_ref && !c.sky_color) fail(i, "set_environment requires panorama_ref or sky_color.");
      break;
    case "set_duration":
      c.seconds = num(raw.seconds, "seconds", i);
      if (c.seconds < 1 || c.seconds > 15) fail(i, "seconds must be within [1, 15].");
      break;
    case "animate_character":
      c.keyframes = keyframes(raw.keyframes, i, "character");
      if (present(raw.walk_cycle) && typeof raw.walk_cycle !== "boolean") fail(i, "walk_cycle must be boolean.");
      c.walk_cycle = typeof raw.walk_cycle === "boolean" ? raw.walk_cycle : void 0;
      c.path = pick(raw.path, "path", PATHS, i);
      break;
    case "animate_camera":
      c.keyframes = present(raw.keyframes) ? keyframes(raw.keyframes, i, "camera") : void 0;
      c.moves = present(raw.moves) ? moves(raw.moves, i) : void 0;
      if (!((_a = c.keyframes) == null ? void 0 : _a.length) && !((_b = c.moves) == null ? void 0 : _b.length)) fail(i, "animate_camera requires keyframes or moves.");
      break;
    case "capture":
      c.views = pick(raw.views, "views", VIEWS, i) ?? "current";
      c.aspect_ratio = pick(raw.aspect_ratio, "aspect_ratio", ASPECTS, i) ?? "16:9";
      break;
    case "record":
      c.aspect_ratio = pick(raw.aspect_ratio, "aspect_ratio", ASPECTS, i) ?? "16:9";
      c.resolution = pick(raw.resolution, "resolution", RESOLUTIONS, i) ?? "720p";
      c.continue_from = optStr(raw.continue_from, "continue_from", i);
      break;
  }
  return c;
}
function validate(raw) {
  if (!isObject(raw)) throw new DirectorError("invalid_arguments", "director_apply arguments must be an object.");
  const extra = Object.keys(raw).find((k) => !["base_revision", "commands", "target_node"].includes(k));
  if (extra) throw new DirectorError("invalid_arguments", `${extra} is not a director_apply argument.`);
  if (!Array.isArray(raw.commands) || raw.commands.length < 1 || raw.commands.length > 50) throw new DirectorError("invalid_command_count", "director_apply requires 1-50 commands.");
  let base;
  if (present(raw.base_revision)) {
    if (typeof raw.base_revision !== "string" || !raw.base_revision.trim()) throw new DirectorError("invalid_arguments", "base_revision must be a non-empty string when provided.");
    base = raw.base_revision.trim();
    if (base.length > 256) throw new DirectorError("invalid_arguments", "base_revision is too long.");
  }
  let outputs = false;
  const commands = raw.commands.map((c, i) => {
    const cmd = command(c, i);
    const output = cmd.op === "capture" || cmd.op === "record";
    if (outputs && !output) throw new DirectorError("output_order", "capture and record commands must form the batch suffix.", i);
    outputs || (outputs = output);
    return cmd;
  });
  return { commands, base_revision: base, target_node: typeof raw.target_node === "string" ? raw.target_node : void 0 };
}
const ASSET_IDS = {
  cube: "mesh_cube",
  sphere: "mesh_sphere",
  cylinder: "mesh_cylinder",
  tree: "tree_large",
  street_lamp: "streetlamp",
  trash_can: "trash_bin",
  arrow_marker: "arrow"
};
const KIND_FIELDS = {
  character: ["body", "from_ref", "at", "facing", "pose", "sit_on", "scale", "color"],
  prop: ["asset", "at", "scale", "rotation_deg", "color", "image_ref"],
  camera: ["shot_size", "angle", "side", "azimuth_deg", "look_at", "fov"],
  emptyObject: ["at"],
  group: ["members"]
};
const MEMBER_KINDS = /* @__PURE__ */ new Set(["character", "prop", "emptyObject"]);
const clone = (v) => JSON.parse(JSON.stringify(v));
class Compiler {
  constructor(c, media) {
    __publicField(this, "c");
    __publicField(this, "temps", /* @__PURE__ */ new Map());
    __publicField(this, "removed", /* @__PURE__ */ new Set());
    __publicField(this, "outputPlans", []);
    __publicField(this, "timed", []);
    __publicField(this, "mutated", false);
    __publicField(this, "touched", /* @__PURE__ */ new Set());
    __publicField(this, "durationIndex");
    this.media = media;
    this.c = clone(c);
  }
  find(id) {
    const c = this.c;
    if (c.characters.some((e) => e.id === id)) return { kind: "character", id };
    if (c.props.some((e) => e.id === id)) return { kind: "prop", id };
    if (c.cameras.some((e) => e.id === id)) return { kind: "camera", id };
    if (c.emptyObjects.some((e) => e.id === id)) return { kind: "emptyObject", id };
    if (c.characterGroups.some((e) => e.id === id)) return { kind: "group", id };
  }
  byLabel(label) {
    const c = this.c;
    const lists = [
      ["character", c.characters],
      ["prop", c.props],
      ["camera", c.cameras],
      ["emptyObject", c.emptyObjects],
      ["group", c.characterGroups]
    ];
    return lists.flatMap(([kind, list]) => list.filter((e) => e.label === label && !this.removed.has(e.id)).map((e) => ({ kind, id: e.id })));
  }
  resolve(ref, i, kinds) {
    var _a;
    const temp = this.temps.get(ref);
    if ((temp == null ? void 0 : temp.removed) || this.removed.has((temp == null ? void 0 : temp.id) ?? ref)) throw new DirectorError("removed_ref", `Reference "${ref}" was removed earlier in this batch.`, i);
    let hit = temp ?? this.find(ref);
    if (!hit) {
      const matches = this.byLabel(ref);
      if (matches.length > 1) {
        throw new DirectorError(
          "unknown_ref",
          `Reference "${ref}" matches ${matches.length} entities by label — use the entity id instead (see ref_ids or a read command's scene_summary).`,
          i
        );
      }
      hit = matches[0];
    }
    if (!hit) {
      const candidates = [(_a = /\(\s*id\s*:\s*([A-Za-z0-9_-]{1,64})\s*\)\s*$/.exec(ref)) == null ? void 0 : _a[1], ref.replace(/\s*\([^()]*\)\s*$/, "").replace(/^@/, "").trim()].filter((s) => !!s && s !== ref);
      for (const key of candidates) {
        const found = this.find(key) ?? this.byLabel(key)[0];
        if (found && !this.removed.has(found.id)) {
          hit = found;
          break;
        }
      }
    }
    if (!hit) throw new DirectorError("unknown_ref", `Reference "${ref}" does not exist in the current scene.`, i);
    const allowed = !kinds || (typeof kinds === "string" ? kinds === hit.kind : kinds.has(hit.kind));
    if (!allowed) throw new DirectorError("wrong_ref_type", `Reference "${ref}" points to ${hit.kind}, which is invalid for this command.`, i);
    return { kind: hit.kind, id: hit.id };
  }
  claim(ref, kind, i) {
    if (this.temps.has(ref) || this.find(ref) || this.removed.has(ref)) throw new DirectorError("duplicate_ref", `Temporary ref "${ref}" is ambiguous or duplicated.`, i);
    const id = newId();
    this.temps.set(ref, { kind, id, removed: false });
    return id;
  }
  external(node, type, i) {
    const m = this.media[node];
    if (!m) throw new DirectorError("external_ref_not_found", `Canvas node "${node}" was not resolved.`, i);
    if (m.mediaType !== type) throw new DirectorError("external_ref_wrong_type", `Canvas node "${node}" must be ${type}, not ${m.mediaType}.`, i);
    return m;
  }
  groupMembers(refs, i) {
    const list = refs.map((r) => this.resolve(r, i, MEMBER_KINDS));
    if (new Set(list.map((m) => m.id)).size !== list.length) throw new DirectorError("invalid_command", "Group members must resolve to distinct entities.", i);
    const grouped = new Set(this.c.characterGroups.flatMap((g) => g.members.map((m) => m.id)));
    const taken = list.find((m) => grouped.has(m.id));
    if (taken) throw new DirectorError("invalid_command", `Entity "${taken.id}" already belongs to a group.`, i);
    return list;
  }
  run(cmd, i) {
    if (cmd.op === "read") return;
    if (cmd.op === "capture") return void this.outputPlans.push({ op: "capture", commandIndex: i, cameraId: this.captureCamera(cmd, i), views: cmd.views, aspectRatio: cmd.aspect_ratio });
    if (cmd.op === "record") {
      if (cmd.continue_from) this.external(cmd.continue_from, "video", i);
      return void this.outputPlans.push({ op: "record", commandIndex: i, aspectRatio: cmd.aspect_ratio, resolution: cmd.resolution, continueFrom: cmd.continue_from });
    }
    this.mutated = true;
    const c = this.c;
    switch (cmd.op) {
      case "add_character": {
        const body = cmd.body ?? "mannequin";
        const seat = cmd.sit_on ? this.seat(cmd.sit_on, i) : void 0;
        const position = (seat == null ? void 0 : seat.position) ?? stageToWorld(cmd.at);
        const wolf = body === "wolf";
        const pose = cmd.pose ?? (seat ? "sit" : "stand");
        const character = {
          id: this.claim(cmd.ref, "character", i),
          label: cmd.ref,
          color: cmd.color ?? (wolf ? "#6F7680" : CHARACTER_COLORS[c.characters.length % CHARACTER_COLORS.length]),
          bodyType: "mannequin",
          pose,
          jointAngles: poseAngles(pose),
          position,
          rotation: (seat == null ? void 0 : seat.rotation) ?? facingRotation(position, cmd.facing ?? "camera", mainCameraPos(this.c)),
          scale: { x: 1, y: 1, z: 1 },
          uniformScale: cmd.scale ?? 1,
          shadowEnabled: false,
          visible: true,
          locked: false,
          panoramaGroundSnapEnabled: false,
          useMannequin: false,
          ...bodyPatch(body)
        };
        c.characters.push(character);
        this.touched.add(character.id);
        break;
      }
      case "add_prop": {
        const prop = {
          id: this.claim(cmd.ref, "prop", i),
          label: cmd.ref,
          assetId: ASSET_IDS[cmd.asset] ?? cmd.asset,
          position: stageToWorld(cmd.at),
          rotation: { x: 0, y: r3(cmd.rotation_deg ?? 0), z: 0 },
          scale: { x: 1, y: 1, z: 1 },
          uniformScale: cmd.scale ?? 1,
          color: cmd.color ?? "#d7e7ff",
          visible: true,
          locked: false,
          ...cmd.image_ref ? { imageUrl: this.external(cmd.image_ref, "image", i).url } : {}
        };
        c.props.push(prop);
        this.touched.add(prop.id);
        break;
      }
      case "add_camera": {
        const id = this.claim(cmd.ref, "camera", i);
        c.cameras.push({ ...placeCamera(this, cmd, i), id, label: cmd.ref });
        break;
      }
      case "add_empty_object":
        c.emptyObjects.push({ id: this.claim(cmd.ref, "emptyObject", i), label: cmd.ref, position: stageToWorld(cmd.at), visible: true, locked: false });
        break;
      case "add_group": {
        const members2 = this.groupMembers(cmd.members, i);
        c.characterGroups.push({ id: this.claim(cmd.ref, "group", i), label: cmd.ref, members: members2, characterIds: members2.filter((m) => m.kind === "character").map((m) => m.id) });
        break;
      }
      case "update":
        return this.update(cmd, i);
      case "remove":
        return this.remove(cmd, i);
      case "set_environment":
        c.environment = { ...c.environment, ...cmd.sky_color ? { skyColor: cmd.sky_color } : {}, ...cmd.panorama_ref ? { panoramaUrl: this.external(cmd.panorama_ref, "image", i).url } : {} };
        break;
      case "set_duration":
        c.animation.duration = cmd.seconds;
        this.durationIndex = i;
        break;
      case "animate_character":
        return animateCharacter(this, cmd, i);
      case "animate_camera":
        return animateCamera(this, cmd, i);
    }
  }
  seat(ref, i) {
    const prop = this.c.props.find((p) => p.id === this.resolve(ref, i, "prop").id);
    if (!SEATS$1[prop.assetId]) throw new DirectorError("invalid_command", `sit_on needs a chair, sofa or bench, not ${prop.assetId}.`, i);
    return seatPlace(prop);
  }
  captureCamera(cmd, i) {
    if (cmd.ref) return this.resolve(cmd.ref, i, "camera").id;
    const tl = this.c.animation;
    const active = tl.cameraTracks.find((tr) => tr.id === tl.activeCameraTrackId);
    if ((active == null ? void 0 : active.targetId) && this.c.cameras.some((cam) => cam.id === active.targetId)) return active.targetId;
    const first = this.c.cameras[0];
    if (!first) throw new DirectorError("invalid_command", "capture requires an available Director camera.", i);
    return first.id;
  }
  update(cmd, i) {
    const hit = this.resolve(cmd.ref, i);
    const field = Object.entries(cmd).filter(([k, v]) => k !== "op" && k !== "ref" && v !== void 0).map(([k]) => k).find((k) => !KIND_FIELDS[hit.kind].includes(k));
    if (field) throw new DirectorError("wrong_ref_type", `${field} cannot update a ${hit.kind}.`, i);
    const c = this.c;
    if (cmd.at && (hit.kind === "character" || hit.kind === "prop")) this.touched.add(hit.id);
    if (hit.kind === "character") {
      const k = c.characters.findIndex((e) => e.id === hit.id);
      let ch = c.characters[k];
      if (cmd.body) ch = { ...ch, ...bodyPatch(cmd.body) };
      const seat = cmd.sit_on ? this.seat(cmd.sit_on, i) : void 0;
      const position = (seat == null ? void 0 : seat.position) ?? (cmd.at ? stageToWorld(cmd.at) : ch.position);
      const pose = cmd.pose ?? (seat ? "sit" : void 0);
      c.characters[k] = {
        ...ch,
        position,
        rotation: (seat == null ? void 0 : seat.rotation) ?? (cmd.facing ? facingRotation(position, cmd.facing, mainCameraPos(this.c)) : ch.rotation),
        pose: pose ?? ch.pose,
        jointAngles: pose ? poseAngles(pose) : ch.jointAngles,
        uniformScale: cmd.scale ?? ch.uniformScale,
        color: cmd.color ?? ch.color
      };
    } else if (hit.kind === "prop") {
      const k = c.props.findIndex((e) => e.id === hit.id);
      const p = c.props[k];
      const asset = cmd.asset ? ASSET_IDS[cmd.asset] ?? cmd.asset : p.assetId;
      if (cmd.image_ref && asset !== "image_board") throw new DirectorError("invalid_command", "image_ref is only valid when the prop is image_board.", i);
      const imageUrl = cmd.image_ref ? this.external(cmd.image_ref, "image", i).url : asset === "image_board" ? p.imageUrl : void 0;
      if (asset === "image_board" && !imageUrl) throw new DirectorError("invalid_command", "Changing a prop to image_board requires image_ref.", i);
      c.props[k] = {
        ...p,
        assetId: asset,
        position: cmd.at ? stageToWorld(cmd.at) : p.position,
        rotation: cmd.rotation_deg !== void 0 ? { ...p.rotation, y: r3(cmd.rotation_deg) } : p.rotation,
        uniformScale: cmd.scale ?? p.uniformScale,
        color: cmd.color ?? p.color,
        imageUrl
      };
    } else if (hit.kind === "camera") {
      const k = c.cameras.findIndex((e) => e.id === hit.id);
      c.cameras[k] = placeCamera(this, cmd, i, c.cameras[k]);
    } else if (hit.kind === "emptyObject") {
      const k = c.emptyObjects.findIndex((e) => e.id === hit.id);
      c.emptyObjects[k] = { ...c.emptyObjects[k], position: stageToWorld(cmd.at) };
    } else {
      const k = c.characterGroups.findIndex((g) => g.id === hit.id);
      const group = c.characterGroups[k];
      const before = c.characterGroups;
      c.characterGroups = before.filter((g) => g.id !== hit.id);
      try {
        const members2 = this.groupMembers(cmd.members, i);
        c.characterGroups = [...c.characterGroups, { ...group, members: members2, characterIds: members2.filter((m) => m.kind === "character").map((m) => m.id) }];
      } catch (e) {
        c.characterGroups = before;
        throw e;
      }
    }
  }
  remove(cmd, i) {
    var _a;
    const hit = this.resolve(cmd.ref, i);
    if (hit.kind === "camera" && (hit.id === MAIN_CAMERA_ID || ((_a = this.c.cameras[0]) == null ? void 0 : _a.id) === hit.id)) throw new DirectorError("protected_entity", "The Director main camera cannot be removed.", i);
    const groups = new Set(this.c.characterGroups.map((g) => g.id));
    this.c = removeEntities(this.c, [hit.id]);
    this.removed.add(hit.id);
    for (const id of groups) if (!this.c.characterGroups.some((g) => g.id === id)) this.removed.add(id);
    const temp = this.temps.get(cmd.ref);
    if (temp) temp.removed = true;
    this.c.animation = { ...this.c.animation, groupTracks: this.c.animation.groupTracks.filter((tr) => !this.removed.has(tr.targetId)) };
  }
  finish() {
    const tl = this.c.animation;
    const late = this.timed.find((v) => v.time > tl.duration + 1e-3);
    if (late) throw new DirectorError("keyframe_out_of_range", `A keyframe at ${late.time}s exceeds the final ${tl.duration}s duration.`, late.index);
    const bad = timelineTimes(tl).find((t2) => t2 > tl.duration + 1e-3 || t2 < 0);
    if (bad !== void 0) throw new DirectorError("keyframe_out_of_range", `Existing timeline data at ${bad}s does not fit the final ${tl.duration}s duration.`, this.durationIndex ?? 0);
    return {
      composition: this.c,
      refIds: Object.fromEntries([...this.temps].map(([ref, v]) => [ref, v.id])),
      outputPlans: this.outputPlans,
      hasSceneMutations: this.mutated,
      warnings: overlaps(this.c, this.touched)
    };
  }
}
function compile(args, composition, media) {
  const compiler = new Compiler(composition, media);
  args.commands.forEach((cmd, i) => {
    if (cmd.from_ref) throw new DirectorError("unsupported", `SAM character reconstruction is unavailable for "${cmd.from_ref}".`, i);
    compiler.run(cmd, i);
  });
  return compiler.finish();
}
let busy = false;
function conflict(error, c, message) {
  return { error, current_revision: sceneRevision(c), message, scene_summary: summarizeScene(c) };
}
function failure(e, c, outputs = []) {
  return {
    error: e.code,
    message: e.message,
    ...c ? { current_revision: sceneRevision(c) } : {},
    ...e.commandIndex !== void 0 ? { failed_command_index: e.commandIndex } : {},
    ...outputs.length ? { outputs } : {}
  };
}
function resolveMedia(host, commands) {
  const media = {};
  commands.forEach((cmd, i) => {
    for (const [node, type] of [[cmd.image_ref, "image"], [cmd.panorama_ref, "image"], [cmd.continue_from, "video"]]) {
      if (!node || media[node]) continue;
      const found = host.media(node);
      if (!(found == null ? void 0 : found.url)) throw new DirectorError("external_ref_not_found", `Canvas node "${node}" was not found.`, i);
      if (found.mediaType !== type) throw new DirectorError("external_ref_wrong_type", `Canvas node "${node}" must be ${type}, not ${found.mediaType}.`, i);
      media[node] = found;
    }
  });
  return media;
}
async function runOutputs(host, compiled, revision) {
  const outputs = [];
  const warnings = [...compiled.warnings];
  for (const plan of compiled.outputPlans) {
    const now = host.composition();
    if (sceneRevision(now) !== revision) {
      return {
        ...conflict("revision_conflict", now, "Director scene changed while outputs were running; remaining outputs were stopped."),
        ...outputs.length ? { outputs } : {}
      };
    }
    try {
      if (plan.op === "capture") {
        const nodes = await host.capture(plan, (m) => {
          if (!warnings.includes(m)) warnings.push(m);
        });
        outputs.push({ op: "capture", node_type: "image", nodes });
      } else outputs.push({ op: "record", node_type: "video", nodes: [await host.record(plan)] });
    } catch (e) {
      if (e instanceof DirectorError) return failure(e, host.composition(), outputs);
      return { error: "output_failed", message: e instanceof Error ? e.message : "Director output failed.", current_revision: revision, failed_command_index: plan.commandIndex, outputs };
    }
  }
  return { revision, ref_ids: compiled.refIds, outputs, ...warnings.length ? { warnings } : {} };
}
async function directorApply(raw, host) {
  if (busy) return { error: "director_busy", message: "Another director_apply call is still running." };
  busy = true;
  try {
    const args = validate(raw);
    const before = host.composition();
    const revision = sceneRevision(before);
    const readOnly = args.commands.every((c) => c.op === "read");
    if (!args.base_revision && !isSceneEmpty(before) && !readOnly) {
      return conflict(
        "revision_required",
        before,
        "This scene already has content. To EDIT it, retry this exact call with base_revision set to current_revision (returned here). The scene is fine and editable — do NOT rebuild it from scratch to work around this. Only omit base_revision (and target_node) when you deliberately want a SEPARATE new scene."
      );
    }
    if (args.base_revision && args.base_revision !== revision) return conflict("revision_conflict", before, `Scene was modified since ${args.base_revision}. Re-plan against scene_summary.`);
    const compiled = compile(args, before, resolveMedia(host, args.commands));
    let committed = revision;
    if (compiled.hasSceneMutations) {
      host.commit(compiled.composition);
      committed = sceneRevision(compiled.composition);
      const after = host.composition();
      if (sceneRevision(after) !== committed) return conflict("revision_conflict", after, "Director scene changed while the compiled composition was committing; re-plan against scene_summary.");
    }
    const result = await runOutputs(host, compiled, committed);
    return args.commands.some((c) => c.op === "read") && !("error" in result) ? { ...result, scene_summary: summarizeScene(compiled.composition) } : result;
  } catch (e) {
    if (e instanceof DirectorError) return failure(e);
    throw e;
  } finally {
    busy = false;
  }
}
const editing = (nodeId) => {
  const s = useDirector.getState();
  return s.nodeId === nodeId && s.composition ? s : null;
};
async function withEngine(nodeId, c, work) {
  var _a, _b;
  const open = (_a = editing(nodeId)) == null ? void 0 : _a.engine;
  if (open) {
    try {
      return await work(open);
    } finally {
      open.applyComposition(((_b = editing(nodeId)) == null ? void 0 : _b.composition) ?? c);
    }
  }
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-10000px;top:0;width:960px;height:540px;pointer-events:none";
  document.body.appendChild(host);
  const engine = new DirectorEngine(host);
  Playback.of(engine);
  try {
    engine.applyComposition(c);
    await engine.whenLoaded();
    return await work(engine);
  } finally {
    engine.dispose();
    host.remove();
  }
}
const VIEW_4 = ["front", "right", "back", "left"];
function views(cam, n) {
  if (n === 1) return [{ view: "current", camera: cam }];
  const r = Math.hypot(cam.position.x - cam.lookAt.x, cam.position.z - cam.lookAt.z);
  return Array.from({ length: n }, (_, i) => {
    const a = Math.PI / 2 - 2 * Math.PI * i / n;
    const position = { x: cam.lookAt.x + r * Math.cos(a), y: cam.position.y, z: cam.lookAt.z + r * Math.sin(a) };
    return { view: n === 4 ? VIEW_4[i] : `orbit_${String(i + 1).padStart(2, "0")}`, camera: { ...newCamera(cam.label, { position, lookAt: cam.lookAt, fov: cam.fov }), id: `agent-view-${i}` } };
  });
}
function viewportSpot() {
  const { x, y, zoom } = useReel.getState().viewport;
  return freeSpot({ x: (innerWidth / 2 - x) / zoom - BASE / 2, y: (innerHeight / 2 - y) / zoom - BASE / 2 }, BASE, BASE);
}
function hostFor(target, created) {
  let nodeId = target;
  const ensure = () => {
    if (!nodeId) created(nodeId = useReel.getState().addNode("director3d", viewportSpot(), { composition: newComposition(t("d3.cameraLabel", 1)) }));
    return nodeId;
  };
  const read = () => {
    var _a, _b;
    return ((_a = editing(nodeId)) == null ? void 0 : _a.composition) ?? normalizeComposition(nodeId ? (_b = kindNode(nodeId, "director3d")) == null ? void 0 : _b.data.composition : void 0, t("d3.cameraLabel", 1));
  };
  const write = (c) => {
    const editor = editing(ensure());
    if (editor) editor.commit(c);
    else useReel.getState().patch(nodeId, { composition: c });
  };
  const name = () => nodeById(ensure()).data.name;
  return {
    composition: read,
    commit: write,
    media: (id) => {
      const node = nodeById(id);
      const url = node && currentOutput(node);
      return node && url && (node.type === "image" || node.type === "video") ? { mediaType: node.type, url } : null;
    },
    capture: (plan, warn) => {
      const c = read();
      const sampled = sampleComposition(c, 0);
      const cam = sampled.cameras.find((e) => e.id === plan.cameraId);
      const ar = ASPECT_RATIOS[plan.aspectRatio];
      const { width, height } = shotSize(ar);
      return withEngine(ensure(), c, async (engine) => {
        const nodes = [];
        Playback.of(engine).seek(0);
        for (const { view, camera } of views(cam, plan.views === "current" ? 1 : Number(plan.views))) {
          if (camera !== cam) engine.applyComposition({ ...c, cameras: [...c.cameras, camera] });
          const blob = await engine.shots.image(camera.id, width, height);
          const url = await uploadFile(blob, `${cam.label}.jpg`).catch(() => null);
          if (!url) {
            warn(t("d3t.captureFailed", view));
            continue;
          }
          const now = read();
          const shots = now.cameras.find((e) => e.id === cam.id).screenshots;
          const label = `shot-${String(shots.length + 1).padStart(2, "0")}`;
          write({
            ...now,
            cameras: now.cameras.map((e) => e.id === cam.id ? {
              ...e,
              screenshots: [...shots, {
                id: `shot-${newId()}`,
                label,
                imageUrl: url,
                createdAt: Date.now(),
                cameraId: cam.id,
                hasPanorama: !!now.environment.panoramaUrl,
                panoramaSource: now.environment.panoramaUrl ? "canvas_connection" : "none"
              }]
            } : e)
          });
          const id = addChild(ensure(), "image", { outputs: [url], name: `${name()} ${cam.label}-${label}`, aspect: ar });
          nodes.push({ node_key: id, url, view, camera: cam.label });
        }
        if (!nodes.length) throw new DirectorError("output_failed", "All captured views failed to upload.", plan.commandIndex);
        return nodes;
      });
    },
    record: (plan) => {
      const c = read();
      const size = shortSide(ASPECT_RATIOS[plan.aspectRatio], plan.resolution === "1080p" ? 1080 : 720);
      return withEngine(ensure(), c, async (engine) => {
        const rec = await recordAnimation(engine, c, size, 30);
        const { id, url } = await videoToCanvas(ensure(), rec);
        const review = await Promise.all(rec.reviewFrames.map((b, i) => uploadFile(b, `${name()}-review-${i + 1}.jpg`)));
        return { node_key: id, url, duration_sec: rec.duration, review_frames: review };
      });
    }
  };
}
async function applyDirector({ base_revision, commands, target_node }) {
  var _a;
  const args = { base_revision, commands, target_node };
  let nodeId = typeof args.target_node === "string" ? args.target_node : "";
  if (nodeId && ((_a = nodeById(nodeId)) == null ? void 0 : _a.type) !== "director3d") throw new Error(`no director node ${JSON.stringify(nodeId)}; call get_canvas for ids`);
  const result = await directorApply(args, hostFor(nodeId, (id) => {
    nodeId = id;
  }));
  return nodeId ? { target_node: nodeId, ...result } : result;
}
export {
  applyDirector
};
//# sourceMappingURL=host-BejyuH3A.mjs.map
