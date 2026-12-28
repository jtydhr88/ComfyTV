var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
import { e8 as sampleComposition, bW as bezierPointsOf, el as shapePoints, dn as makePath, aL as NO_TARGET, bx as Vector3, c0 as cameraPose, eZ as useDirector, bE as addCamera, eb as scene, bF as addCharacter, bI as addProp, bH as addEmptyObject, dJ as onScopeDispose, fd as useReel, c9 as computed, eL as unlinkPanorama, eN as updateEntity, cF as findEntity, e5 as resolvedPosition, aY as Quaternion, e6 as rotationOf, cJ as followAnchor, ee as selectedRefs, ej as setFollow, cK as followOffsetFor, cD as facingYaw, n as DEFAULT_CAMERA_POSITION, fp as vec$2, bG as addCrowd, dY as ref, ca as connectedPanorama, fi as useTimeline, ex as t, cC as expandGroups, ay as MAIN_CAMERA_ID, dZ as removeEntities, eK as ungroup, cT as groupEntities, de as leadOf, cy as duplicateEntity, D as DEFAULT_CAMERA_LOOK_AT, eI as trackPath, bK as anchorRatio, cS as groundMoves, cO as gaitAngles, bX as blendAngles, cP as gaitSway, ep as showView, cr as defineComponent, dI as onMounted, fr as watch, f0 as useEventListener, dM as openBlock, cf as createBlock, ce as createBaseVNode, dr as mergeProps, fz as withModifiers, e0 as renderSlot, eM as unref, bk as Teleport, cg as createCommentVNode, ci as createElementBlock, R as Fragment, cm as createVNode, a7 as IconHelp, fv as withCtx, eA as toDisplayString, dF as normalizeStyle, d$ as renderList, a1 as IconClose, dA as nextTick, d0 as icon, bM as api, dd as kindNode, dD as normalizeComposition, bP as app, di as loadModelPaths, fy as withModelPaths, fq as viewUrl, bL as annotated, dp as mediaSrc, eO as uploadFile, d1 as imageDims, bY as bodyPreset, dy as newId, c3 as cloneAngles, o as DEFAULT_JOINT_ANGLES, e as BODIES, aT as PROP_ASSETS, cc as create, eG as toastError, cl as createTextVNode, dC as normalizeClass, fw as withDirectives, fo as vModelText, C as CAMERA_PRESETS, cV as h, b9 as ShaderMaterial, f as Box3, bf as Sphere, l as Color, dh as loadImage, c1 as canvasBlob, bv as VIDEO_DURATIONS, eg as sendShotToCanvas, dB as nodeById, dm as mainCamera, eQ as uploadShot, cH as fitGeneration, ct as derive, eH as toolPrompt, cM as freeNear, eo as shotSize, c as AUTO_RATIO, eq as sizeFor, cp as defaultSettings, aq as LIGHT_DEFAULTS, d7 as isLight, c2 as clearOfLights, cI as focusOn, eT as upstream, aC as MODEL_FORMATS, b5 as SPLAT_FORMATS, ff as useSplat, _ as IconChevron, Z as IconCheck, da as isRef, $ as IconChevronRight, ak as IconUpload, T as GEOMETRY_ASSETS, a3 as IconCube, ao as LIBRARY_ASSETS, ap as LIGHT_ASSETS, b as ASPECTS, f8 as useIntervalFn, dj as loadNamed, a8 as IconHistory, ag as IconSpark, eP as uploadPanorama, ec as sceneRevision, eS as upsertKey, ev as summarizeScene, aG as Matrix4, M as Euler, fj as useTimeoutFn, du as newCameraTrack, az as MAIN_CAMERA_TRACK_ID, aA as MAX_DURATION, as as Line3, f6 as useId, e4 as resolveDynamicComponent, a0 as IconCircle, aD as MathUtils, a as ANCHOR_MODES, ei as setAnchorMode, e7 as sameTime, en as shotFov, a9 as IconImage$1, al as IconVideo, ai as IconTrash, af as IconShot, aR as POSE_IDS, aS as POSE_SECTIONS, aQ as POSES, ck as createSlots, p as DEFAULT_LIGHTING, co as curveOf, cA as ease, b4 as SPEED_PRESETS, cB as entityOf, d_ as render, a4 as IconEye, a5 as IconEyeOff, a2 as IconCopy, aj as IconUngroup, ae as IconSearch, dx as newComposition, ed as seatPlace, fc as useRafFn, cu as disposeObject, aI as Mesh, bg as SphereGeometry, aJ as MeshBasicMaterial, dT as polyline, W as HELPER_LAYER, at as LineBasicMaterial, ar as Line, h as BufferGeometry, V as Group, aB as MAX_PENCIL_POINTS, b2 as Raycaster, ek as shallowRef, df as lineSpot, er as splitAt, ds as moveHandle, aV as Plane, ft as watchEffect, fe as useResizeObserver, dK as onUnmounted, dH as onBeforeUnmount, cv as dockHeight, ac as IconPlus, fm as useWindowSize, c8 as comfyToolLabel, ef as send, ah as IconStop, X as IconArrowUp, cb as coverShot, bS as attempt, ea as saveCover, a6 as IconGrid, ad as IconRotate, x as DirectorEngine, bR as assets, dS as pickSelection, ew as switchView, ab as IconPanel, aa as IconLayers, Y as IconAspect, e9 as saveComposition } from "./main-49lF0itV.mjs";
import { j as groupCenter, k as isClosed, w as replaceTrack, L as withTimeline, H as tracksOf, h as ensureTrack, F as trackFor, x as retime, r as pathKeys, s as placeAt, t as positionTimes, m as keyable, l as keyTimes, y as setKey, e as deleteKey, f as deleteKeysAt, P as Playback, u as recordAnimation, B as shortSide, b as addChild, o as moveAnchor, C as CAMERA_MOVES, c as applyCameraMove, z as setSpeedCurve, n as lookThroughTimeline, A as ASPECT_RATIOS, E as EXPORT_SIDES, G as trackKind, q as newTrack, p as moveKey, g as deleteProperty, v as removeTrack, i as exportSize, J as videoToCanvas, a as ExportError, I as useLookThrough, D as shownView, K as watchPreview } from "./cameraMoves-KjznNMrV.mjs";
import { usePlugin, isTrusted, syncPlugin, setTrusted, closePlugin } from "./plugin-DL1I58aU.mjs";
import "../../../scripts/app.js";
const STEPS = 32;
function trailKeys(ref2) {
  const all = ref2.kind === "character" ? ref2.track.transformKeyframes : ref2.track.keyframes;
  return all.filter((k) => k.position).map((k) => ({ time: k.time, position: k.position })).sort((a, b) => a.time - b.time);
}
function shownAt(c, ref2, time) {
  var _a;
  const s = sampleComposition(c, time);
  const id = ref2.track.targetId;
  return ref2.kind === "group" ? groupCenter(s, id) : ((_a = [...s.characters, ...s.props, ...s.cameras].find((e) => e.id === id)) == null ? void 0 : _a.position) ?? null;
}
function keyTrail(c, ref2) {
  var _a;
  if (ref2.track.motionPathId || ((_a = c.cameras.find((e) => e.id === ref2.track.targetId)) == null ? void 0 : _a.followTargetId)) return null;
  const keys = trailKeys(ref2);
  if (keys.length < 2) return null;
  const [a, b] = [keys[0].time, keys[keys.length - 1].time];
  const times = [...Array.from({ length: STEPS + 1 }, (_, i) => a + (b - a) * i / STEPS), ...keys.map((k) => k.time)].sort((x, y) => x - y);
  const aims = ref2.kind === "camera" ? ref2.track.keyframes.flatMap((k) => k.position && k.lookAt ? [[k.position, k.lookAt]] : []) : [];
  return { line: times.map((t2) => shownAt(c, ref2, t2)).filter((p) => !!p), keys, aims };
}
const yawForward = (deg) => ({ x: Math.sin(deg * Math.PI / 180), y: 0, z: Math.cos(deg * Math.PI / 180) });
function drawStart(c, targetId, time) {
  const s = sampleComposition(c, time);
  const cam = s.cameras.find((e2) => e2.id === targetId);
  if (cam) return { position: { ...cam.position, y: 0 }, forward: { x: cam.lookAt.x - cam.position.x, y: 0, z: cam.lookAt.z - cam.position.z } };
  const e = s.characters.find((x) => x.id === targetId) ?? s.props.find((x) => x.id === targetId);
  if (e) return { position: { ...e.position, y: 0 }, forward: yawForward(e.rotation.y) };
  const g = groupCenter(s, targetId);
  return g && { position: { ...g, y: 0 }, forward: { x: 0, y: 0, z: 1 } };
}
function leadOut(points, forward) {
  const [a, b] = points;
  const len = Math.hypot(forward.x, forward.z);
  if (!b || len < 1e-4) return points;
  const d = Math.hypot(b.anchor.x - a.anchor.x, b.anchor.y - a.anchor.y, b.anchor.z - a.anchor.z);
  if (d < 1e-4) return points;
  const k = Math.min(d / 3, 1.5) / len;
  const out = { x: a.anchor.x + forward.x * k, y: a.anchor.y, z: a.anchor.z + forward.z * k };
  return [{ ...a, out, handleMode: (a.handleMode ?? "vertex") === "vertex" ? "asymmetric" : a.handleMode }, ...points.slice(1)];
}
const third = (a, b) => ({ x: a.x + (b.x - a.x) / 3, y: a.y + (b.y - a.y) / 3, z: a.z + (b.z - a.z) / 3 });
function extendAt(points, index, at) {
  if (points.length < 2 || isClosed(points) || index !== 0 && index !== points.length - 1) return null;
  const end = points[index];
  const curved = (end.handleMode ?? "vertex") !== "vertex";
  const added = { anchor: at, [index === 0 ? "out" : "in"]: curved ? third(at, end.anchor) : void 0, handleMode: curved ? "asymmetric" : "vertex" };
  const rest = points.map((p) => ({ ...p, timeRatio: void 0 }));
  return index === 0 ? { points: [added, ...rest], index: 0 } : { points: [...rest, added], index: rest.length };
}
const MAX_STROKE_POINTS = 120;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function offLine(p, a, b) {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const len = dx * dx + dz * dz;
  if (len <= 1e-8) return flat(p, a);
  const k = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len));
  return Math.hypot(p.x - a.x - dx * k, p.z - a.z - dz * k);
}
function simplify$1(points, epsilon) {
  if (points.length <= 2) return points;
  let [far, at] = [0, 0];
  for (let i = 1; i < points.length - 1; i++) {
    const d = offLine(points[i], points[0], points[points.length - 1]);
    if (d > far) [far, at] = [d, i];
  }
  return far <= epsilon ? [points[0], points[points.length - 1]] : [...simplify$1(points.slice(0, at + 1), epsilon).slice(0, -1), ...simplify$1(points.slice(at), epsilon)];
}
function autoHandles(points) {
  return points.map(({ anchor, in: hin, out, handleMode }, i) => {
    var _a, _b;
    const [prev, next] = [((_a = points[i - 1]) == null ? void 0 : _a.anchor) ?? anchor, ((_b = points[i + 1]) == null ? void 0 : _b.anchor) ?? anchor];
    const h2 = { x: (next.x - prev.x) / 6, y: (next.y - prev.y) / 6, z: (next.z - prev.z) / 6 };
    return {
      anchor,
      in: hin ?? (i > 0 ? { x: anchor.x - h2.x, y: anchor.y - h2.y, z: anchor.z - h2.z } : void 0),
      out: out ?? (i < points.length - 1 ? { x: anchor.x + h2.x, y: anchor.y + h2.y, z: anchor.z + h2.z } : void 0),
      handleMode: handleMode ?? "asymmetric"
    };
  });
}
function smoothStroke(raw) {
  const kept = simplify$1(raw.filter((p, i) => i === 0 || flat(p, raw[i - 1]) >= 0.03), 0.12);
  const pts = kept.length <= MAX_STROKE_POINTS ? kept : Array.from({ length: MAX_STROKE_POINTS }, (_, i) => kept[Math.round(i / (MAX_STROKE_POINTS - 1) * (kept.length - 1))]);
  return autoHandles(pts.map((anchor) => ({ anchor })));
}
function dropRepeats(points) {
  return points.filter((p, i) => i === 0 || Math.hypot(p.anchor.x - points[i - 1].anchor.x, p.anchor.z - points[i - 1].anchor.z) >= 0.03);
}
const atHeight = (p, y) => ({ ...p, anchor: { ...p.anchor, y }, in: p.in && { ...p.in, y }, out: p.out && { ...p.out, y } });
const keysOf = (ref2) => ref2.kind === "character" ? ref2.track.transformKeyframes : ref2.track.keyframes;
function baseY(c, ref2) {
  var _a, _b;
  if (ref2.kind === "camera") return 0;
  const id = ref2.track.targetId;
  return ((_a = c.characters.find((e) => e.id === id) ?? c.props.find((e) => e.id === id)) == null ? void 0 : _a.position.y) ?? ((_b = groupCenter(c, id)) == null ? void 0 : _b.y) ?? 0;
}
function bindKeys(c, ref2, path) {
  var _a;
  const keys = pathKeys(keysOf(ref2), path, baseY(c, ref2));
  const segments = (_a = ref2.track.speedCurveSegments) == null ? void 0 : _a.filter((s) => s.propertyKey !== "position");
  const track = { ...ref2.track, speedCurveSegments: (segments == null ? void 0 : segments.length) ? segments : void 0, [ref2.kind === "character" ? "transformKeyframes" : "keyframes"]: keys };
  return replaceTrack(c, ref2.kind, track);
}
function attachPath(c, targetId, shape, points, cameraName, name, time = 0) {
  const made = ensureTrack(c, targetId, cameraName);
  if (!made) return c;
  const [base, ref2] = made;
  const cam = c.cameras.find((e) => e.id === targetId);
  const start = shape && drawStart(c, targetId, time);
  const origin = start ? { ...start.position, y: (cam == null ? void 0 : cam.position.y) ?? 0 } : { x: 0, y: 0, z: 0 };
  const pts = shape ? shapePoints(shape, origin, origin, start == null ? void 0 : start.forward) : cam ? points.map((p) => atHeight(p, cam.position.y)) : points;
  const path = { ...makePath(pts, 0, c.animation.duration, name), orientToPath: !cam };
  const tl = base.animation;
  const next = withTimeline(base, { motionPaths: [...tl.motionPaths.filter((p) => p.id !== ref2.track.motionPathId), path] });
  const track = { ...ref2.track, motionPathId: path.id, motionPathStart: void 0, motionPathEnd: void 0, motionPathOffset: void 0, motionPath: void 0 };
  return bindKeys(pts[0] ? toStart(next, targetId, pts[0].anchor) : next, { kind: ref2.kind, track }, path);
}
function toStart(c, id, at) {
  const move = (list) => list.map((e) => e.id === id ? { ...e, position: { ...e.position, x: at.x, z: at.z } } : e);
  return { ...c, characters: move(c.characters), props: move(c.props), cameras: move(c.cameras) };
}
function patchPath(c, path) {
  const next = { ...path, points: bezierPointsOf(path).map((b) => b.anchor) };
  const out = withTimeline(c, { motionPaths: c.animation.motionPaths.map((p) => p.id === path.id ? next : p) });
  return tracksOf(out.animation).filter((r) => r.track.motionPathId === path.id).reduce((acc, ref2) => bindKeys(acc, ref2, next), out);
}
function detachPath(c, ref2) {
  var _a;
  const id = ref2.track.motionPathId;
  const strip = (keys) => keys.map((k) => ({ ...k, position: void 0 })).filter((k) => Object.entries(k).some(([f, v]) => f !== "time" && v !== void 0));
  const segments = (_a = ref2.track.speedCurveSegments) == null ? void 0 : _a.filter((s) => s.propertyKey !== "position");
  const track = {
    ...ref2.track,
    motionPathId: void 0,
    motionPath: void 0,
    speedCurveSegments: (segments == null ? void 0 : segments.length) ? segments : void 0,
    [ref2.kind === "character" ? "transformKeyframes" : "keyframes"]: strip(keysOf(ref2))
  };
  return replaceTrack(withTimeline(c, { motionPaths: c.animation.motionPaths.filter((p) => p.id !== id) }), ref2.kind, track);
}
function pathFromKeys(c, targetId, name) {
  const ref2 = trackFor(c.animation, targetId);
  const keys = ref2 ? trailKeys(ref2) : [];
  if (!ref2 || keys.length < 2) return c;
  const y = baseY(c, ref2);
  const points = keys.map((k) => ({ anchor: { ...k.position, y: Math.round((k.position.y - y) * 1e3) / 1e3 }, handleMode: "vertex" }));
  const path = retime({ ...makePath(points, keys[0].time, keys[keys.length - 1].time, name), orientToPath: false }, keys.map((k) => k.time));
  return bindKeys(withTimeline(c, { motionPaths: [...c.animation.motionPaths, path] }), { kind: ref2.kind, track: { ...ref2.track, motionPathId: path.id } }, path);
}
function movePathAt(c, targetId, time, position) {
  const ref2 = trackFor(c.animation, targetId);
  const path = (ref2 == null ? void 0 : ref2.track.motionPathId) && c.animation.motionPaths.find((p) => p.id === ref2.track.motionPathId);
  if (!ref2 || !path) return null;
  return patchPath(c, placeAt(retime(path, positionTimes(keysOf(ref2))), time, position, baseY(c, ref2)));
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const mean = (ps) => ({ x: ps.reduce((s, p) => s + p.x, 0) / ps.length, y: ps.reduce((s, p) => s + p.y, 0) / ps.length, z: ps.reduce((s, p) => s + p.z, 0) / ps.length });
function keyEdit(before, after, time, auto, cameraName, groups = []) {
  const shown2 = sampleComposition(before, time);
  const keyed2 = (id, prop) => {
    const ref2 = trackFor(before.animation, id);
    return keyable(before, id) && (auto || !!ref2 && keyTimes(ref2, prop).length > 0);
  };
  let out = after;
  const place = (list, id, patch) => {
    out = { ...out, [list]: out[list].map((e) => e.id === id ? { ...e, ...patch } : e) };
  };
  const key = (id, values) => {
    const { position, ...rest } = values;
    const onPath = position ? movePathAt(out, id, time, position) : null;
    if (onPath) out = onPath;
    if (!onPath || Object.keys(rest).length) out = setKey(out, id, [], time, cameraName, onPath ? rest : values);
  };
  const write = (list, id, restore, values) => {
    if (!Object.keys(values).length) return;
    place(list, id, restore);
    key(id, values);
  };
  const inGroup = /* @__PURE__ */ new Set();
  for (const group of after.characterGroups.filter((g) => groups.includes(g.id) && keyed2(g.id, "position"))) {
    const members = group.members.flatMap((m) => {
      const list = m.kind === "character" ? "characters" : m.kind === "prop" ? "props" : "emptyObjects";
      const pick = (c) => c[list].find((e) => e.id === m.id);
      const [old, now, seen] = [pick(before), pick(after), pick(shown2)];
      if (!old || !now || !seen) return [];
      const moved = !same(old.position, now.position);
      return [{ id: m.id, list, old: old.position, now: moved ? now.position : seen.position, moved }];
    });
    if (!members.some((m) => m.moved)) continue;
    const [center, base] = [mean(members.map((m) => m.now)), mean(members.map((m) => m.old))];
    for (const m of members.filter((x) => x.moved)) {
      inGroup.add(m.id);
      place(m.list, m.id, { position: { x: m.now.x - center.x + base.x, y: m.now.y - center.y + base.y, z: m.now.z - center.z + base.z } });
    }
    key(group.id, { position: center });
  }
  for (const list of ["characters", "props"]) {
    for (const e of after[list]) {
      const old = before[list].find((x) => x.id === e.id);
      if (!old) continue;
      const restore = {};
      const values = {};
      for (const p of ["position", "rotation", "scale"]) {
        if ((p !== "position" || !inGroup.has(e.id)) && !same(old[p], e[p]) && keyed2(e.id, p)) [restore[p], values[p]] = [old[p], e[p]];
      }
      if (old.uniformScale !== e.uniformScale && keyed2(e.id, "scale")) {
        const s = values.scale ?? shown2[list].find((x) => x.id === e.id).scale;
        const k = e.uniformScale / old.uniformScale;
        [restore.uniformScale, values.scale] = [old.uniformScale, { x: s.x * k, y: s.y * k, z: s.z * k }];
      }
      if ("jointAngles" in e && "jointAngles" in old && !same(old.jointAngles, e.jointAngles) && keyed2(e.id, "pose")) [restore.jointAngles, values.jointAngles] = [old.jointAngles, e.jointAngles];
      write(list, e.id, restore, values);
    }
  }
  for (const cam of after.cameras) {
    const old = before.cameras.find((x) => x.id === cam.id);
    const seen = shown2.cameras.find((x) => x.id === cam.id);
    if (!old || !seen) continue;
    const restore = {};
    const values = {};
    for (const p of ["position", "lookAt", "fov"]) {
      if (!same(old[p], cam[p]) && keyed2(cam.id, p)) [restore[p], values[p]] = [old[p], cam[p]];
    }
    if (cam.followTargetId && !same(old.followOffset, cam.followOffset) && keyed2(cam.id, "position")) [restore.followOffset, values.position] = [old.followOffset, cam.followOffset];
    const turned = !same(old.cameraQuaternion, cam.cameraQuaternion) || !same(old.cameraRotation, cam.cameraRotation);
    if (turned && cam.lookAtTarget === NO_TARGET && keyed2(cam.id, "lookAt")) {
      const at = values.position ?? seen.position;
      const distance = Math.hypot(seen.lookAt.x - seen.position.x, seen.lookAt.y - seen.position.y, seen.lookAt.z - seen.position.z) || 5;
      const dir = new Vector3(0, 0, -1).applyQuaternion(cameraPose(after, { ...cam, position: at }).quaternion).multiplyScalar(distance);
      Object.assign(restore, { cameraQuaternion: old.cameraQuaternion, cameraRotation: old.cameraRotation, lookAtTarget: "" });
      values.lookAt = { x: at.x + dir.x, y: at.y + dir.y, z: at.z + dir.z };
    }
    write("cameras", cam.id, restore, values);
  }
  return out;
}
const r3$4 = (n) => Math.round(n * 1e3) / 1e3;
const commit = (next, transient = false) => useDirector.getState().commit(next, transient);
function keyed(before, after) {
  const { open, time, autoKey } = useTimeline.getState();
  return open ? keyEdit(before, after, time, autoKey, t("d3t.mainCamera"), useDirector.getState().selected) : after;
}
const shown = () => {
  const { open, time } = useTimeline.getState();
  return open ? sampleComposition(scene(), time) : scene();
};
function patchEntity(ref2, patch, transient = false) {
  commit(keyed(scene(), updateEntity(scene(), ref2, patch)), transient);
}
function patchSelected(kind, patch, transient = false) {
  let c = scene();
  const seen = shown();
  for (const ref2 of selectedRefs().filter((r) => r.kind === kind)) {
    const list = { character: seen.characters, prop: seen.props, camera: seen.cameras, emptyObject: seen.emptyObjects, group: seen.characterGroups }[kind];
    const e = list.find((x) => x.id === ref2.id);
    if (e) c = updateEntity(c, ref2, patch(e));
  }
  commit(keyed(scene(), c), transient);
}
function spotAt() {
  var _a;
  const at = ((_a = useDirector.getState().engine) == null ? void 0 : _a.pointer.centerPoint()) ?? vec$2();
  return { x: at.x, y: 0, z: at.z };
}
function grounded(p) {
  var _a;
  const { engine, composition } = useDirector.getState();
  const y = ((_a = composition == null ? void 0 : composition.environment.space) == null ? void 0 : _a.groundSnap) ? engine == null ? void 0 : engine.groundAt(p.x, p.z) : null;
  return typeof y === "number" ? { ...p, y: r3$4(y) } : p;
}
const facingView = (at) => {
  var _a;
  return facingYaw(at, ((_a = useDirector.getState().engine) == null ? void 0 : _a.viewCamera().position) ?? DEFAULT_CAMERA_POSITION);
};
const selectAfter = ([c, id]) => {
  commit(c);
  useDirector.getState().select([id]);
};
function addCharacterHere(body, patch) {
  const at = grounded(vec$2());
  selectAfter(addCharacter(scene(), body, at, facingView(at), patch));
}
function addCrowdHere(rows, cols, spacing) {
  selectAfter(addCrowd(scene(), rows, cols, spacing, facingView, grounded));
}
function addPropHere(assetId, patch) {
  selectAfter(addProp(scene(), assetId, (patch == null ? void 0 : patch.position) ?? grounded(vec$2()), patch));
}
function addEmptyHere() {
  selectAfter(addEmptyObject(scene(), { ...DEFAULT_CAMERA_LOOK_AT }));
  useDirector.getState().setMode("translate");
}
function addCameraFrom(patch) {
  const [c, id] = addCamera(scene(), patch);
  selectAfter([c, id]);
  useDirector.setState({ activeCamera: id });
}
function cameraFromView() {
  const engine = useDirector.getState().engine;
  return { ...engine.viewCamera(), fov: Math.round(engine.editorCamera.fov * 10) / 10 };
}
function viewToCamera(id) {
  const { position, lookAt, fov } = cameraFromView();
  patchEntity({ kind: "camera", id }, { position, lookAt, fov, lookAtTarget: "", cameraQuaternion: void 0, followTargetId: void 0 });
  useDirector.getState().notify(t("d3.viewApplied"));
}
function applyTransform(changes, transient) {
  let c = scene();
  const seen = shown();
  for (const ch of changes) {
    const ref2 = findEntity(c, ch.id);
    if (!ref2) continue;
    if (ref2.kind === "character" || ref2.kind === "prop") {
      const e = (ref2.kind === "character" ? c.characters : c.props).find((x) => x.id === ch.id);
      if (ref2.kind === "character" && ch.uniform && ch.scale) {
        const a = ["x", "y", "z"].find((k) => e.scale[k]) ?? "x";
        c = updateEntity(c, ref2, { uniformScale: Math.round(Math.min(10, Math.max(0.1, ch.scale[a] / (e.scale[a] || 1))) * 1e3) / 1e3 });
        continue;
      }
      const scale = ch.scale && { x: ch.scale.x / e.uniformScale, y: ch.scale.y / e.uniformScale, z: ch.scale.z / e.uniformScale };
      c = updateEntity(c, ref2, { position: ch.position ?? e.position, rotation: ch.rotation ?? e.rotation, scale: scale ?? e.scale });
    } else if (ref2.kind === "emptyObject") {
      c = updateEntity(c, ref2, { position: ch.position });
    } else if (ref2.kind === "camera") {
      const cam = c.cameras.find((x) => x.id === ch.id);
      const at = seen.cameras.find((x) => x.id === ch.id);
      const position = ch.position ?? resolvedPosition(seen, at);
      const turn = ch.quaternion ? new Quaternion(...ch.quaternion) : cameraPose(seen, at).quaternion;
      const ahead = new Vector3(0, 0, -10).applyQuaternion(turn);
      const lookAt = { x: r3$4(position.x + ahead.x), y: r3$4(position.y + ahead.y), z: r3$4(position.z + ahead.z) };
      const aimed = { cameraRotation: rotationOf(turn), lookAt, lookAtTarget: "", cameraQuaternion: void 0 };
      const anchor = cam.followTargetId && followAnchor(seen, cam.followTargetId);
      if (anchor) {
        const followOffset = ch.position && { x: ch.position.x - anchor.x, y: ch.position.y - anchor.y, z: ch.position.z - anchor.z };
        c = updateEntity(c, ref2, { ...followOffset && { followOffset }, ...aimed });
        continue;
      }
      c = updateEntity(c, ref2, { position, ...aimed });
    }
  }
  commit(keyed(scene(), c), transient);
}
function followWith(id, targetId) {
  commit(keyed(scene(), setFollow(scene(), id, targetId, shown())));
}
function setFollowMode(id, followViewMode) {
  const c = scene();
  const cam = c.cameras.find((e) => e.id === id);
  const anchor = cam.followTargetId && followAnchor(c, cam.followTargetId);
  const followOffset = anchor ? followOffsetFor(cam, followViewMode, anchor, c.characters.some((e) => e.id === cam.followTargetId)) : cam.followOffset;
  patchEntity({ kind: "camera", id }, { followViewMode, followOffset });
}
const panoramaOf = (c, nodeId) => {
  var _a;
  return c.environment.panoramaUrl || ((_a = connectedPanorama(nodeId)) == null ? void 0 : _a.url) || "";
};
function usePanorama(composition, nodeId) {
  const graphChanges = ref(0);
  onScopeDispose(useReel.subscribe(() => {
    graphChanges.value++;
  }));
  return computed(() => {
    void graphChanges.value;
    const c = composition();
    const id = nodeId();
    return c && id ? panoramaOf(c, id) : "";
  });
}
function removePanorama(nodeId) {
  unlinkPanorama(nodeId);
  const c = scene();
  if (c.environment.panoramaUrl) commit({ ...c, environment: { ...c.environment, panoramaUrl: "" } });
}
function deleteSelection(chosen = useDirector.getState().selected) {
  const { selected, select } = useDirector.getState();
  const ids = chosen.filter((id) => id !== MAIN_CAMERA_ID);
  if (!ids.length) return;
  const c = removeEntities(scene(), ids);
  commit(c);
  select(selected.filter((id) => findEntity(c, id)));
}
function groupSelection(refs = selectedRefs()) {
  const done = groupEntities(scene(), refs);
  if (done) selectAfter(done);
}
function ungroupSelection(groups) {
  const ids = groups ?? selectedRefs().filter((r) => r.kind === "group").map((r) => r.id);
  if (!ids.length) return;
  const members = expandGroups(scene(), ids);
  commit(ungroup(scene(), ids));
  useDirector.getState().select(members);
}
function duplicateAll(ids, at) {
  let c = scene();
  let last2 = "";
  for (const id of ids) {
    const ref2 = findEntity(c, id);
    const done = ref2 && duplicateEntity(c, ref2, at);
    if (done) [c, last2] = done;
  }
  if (!last2) return false;
  commit(c);
  useDirector.getState().select([last2]);
  return true;
}
const duplicateSelection = (ids = useDirector.getState().selected) => duplicateAll(expandGroups(scene(), ids));
let clipboard = null;
function copySelection() {
  const c = scene();
  const ids = expandGroups(c, useDirector.getState().selected);
  const lead = findEntity(c, leadOf(ids) ?? "");
  const people = ids.filter((id) => c.characters.some((e) => e.id === id));
  const kind = (lead == null ? void 0 : lead.kind) === "character" ? "character" : (lead == null ? void 0 : lead.kind) === "camera" || (lead == null ? void 0 : lead.kind) === "prop" ? lead.kind : null;
  if (!kind) return;
  clipboard = { kind, ids: kind === "character" ? people : [lead.id] };
  const n = clipboard.ids.length;
  useDirector.getState().notify(kind === "character" && n > 1 ? t("d3.copiedCharacters", n) : t(`d3.copied.${kind}`));
}
function paste(at) {
  if (!clipboard || !duplicateAll(clipboard.ids, at ?? void 0)) return;
  const { kind, ids } = clipboard;
  useDirector.getState().notify(kind === "character" && ids.length > 1 ? t("d3.pastedCharacters", ids.length) : t(`d3.pasted.${kind}`));
}
const LINE_COLOR = { character: "#65c8ff", prop: "#ffc857", camera: "#d98cff", group: "#d98cff" };
const ANCHOR_COLOR = { character: "#3b82f6", prop: "#f59e0b", camera: "#d946ef", group: "#d946ef" };
const KEY_COLOR = { character: "#91dcff", prop: "#ffd98f", camera: "#ecb6ff", group: "#ecb6ff" };
const editing = (picked, pathId) => ((picked == null ? void 0 : picked.kind) === "point" || (picked == null ? void 0 : picked.kind) === "path" && picked.editing) && picked.pathId === pathId;
function yawLocked(c, id) {
  const ref2 = trackFor(c.animation, id);
  const path = ref2 && (ref2.kind === "character" || ref2.kind === "prop") ? trackPath(ref2.track, c.animation.motionPaths) : void 0;
  return !!(path == null ? void 0 : path.enabled) && path.orientToPath;
}
function shownTracks(c, selected, picked) {
  var _a;
  const refs = tracksOf(c.animation);
  const pickedTrack = (picked == null ? void 0 : picked.kind) === "key" ? picked.trackId : picked && ((_a = refs.find((r) => r.track.motionPathId === picked.pathId)) == null ? void 0 : _a.track.id);
  const mine = refs.filter((r) => selected.includes(r.track.targetId));
  return refs.filter((r) => r.track.id === pickedTrack || (mine.length ? mine.includes(r) : r.track.id === c.animation.activeCameraTrackId));
}
function removePicked(c, picked) {
  const tracks = tracksOf(c.animation);
  if (picked.kind === "key") {
    const ref22 = tracks.find((r) => r.track.id === picked.trackId);
    if (!ref22) return c;
    return picked.prop ? deleteKey(c, ref22, picked.prop, picked.time) : deleteKeysAt(c, ref22, picked.time);
  }
  const ref2 = tracks.find((r) => r.track.motionPathId === picked.pathId);
  const path = c.animation.motionPaths.find((p) => p.id === picked.pathId);
  if (!ref2 || !path) return c;
  const points = bezierPointsOf(path);
  if (picked.kind === "path" || points.length <= 2) return detachPath(c, ref2);
  return patchPath(c, { ...path, bezierPoints: points.filter((_, i) => i !== picked.index) });
}
function pickPath(pathId, index) {
  const c = scene();
  const ref2 = tracksOf(c.animation).find((r) => r.track.motionPathId === pathId);
  const path = ref2 && trackPath(ref2.track, c.animation.motionPaths);
  if (!ref2 || !path) return;
  useDirector.getState().select([ref2.track.targetId]);
  useDirector.setState({ tab: "motion" });
  if (index === void 0) return useTimeline.getState().set({ picked: { kind: "path", pathId, editing: true } });
  const time = path.start + (path.end - path.start) * anchorRatio(bezierPointsOf(path), index);
  useTimeline.getState().set({ picked: { kind: "point", pathId, index }, time: Math.round(time * 100) / 100, playing: false });
}
function pickPathOf(targetId) {
  var _a;
  const id = (_a = trackFor(scene().animation, targetId)) == null ? void 0 : _a.track.motionPathId;
  if (id) pickPath(id);
}
function escapePicked() {
  const { picked, curve, set } = useTimeline.getState();
  if (curve) {
    set({ curve: null });
    return true;
  }
  if (!picked) return false;
  set({ picked: picked.kind !== "key" && editing(picked, picked.pathId) ? { kind: "path", pathId: picked.pathId, editing: false } : null });
  return true;
}
function deletePicked() {
  const { picked, set } = useTimeline.getState();
  if (!picked) return false;
  useDirector.getState().commit(removePicked(scene(), picked));
  set({ picked: null });
  return true;
}
const KEYS = { arrowup: "forward", arrowdown: "backward", arrowleft: "left", arrowright: "right" };
const CODES = { Numpad8: "forward", Numpad2: "backward", Numpad4: "left", Numpad6: "right" };
const MAX_STEP$1 = 0.05;
const BLEND_MS = 180;
const r3$3 = (n) => Math.round(n * 1e3) / 1e3;
const walkDir = (e) => e.ctrlKey || e.metaKey ? null : KEYS[e.key.toLowerCase()] ?? CODES[e.code] ?? null;
function heading(dirs, eye, target) {
  const len = Math.hypot(target.x - eye.x, target.z - eye.z);
  const f = len > 1e-4 ? { x: (target.x - eye.x) / len, z: (target.z - eye.z) / len } : { x: 0, z: 1 };
  let x = 0;
  let z = 0;
  for (const d of dirs) {
    const [sx, sz] = d === "forward" ? [f.x, f.z] : d === "backward" ? [-f.x, -f.z] : d === "right" ? [-f.z, f.x] : [f.z, -f.x];
    x += sx;
    z += sz;
  }
  const n = Math.hypot(x, z);
  return n > 1e-4 ? { x: x / n, z: z / n } : null;
}
function walkStep(c, ids, dir, pace2, dt) {
  const speed = pace2 * Math.max(0.1, c.environment.sceneScale / 3) * Math.min(dt, MAX_STEP$1);
  const yaw = r3$3(Math.atan2(dir.x, dir.z) * 180 / Math.PI);
  return c.characters.filter((e) => ids.includes(e.id) && !e.locked).map((e) => {
    const step = speed * Math.max(0.1, Math.abs(e.uniformScale) * Math.abs(e.scale.y));
    return { id: e.id, position: { x: r3$3(e.position.x + dir.x * step), y: e.position.y, z: r3$3(e.position.z + dir.z * step) }, rotation: { ...e.rotation, y: yaw } };
  });
}
const held = /* @__PURE__ */ new Set();
let pace = 3.8;
let last = [];
let hook = null;
let started = 0;
function frame(dt) {
  const { engine, selected } = useDirector.getState();
  const view = engine == null ? void 0 : engine.viewCamera();
  const dir = view && heading(held, view.position, view.lookAt);
  if (!engine || !dir || engine.gizmo.dragging) return;
  const c = shown();
  const from = (id) => {
    var _a;
    return (_a = c.characters.find((e) => e.id === id)) == null ? void 0 : _a.position;
  };
  last = groundMoves(c, walkStep(c, expandGroups(c, selected), dir, pace, dt), (x, z, y) => engine.groundAt(x, z, y), from);
  if (!last.length) return;
  applyTransform(last, true);
  const now = performance.now();
  const gait = gaitAngles(now / 1e3);
  const k = Math.min(1, (now - started) / BLEND_MS);
  for (const e of shown().characters) if (last.some((m) => m.id === e.id)) engine.setPose(e.id, blendAngles(e.jointAngles, gait, k), gaitSway(now / 1e3));
}
function walkDown(dir, e) {
  held.add(dir);
  pace = e.shiftKey ? 6.4 : e.altKey ? 1.3 : 3.8;
  const engine = useDirector.getState().engine;
  if (!engine || hook) return;
  started = performance.now();
  hook = frame;
  engine.frameHooks.add(hook);
}
function walkUp(dir) {
  if (dir) held.delete(dir);
  else held.clear();
  if (held.size || !hook) return;
  const engine = useDirector.getState().engine;
  engine == null ? void 0 : engine.frameHooks.delete(hook);
  hook = null;
  if (last.length) applyTransform(last, false);
  for (const e of shown().characters) if (last.some((m) => m.id === e.id)) engine == null ? void 0 : engine.setPose(e.id, e.jointAngles);
  last = [];
}
const pointer = { x: 0, y: 0, inside: false };
const PLAIN_INPUTS = ["range", "color", "checkbox", "radio", "button", "file"];
const typing = (el) => {
  const e = el;
  return e.tagName === "INPUT" && !PLAIN_INPUTS.includes(e.type) || e.tagName === "TEXTAREA" || e.isContentEditable;
};
function togglePlay() {
  const s = useTimeline.getState();
  s.set({ playing: !s.playing });
}
function onKey(e) {
  var _a;
  e.stopPropagation();
  const s = useDirector.getState();
  const engine = s.engine;
  const key = e.key.toLowerCase();
  if (typing(e.target)) {
    if (document.activeElement === document.body) e.currentTarget.focus();
    return;
  }
  if (!engine) return;
  const mod = e.ctrlKey || e.metaKey;
  const handled = () => e.preventDefault();
  const walk = walkDir(e);
  if (walk) {
    handled();
    return walkDown(walk, e);
  }
  if (mod && key === "z") {
    handled();
    return e.shiftKey ? s.redo() : s.undo();
  }
  if (mod && key === "g") {
    handled();
    return e.shiftKey ? ungroupSelection() : groupSelection();
  }
  if (mod && e.shiftKey && key === "d") {
    handled();
    return ungroupSelection();
  }
  if (mod && key === "c") return copySelection();
  if (mod && key === "v") {
    handled();
    return paste(pointer.inside ? engine.pointer.groundPoint(pointer.x, pointer.y) : null);
  }
  if (mod || e.altKey) return;
  if (e.code === "Space") {
    handled();
    return e.repeat ? void 0 : togglePlay();
  }
  if (key === "delete" || key === "backspace") {
    handled();
    return deletePicked() || deleteSelection();
  }
  if (key === "escape") return escapePicked() || s.select([]);
  if (key === "v") return s.setMode("translate");
  if (key === "r") return s.setMode("rotate");
  if (key === "f") return s.setMode("scale");
  if (key === "x") return useDirector.setState({ snap: !s.snap });
  if (key === "c") {
    const cam = s.view === "director" && ((_a = s.composition) == null ? void 0 : _a.cameras.find((c) => s.selected.includes(c.id)));
    return cam ? viewToCamera(cam.id) : void 0;
  }
  if (key === "t") return showView(engine, "top");
  if (key === "y") return showView(engine, "front");
  if (key === "h") {
    useDirector.setState({ view: "director" });
    return showView(engine, "default");
  }
  if ("wasdqe".includes(key) && key.length === 1) {
    engine.fast = e.shiftKey;
    engine.keys.add(key);
  }
}
function onKeyUp(e) {
  if (e.code === "Space" && !typing(e.target)) e.preventDefault();
  walkUp(walkDir({ key: e.key, code: e.code, ctrlKey: false, metaKey: false }));
  const engine = useDirector.getState().engine;
  engine == null ? void 0 : engine.keys.delete(e.key.toLowerCase());
  if (engine) engine.fast = e.shiftKey;
}
const GAP$1 = 8;
const MARGIN = 12;
const BASE_LAYER = 1e3;
function layerAbove(el) {
  let top = 0;
  for (let e = el; e; e = e.parentElement) top = Math.max(top, Number(getComputedStyle(e).zIndex) || 0);
  return top >= BASE_LAYER ? top + 1 : void 0;
}
function pointPlace(x, y, width, height, vw, vh) {
  const top = y + height > vh - MARGIN ? y - height : y;
  return { left: Math.max(MARGIN, Math.min(x, vw - width - MARGIN)), top: Math.max(MARGIN, Math.min(top, vh - height - MARGIN)) };
}
const portalTarget = () => document.querySelector(".d3-portal") ?? document.body;
const _sfc_main$1c = /* @__PURE__ */ defineComponent({
  ...{ inheritAttrs: false },
  __name: "Popover",
  props: {
    anchor: {},
    open: { type: Boolean },
    placement: { default: "top" },
    align: { default: "start" }
  },
  emits: ["close"],
  setup(__props, { emit: __emit }) {
    const props = __props;
    const emit = __emit;
    const el = ref(null);
    const pos = ref(null);
    const style = computed(() => pos.value ? { left: `${pos.value.left}px`, top: `${pos.value.top}px`, zIndex: pos.value.zIndex } : { visibility: "hidden", left: 0, top: 0 });
    function place() {
      const { open, anchor, placement, align } = props;
      if (!open || !anchor || !el.value) {
        pos.value = null;
        return;
      }
      const a = anchor.getBoundingClientRect();
      const p = el.value.getBoundingClientRect();
      let left = align === "center" ? a.left + a.width / 2 - p.width / 2 : a.left;
      left = Math.min(Math.max(MARGIN, left), innerWidth - p.width - MARGIN);
      const above = a.top - GAP$1 - p.height;
      const below = a.bottom + GAP$1;
      const fitsAbove = above >= MARGIN;
      const fitsBelow = below + p.height <= innerHeight - MARGIN;
      const roomier = a.top > innerHeight - a.bottom ? above : below;
      const top = placement === "top" ? fitsAbove ? above : fitsBelow ? below : roomier : fitsBelow ? below : fitsAbove ? above : roomier;
      pos.value = { left, top: Math.max(MARGIN, Math.min(top, innerHeight - p.height - MARGIN)), zIndex: layerAbove(anchor) };
    }
    onMounted(place);
    watch(() => [props.open, props.anchor, props.placement, props.align], place, { flush: "post" });
    const page = () => props.open ? document : null;
    useEventListener(page, "pointerdown", (e) => {
      var _a, _b;
      const target = e.target;
      if (!((_a = el.value) == null ? void 0 : _a.contains(target)) && !((_b = props.anchor) == null ? void 0 : _b.contains(target))) emit("close");
    }, true);
    useEventListener(page, "keydown", (e) => {
      var _a;
      if (e.key !== "Escape") return;
      e.stopPropagation();
      emit("close");
      (_a = props.anchor) == null ? void 0 : _a.focus();
    }, true);
    return (_ctx, _cache) => {
      return __props.open ? (openBlock(), createBlock(Teleport, {
        key: 0,
        to: unref(portalTarget)()
      }, [
        createBaseVNode("div", mergeProps({
          ref_key: "el",
          ref: el
        }, _ctx.$attrs, {
          class: "cr-popover d3-scope",
          style: style.value,
          onWheel: _cache[0] || (_cache[0] = withModifiers(() => {
          }, ["stop"]))
        }), [
          renderSlot(_ctx.$slots, "default")
        ], 16)
      ], 8, ["to"])) : createCommentVNode("", true);
    };
  }
});
const _hoisted_1$12 = ["title"];
const _hoisted_2$T = ["aria-label"];
const _hoisted_3$G = { class: "d3-keys-cols" };
const _sfc_main$1b = /* @__PURE__ */ defineComponent({
  __name: "HelpMenu",
  setup(__props) {
    const COLUMNS = [
      [["top", ["T"]], ["reset", ["H"]], ["move", ["V"]], ["rotate", ["R"]], ["scale", ["F"]], ["fly", ["WASDQE"]], ["applyView", ["C"]]],
      [["front", ["Y"]], ["snap", ["X"]], ["group", ["Ctrl", "G"]], ["ungroup", ["Ctrl", "Shift", "D"]], ["undo", ["Ctrl", "Z"]], ["delete", ["Del"]]]
    ];
    const GUIDE = [1, 2, 3, 4, 5, 6];
    const anchor = ref(null);
    const mask = ref(null);
    const open = ref(false);
    const sheet = ref(null);
    const navOpen = useDirector((s) => s.navOpen);
    const left = computed(() => (navOpen.value ? 281 : 48) + 8);
    async function show(s) {
      var _a;
      sheet.value = s;
      open.value = false;
      await nextTick();
      (_a = mask.value) == null ? void 0 : _a.focus();
    }
    function key(e) {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      sheet.value = null;
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock(Fragment, null, [
        createBaseVNode("button", {
          ref_key: "anchor",
          ref: anchor,
          class: "d3-nav-btn d3-help-btn",
          title: unref(t)("d3.help"),
          onClick: _cache[0] || (_cache[0] = ($event) => open.value = !open.value)
        }, [
          createVNode(unref(IconHelp), { size: 20 })
        ], 8, _hoisted_1$12),
        createVNode(_sfc_main$1c, {
          anchor: anchor.value,
          open: open.value,
          placement: "top",
          class: "d3-menu",
          onClose: _cache[3] || (_cache[3] = ($event) => open.value = false)
        }, {
          default: withCtx(() => [
            createBaseVNode("button", {
              class: "cr-menu-item",
              onClick: _cache[1] || (_cache[1] = ($event) => show("keys"))
            }, toDisplayString(unref(t)("d3.shortcuts")), 1),
            createBaseVNode("button", {
              class: "cr-menu-item",
              onClick: _cache[2] || (_cache[2] = ($event) => show("guide"))
            }, toDisplayString(unref(t)("d3.guide")), 1)
          ]),
          _: 1
        }, 8, ["anchor", "open"]),
        sheet.value === "keys" ? (openBlock(), createElementBlock("div", {
          key: 0,
          ref_key: "mask",
          ref: mask,
          class: "d3-keys-mask",
          tabindex: "-1",
          onPointerdown: _cache[5] || (_cache[5] = ($event) => sheet.value = null),
          onKeydown: key
        }, [
          createBaseVNode("div", {
            class: "d3-keys",
            role: "dialog",
            "aria-label": unref(t)("d3.shortcuts"),
            style: normalizeStyle({ left: `${left.value}px` }),
            onPointerdown: _cache[4] || (_cache[4] = withModifiers(() => {
            }, ["stop"]))
          }, [
            createBaseVNode("h2", null, toDisplayString(unref(t)("d3.shortcuts")), 1),
            createBaseVNode("div", _hoisted_3$G, [
              (openBlock(), createElementBlock(Fragment, null, renderList(COLUMNS, (column, i) => {
                return createBaseVNode("div", { key: i }, [
                  (openBlock(true), createElementBlock(Fragment, null, renderList(column, ([id, keys]) => {
                    return openBlock(), createElementBlock("div", {
                      key: id,
                      class: "d3-keys-row"
                    }, [
                      createBaseVNode("span", null, toDisplayString(unref(t)(`d3.key.${id}`)), 1),
                      createBaseVNode("span", null, [
                        (openBlock(true), createElementBlock(Fragment, null, renderList(keys, (k) => {
                          return openBlock(), createElementBlock("kbd", { key: k }, toDisplayString(k), 1);
                        }), 128))
                      ])
                    ]);
                  }), 128))
                ]);
              }), 64))
            ])
          ], 44, _hoisted_2$T)
        ], 544)) : createCommentVNode("", true),
        sheet.value === "guide" ? (openBlock(), createBlock(Teleport, {
          key: 1,
          to: unref(portalTarget)()
        }, [
          createBaseVNode("div", {
            class: "d3-sheet-mask d3-scope",
            onClick: _cache[8] || (_cache[8] = ($event) => sheet.value = null)
          }, [
            createBaseVNode("div", {
              class: "d3-sheet",
              onClick: _cache[7] || (_cache[7] = withModifiers(() => {
              }, ["stop"]))
            }, [
              createBaseVNode("header", null, [
                createBaseVNode("b", null, toDisplayString(unref(t)("d3.guide")), 1),
                createBaseVNode("button", {
                  onClick: _cache[6] || (_cache[6] = ($event) => sheet.value = null)
                }, [
                  createVNode(unref(IconClose), { size: 18 })
                ])
              ]),
              (openBlock(), createElementBlock(Fragment, null, renderList(GUIDE, (n) => {
                return createBaseVNode("div", {
                  key: n,
                  class: "d3-sheet-row d3-guide-row"
                }, [
                  createBaseVNode("kbd", null, toDisplayString(n), 1),
                  createBaseVNode("span", null, toDisplayString(unref(t)(`d3.guide.${n}`)), 1)
                ]);
              }), 64))
            ])
          ])
        ], 8, ["to"])) : createCommentVNode("", true)
      ], 64);
    };
  }
});
const IconPersonSmall = icon(14, ["circle", { cx: 10, cy: 4.5, r: 1.8 }], "M10 7.5v5.5M6.5 9.5l3.5-1.5 3.5 1.5M8 17l2-4 2 4");
const IconCameraSmall = icon(14, ["rect", { x: 2.5, y: 6, width: 10.5, height: 8, rx: 1.5 }], "M13 9l4.5-2.5v7L13 11");
const IconCylinder = icon(14, ["ellipse", { cx: 10, cy: 5, rx: 5.5, ry: 2.2 }], "M4.5 5v10c0 1.2 2.5 2.2 5.5 2.2s5.5-1 5.5-2.2V5");
const IconProp = icon(14, "M6 3v7h8V3M4.5 10h11M6 10v7M14 10v7M6 13.5h8");
const IconImage = icon(14, ["rect", { x: 3, y: 3.5, width: 14, height: 13, rx: 1.5 }], ["circle", { cx: 7.5, cy: 8, r: 1.5 }], "M3.5 15l4.5-4.5 3 3 2-2 3.5 3.5");
const IconLight = icon(14, "M7.5 14.5h5M8.5 17h3M10 3a5 5 0 0 0-3 9c.6.5 1 1.2 1 2h4c0-.8.4-1.5 1-2a5 5 0 0 0-3-9z");
const IconEmpty = icon(14, ["circle", { cx: 10, cy: 10, r: 5.5 }], "M10 2.5v4M10 13.5v4M2.5 10h4M13.5 10h4");
const IconSphere = icon(14, ["circle", { cx: 10, cy: 10, r: 6.5 }], ["ellipse", { cx: 10, cy: 10, rx: 6.5, ry: 2.4 }]);
const IconTorus = icon(14, ["ellipse", { cx: 10, cy: 10, rx: 7, ry: 4.5 }], ["ellipse", { cx: 10, cy: 10, rx: 2.8, ry: 1.6 }]);
const IconCone = icon(14, "M10 3l-6 11.5M10 3l6 11.5", ["ellipse", { cx: 10, cy: 14.5, rx: 6, ry: 2 }]);
const IconGroup = icon(14, ["rect", { x: 2.5, y: 4.5, width: 15, height: 11, rx: 2, "stroke-dasharray": "2.5 2" }], ["rect", { x: 6, y: 8, width: 8, height: 4, rx: 1 }]);
const IconLock = icon(14, ["rect", { x: 4.5, y: 9, width: 11, height: 8, rx: 1.5 }], "M7 9V6.5a3 3 0 016 0V9");
const IconUnlock = icon(14, ["rect", { x: 4.5, y: 9, width: 11, height: 8, rx: 1.5 }], "M7 9V6.5a3 3 0 015.8-1");
const IconCharacterNav = icon(20, ["circle", { cx: 10, cy: 4.5, r: 2 }], "M10 7.5v4.5M6 9.5l4-1.5 4 1.5M7.5 16l2.5-4 2.5 4", ["ellipse", { cx: 10, cy: 17, rx: 6.5, ry: 1.5 }]);
const IconCameraNav = icon(20, ["rect", { x: 2.5, y: 5.5, width: 11, height: 9, rx: 2 }], "M13.5 9l4-2.5v7l-4-2.5");
const IconPanoramaNav = icon(20, "M2.5 5c5 1.5 10 1.5 15 0v10c-5-1.5-10-1.5-15 0z", "M6 13l2.5-3 2 2 1.5-1.5 2 2.5");
const IconSelect = icon(20, "M5 3.5l11 5.5-4.8 1.6-1.7 4.9z");
const IconMove$1 = icon(16, "M10 2.5v15M2.5 10h15M10 2.5l-2 2M10 2.5l2 2M10 17.5l-2-2M10 17.5l2-2M2.5 10l2-2M2.5 10l2 2M17.5 10l-2-2M17.5 10l-2 2");
const IconScale = icon(16, ["rect", { x: 3, y: 9, width: 8, height: 8, rx: 1 }], "M10 3h7v7M17 3l-6 6");
const IconFullscreen = icon(14, "M12 3.5h4.5V8M8 16.5H3.5V12M16.5 3.5L11.5 8.5M3.5 16.5l5-5");
const IconSend = icon(14, "M3.5 10l13-6-4 13-3-5.5z");
const IconCodeNav = icon(20, "M7 6l-4 4 4 4M13 6l4 4-4 4M11 4.5l-2 11");
class AgentError extends Error {
}
const agentFixable = (status, error) => status === 502 || status === 403 || error.includes("Agent settings");
const clean = (text) => text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
async function ask$1(prompt, system, images = []) {
  const res = await api("/comfytv/director3d/complete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: prompt, system, images }) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = res.status === 403 ? t("llm.agentOff") : String(body.error ?? t("llm.agentCallFailed", res.status));
    throw agentFixable(res.status, error) ? new AgentError(error) : new Error(error);
  }
  return clean(body.text);
}
function deliver(nodeId, update) {
  const editor2 = useDirector.getState();
  if (editor2.nodeId === nodeId && editor2.composition) return editor2.commit(update(editor2.composition));
  const node = kindNode(nodeId, "director3d");
  if (node) useReel.getState().patch(nodeId, { composition: update(normalizeComposition(node.data.composition, t("d3.cameraLabel", 1))) });
}
const POLL_MS$1 = 1e3;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function queuePrompt(graph) {
  var _a, _b;
  const client = (_a = app.api) == null ? void 0 : _a.clientId;
  await loadModelPaths();
  const res = await api("/prompt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: withModelPaths(graph), client_id: client }) });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(String(((_b = body == null ? void 0 : body.error) == null ? void 0 : _b.message) ?? (body == null ? void 0 : body.error) ?? `prompt failed: ${res.status}`));
  return String(body.prompt_id);
}
async function promptHistory(promptId) {
  const res = await api(`/history/${promptId}`, { cache: "no-store" });
  return res.ok ? (await res.json())[promptId] : void 0;
}
async function queued(promptId) {
  const res = await api("/queue", { cache: "no-store" });
  if (!res.ok) return true;
  const q2 = await res.json();
  return [...q2.queue_running, ...q2.queue_pending].some((item) => String(item[1]) === promptId);
}
async function waitForOutput(promptId, pick, watch2) {
  var _a, _b, _c, _d;
  let misses = 0;
  for (; ; ) {
    if (!watch2()) throw new Error("cancelled");
    const hist = await promptHistory(promptId);
    if (hist) {
      misses = 0;
      const messages = ((_a = hist.status) == null ? void 0 : _a.messages) ?? [];
      const err = messages.find((m) => m[0] === "execution_error");
      if (err) throw new Error(String(((_b = err[1]) == null ? void 0 : _b.exception_message) ?? "execution failed"));
      if (messages.some((m) => m[0] === "execution_interrupted")) throw new Error("interrupted");
      if (((_c = hist.status) == null ? void 0 : _c.status_str) === "error") throw new Error("execution failed");
      const value = hist.outputs ? pick(hist.outputs) : null;
      if (value !== null) return value;
      if ((_d = hist.status) == null ? void 0 : _d.completed) throw new Error("the workflow produced no output");
    } else if (!await queued(promptId) && ++misses >= 2) {
      throw new Error("the job is no longer in the queue");
    }
    await sleep(POLL_MS$1);
  }
}
const filesOf = (out) => {
  const items = out ? [...out.images ?? [], ...out.videos ?? [], ...out.gifs ?? [], ...out.audio ?? [], ...out["3d"] ?? []] : [];
  return items.map(viewUrl);
};
function waitForFiles(promptId, node, watch2 = () => true) {
  return waitForOutput(promptId, (outputs) => {
    const files = filesOf(outputs[node]);
    return files.length ? files : null;
  }, watch2);
}
function waitForText(promptId, node) {
  return waitForOutput(promptId, (outputs) => {
    var _a, _b;
    return ((_b = (_a = outputs[node]) == null ? void 0 : _a.text) == null ? void 0 : _b[0]) ?? null;
  }, () => true);
}
const BODY_MODEL = "sam_3d_body_dinov3_bf16.safetensors";
const DETR_MODEL = "rt_detr_v4-x-hgnet_fp32.safetensors";
const MAX_PEOPLE = 8;
const MHR_NAMES = {
  0: "body_world",
  1: "root",
  2: "l_upleg",
  3: "l_lowleg",
  4: "l_foot",
  18: "r_upleg",
  19: "r_lowleg",
  20: "r_foot",
  34: "c_spine0",
  35: "c_spine1",
  36: "c_spine2",
  37: "c_spine3",
  38: "r_clavicle",
  39: "r_uparm",
  40: "r_lowarm",
  41: "r_wrist",
  74: "l_clavicle",
  75: "l_uparm",
  76: "l_lowarm",
  77: "l_wrist",
  110: "c_neck",
  113: "c_head",
  114: "c_jaw"
};
async function detectPeople(image) {
  const id = await queuePrompt({
    d1: { class_type: "LoadImage", inputs: { image: annotated(image) } },
    d2: { class_type: "UNETLoader", inputs: { unet_name: DETR_MODEL, weight_dtype: "default" } },
    d3: { class_type: "RTDETR_detect", inputs: { model: ["d2", 0], image: ["d1", 0], threshold: 0.5, class_name: "person", max_detections: MAX_PEOPLE } },
    d4: { class_type: "PreviewAny", inputs: { source: ["d3", 0] } }
  });
  const found = [JSON.parse(await waitForText(id, "d4"))].flat(2);
  return found.filter((b) => (b == null ? void 0 : b.width) > 0 && (b == null ? void 0 : b.height) > 0).slice(0, MAX_PEOPLE).sort((a, b) => a.x - b.x);
}
function patchGlb(buf) {
  var _a;
  const view = new DataView(buf);
  const jsonLen = view.getUint32(12, true);
  const g = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
  const skin = (_a = g.skins) == null ? void 0 : _a[0];
  if (!skin) throw new Error("SAM 3D Body returned a mesh without a skeleton");
  const jointNames = skin.joints.map((node, i) => g.nodes[node].name = MHR_NAMES[i] ?? `mhr_${String(i).padStart(3, "0")}`);
  delete g.animations;
  const prim = g.meshes[0].primitives[0];
  const pos = g.accessors[prim.attributes.POSITION];
  const json = new TextEncoder().encode(JSON.stringify(g));
  const padded = new Uint8Array(Math.ceil(json.length / 4) * 4).fill(32);
  padded.set(json);
  const rest = new Uint8Array(buf, 20 + jsonLen);
  const head = new DataView(new ArrayBuffer(20));
  head.setUint32(0, 1179937895, true);
  head.setUint32(4, 2, true);
  head.setUint32(8, 20 + padded.length + rest.length, true);
  head.setUint32(12, padded.length, true);
  head.setUint32(16, 1313821514, true);
  return {
    glb: new Blob([head.buffer, padded, rest], { type: "model/gltf-binary" }),
    info: {
      rig: "mhr",
      jointNames,
      jointCount: jointNames.length,
      vertexCount: pos.count,
      faceCount: prim.indices != null ? Math.round(g.accessors[prim.indices].count / 3) : void 0,
      height: +(pos.max[1] - pos.min[1]).toFixed(3)
    }
  };
}
async function reconstructBodies(image, boxes) {
  const graph = {
    b1: { class_type: "LoadImage", inputs: { image: annotated(image) } },
    b2: { class_type: "SAM3DBody_Loader", inputs: { model_file: BODY_MODEL } }
  };
  const tag = Math.random().toString(36).slice(2, 8);
  const saves = boxes.map((box, i) => {
    if (!box) return null;
    const n = `p${i}`;
    graph[`${n}b`] = { class_type: "PrimitiveBoundingBox", inputs: { ...box } };
    graph[`${n}p`] = { class_type: "SAM3DBody_Predict", inputs: { sam3d_body_model: ["b2", 0], image: ["b1", 0], bboxes: [`${n}b`, 0], run_hand_refinement: true, fov: 0, batch_size: 8 } };
    graph[`${n}f`] = {
      class_type: "BuildPoseFile",
      inputs: {
        pose_data: [`${n}p`, 0],
        format: "glb",
        "format.mesh_style": "body_mesh",
        "format.mesh_style.bone_vis": "off",
        "format.mesh_style.shader": "default",
        "format.bone_smooth_window": 0,
        sam3d_body_model: ["b2", 0],
        fps: 24,
        camera_translation: "off",
        track_index: 0
      }
    };
    graph[`${n}s`] = { class_type: "SaveGLB", inputs: { mesh: [`${n}f`, 0], filename_prefix: `comfytv/sam3d/${tag}_${i}` } };
    return `${n}s`;
  });
  const last2 = saves.filter(Boolean).at(-1);
  if (!last2) return boxes.map(() => null);
  const id = await queuePrompt(graph);
  await waitForFiles(id, last2);
  const outputs = (await promptHistory(id)).outputs;
  return Promise.all(saves.map(async (node, i) => {
    var _a, _b;
    const file = node && ((_b = (_a = outputs[node]) == null ? void 0 : _a["3d"]) == null ? void 0 : _b[0]);
    if (!file) return null;
    const { glb, info } = patchGlb(await (await fetch(mediaSrc(viewUrl(file)))).arrayBuffer());
    return { format: "glb", url: await uploadFile(glb, `sam3d_${tag}_${i}.glb`), ...info };
  }));
}
async function boxesFor(image, bboxes) {
  const [w, h2] = await imageDims(image);
  const pixel = ([x1, y1, x2, y2]) => ({
    x: Math.round(x1 * w),
    y: Math.round(y1 * h2),
    width: Math.max(1, Math.round((x2 - x1) * w)),
    height: Math.max(1, Math.round((y2 - y1) * h2))
  });
  if (bboxes.every(Boolean)) return bboxes.map((b) => pixel(b));
  const found = await detectPeople(image);
  let next = 0;
  return bboxes.map((b) => b ? pixel(b) : found[next++] ?? null);
}
function withMeshes(c, ids, meshes, camera) {
  const byId = new Map(ids.map((id, i) => [id, meshes[i]]));
  return {
    ...c,
    characters: c.characters.map((ch) => {
      const mesh = byId.get(ch.id);
      if (!mesh) return ch;
      return {
        ...ch,
        bodyType: "mannequin",
        modelName: "SAM 3D Body",
        modelUrl: mesh.url,
        samSkinnedMesh: mesh,
        samBoneAdjustments: {},
        poseSkeleton: void 0,
        scale: { x: 1, y: 1, z: 1 },
        rotation: { ...ch.rotation, y: camera ? facingYaw(ch.position, camera) : 0 },
        useMannequin: false
      };
    })
  };
}
const num = (v, d) => typeof v === "number" && Number.isFinite(v) ? v : d;
const vec$1 = (v, d) => ({ x: num(v == null ? void 0 : v.x, d), y: num(v == null ? void 0 : v.y, d), z: num(v == null ? void 0 : v.z, d) });
const BODY_IDS = new Set(BODIES.map((b) => b.id));
const ASSETS = new Set(PROP_ASSETS);
function extractJson(text) {
  var _a, _b, _c;
  const tries = [text.trim(), (_b = (_a = text.match(/```(?:json)?\s*([\s\S]*?)```/)) == null ? void 0 : _a[1]) == null ? void 0 : _b.trim(), (_c = text.match(/\{[\s\S]*\}/)) == null ? void 0 : _c[0]];
  for (const s of tries) {
    if (!s) continue;
    try {
      return JSON.parse(s);
    } catch {
      continue;
    }
  }
  return null;
}
function angles(raw) {
  var _a;
  const out = cloneAngles(DEFAULT_JOINT_ANGLES);
  for (const joint of Object.keys(out)) {
    const target = out[joint];
    for (const k of Object.keys(target)) target[k] = num((_a = raw == null ? void 0 : raw[joint]) == null ? void 0 : _a[k], target[k]);
  }
  return out;
}
function bbox(raw) {
  const b = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? [raw.x1, raw.y1, raw.x2, raw.y2] : null;
  if (!b || !b.every((v) => typeof v === "number" && v >= 0 && v <= 1)) return void 0;
  return b[0] < b[2] && b[1] < b[3] ? b : void 0;
}
function parseScene(raw) {
  if (!raw || typeof raw !== "object") return null;
  const list = (v) => Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : [];
  const characters = list(raw.characters).map((c) => ({
    body: BODY_IDS.has(c.bodyType) ? c.bodyType : "mannequin",
    position: vec$1(c.position, 0),
    rotation: vec$1(c.rotation, 0),
    scale: vec$1(c.scale, 1),
    jointAngles: angles(c.jointAngles),
    bbox: bbox(c.imageBBox)
  }));
  const props = list(raw.props).filter((p) => ASSETS.has(p.assetId)).map((p) => ({
    assetId: p.assetId,
    position: vec$1(p.position, 0),
    rotation: vec$1(p.rotation, 0),
    scale: vec$1(p.scale, 1)
  }));
  if (!characters.length && !props.length) return null;
  const cameras = list(raw.cameras).map((c) => ({
    position: c.position ? vec$1(c.position, 0) : { ...DEFAULT_CAMERA_POSITION },
    lookAt: c.lookAt ? vec$1(c.lookAt, 0) : { ...DEFAULT_CAMERA_LOOK_AT },
    fov: Math.min(120, Math.max(10, num(c.fov, 50)))
  }));
  const groups = list(raw.characterGroups).map((g) => ({
    label: typeof g.label === "string" ? g.label.trim() : "",
    members: [...new Set((Array.isArray(g.members) ? g.members : []).filter((i) => Number.isInteger(i) && characters[i]))]
  })).filter((g) => g.members.length >= 2);
  return { characters, props, cameras, groups };
}
const radius = (c) => Math.min(1.2, Math.max(0.45, Math.max(Math.abs(c.scale.x), Math.abs(c.scale.z)) * Math.abs(c.uniformScale || 1) * 0.5));
const shift$1 = (p, dx) => ({ ...p, x: p.x + dx });
function clearScene(c, keepCameras) {
  const ids = [...c.characters, ...c.props, ...c.emptyObjects, ...c.characterGroups, ...keepCameras ? [] : c.cameras].map((e) => e.id);
  const next = removeEntities(c, ids);
  return keepCameras ? next : { ...next, cameras: [] };
}
function applyImport(current, data, mode) {
  let c = mode === "replace" ? clearScene(current, !data.cameras.length) : current;
  const ids = [];
  const sources = [];
  data.characters.forEach((ch, i) => {
    const s = bodyPreset(ch.body).scale;
    const [next, id] = addCharacter(c, ch.body, ch.position, ch.rotation.y, {
      rotation: ch.rotation,
      scale: { x: ch.scale.x * s, y: ch.scale.y * s, z: ch.scale.z * s },
      jointAngles: ch.jointAngles,
      pose: "custom",
      shadowEnabled: false
    });
    c = next;
    ids.push(id);
    sources.push({ characterId: id, sourceIndex: i, ...ch.bbox ? { imageBBox: ch.bbox } : {} });
  });
  const propIds = [];
  for (const p of data.props) {
    const [next, id] = addProp(c, p.assetId, p.position, { rotation: p.rotation, scale: p.scale });
    c = next;
    propIds.push(id);
  }
  const cameraIds = [];
  for (const cam of data.cameras) {
    const [next, id] = addCamera(c, { position: cam.position, lookAt: cam.lookAt, fov: cam.fov });
    c = next;
    cameraIds.push(id);
  }
  if (!c.cameras.some((cam) => cam.id === MAIN_CAMERA_ID) && c.cameras.length) c = { ...c, cameras: c.cameras.map((cam, i) => i ? cam : { ...cam, id: MAIN_CAMERA_ID }) };
  const groups = data.groups.map((g, i) => ({
    id: newId(),
    label: g.label || t("d3.groupLabel", c.characterGroups.length + i + 1),
    members: g.members.map((m) => ({ kind: "character", id: ids[m] })),
    characterIds: g.members.map((m) => ids[m])
  }));
  c = { ...c, characterGroups: [...c.characterGroups, ...groups], characterSources: [...mode === "insert" ? current.characterSources ?? [] : [], ...sources] };
  if (mode === "insert") c = avoidOverlap(c, current.characters, /* @__PURE__ */ new Set([...ids, ...propIds, ...cameraIds]));
  if (mode === "replace" || data.cameras.length) c = fitCamera(c, sources);
  return { composition: c, ids };
}
const BODY_HEIGHT = 1.75;
const NEAREST = 0.6;
function fitCamera(c, sources) {
  const cam = c.cameras.find((x) => x.id === MAIN_CAMERA_ID) ?? c.cameras[0];
  if (!cam) return c;
  const f = { x: cam.lookAt.x - cam.position.x, y: cam.lookAt.y - cam.position.y, z: cam.lookAt.z - cam.position.z };
  const len = Math.hypot(f.x, f.y, f.z);
  if (len < 1e-6) return c;
  const dir = { x: f.x / len, y: f.y / len, z: f.z / len };
  const half = Math.tan((cam.fov || 50) * Math.PI / 360);
  const depths = [];
  const moves = [];
  for (const s of sources) {
    const ch = c.characters.find((x) => x.id === s.characterId);
    if (!ch || !s.imageBBox) continue;
    const share = s.imageBBox[3] - s.imageBBox[1];
    const centre = { x: ch.position.x, y: ch.position.y + BODY_HEIGHT * Math.abs(ch.scale.y || 1) / 2, z: ch.position.z };
    const depth = (centre.x - cam.position.x) * dir.x + (centre.y - cam.position.y) * dir.y + (centre.z - cam.position.z) * dir.z;
    if (!(share > 0.05) || !(depth > 0)) continue;
    const wanted = BODY_HEIGHT * Math.abs(ch.scale.y || 1) / (2 * half * share);
    depths.push(depth);
    moves.push(depth - wanted);
  }
  if (!moves.length) return c;
  const sorted = [...moves].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const step = Math.min(median, Math.min(...depths) - NEAREST);
  if (Math.abs(step) < 0.05) return c;
  const along = (p, k) => ({ x: p.x + dir.x * k, y: p.y + dir.y * k, z: p.z + dir.z * k });
  const position = along(cam.position, step);
  const lookAt = step > len - 0.3 ? along(cam.lookAt, step) : cam.lookAt;
  return { ...c, cameras: c.cameras.map((x) => x.id === cam.id ? { ...x, position, lookAt } : x) };
}
function avoidOverlap(c, existing, added) {
  const fresh = c.characters.filter((e) => added.has(e.id));
  const hit = fresh.some((a) => existing.some((b) => (a.position.x - b.position.x) ** 2 + (a.position.z - b.position.z) ** 2 < (radius(a) + radius(b)) ** 2));
  if (!hit) return c;
  const dx = Math.max(...existing.map((e) => e.position.x + radius(e))) - Math.min(...fresh.map((e) => e.position.x - radius(e))) + 0.8;
  if (!(dx > 0)) return c;
  return {
    ...c,
    characters: c.characters.map((e) => added.has(e.id) ? { ...e, position: shift$1(e.position, dx) } : e),
    props: c.props.map((e) => added.has(e.id) ? { ...e, position: shift$1(e.position, dx) } : e),
    cameras: c.cameras.map((e) => added.has(e.id) ? { ...e, position: shift$1(e.position, dx), lookAt: shift$1(e.lookAt, dx) } : e)
  };
}
const fill = (text, values = {}) => text.replace(/\r\n/g, "\n").replace(/\n$/, "").replace(/\{(\w+)\}/g, (match, key) => key in values ? String(values[key]) : match);
const sceneImport = '你负责把一张照片或画面还原成 3D 导演台里的站位场景。请看清画面中的人物、道具、环境和拍摄角度，产出一份导演台可以直接读取的场景 JSON。\r\n\r\n【思考步骤】（只在心里按顺序想，最终回复里只能有 JSON）\r\n1. 找对象：逐个找出画面里的人和物，估计它在画面中的横向位置（左 0 到右 1）和纵向位置（上 0 到下 1），给每个人标出归一化外框 imageBBox，留意它的大小和落地点（脚底或底座）。\r\n2. 转空间：根据落地点和大小推算三维 position，规则见下方"从画面到三维"。\r\n3. 定姿态：判断每个人面朝哪里（rotation.y）以及在做什么动作（jointAngles）。\r\n4. 推相机：估计拍这张图的相机在多高、多远、朝哪看（cameras）。\r\n5. 拼装 JSON，并按文末"交付前核对"逐条检查。\r\n\r\n【坐标约定】\r\n- Y 轴朝上，1 个单位等于 1 米。成年人约 1.75 米高，可以拿来量其他东西。\r\n- 地面高度为 0。站着的人、放在地上的东西 position.y 都是 0，只有坐在高处或悬空时才给正值。\r\n- +Z 指向相机（观众），+X 指向画面右边，原点放在主体脚下附近的地面。\r\n- 多人并排时左右间距大约 1.5 米，前后间距大约 1.5 米。\r\n\r\n【从画面到三维】（最影响还原效果，务必按此换算，不要直接套用像素）\r\n画面坐标原点在左上角、向下为正；场景坐标 Y 向上、+Z 朝相机。\r\n- 左右（x）：越靠画面左侧 x 越小（负数），越靠右 x 越大，居中约为 0。整幅画面通常横跨几米，用人与人之间的距离来校准尺度。\r\n- 前后（z）：看落地点在画面里的高低和对象的大小。落地点越低、对象越大，说明越靠近相机，z 越小（可以是 0 或负数）；落地点越高、对象越小，说明越远，z 越大。\r\n- 高度（y）：只有明显离开地面（坐在桌上、站在台阶上、悬在空中）才给正的 y，其余一律为 0。\r\n- 前后左右的相对关系必须和画面一致，不能颠倒。\r\n\r\n【可选体型 bodyType】\r\n- "mannequin"：标准成年男性\r\n- "female"：标准成年女性\r\n- "muscular"：肌肉发达的成年男性\r\n- "slim"：偏瘦的体型\r\n- "broad"：敦实宽厚的成年男性\r\n- "teen"：少年，约 1.5 米\r\n- "child"：儿童，约 1.1 米\r\n- "chibi"：二头身 Q 版\r\n\r\n【关节角度 jointAngles】（单位：度，自然站立为 0）\r\n注意：l_ 和 r_ 指人物自己的左和右，不是看画面的人的左右。人物正对相机时，他的 l_arm 出现在画面右边，r_arm 出现在画面左边，千万别弄反。\r\n- body：{ bend 前倾为正、后仰为负, turn 向左转为正、向右转为负, tilt 向左侧倾为正、向右为负 }\r\n- torso：胸腹部分，字段和 body 相同\r\n- head：{ nod 抬头为正、低头为负, turn 向左转为正、向右为负, tilt 向左歪为正、向右为负 }\r\n- l_arm / r_arm：{ raise 抬臂，范围 -30 到 180，自然垂下约 -5, straddle 向外张开为正、向内收为负, turn 上臂自转 }\r\n- l_elbow / r_elbow：{ bend 弯曲，0 到 150 }\r\n- l_leg / r_leg：{ raise 向前抬为正、向后摆为负, straddle 向外张开为正、向内收为负, turn 大腿自转 }\r\n- l_knee / r_knee：{ bend 弯曲，0 到 150 }\r\n- 双脚踩地站立时，腿的 raise 和膝盖 bend 都应接近 0，只有抬腿、坐、蹲时才给大角度。\r\n- 左右对称的动作：两侧的 raise、straddle、bend 取相同数值，turn 取相反符号。\r\n- 角度大小要贴合画面：动作幅度大就给大角度，不要一律给接近 0 的保守值。\r\n\r\n【常用动作参考】（先认出人物在做什么，选最像的一条作为起点，再只改与画面不符的关节；如果是左手做的动作，就把 l_ 和 r_ 的数值互换）\r\n写法：body/torso=[bend,turn,tilt]，head=[nod,turn,tilt]，arm=[raise,straddle,turn]，elbow/knee=[bend]，leg=[raise,straddle,turn]；没列出的关节取默认值（接近 0）。\r\n- 站立 stand：head[-10,0,0] l_arm[-5,12,0] r_arm[-5,14,0] l_elbow[15] r_elbow[15]\r\n- 行走 walk：torso[3,5,0] l_arm[40,9,0] r_arm[-8,27,-4] l_elbow[37] r_elbow[26] l_leg[-10,0,0] r_leg[36,-2,0] l_knee[22] r_knee[41]\r\n- 奔跑 run：body[-2,0,0] l_arm[-26,23,14] r_arm[23,14,19] l_elbow[60] r_elbow[89] l_leg[50,0,0] r_leg[-20,0,0] l_knee[18] r_knee[36]\r\n- 坐 sit：body[-5,0,0] torso[5,0,0] l_elbow[80] r_elbow[80] l_leg[90,5,0] r_leg[90,5,0] l_knee[90] r_knee[90]\r\n- 蹲 crouch：torso[45,0,0] head[-15,0,0] l_arm[39,8,26] r_arm[20,15,30] l_elbow[87] r_elbow[100] l_leg[100,15,16] r_leg[90,15,16] l_knee[104] r_knee[97]\r\n- 单膝跪地 one_knee：torso[21,0,0] l_leg[90,0,4] r_leg[27,0,0] l_knee[74] r_knee[89]\r\n- 双手叉腰 hands_hips：l_arm[15,31,-9] r_arm[21,31,3] l_elbow[80] r_elbow[80]\r\n- 双臂交叉 arms_crossed：l_arm[7,22,17] r_arm[8,22,39] l_elbow[107] r_elbow[107]\r\n- 右手挥手 wave：head[-5,15,5] r_arm[62,-10,90] r_elbow[94]\r\n- 右手指向 point：r_arm[90,0,0] r_elbow[0]\r\n- 看手机 phone：head[17,0,0] l_arm[55,-10,-4] r_arm[24,-10,-13] l_elbow[89] r_elbow[43]\r\n- 双手向前推 push：torso[19,0,0] l_arm[100,6,5] r_arm[101,11,0] l_elbow[14] r_elbow[0]\r\n- 鞠躬 bow：torso[45,0,0] head[20,0,0]\r\n- 托腮思考 think：head[10,-10,5] r_arm[87,-10,90] r_elbow[122]\r\n\r\n【成批人物与分组 characterGroups】\r\n画面里有一大群相似的人（人群、观众、排队、方阵、合唱团等）时，不用逐个精修，按以下方式快速铺开：\r\n- 每个占位人物仍要单独写进 characters，选合适的 bodyType，姿势统一或相近，position 按队形排开；同类人群可以共用同一组 jointAngles。\r\n- 队形参考：横排沿 X 每隔约 1.5 米一个；方阵在 X 和 Z 方向各隔约 1.5 米；围观或弧形按半径绕中心排；越往后排 X 间距可以略小、z 加大。\r\n- 用 characterGroups 把同一批人归成一组，方便在导演台里一起选中和移动。members 写这些人在 characters 数组中的下标（从 0 开始），并配一个中文 label。\r\n- 每组至少 2 人，否则会被丢弃；一个人只能进一个组；需要单独调整的主角不要放进组里。没有分组时可以不写 characterGroups。\r\n- 例子：第 0、1 个是主角不分组，第 2 到 7 个是背景人群，就写 "characterGroups": [{ "label": "背景人群", "members": [2,3,4,5,6,7] }]\r\n\r\n【人物外框 imageBBox】（供本地 SAM 修正动作使用）\r\n- characters 里每一项都必须带 imageBBox，即这个人在原图中的归一化外接矩形。\r\n- 固定写成 { "x1": 0~1, "y1": 0~1, "x2": 0~1, "y2": 0~1 }，(x1,y1) 是左上角，(x2,y2) 是右下角。\r\n- 数值是相对整张图的比例而不是像素，并且必须 x1 < x2、y1 < y2。\r\n- 人被挡住时尽量框出看得见的部分；几个人重叠时，每个框只框一个人。\r\n\r\n【可用道具 assetId】\r\nmesh_cube(立方体), mesh_sphere(球体), mesh_cylinder(圆柱), mesh_torus(圆环), mesh_cone(圆锥), mesh_pyramid(棱锥),\r\nchair(椅子), sofa(沙发), square_table(方桌), round_table(圆桌),\r\nwall_2m(2 米墙), wall_3m(3 米墙), column(柱子), staircase(楼梯),\r\ntree_small(小树), tree_large(大树), rock(石头), bush(灌木),\r\ncar(汽车), bicycle(自行车), streetlamp(路灯), bench(长椅), trash_bin(垃圾桶),\r\narrow(方向箭头), area_marker(区域标记)\r\n\r\n【道具怎么摆】先挑最接近的现成道具；拿 1.75 米的人做参照估算道具大小，只有明显偏大或偏小时才改 scale；落地道具 position.y 为 0，用底座的落地点确定 (x,z)，用 rotation.y 调整朝向。清单里没有的东西，就用 mesh_* 基础形体拼出大概轮廓。mesh 默认边长 1 米、中心在几何中心，所以一个 1 米高的方块要写 position.y=0.5，再用 scale 拉成需要的长宽高。\r\n\r\n【朝向 rotation】（欧拉角，单位：度）\r\n- 人物的 rotation.y 决定面朝方向：0 面向相机(+Z)，90 朝右(+X)，-90 朝左(-X)，180 背对相机(-Z)，中间角度都可以。\r\n- 看得到正脸和胸口 → y 约为 0；只看到侧脸侧身 → y 约为 ±90；看到后脑勺和后背 → y 约为 180；介于两者之间就取斜角，比如 ±45、±135。\r\n- 两人面对面：一个约 0，另一个约 180；并排朝同一方向：y 相同；围成一圈：各自朝向圆心。\r\n- 道具同样用 rotation.y 摆正方向，比如椅子对着桌子、车头的朝向、箭头的指向。\r\n\r\n【机位 cameras】（还原拍下这张图的那台相机）\r\n根据取景范围、视角高低和透视关系，推出拍摄这张图的相机，至少给 1 个机位。每个机位包含：\r\n- position：相机位置（米），坐标约定同上；相机通常在主体的 +Z 一侧（z 为正），朝 -Z 方向看主体。\r\n- lookAt：相机看向的点，一般取主角胸口或脸部的高度（y 约 1.2~1.6）。\r\n- fov：视场角（度），大约 15~90。\r\n- 判断依据：地平线偏画面上方 → 俯拍，相机更高、往下看；偏下方 → 仰拍，相机更低、往上看；居中 → 平视。地面和墙面的线条向远处收得越猛，相机通常越近或镜头越广。\r\n- 主体占画面越大 → 相机越近或越偏长焦（fov 越小）；主体越小、环境越多 → 相机越远或越广角（fov 越大）。\r\n- 高度参考：平视时 position.y 约 1.2~1.7；俯拍时把 position.y 抬高到 5~12 左右并降低 lookAt.y；仰拍时把 position.y 降到 0.3~0.8 并抬高 lookAt.y。\r\n- 景别参考：全景带环境 → z 约 8、fov 55~70；中景 → z 约 4、fov 约 50；特写 → z 约 2、fov 约 35。正面拍摄 position.x 约为 0；侧面拍摄就加大 |position.x|，并相应调整 lookAt 和 position.z。\r\n- 相机要放在能看到主体的那一侧并朝向主体；如果画面信息不够判断，就给一个正面中景：position {x:0,y:1.5,z:4}，lookAt {x:0,y:1.2,z:0}，fov 50。\r\n\r\n【缩放 scale】一般都写 { "x": 1, "y": 1, "z": 1 }，只有原图中物体明显偏大或偏小时才改。\r\n\r\n【输出格式】（严格照做：只输出纯 JSON，不加注释，不用 markdown 代码块）\r\n{\r\n  "characters": [\r\n    {\r\n      "bodyType": "mannequin",\r\n      "imageBBox": { "x1": 0.35, "y1": 0.12, "x2": 0.62, "y2": 0.95 },\r\n      "position": { "x": 0, "y": 0, "z": 0 },\r\n      "rotation": { "x": 0, "y": 0, "z": 0 },\r\n      "jointAngles": {\r\n        "body": { "bend": 0, "turn": 0, "tilt": 0 },\r\n        "torso": { "bend": 2, "turn": 0, "tilt": 0 },\r\n        "head": { "nod": -10, "turn": 0, "tilt": 0 },\r\n        "l_arm": { "raise": -5, "straddle": 7, "turn": 0 },\r\n        "r_arm": { "raise": -5, "straddle": 7, "turn": 0 },\r\n        "l_elbow": { "bend": 15 },\r\n        "r_elbow": { "bend": 15 },\r\n        "l_leg": { "raise": 0, "straddle": 0, "turn": 0 },\r\n        "r_leg": { "raise": 0, "straddle": 0, "turn": 0 },\r\n        "l_knee": { "bend": 0 },\r\n        "r_knee": { "bend": 0 }\r\n      }\r\n    }\r\n  ],\r\n  "characterGroups": [\r\n    { "label": "背景人群", "members": [1, 2, 3] }\r\n  ],\r\n  "props": [\r\n    {\r\n      "assetId": "chair",\r\n      "position": { "x": 0, "y": 0, "z": 0 },\r\n      "rotation": { "x": 0, "y": 0, "z": 0 },\r\n      "scale": { "x": 1, "y": 1, "z": 1 }\r\n    }\r\n  ],\r\n  "cameras": [\r\n    {\r\n      "position": { "x": 0, "y": 1.5, "z": 4 },\r\n      "lookAt": { "x": 0, "y": 1.2, "z": 0 },\r\n      "fov": 50\r\n    }\r\n  ]\r\n}\r\n\r\n【交付前核对】（在心里核对，不要写出来）\r\n- 回复里只有一个 JSON 对象：没有代码块、没有注释、没有多余文字、没有末尾逗号；所有数值都是纯数字，不带单位、不写算式或 ± 号。\r\n- 站着的人 position.y 为 0，双腿和膝盖接近 0；左右肢没有弄反；动作幅度与画面相符。\r\n- 每个对象的前后左右关系与画面一致；characterGroups.members 里的下标都真实存在，每组至少 2 人。\r\n- 相机在能看到主体的一侧，并且朝向主体。\r\n\r\n只回复 JSON，不要写任何别的内容。\r\n';
const JSON_ONLY_SYSTEM = "只输出 JSON，不要任何解释或代码块。";
const SCENE_ANALYSIS_PROMPT = fill(sceneImport);
const useSceneImport = create(() => ({}));
const IDLE = { busy: false, error: "", warning: "" };
const setState = (nodeId, state) => useSceneImport.setState((s) => ({ [nodeId]: { ...IDLE, ...s[nodeId], ...state } }));
async function analyze(image) {
  for (let attempt2 = 0; ; attempt2++) {
    const data = await ask$1(SCENE_ANALYSIS_PROMPT, JSON_ONLY_SYSTEM, [image]).then((text) => parseScene(extractJson(text))).catch((e) => {
      if (attempt2) throw e;
      return null;
    });
    if (data) return data;
    if (attempt2) throw new Error(t("d3i.noScene"));
  }
}
async function charactersOnly(image) {
  const meshes = (await reconstructBodies(image, await detectPeople(image))).filter((m) => !!m);
  if (!meshes.length) throw new Error(t("d3i.noPeople"));
  const characters = meshes.map((_, i) => ({
    body: "mannequin",
    position: vec$2((i - (meshes.length - 1) / 2) * 1.5, 0, 0),
    rotation: vec$2(),
    scale: vec$2(1, 1, 1),
    jointAngles: cloneAngles(DEFAULT_JOINT_ANGLES)
  }));
  return [{ characters, props: [], cameras: [], groups: [] }, meshes];
}
async function withPoses(image, data) {
  if (!data.characters.length) return [];
  return reconstructBodies(image, await boxesFor(image, data.characters.map((c) => c.bbox)));
}
async function importScene(nodeId, source, mode) {
  setState(nodeId, { busy: true, error: "", warning: "" });
  try {
    let data;
    let meshes = [];
    if (source.kind === "json") {
      const parsed = parseScene(extractJson(source.text));
      if (!parsed) throw new Error(t("d3i.jsonMissing"));
      data = parsed;
    } else if (source.charactersOnly) {
      [data, meshes] = await charactersOnly(source.url);
    } else {
      data = await analyze(source.url);
      meshes = await withPoses(source.url, data).catch(() => {
        setState(nodeId, { warning: t("d3i.samFailed") });
        if (useDirector.getState().nodeId === nodeId) useDirector.getState().notify(t("d3i.samFailed"));
        return [];
      });
    }
    deliver(nodeId, (c) => {
      var _a;
      const { composition, ids } = applyImport(c, data, mode);
      return withMeshes(composition, ids, meshes, (_a = data.cameras[0]) == null ? void 0 : _a.position);
    });
    setState(nodeId, { busy: false });
    return true;
  } catch (e) {
    setState(nodeId, { busy: false, error: e instanceof Error ? e.message : String(e) });
    return false;
  }
}
function kindOfFile(type) {
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("audio/")) return "audio";
  return null;
}
const baseName = (file) => file.name.replace(/\.[^.]+$/, "");
async function uploadAll(files) {
  const media = files.filter((f) => kindOfFile(f.type));
  return Promise.all(media.map(async (f) => ({ url: await uploadFile(f, f.name), kind: kindOfFile(f.type), name: baseName(f), size: f.size })));
}
function chooseFiles(accept, multiple) {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.multiple = multiple;
    input.onchange = () => resolve([...input.files ?? []]);
    input.oncancel = () => resolve([]);
    input.click();
  });
}
const chooseFile = (accept) => chooseFiles(accept, false).then(([file]) => file ?? null);
const pickFiles = (accept, multiple) => chooseFiles(accept, multiple).then(uploadAll).catch((e) => {
  toastError(e);
  return [];
});
const IMAGE = /\.(png|jpe?g|webp|gif|bmp)$/i;
const useHistory = create(() => ({ entries: [] }));
function entriesOf(run) {
  var _a, _b, _c, _d;
  const created2 = ((_d = (_c = (_b = (_a = run.status) == null ? void 0 : _a.messages) == null ? void 0 : _b.find((m) => m[0] === "execution_start")) == null ? void 0 : _c[1]) == null ? void 0 : _d.timestamp) ?? 0;
  return Object.values(run.outputs ?? {}).flatMap((o) => o.images ?? []).filter((f) => f.type === "output" && IMAGE.test(f.filename)).map((f) => ({ src: viewUrl(f), name: f.filename, kind: "image", created: created2 }));
}
async function loadHistory() {
  const res = await api("/history?max_items=200", { cache: "no-store" });
  if (!res.ok) throw new Error(`history failed: ${res.status}`);
  const runs = Object.values(await res.json());
  const seen = /* @__PURE__ */ new Set();
  const entries = runs.flatMap(entriesOf).sort((a, b) => b.created - a.created).filter((e) => !seen.has(e.src) && seen.add(e.src));
  useHistory.setState({ entries });
}
const _hoisted_1$11 = {
  key: 0,
  class: "cr-d3i-preview"
};
const _hoisted_2$S = ["src"];
const _hoisted_3$F = {
  key: 1,
  class: "cr-d3i-empty"
};
const _hoisted_4$u = {
  key: 2,
  class: "cr-d3i-empty"
};
const _hoisted_5$r = {
  key: 3,
  class: "cr-d3i-empty"
};
const _hoisted_6$m = {
  key: 4,
  class: "cr-d3i-history"
};
const _hoisted_7$h = { class: "cr-d3i-grid" };
const _hoisted_8$h = ["onClick"];
const _hoisted_9$f = ["src", "alt"];
const _sfc_main$1a = /* @__PURE__ */ defineComponent({
  __name: "HistoryGrid",
  props: {
    picked: {},
    onPick: { type: Function }
  },
  setup(__props) {
    const day = (ms) => ms ? new Date(ms).toLocaleDateString() : t("d3i.earlier");
    const all = useHistory((s) => s.entries);
    const entries = computed(() => all.value.filter((e) => e.kind === "image"));
    const days = computed(() => [...new Set(entries.value.map((e) => day(e.created)))]);
    const state = ref("loading");
    function load() {
      state.value = "loading";
      loadHistory().then(() => {
        state.value = "ready";
      }, () => {
        state.value = "error";
      });
    }
    load();
    return (_ctx, _cache) => {
      return __props.picked ? (openBlock(), createElementBlock("div", _hoisted_1$11, [
        createBaseVNode("img", {
          src: unref(mediaSrc)(__props.picked),
          alt: "",
          draggable: "false"
        }, null, 8, _hoisted_2$S),
        createBaseVNode("button", {
          class: "cr-d3i-change",
          onClick: _cache[0] || (_cache[0] = ($event) => __props.onPick(""))
        }, toDisplayString(unref(t)("d3i.changeImage")), 1)
      ])) : state.value === "loading" && !entries.value.length ? (openBlock(), createElementBlock("div", _hoisted_3$F, [
        _cache[1] || (_cache[1] = createBaseVNode("span", { class: "cr-spinner cr-spinner-sm" }, null, -1)),
        createTextVNode(toDisplayString(unref(t)("d3i.historyLoading")), 1)
      ])) : state.value === "error" ? (openBlock(), createElementBlock("div", _hoisted_4$u, [
        createTextVNode(toDisplayString(unref(t)("d3i.historyFailed")), 1),
        createBaseVNode("button", {
          class: "cr-d3i-small",
          onClick: load
        }, toDisplayString(unref(t)("d3i.reload")), 1)
      ])) : !entries.value.length ? (openBlock(), createElementBlock("div", _hoisted_5$r, toDisplayString(unref(t)("d3i.noHistory")), 1)) : (openBlock(), createElementBlock("div", _hoisted_6$m, [
        (openBlock(true), createElementBlock(Fragment, null, renderList(days.value, (d) => {
          return openBlock(), createElementBlock("div", { key: d }, [
            createBaseVNode("h4", null, toDisplayString(d), 1),
            createBaseVNode("div", _hoisted_7$h, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(entries.value.filter((x) => day(x.created) === d), (e) => {
                return openBlock(), createElementBlock("button", {
                  key: e.src,
                  onClick: ($event) => __props.onPick(e.src)
                }, [
                  createBaseVNode("img", {
                    src: unref(mediaSrc)(e.src),
                    alt: e.name,
                    loading: "lazy",
                    draggable: "false"
                  }, null, 8, _hoisted_9$f)
                ], 8, _hoisted_8$h);
              }), 128))
            ])
          ]);
        }), 128))
      ]));
    };
  }
});
const _hoisted_1$10 = ["aria-label"];
const _hoisted_2$R = ["title"];
const _hoisted_3$E = { class: "cr-d3i-body" };
const _hoisted_4$t = { class: "cr-d3i-tabs" };
const _hoisted_5$q = ["disabled", "onClick"];
const _hoisted_6$l = ["disabled"];
const _hoisted_7$g = {
  key: 0,
  class: "cr-spinner cr-spinner-sm"
};
const _hoisted_8$g = ["src"];
const _hoisted_9$e = {
  key: 0,
  class: "cr-d3i-reupload"
};
const _hoisted_10$d = { class: "cr-d3i-drop-title" };
const _hoisted_11$8 = { class: "cr-d3i-drop-hint" };
const _hoisted_12$5 = {
  key: 1,
  class: "cr-d3i-box"
};
const _hoisted_13$4 = {
  key: 2,
  class: "cr-d3i-box cr-d3i-json"
};
const _hoisted_14$4 = { class: "cr-d3i-json-head" };
const _hoisted_15$2 = ["disabled"];
const _hoisted_16$1 = ["disabled", "placeholder"];
const _hoisted_17$1 = { class: "cr-d3i-modes" };
const _hoisted_18$1 = ["onClick"];
const _hoisted_19 = { key: 0 };
const _hoisted_20 = ["title"];
const _hoisted_21 = ["disabled"];
const _hoisted_22 = { key: 0 };
const _hoisted_23 = {
  key: 3,
  class: "cr-d3i-error"
};
const _hoisted_24 = ["disabled"];
const _sfc_main$19 = /* @__PURE__ */ defineComponent({
  __name: "SceneImportDialog",
  props: {
    nodeId: {},
    onClose: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const TABS = ["local", "history", "json"];
    const MODES = ["insert", "replace"];
    const state = useSceneImport((s) => s[props.nodeId]);
    const tab = ref("local");
    const local = ref("");
    const history = ref("");
    const json = ref("");
    const mode = ref("insert");
    const charactersOnly2 = ref(false);
    const uploading = ref(false);
    const error = ref("");
    const over = ref(false);
    const dialog = ref(null);
    const busy = computed(() => {
      var _a;
      return !!((_a = state.value) == null ? void 0 : _a.busy);
    });
    const image = computed(() => tab.value === "local" ? local.value : tab.value === "history" ? history.value : "");
    const people = computed(() => tab.value !== "json" && charactersOnly2.value);
    const ready = computed(() => !busy.value && !uploading.value && (tab.value === "json" ? !!json.value.trim() : !!image.value));
    const shownError = computed(() => {
      var _a, _b;
      return error.value || ((_a = state.value) == null ? void 0 : _a.error) || ((_b = state.value) == null ? void 0 : _b.warning);
    });
    onMounted(() => {
      var _a;
      return (_a = dialog.value) == null ? void 0 : _a.focus();
    });
    function pickTab(id) {
      tab.value = id;
      error.value = "";
    }
    async function upload2(file) {
      if (!file || !file.type.startsWith("image/")) return;
      uploading.value = true;
      error.value = "";
      try {
        local.value = await uploadFile(file, file.name);
      } catch (e) {
        error.value = e instanceof Error ? e.message : String(e);
      } finally {
        uploading.value = false;
      }
    }
    const chooseImage = async () => upload2(await chooseFile("image/*"));
    function drop(e) {
      var _a, _b;
      over.value = false;
      void upload2((_b = (_a = e.dataTransfer) == null ? void 0 : _a.files) == null ? void 0 : _b[0]);
    }
    async function chooseJson() {
      const file = await chooseFile(".json,application/json,text/json,text/plain");
      if (!file) return;
      try {
        json.value = await file.text();
      } catch {
        error.value = t("d3i.jsonReadFailed");
      }
    }
    function submit() {
      if (!ready.value) return;
      error.value = "";
      const source = tab.value === "json" ? { kind: "json", text: json.value } : { kind: "image", url: image.value, charactersOnly: charactersOnly2.value };
      void importScene(props.nodeId, source, mode.value).then((ok) => {
        if (ok) props.onClose();
      });
    }
    function down(e) {
      if (e.target === e.currentTarget) props.onClose();
    }
    function key(e) {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      props.onClose();
    }
    return (_ctx, _cache) => {
      return openBlock(), createBlock(Teleport, {
        to: unref(portalTarget)()
      }, [
        createBaseVNode("div", {
          class: "cr-dialog-mask cr-d3i-mask d3-scope",
          onPointerdown: down,
          onKeydown: key
        }, [
          createBaseVNode("div", {
            ref_key: "dialog",
            ref: dialog,
            class: "cr-d3i",
            role: "dialog",
            "aria-label": unref(t)("d3i.title"),
            tabindex: "-1"
          }, [
            createBaseVNode("header", null, [
              createBaseVNode("b", null, toDisplayString(unref(t)("d3i.title")), 1),
              createBaseVNode("button", {
                class: "cr-d3i-close",
                title: unref(t)("d3i.close"),
                onClick: _cache[0] || (_cache[0] = //@ts-ignore
                (...args) => __props.onClose && __props.onClose(...args))
              }, [
                createVNode(unref(IconClose), { size: 14 })
              ], 8, _hoisted_2$R)
            ]),
            createBaseVNode("div", _hoisted_3$E, [
              createBaseVNode("nav", _hoisted_4$t, [
                (openBlock(), createElementBlock(Fragment, null, renderList(TABS, (id) => {
                  return createBaseVNode("button", {
                    key: id,
                    class: normalizeClass({ "is-active": tab.value === id }),
                    disabled: busy.value,
                    onClick: ($event) => pickTab(id)
                  }, toDisplayString(unref(t)(`d3i.tab.${id}`)), 11, _hoisted_5$q);
                }), 64))
              ]),
              tab.value === "local" ? (openBlock(), createElementBlock("button", {
                key: 0,
                class: normalizeClass(["cr-d3i-drop", { "has-image": local.value, "is-over": over.value }]),
                disabled: busy.value || uploading.value,
                onClick: chooseImage,
                onDragover: _cache[1] || (_cache[1] = withModifiers(($event) => over.value = true, ["prevent"])),
                onDragleave: _cache[2] || (_cache[2] = ($event) => over.value = false),
                onDrop: withModifiers(drop, ["prevent"])
              }, [
                uploading.value ? (openBlock(), createElementBlock("span", _hoisted_7$g)) : local.value ? (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                  createBaseVNode("img", {
                    src: unref(mediaSrc)(local.value),
                    alt: "",
                    draggable: "false"
                  }, null, 8, _hoisted_8$g),
                  !busy.value ? (openBlock(), createElementBlock("span", _hoisted_9$e, toDisplayString(unref(t)("d3i.reupload")), 1)) : createCommentVNode("", true)
                ], 64)) : (openBlock(), createElementBlock(Fragment, { key: 2 }, [
                  createBaseVNode("span", _hoisted_10$d, [
                    createBaseVNode("u", null, toDisplayString(unref(t)("d3i.clickUpload")), 1),
                    createTextVNode(" " + toDisplayString(unref(t)("d3i.or")) + " " + toDisplayString(unref(t)("d3i.dragUpload")), 1)
                  ]),
                  createBaseVNode("span", _hoisted_11$8, toDisplayString(unref(t)("d3i.uploadHint")), 1)
                ], 64))
              ], 42, _hoisted_6$l)) : createCommentVNode("", true),
              tab.value === "history" ? (openBlock(), createElementBlock("div", _hoisted_12$5, [
                createVNode(_sfc_main$1a, {
                  picked: history.value,
                  onPick: _cache[3] || (_cache[3] = (url) => history.value = url)
                }, null, 8, ["picked"])
              ])) : createCommentVNode("", true),
              tab.value === "json" ? (openBlock(), createElementBlock("div", _hoisted_13$4, [
                createBaseVNode("div", _hoisted_14$4, [
                  createBaseVNode("span", null, toDisplayString(unref(t)("d3i.jsonHint")), 1),
                  createBaseVNode("button", {
                    class: "cr-d3i-small",
                    disabled: busy.value,
                    onClick: chooseJson
                  }, toDisplayString(unref(t)("d3i.chooseFile")), 9, _hoisted_15$2)
                ]),
                withDirectives(createBaseVNode("textarea", {
                  "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => json.value = $event),
                  disabled: busy.value,
                  spellcheck: "false",
                  placeholder: unref(t)("d3i.jsonPlaceholder")
                }, null, 8, _hoisted_16$1), [
                  [vModelText, json.value]
                ])
              ])) : createCommentVNode("", true),
              createBaseVNode("div", _hoisted_17$1, [
                createBaseVNode("span", null, toDisplayString(unref(t)("d3i.modeLabel")), 1),
                createBaseVNode("div", null, [
                  (openBlock(), createElementBlock(Fragment, null, renderList(MODES, (m) => {
                    return createBaseVNode("button", {
                      key: m,
                      class: normalizeClass({ "is-on": mode.value === m }),
                      onClick: ($event) => mode.value = m
                    }, [
                      createBaseVNode("span", {
                        class: normalizeClass(["cr-d3i-radio", { "is-on": mode.value === m }])
                      }, [
                        mode.value === m ? (openBlock(), createElementBlock("i", _hoisted_19)) : createCommentVNode("", true)
                      ], 2),
                      createBaseVNode("span", null, [
                        createBaseVNode("b", null, toDisplayString(unref(t)(`d3i.${m}.title`)), 1),
                        createBaseVNode("small", {
                          title: unref(t)(`d3i.${m}.desc`)
                        }, toDisplayString(unref(t)(`d3i.${m}.desc`)), 9, _hoisted_20)
                      ])
                    ], 10, _hoisted_18$1);
                  }), 64))
                ]),
                tab.value !== "json" ? (openBlock(), createElementBlock("button", {
                  key: 0,
                  class: normalizeClass(["cr-d3i-people", { "is-on": charactersOnly2.value }]),
                  disabled: busy.value,
                  onClick: _cache[5] || (_cache[5] = ($event) => charactersOnly2.value = !charactersOnly2.value)
                }, [
                  createBaseVNode("span", {
                    class: normalizeClass(["cr-d3i-radio", { "is-on": charactersOnly2.value }])
                  }, [
                    charactersOnly2.value ? (openBlock(), createElementBlock("i", _hoisted_22)) : createCommentVNode("", true)
                  ], 2),
                  createBaseVNode("b", null, toDisplayString(unref(t)("d3i.charactersOnly")), 1),
                  createBaseVNode("small", null, toDisplayString(unref(t)("d3i.charactersOnlyDesc")), 1)
                ], 10, _hoisted_21)) : createCommentVNode("", true)
              ]),
              shownError.value ? (openBlock(), createElementBlock("div", _hoisted_23, toDisplayString(shownError.value), 1)) : createCommentVNode("", true)
            ]),
            createBaseVNode("footer", null, [
              createBaseVNode("span", null, toDisplayString(unref(t)(tab.value === "json" ? "d3i.jsonCloseHint" : people.value ? "d3i.peopleCloseHint" : "d3i.sceneCloseHint")), 1),
              createBaseVNode("button", {
                class: "cr-d3i-go",
                disabled: !ready.value,
                onClick: submit
              }, [
                busy.value ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
                  _cache[6] || (_cache[6] = createBaseVNode("span", { class: "cr-spinner cr-spinner-sm" }, null, -1)),
                  createTextVNode(toDisplayString(unref(t)("d3i.analyzing")), 1)
                ], 64)) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                  createTextVNode(toDisplayString(unref(t)(tab.value === "json" ? "d3i.importJson" : people.value ? "d3i.makeMeshes" : "d3i.makeLayout")), 1)
                ], 64))
              ], 8, _hoisted_24)
            ])
          ], 8, _hoisted_1$10)
        ], 32)
      ], 8, ["to"]);
    };
  }
});
const _hoisted_1$$ = { key: 0 };
const _hoisted_2$Q = ["title"];
const _hoisted_3$D = {
  key: 0,
  class: "cr-spinner cr-spinner-sm"
};
const _sfc_main$18 = /* @__PURE__ */ defineComponent({
  __name: "ImportButton",
  setup(__props) {
    const IconImport = icon(18, ["rect", { x: 2.5, y: 4, width: 12, height: 11, rx: 2 }], "M2.5 12.5l3.5-3 3 2.5 2-1.5 3.5 3", "M16 2.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z");
    const nodeId = useDirector((s) => s.nodeId);
    const jobs = useSceneImport();
    const busy = computed(() => {
      var _a;
      return nodeId.value ? (_a = jobs.value[nodeId.value]) == null ? void 0 : _a.busy : false;
    });
    const open = ref(false);
    const close = () => {
      open.value = false;
    };
    return (_ctx, _cache) => {
      return unref(nodeId) ? (openBlock(), createElementBlock("div", _hoisted_1$$, [
        createBaseVNode("button", {
          class: normalizeClass(["d3-nav-btn", { "is-on": open.value }]),
          title: unref(t)("d3i.title"),
          onClick: _cache[0] || (_cache[0] = ($event) => open.value = true)
        }, [
          busy.value ? (openBlock(), createElementBlock("span", _hoisted_3$D)) : (openBlock(), createBlock(unref(IconImport), { key: 1 }))
        ], 10, _hoisted_2$Q),
        open.value ? (openBlock(), createBlock(_sfc_main$19, {
          key: 0,
          "node-id": unref(nodeId),
          "on-close": close
        }, null, 8, ["node-id"])) : createCommentVNode("", true)
      ])) : createCommentVNode("", true);
    };
  }
});
const _hoisted_1$_ = { class: "d3-cam-grid" };
const _hoisted_2$P = ["onClick"];
const _sfc_main$17 = /* @__PURE__ */ defineComponent({
  __name: "AddCameraPanel",
  setup(__props) {
    const CameraGlyph = () => h("svg", { width: 28, height: 20, viewBox: "0 0 28 20", fill: "none", stroke: "currentColor", "stroke-width": 1.4, "aria-hidden": "true" }, [
      h("rect", { x: 3, y: 5, width: 14, height: 10, rx: 2 }),
      h("path", { d: "M17 8.5l6-3v9l-6-3" })
    ]);
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$_, [
        createBaseVNode("button", {
          class: "d3-cam-tile",
          onClick: _cache[0] || (_cache[0] = ($event) => unref(addCameraFrom)(unref(cameraFromView)()))
        }, [
          createVNode(CameraGlyph),
          createBaseVNode("span", null, toDisplayString(unref(t)("d3.camFromView")), 1)
        ]),
        (openBlock(true), createElementBlock(Fragment, null, renderList(unref(CAMERA_PRESETS), (p) => {
          return openBlock(), createElementBlock("button", {
            key: p.id,
            class: "d3-cam-tile",
            onClick: ($event) => unref(addCameraFrom)({ position: p.position, lookAt: p.lookAt, fov: p.fov })
          }, [
            createVNode(CameraGlyph),
            createBaseVNode("span", null, toDisplayString(unref(t)(`d3.cam.${p.id}`)), 1)
          ], 8, _hoisted_2$P);
        }), 128))
      ]);
    };
  }
});
const HALF_SENSOR = 12;
const LENSES = [14, 18, 24, 35, 50, 85, 135];
const fovToFocal = (fov) => HALF_SENSOR / Math.tan(fov * Math.PI / 360);
const focalToFov = (mm) => Math.round(360 / Math.PI * Math.atan(HALF_SENSOR / mm) * 10) / 10;
const nearestLens = (fov) => {
  const mm = fovToFocal(fov);
  return LENSES.reduce((best, l) => Math.abs(Math.log(l / mm)) < Math.abs(Math.log(best / mm)) ? l : best);
};
const VERTEX = `
#include <common>
#include <skinning_pars_vertex>
varying float vDepth;
void main() {
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vDepth = -mvPosition.z;
}`;
const FRAGMENT = `
uniform float uNear;
uniform float uFar;
varying float vDepth;
void main() {
  float d = clamp((uFar - vDepth) / (uFar - uNear), 0.0, 1.0);
  gl_FragColor = vec4(vec3(d * d * (3.0 - 2.0 * d) * 0.25 + d * 0.75), 1.0);
}`;
const BLACK = new Color("#000000");
function depthRange(camera, bounds, floor) {
  const radius2 = Math.max(bounds.radius, floor);
  const center = camera.distanceTo(bounds.center);
  const near = Math.max(0, center - radius2 * 1.1);
  return { near, far: Math.max(near + floor, center + radius2 * 1.6) };
}
class DepthPass {
  constructor(engine) {
    __publicField(this, "material", new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { uNear: { value: 0 }, uFar: { value: 10 } } }));
    this.engine = engine;
  }
  bounds() {
    const box = new Box3();
    const { sync } = this.engine;
    for (const map of [sync.characters, sync.props]) for (const entry of map.values()) if (entry.group.visible) box.expandByObject(entry.group);
    if (box.isEmpty()) box.setFromCenterAndSize(this.engine.root.getWorldPosition(new Vector3()), new Vector3(6, 3, 6).multiplyScalar(this.engine.root.scale.x));
    return box.getBoundingSphere(new Sphere());
  }
  render(cameraId, width, height) {
    var _a;
    const { scene: scene2, sync } = this.engine;
    const source = ((_a = sync.cameras.get(cameraId)) == null ? void 0 : _a.camera) ?? this.engine.editorCamera;
    const range = depthRange(source.getWorldPosition(new Vector3()), this.bounds(), 4 * this.engine.root.scale.x);
    this.material.uniforms.uNear.value = range.near;
    this.material.uniforms.uFar.value = range.far;
    const background = scene2.background;
    scene2.background = BLACK;
    scene2.overrideMaterial = this.material;
    try {
      return this.engine.shots.render(cameraId, width, height, "none");
    } finally {
      scene2.overrideMaterial = null;
      scene2.background = background;
    }
  }
  dispose() {
    this.material.dispose();
  }
}
const EDGE$1 = 40;
function outlinePixels(gray, w, h2) {
  const out = new Uint8ClampedArray(w * h2);
  for (let y = 1; y < h2 - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const around = gray[i - w - 1] + gray[i - w] + gray[i - w + 1] + gray[i - 1] + gray[i + 1] + gray[i + w - 1] + gray[i + w] + gray[i + w + 1];
      out[i] = 8 * gray[i] - around > EDGE$1 ? 255 : 0;
    }
  }
  return out;
}
async function outlineOf(url) {
  const img = await loadImage(url);
  const c = document.createElement("canvas");
  [c.width, c.height] = [img.naturalWidth, img.naturalHeight];
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const pixels = ctx.getImageData(0, 0, c.width, c.height);
  const gray = new Uint8ClampedArray(c.width * c.height);
  for (let i = 0; i < gray.length; i++) gray[i] = 0.299 * pixels.data[4 * i] + 0.587 * pixels.data[4 * i + 1] + 0.114 * pixels.data[4 * i + 2];
  const edges = outlinePixels(gray, c.width, c.height);
  for (let i = 0; i < edges.length; i++) {
    pixels.data.fill(edges[i], 4 * i, 4 * i + 3);
    pixels.data[4 * i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvasBlob(c, "image/png");
}
const KEY$1 = "comfytv.director3d.pref.";
async function readPref(key, fallback) {
  try {
    const raw = localStorage.getItem(KEY$1 + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}
async function writePref(key, value) {
  try {
    localStorage.setItem(KEY$1 + key, JSON.stringify(value));
  } catch {
  }
}
const PREF = "director-precise";
const usePrecise = create(() => ({ precise: false }));
void readPref(PREF, false).then((precise) => usePrecise.setState({ precise: precise === true }));
const isPrecise = () => usePrecise.getState().precise;
function setPrecise(next) {
  usePrecise.setState({ precise: next });
  void writePref(PREF, next);
}
const motionSeconds = (duration) => VIDEO_DURATIONS.filter((d) => d <= duration).at(-1) ?? VIDEO_DURATIONS[0];
const CONTROL_SIDE = 480;
const OUTLINE_GAP = 24;
function sized(id, aspect) {
  const [width, height] = sizeFor(aspect);
  const { nodes, edges, setGraph } = useReel.getState();
  setGraph(nodes.map((n) => n.id === id ? { ...n, measured: { width, height } } : n), edges);
  return id;
}
async function renderFrom(sourceId, aspect) {
  const settings = { ...defaultSettings(), ratio: AUTO_RATIO };
  const source = nodeById(sourceId);
  sized(sourceId, aspect);
  const precise = isPrecise();
  const prompt = precise ? toolPrompt("directorRender.precise", t("d3g.renderPromptPrecise")) : toolPrompt("directorRender", t("d3g.renderPrompt"));
  const outline = precise ? await uploadFile(await outlineOf(source.data.outputs[0]), `${source.data.name}-${t("d3g.outlineName")}.png`) : null;
  const render2 = sized(derive(nodeById(sourceId), "imageGen", { name: t("d3g.renderName"), prompt, settings, aspect }, false), aspect);
  if (!outline) return render2;
  const { addNode, link } = useReel.getState();
  const [w, h2] = sizeFor(aspect);
  const sheet = sized(addNode("image", freeNear({ x: source.position.x, y: source.position.y + h2 + OUTLINE_GAP }, w, h2, sourceId), { outputs: [outline], name: t("d3g.outlineName"), aspect }), aspect);
  link(sheet, render2);
  fitGeneration(render2, { image: 2 });
  return render2;
}
function videoFrom(sourceId, aspect, duration = VIDEO_DURATIONS[0]) {
  const settings = { ...defaultSettings(), mode: "image", ratio: AUTO_RATIO, duration };
  return sized(derive(nodeById(sourceId), "videoGen", { name: t("d3g.videoName"), prompt: t("d3g.videoPrompt"), settings, aspect }, false), aspect);
}
async function shotToImage(nodeId, camera, shot, aspect) {
  const id = sendShotToCanvas(nodeId, camera, shot, aspect);
  return id && renderFrom(id, aspect);
}
async function shotToVideo(nodeId, camera, shot, aspect) {
  const render2 = await shotToImage(nodeId, camera, shot, aspect);
  return render2 && videoFrom(render2, aspect);
}
async function motionReference(engine, nodeId, c, fps, onProgress) {
  const director = nodeById(nodeId);
  const aspect = c.aspectRatio ?? 16 / 9;
  const seconds = motionSeconds(c.animation.duration);
  const cameraId = mainCamera(c).id;
  const playback = Playback.of(engine);
  await engine.whenLoaded();
  playback.seek(0);
  const { width, height } = shotSize(aspect);
  const first = await uploadShot(await engine.shots.image(cameraId, width, height, "none"), `${director.data.name}-${t("d3g.firstFrame")}`);
  const depth = new DepthPass(engine);
  try {
    const rec = await recordAnimation(engine, c, shortSide(aspect, CONTROL_SIDE), fps, onProgress, seconds, (id, w, h2) => depth.render(id, w, h2));
    const url = await uploadFile(rec.blob, `3d-director-depth-${Date.now()}.mp4`);
    const depthId = sized(addChild(nodeId, "video", { outputs: [url], name: t("d3g.depthName", director.data.name), aspect, op: { type: "motion", kind: "depth", size: CONTROL_SIDE } }), aspect);
    const shot = sized(addChild(nodeId, "image", { outputs: [first], name: t("d3g.firstFrameName", director.data.name), aspect }), aspect);
    const render2 = await renderFrom(shot, aspect);
    const video = videoFrom(render2, aspect, seconds);
    useReel.getState().link(depthId, video);
    fitGeneration(video, { image: 1, video: 1 });
    return { depth: depthId, shot, render: render2, video };
  } finally {
    depth.dispose();
  }
}
function editor() {
  const { engine, nodeId, composition } = useDirector.getState();
  if (!engine || !nodeId || !composition) throw new Error(t("d3g.editorClosed"));
  return { engine, nodeId, composition };
}
function addLight(kind, patch = {}) {
  editor();
  const off = LIGHT_DEFAULTS[kind].position;
  const hung = { ...scene(), props: scene().props.map((p) => isLight(p.assetId) ? { ...p, position: { ...p.position, x: p.position.x - off.x, z: p.position.z - off.z } } : p) };
  const at = clearOfLights(hung, spotAt());
  addPropHere(kind, { ...LIGHT_DEFAULTS[kind], position: { x: at.x + off.x, y: off.y, z: at.z + off.z }, ...patch });
  return useDirector.getState().selected[0];
}
function setLighting(lighting, transient = false) {
  editor();
  commit({ ...scene(), environment: { ...scene().environment, lighting } }, transient);
}
function setLens(cameraId, mm) {
  editor();
  patchEntity({ kind: "camera", id: cameraId }, { fov: focalToFov(mm) });
}
function frameCamera(cameraId) {
  editor();
  viewToCamera(cameraId);
}
function madeFrom(id, director) {
  const ids = [];
  const walk = (at) => {
    if (at === director || ids.includes(at)) return;
    ids.push(at);
    for (const up of upstream(at)) walk(up.id);
  };
  walk(id);
  return ids;
}
function revealOnCanvas(ids) {
  useDirector.getState().close();
  setTimeout(() => focusOn(ids), 60);
}
const created = (ids, text) => useDirector.getState().notify(text, { label: t("d3g.view"), run: () => revealOnCanvas(ids) });
let lastSent = { key: "", at: 0 };
const AGAIN_MS = 2500;
async function shotToGeneration(cameraId, shotId, kind) {
  const { nodeId, composition } = editor();
  const camera = composition.cameras.find((c) => c.id === cameraId);
  const shot = camera == null ? void 0 : camera.screenshots.find((s) => s.id === shotId);
  const key = `${shotId}:${kind}`;
  if (!camera || !shot || useDirector.getState().rendering !== null || lastSent.key === key && Date.now() - lastSent.at < AGAIN_MS) return null;
  lastSent = { key, at: Date.now() };
  const { width, height } = shotSize(composition.aspectRatio);
  useDirector.setState({ rendering: 0 });
  try {
    const id = await (kind === "video" ? shotToVideo : shotToImage)(nodeId, camera, shot, width / height);
    if (id) created(madeFrom(id, nodeId), t("d3g.created"));
    return id;
  } finally {
    useDirector.setState({ rendering: null });
  }
}
async function exportMotionReference(fps = 30) {
  const { engine, nodeId, composition } = editor();
  if (useDirector.getState().rendering !== null) return null;
  useDirector.setState({ rendering: 0 });
  try {
    const made = await motionReference(engine, nodeId, composition, fps, (k) => useDirector.setState({ rendering: Math.min(0.99, k) }));
    useDirector.setState({ rendering: null });
    created([made.video, made.render, made.shot, made.depth], t("d3g.motionDone"));
    return made;
  } finally {
    useDirector.setState({ rendering: null });
  }
}
const usePano3d = create(() => ({}));
function pano3dGraph(panorama, tag) {
  return {
    m1: { class_type: "LoadImage", inputs: { image: annotated(panorama) } },
    m2: { class_type: "LoadMoGeModel", inputs: { model_name: "moge_2_vitl_normal_fp16.safetensors" } },
    m3: {
      class_type: "MoGePanoramaInference",
      inputs: { moge_model: ["m2", 0], image: ["m1", 0], resolution_level: 9, split_resolution: 512, merge_resolution: 1920, batch_size: 4, refine_steps: 3 }
    },
    m4: { class_type: "MoGePointMapToMesh", inputs: { moge_geometry: ["m3", 0], batch_index: 0, decimation: 2, discontinuity_threshold: 0.04, texture: true } },
    m5: { class_type: "SaveGLB", inputs: { mesh: ["m4", 0], filename_prefix: `comfytv/pano3d/${tag}` } }
  };
}
function meshSpace(url, panorama) {
  return { kind: "mesh", url, name: "pano3d.glb", format: "glb", shDegree: 0, position: vec$2(), rotation: vec$2(), scale: vec$2(1, 1, 1), groundSnap: true, sourcePanorama: panorama };
}
function splatSpace(url, name) {
  const format = name.split(".").pop().toLowerCase();
  return { kind: "splat", url, name, format, shDegree: 0, position: vec$2(), rotation: vec$2(180, 0, 0), scale: vec$2(1, 1, 1), groundSnap: true };
}
async function panoramaTo3d(nodeId, panorama) {
  const set = (promptId, error = "") => usePano3d.setState({ [nodeId]: { promptId, error } });
  set("pending");
  try {
    const promptId = await queuePrompt(pano3dGraph(panorama, nodeId));
    set(promptId);
    const [url] = await waitForFiles(promptId, "m5");
    deliver(nodeId, (c) => ({ ...c, environment: { ...c.environment, space: meshSpace(url, panorama) } }));
    set("");
  } catch (e) {
    set("", e instanceof Error ? e.message : String(e));
  }
}
const ACCEPT = MODEL_FORMATS.map((f) => `.${f}`).join(",");
const SPLAT_ACCEPT = SPLAT_FORMATS.map((f) => `.${f}`).join(",");
const SPLAT_PROPS = ["x", "y", "z", "scale_0", "scale_1", "scale_2", "rot_0", "rot_1", "rot_2", "rot_3", "opacity"];
const LARGE_SPLAT = 150 * 1024 * 1024;
function gaussianPly(header) {
  const h2 = header.toLowerCase();
  const all = (props) => props.every((p) => new RegExp(`(?:^|\\n)property\\s+[^\\n\\r]*\\s${p}(?:\\s|$)`).test(h2));
  const plain = all(SPLAT_PROPS) && (all(["f_dc_0", "f_dc_1", "f_dc_2"]) || all(["red", "green", "blue"]));
  const packed = h2.includes("element chunk") && all(["packed_position", "packed_rotation", "packed_scale", "packed_color"]);
  return h2.includes("ply") && h2.includes("element vertex") && (plain || packed);
}
async function splatFileOk(file, ext) {
  if (ext !== "ply") return true;
  const text = await file.slice(0, 262144).text().catch(() => "");
  const end = text.indexOf("end_header");
  return end >= 0 && gaussianPly(text.slice(0, end));
}
const loaded = () => new Promise((resolve) => {
  if (!useSplat.getState().loading) return resolve(!useSplat.getState().failed);
  const stop = useSplat.subscribe((s) => {
    if (s.loading) return;
    stop();
    resolve(!s.failed);
  });
});
async function addSplat(file, ext) {
  var _a;
  const { notify } = useDirector.getState();
  if (!await splatFileOk(file, ext)) return notify(t("d3m.splat.notSplat"));
  const url = await upload(file, file.size >= LARGE_SPLAT ? t("d3m.splat.large") : void 0);
  if (!url) return;
  const before = scene().environment.space;
  commit({ ...scene(), environment: { ...scene().environment, space: splatSpace(url, file.name) } });
  if (await loaded()) return;
  if (((_a = scene().environment.space) == null ? void 0 : _a.url) === url) commit({ ...scene(), environment: { ...scene().environment, space: before } });
  notify(t("d3m.splat.loadFailed"));
}
async function upload(file, note) {
  const { notify } = useDirector.getState();
  notify(note ?? t("d3.uploading"));
  try {
    return await uploadFile(file, file.name);
  } catch (e) {
    notify(t("d3.uploadFailed", e instanceof Error ? e.message : String(e)));
    return null;
  }
}
async function uploadModel(asCharacter) {
  var _a;
  const file = await chooseFile(asCharacter ? ACCEPT : `${ACCEPT},${SPLAT_ACCEPT}`);
  if (!file) return;
  const ext = ((_a = file.name.split(".").pop()) == null ? void 0 : _a.toLowerCase()) ?? "";
  const splat = !asCharacter && SPLAT_FORMATS.includes(ext);
  if (!MODEL_FORMATS.includes(ext) && !splat) return useDirector.getState().notify(t("d3.unsupportedModel", MODEL_FORMATS.join(" / ")));
  if (splat) return addSplat(file, ext);
  const url = await upload(file);
  if (!url) return;
  const name = file.name;
  if (asCharacter) addCharacterHere("mannequin", { modelUrl: url, modelName: name, useMannequin: false });
  else addPropHere("model", { modelUrl: url, modelName: name, label: name.replace(/\.[^.]+$/, "") });
}
async function addImageBoard() {
  const file = await chooseFile("image/*");
  const imageUrl = file && await upload(file);
  if (imageUrl) addPropHere("image_board", { imageUrl });
}
const _hoisted_1$Z = { class: "d3-field" };
const _hoisted_2$O = { class: "d3-label" };
const _sfc_main$16 = /* @__PURE__ */ defineComponent({
  __name: "Field",
  props: {
    label: {}
  },
  setup(__props) {
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$Z, [
        createBaseVNode("div", _hoisted_2$O, [
          renderSlot(_ctx.$slots, "label", {}, () => [
            createTextVNode(toDisplayString(__props.label), 1)
          ]),
          renderSlot(_ctx.$slots, "extra")
        ]),
        renderSlot(_ctx.$slots, "default")
      ]);
    };
  }
});
const dragValue = (start, dx, step, shift2, alt) => Number((start + dx * step * (shift2 ? 10 : alt ? 0.1 : 1)).toFixed(2));
const _hoisted_1$Y = { class: "d3-num" };
const _hoisted_2$N = ["aria-label"];
const _hoisted_3$C = ["value"];
const _sfc_main$15 = /* @__PURE__ */ defineComponent({
  __name: "NumberBox",
  props: {
    value: {},
    onChange: {},
    step: { default: 0.1 },
    digits: { default: 2 },
    fixed: { type: Boolean },
    prefix: {},
    suffix: {},
    onDrag: {}
  },
  setup(__props) {
    const props = __props;
    const round = (n, digits) => String(Math.round(n * 10 ** digits) / 10 ** digits);
    const display = computed(() => props.fixed ? props.value.toFixed(props.digits) : round(props.value, props.digits));
    const text = ref(null);
    let shown2 = "";
    let cancelled = false;
    let dragging = null;
    function commit2() {
      const n = Number(text.value);
      if (!cancelled && text.value !== null && text.value !== shown2 && text.value.trim() !== "" && Number.isFinite(n)) props.onChange(n);
      cancelled = false;
      text.value = null;
    }
    function focus2(e) {
      const input = e.target;
      shown2 = display.value;
      text.value = shown2;
      requestAnimationFrame(() => input.select());
    }
    function key(e) {
      const input = e.currentTarget;
      if (e.key === "Enter") input.blur();
      if (e.key === "Escape") {
        cancelled = true;
        input.blur();
      }
    }
    function down(e) {
      var _a, _b;
      if (!props.onDrag || e.button !== 0) return;
      e.preventDefault();
      const el = e.currentTarget;
      const home = (_a = el.parentElement) == null ? void 0 : _a.closest("[tabindex]");
      if (home) home.focus();
      else (_b = document.activeElement) == null ? void 0 : _b.blur();
      el.setPointerCapture(e.pointerId);
      dragging = { id: e.pointerId, x: e.clientX, start: props.value, last: props.value };
    }
    function move(e) {
      var _a;
      const d = dragging;
      if (!d || d.id !== e.pointerId) return;
      const v = dragValue(d.start, e.clientX - d.x, props.step, e.shiftKey, e.altKey);
      if (v === d.last) return;
      d.last = v;
      (_a = props.onDrag) == null ? void 0 : _a.call(props, v, true);
    }
    function up(e) {
      var _a;
      const d = dragging;
      if (!d || d.id !== e.pointerId) return;
      dragging = null;
      if (d.last !== d.start) (_a = props.onDrag) == null ? void 0 : _a.call(props, d.last, false);
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("label", _hoisted_1$Y, [
        __props.prefix ? (openBlock(), createElementBlock("span", {
          key: 0,
          class: normalizeClass(__props.onDrag ? "d3-num-axis is-drag" : "d3-num-axis"),
          "aria-label": __props.onDrag ? unref(t)("d3.axisDrag", __props.prefix) : void 0,
          onPointerdown: down,
          onPointermove: move,
          onPointerup: up,
          onPointercancel: up,
          onLostpointercapture: up,
          onClick: _cache[0] || (_cache[0] = ($event) => __props.onDrag && $event.preventDefault())
        }, toDisplayString(__props.prefix), 43, _hoisted_2$N)) : createCommentVNode("", true),
        createBaseVNode("input", {
          value: text.value ?? display.value + (__props.suffix ?? ""),
          onFocus: focus2,
          onInput: _cache[1] || (_cache[1] = ($event) => text.value = $event.target.value),
          onBlur: commit2,
          onKeydown: key
        }, null, 40, _hoisted_3$C),
        renderSlot(_ctx.$slots, "keyButton")
      ]);
    };
  }
});
const _hoisted_1$X = ["onClick"];
const _sfc_main$14 = /* @__PURE__ */ defineComponent({
  __name: "Select",
  props: {
    value: {},
    options: {},
    onChange: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const anchor = ref(null);
    const open = ref(false);
    const current = computed(() => props.options.find((o) => o.value === props.value));
    function pick(v) {
      props.onChange(v);
      open.value = false;
    }
    return (_ctx, _cache) => {
      var _a;
      return openBlock(), createElementBlock(Fragment, null, [
        createBaseVNode("button", {
          ref_key: "anchor",
          ref: anchor,
          type: "button",
          class: "d3-select",
          onClick: _cache[0] || (_cache[0] = ($event) => open.value = !open.value)
        }, [
          createBaseVNode("span", null, toDisplayString(((_a = current.value) == null ? void 0 : _a.label) ?? ""), 1),
          createVNode(unref(IconChevron), { size: 12 })
        ], 512),
        createVNode(_sfc_main$1c, {
          anchor: anchor.value,
          open: open.value,
          placement: "bottom",
          class: "d3-menu",
          onClose: _cache[1] || (_cache[1] = ($event) => open.value = false)
        }, {
          default: withCtx(() => [
            (openBlock(true), createElementBlock(Fragment, null, renderList(__props.options, (o) => {
              return openBlock(), createElementBlock("button", {
                key: o.value,
                class: "cr-menu-item",
                onClick: ($event) => pick(o.value)
              }, [
                createBaseVNode("span", null, toDisplayString(o.label), 1),
                o.value === __props.value ? (openBlock(), createBlock(unref(IconCheck), {
                  key: 0,
                  size: 14
                })) : createCommentVNode("", true)
              ], 8, _hoisted_1$X);
            }), 128))
          ]),
          _: 1
        }, 8, ["anchor", "open"])
      ], 64);
    };
  }
});
const _hoisted_1$W = {
  key: 0,
  class: "d3-slider-label"
};
const _hoisted_2$M = ["min", "max", "step", "value"];
const _sfc_main$13 = /* @__PURE__ */ defineComponent({
  __name: "SliderRow",
  props: {
    label: {},
    value: {},
    min: {},
    max: {},
    step: { default: 1 },
    digits: { default: 0 },
    suffix: {},
    wide: { type: Boolean },
    onChange: {}
  },
  setup(__props) {
    const read = (e) => Number(e.target.value);
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", {
        class: normalizeClass(["d3-slider", { "is-wide": __props.wide }])
      }, [
        __props.label ? (openBlock(), createElementBlock("span", _hoisted_1$W, toDisplayString(__props.label), 1)) : createCommentVNode("", true),
        createBaseVNode("input", {
          type: "range",
          min: __props.min,
          max: __props.max,
          step: __props.step,
          value: __props.value,
          style: normalizeStyle({ "--pct": `${(__props.value - __props.min) / (__props.max - __props.min) * 100}%` }),
          onInput: _cache[0] || (_cache[0] = ($event) => __props.onChange(read($event), true)),
          onPointerup: _cache[1] || (_cache[1] = ($event) => __props.onChange(read($event), false)),
          onKeyup: _cache[2] || (_cache[2] = ($event) => __props.onChange(read($event), false))
        }, null, 44, _hoisted_2$M),
        createVNode(_sfc_main$15, {
          value: __props.value,
          digits: __props.digits,
          suffix: __props.suffix,
          onChange: _cache[3] || (_cache[3] = (n) => __props.onChange(Math.min(__props.max, Math.max(__props.min, n)), false))
        }, {
          keyButton: withCtx(() => [
            renderSlot(_ctx.$slots, "keyButton")
          ]),
          _: 3
        }, 8, ["value", "digits", "suffix"])
      ], 2);
    };
  }
});
const _hoisted_1$V = { class: "d3-tabs" };
const _hoisted_2$L = ["onClick"];
const _sfc_main$12 = /* @__PURE__ */ defineComponent({
  __name: "Tabs",
  props: {
    value: {},
    tabs: {},
    onChange: { type: Function }
  },
  setup(__props) {
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$V, [
        (openBlock(true), createElementBlock(Fragment, null, renderList(__props.tabs, (tab) => {
          return openBlock(), createElementBlock("button", {
            key: tab.id,
            class: normalizeClass({ "is-on": tab.id === __props.value }),
            onClick: ($event) => __props.onChange(tab.id)
          }, toDisplayString(tab.label), 11, _hoisted_2$L);
        }), 128))
      ]);
    };
  }
});
const _sfc_main$11 = /* @__PURE__ */ defineComponent({
  __name: "TextField",
  props: {
    value: {},
    onChange: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const text = ref(props.value);
    let focused = false;
    let cancelled = false;
    watch(() => props.value, (value) => {
      if (!focused) text.value = value;
    });
    function blur() {
      focused = false;
      if (!cancelled && text.value.trim() && text.value !== props.value) props.onChange(text.value.trim());
      else text.value = props.value;
      cancelled = false;
    }
    function key(e) {
      cancelled = e.key === "Escape";
      if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
    }
    return (_ctx, _cache) => {
      return withDirectives((openBlock(), createElementBlock("input", {
        "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => text.value = $event),
        class: "d3-text",
        onFocus: _cache[1] || (_cache[1] = ($event) => isRef(focused) ? focused.value = true : focused = true),
        onBlur: blur,
        onKeydown: key
      }, null, 544)), [
        [vModelText, text.value]
      ]);
    };
  }
});
const _hoisted_1$U = ["aria-checked", "aria-label"];
const _sfc_main$10 = /* @__PURE__ */ defineComponent({
  __name: "Toggle",
  props: {
    on: { type: Boolean },
    onChange: { type: Function },
    label: {}
  },
  setup(__props) {
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("button", {
        type: "button",
        role: "switch",
        "aria-checked": __props.on,
        "aria-label": __props.label,
        class: normalizeClass(["d3-toggle", { "is-on": __props.on }]),
        onClick: _cache[0] || (_cache[0] = ($event) => __props.onChange(!__props.on))
      }, [..._cache[1] || (_cache[1] = [
        createBaseVNode("i", null, null, -1)
      ])], 10, _hoisted_1$U);
    };
  }
});
const _hoisted_1$T = { class: "d3-field" };
const _hoisted_2$K = { class: "d3-label" };
const _hoisted_3$B = { class: "d3-vec" };
const _sfc_main$$ = /* @__PURE__ */ defineComponent({
  __name: "Vec3Field",
  props: {
    label: {},
    value: {},
    onChange: {},
    step: { default: 0.1 },
    digits: { default: 2 }
  },
  setup(__props) {
    const AXES = ["x", "y", "z"];
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$T, [
        createBaseVNode("div", _hoisted_2$K, toDisplayString(__props.label), 1),
        createBaseVNode("div", _hoisted_3$B, [
          (openBlock(), createElementBlock(Fragment, null, renderList(AXES, (k) => {
            return createVNode(_sfc_main$15, {
              key: k,
              prefix: k.toUpperCase(),
              value: __props.value[k],
              step: __props.step,
              digits: __props.digits,
              onChange: (n) => __props.onChange({ ...__props.value, [k]: n }, false),
              onDrag: (n, transient) => __props.onChange({ ...__props.value, [k]: n }, transient)
            }, {
              keyButton: withCtx(() => [
                renderSlot(_ctx.$slots, "keyButton")
              ]),
              _: 3
            }, 8, ["prefix", "value", "step", "digits", "onChange", "onDrag"]);
          }), 64))
        ])
      ]);
    };
  }
});
const _hoisted_1$S = { class: "d3-crowd-head" };
const _hoisted_2$J = { class: "d3-crowd-foot" };
const _sfc_main$_ = /* @__PURE__ */ defineComponent({
  __name: "Crowd",
  setup(__props) {
    const anchor = ref(null);
    const open = ref(false);
    const rows = ref(3);
    const cols = ref(3);
    const spacing = ref(1.2);
    const clamp2 = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
    function add() {
      addCrowdHere(rows.value, cols.value, spacing.value);
      open.value = false;
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock(Fragment, null, [
        createBaseVNode("button", {
          ref_key: "anchor",
          ref: anchor,
          class: normalizeClass(["d3-list-item", { "is-on": open.value }]),
          onClick: _cache[0] || (_cache[0] = ($event) => open.value = !open.value)
        }, [
          createVNode(unref(IconPersonSmall), { size: 16 }),
          createBaseVNode("span", null, toDisplayString(unref(t)("d3.crowd", rows.value, cols.value)), 1),
          createVNode(unref(IconChevronRight))
        ], 2),
        createVNode(_sfc_main$1c, {
          anchor: anchor.value,
          open: open.value,
          placement: "bottom",
          class: "d3-menu d3-crowd",
          onClose: _cache[5] || (_cache[5] = ($event) => open.value = false)
        }, {
          default: withCtx(() => [
            createBaseVNode("div", _hoisted_1$S, [
              createBaseVNode("b", null, toDisplayString(unref(t)("d3.crowdTitle")), 1),
              createBaseVNode("span", null, toDisplayString(unref(t)("d3.crowdTotal", rows.value * cols.value)), 1)
            ]),
            createBaseVNode("label", null, [
              createTextVNode(toDisplayString(unref(t)("d3.crowdRows")), 1),
              createVNode(unref(_sfc_main$15), {
                value: rows.value,
                digits: 0,
                onChange: _cache[1] || (_cache[1] = (n) => rows.value = clamp2(Math.round(n), 1, 10))
              }, null, 8, ["value"])
            ]),
            createBaseVNode("label", null, [
              createTextVNode(toDisplayString(unref(t)("d3.crowdCols")), 1),
              createVNode(unref(_sfc_main$15), {
                value: cols.value,
                digits: 0,
                onChange: _cache[2] || (_cache[2] = (n) => cols.value = clamp2(Math.round(n), 1, 10))
              }, null, 8, ["value"])
            ]),
            createBaseVNode("label", null, [
              createTextVNode(toDisplayString(unref(t)("d3.crowdSpacing")), 1),
              createVNode(unref(_sfc_main$15), {
                value: spacing.value,
                digits: 1,
                onChange: _cache[3] || (_cache[3] = (n) => spacing.value = clamp2(Math.round(n * 10) / 10, 0.1, 10))
              }, null, 8, ["value"])
            ]),
            createBaseVNode("div", _hoisted_2$J, [
              createBaseVNode("button", {
                onClick: _cache[4] || (_cache[4] = ($event) => open.value = false)
              }, toDisplayString(unref(t)("d3.cancel")), 1),
              createBaseVNode("button", {
                class: "d3-primary",
                onClick: add
              }, toDisplayString(unref(t)("d3.add")), 1)
            ])
          ]),
          _: 1
        }, 8, ["anchor", "open"])
      ], 64);
    };
  }
});
const _hoisted_1$R = ["aria-expanded"];
const _hoisted_2$I = {
  key: 0,
  class: "d3-fold"
};
const _sfc_main$Z = /* @__PURE__ */ defineComponent({
  __name: "Fold",
  props: {
    id: {},
    open: {},
    onToggle: { type: Function },
    label: {}
  },
  setup(__props) {
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock(Fragment, null, [
        createBaseVNode("button", {
          class: normalizeClass(["d3-list-item", { "is-on": __props.open === __props.id }]),
          "aria-expanded": __props.open === __props.id,
          onClick: _cache[0] || (_cache[0] = ($event) => __props.onToggle(__props.id))
        }, [
          renderSlot(_ctx.$slots, "icon"),
          createBaseVNode("span", null, toDisplayString(__props.label), 1),
          createVNode(unref(IconChevronRight))
        ], 10, _hoisted_1$R),
        __props.open === __props.id ? (openBlock(), createElementBlock("div", _hoisted_2$I, [
          renderSlot(_ctx.$slots, "default")
        ])) : createCommentVNode("", true)
      ], 64);
    };
  }
});
const _hoisted_1$Q = { class: "d3-list" };
const _hoisted_2$H = ["onClick"];
const _hoisted_3$A = ["onClick"];
const _hoisted_4$s = ["onClick"];
const _hoisted_5$p = ["onClick"];
const _sfc_main$Y = /* @__PURE__ */ defineComponent({
  __name: "AddCharacterPanel",
  setup(__props) {
    const open = ref(null);
    function toggle(id) {
      open.value = open.value === id ? null : id;
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$Q, [
        createBaseVNode("button", {
          class: "d3-list-item",
          onClick: _cache[0] || (_cache[0] = ($event) => unref(uploadModel)(true))
        }, [
          createVNode(unref(IconUpload), { size: 16 }),
          createBaseVNode("span", null, toDisplayString(unref(t)("d3.localUpload")), 1)
        ]),
        (openBlock(true), createElementBlock(Fragment, null, renderList(unref(BODIES), (b) => {
          return openBlock(), createElementBlock("button", {
            key: b.id,
            class: "d3-list-item",
            onClick: ($event) => unref(addCharacterHere)(b.id)
          }, [
            createVNode(unref(IconPersonSmall), { size: 16 }),
            createBaseVNode("span", null, toDisplayString(unref(t)(`d3.body.${b.id}`)), 1)
          ], 8, _hoisted_2$H);
        }), 128)),
        createVNode(_sfc_main$_),
        createVNode(_sfc_main$Z, {
          id: "geometry",
          open: open.value,
          label: unref(t)("d3.geometry"),
          onToggle: toggle
        }, {
          icon: withCtx(() => [
            createVNode(unref(IconCube), { size: 16 })
          ]),
          default: withCtx(() => [
            createBaseVNode("button", {
              class: "d3-list-item",
              onClick: _cache[1] || (_cache[1] = ($event) => unref(uploadModel)(false))
            }, [
              createVNode(unref(IconUpload), { size: 14 }),
              createBaseVNode("span", null, toDisplayString(unref(t)("d3.uploadFile")), 1)
            ]),
            (openBlock(true), createElementBlock(Fragment, null, renderList(unref(GEOMETRY_ASSETS), (id) => {
              return openBlock(), createElementBlock("button", {
                key: id,
                class: "d3-list-item",
                onClick: ($event) => unref(addPropHere)(id)
              }, [
                createVNode(unref(IconCube), { size: 14 }),
                createBaseVNode("span", null, toDisplayString(unref(t)(`d3.prop.${id}`)), 1)
              ], 8, _hoisted_3$A);
            }), 128)),
            createBaseVNode("button", {
              class: "d3-list-item",
              onClick: _cache[2] || (_cache[2] = ($event) => unref(addEmptyHere)())
            }, [
              createVNode(unref(IconEmpty)),
              createBaseVNode("span", null, toDisplayString(unref(t)("d3.addEmpty")), 1)
            ])
          ]),
          _: 1
        }, 8, ["open", "label"]),
        createVNode(_sfc_main$Z, {
          id: "props",
          open: open.value,
          label: unref(t)("d3.props"),
          onToggle: toggle
        }, {
          icon: withCtx(() => [
            createVNode(unref(IconProp), { size: 16 })
          ]),
          default: withCtx(() => [
            (openBlock(true), createElementBlock(Fragment, null, renderList(unref(LIBRARY_ASSETS), (id) => {
              return openBlock(), createElementBlock("button", {
                key: id,
                class: "d3-list-item",
                onClick: ($event) => unref(addPropHere)(id)
              }, [
                createVNode(unref(IconProp)),
                createBaseVNode("span", null, toDisplayString(unref(t)(`d3.prop.${id}`)), 1)
              ], 8, _hoisted_4$s);
            }), 128)),
            createBaseVNode("button", {
              class: "d3-list-item",
              onClick: _cache[3] || (_cache[3] = ($event) => unref(addImageBoard)())
            }, [
              createVNode(unref(IconImage), { size: 14 }),
              createBaseVNode("span", null, toDisplayString(unref(t)("d3.prop.image_board")), 1)
            ])
          ]),
          _: 1
        }, 8, ["open", "label"]),
        createVNode(_sfc_main$Z, {
          id: "lights",
          open: open.value,
          label: unref(t)("d3.lights"),
          onToggle: toggle
        }, {
          icon: withCtx(() => [
            createVNode(unref(IconLight), { size: 16 })
          ]),
          default: withCtx(() => [
            (openBlock(true), createElementBlock(Fragment, null, renderList(unref(LIGHT_ASSETS), (id) => {
              return openBlock(), createElementBlock("button", {
                key: id,
                class: "d3-list-item",
                onClick: ($event) => unref(addLight)(id)
              }, [
                createVNode(unref(IconLight)),
                createBaseVNode("span", null, toDisplayString(unref(t)(`d3.prop.${id}`)), 1)
              ], 8, _hoisted_5$p);
            }), 128))
          ]),
          _: 1
        }, 8, ["open", "label"])
      ]);
    };
  }
});
const _hoisted_1$P = {
  key: 0,
  class: "d3-aspect"
};
const _hoisted_2$G = { class: "d3-aspect-grid" };
const _hoisted_3$z = ["disabled", "onClick"];
const _hoisted_4$r = { class: "d3-aspect-box" };
const _sfc_main$X = /* @__PURE__ */ defineComponent({
  __name: "AspectPanel",
  setup(__props) {
    const ASPECT_LABELS = ["auto", "21:9", "16:9", "4:3", "1:1", "3:4", "9:16"];
    const composition = useDirector((s) => s.composition);
    function box(ar) {
      const [w, h2] = ar === null ? [30, 22] : ar >= 1 ? [34, 34 / ar] : [34 * ar, 34];
      return { width: `${w}px`, height: `${h2}px`, borderStyle: ar === null ? "dashed" : "solid" };
    }
    return (_ctx, _cache) => {
      return unref(composition) ? (openBlock(), createElementBlock("div", _hoisted_1$P, [
        createBaseVNode("div", _hoisted_2$G, [
          (openBlock(true), createElementBlock(Fragment, null, renderList(unref(ASPECTS), (ar, i) => {
            return openBlock(), createElementBlock("button", {
              key: i,
              disabled: !unref(composition).cameras.length,
              class: normalizeClass(["d3-aspect-tile", { "is-on": unref(composition).aspectRatio === ar }]),
              onClick: ($event) => unref(commit)({ ...unref(scene)(), aspectRatio: ar })
            }, [
              createBaseVNode("span", _hoisted_4$r, [
                createBaseVNode("i", {
                  style: normalizeStyle(box(ar))
                }, null, 4)
              ]),
              createBaseVNode("span", null, toDisplayString(ar === null ? unref(t)("d3.aspectAuto") : ASPECT_LABELS[i]), 1)
            ], 10, _hoisted_3$z);
          }), 128))
        ])
      ])) : createCommentVNode("", true);
    };
  }
});
const socketState = () => {
  var _a, _b;
  return ((_b = (_a = app.api) == null ? void 0 : _a.socket) == null ? void 0 : _b.readyState) ?? WebSocket.CLOSED;
};
const _hoisted_1$O = { class: "d3c" };
const _hoisted_2$F = { class: "d3c-chips" };
const _hoisted_3$y = {
  key: 0,
  class: "d3c-hint"
};
const _hoisted_4$q = ["placeholder"];
const _hoisted_5$o = {
  key: 1,
  class: "d3c-error"
};
const _hoisted_6$k = ["disabled"];
const _hoisted_7$f = { class: "d3c-actions" };
const _hoisted_8$f = ["disabled"];
const _hoisted_9$d = ["disabled"];
const _hoisted_10$c = ["disabled"];
const _hoisted_11$7 = ["disabled"];
const _hoisted_12$4 = { class: "d3c-trust-actions" };
const MCP_POLL_MS = 2e3;
const DEBUG_MS = 6e3;
const _sfc_main$W = /* @__PURE__ */ defineComponent({
  __name: "CodePanel",
  setup(__props) {
    var _a;
    const STATUS = {
      empty: "d3c.status.empty",
      storedUntrusted: "d3c.status.storedUntrusted",
      running: "d3c.status.running",
      error: "d3c.status.error",
      disabled: "d3c.status.disabled"
    };
    const saved = useDirector((s) => {
      var _a2;
      return (_a2 = s.composition) == null ? void 0 : _a2.plugin;
    });
    const plugin = usePlugin();
    const draft = ref(((_a = saved.value) == null ? void 0 : _a.code) ?? "");
    const trust = ref(false);
    const socket = ref(socketState());
    const now = ref(Date.now());
    const dirty = computed(() => {
      var _a2;
      return draft.value !== (((_a2 = saved.value) == null ? void 0 : _a2.code) ?? "");
    });
    const trusted = ref(isTrusted());
    const placeholder = computed(() => `const a = director.find('${t("d3.characterLabel", "A")}')
director.onFrame((dt) => { a.rotation.y += dt })`);
    const mcp = computed(() => {
      if (Math.max(now.value, plugin.value.agentAt) - plugin.value.agentAt < DEBUG_MS) return "debugging";
      return socket.value === WebSocket.OPEN ? "connected" : socket.value === WebSocket.CONNECTING ? "connecting" : "disconnected";
    });
    watch(() => {
      var _a2;
      return (_a2 = saved.value) == null ? void 0 : _a2.code;
    }, (code) => {
      draft.value = code ?? "";
    });
    useIntervalFn(() => {
      socket.value = socketState();
      now.value = Date.now();
    }, MCP_POLL_MS);
    function save() {
      commit({ ...scene(), plugin: { code: draft.value, enabled: true } });
      if (draft.value.trim() && !isTrusted()) trust.value = true;
    }
    function key(e) {
      if (!(e.ctrlKey || e.metaKey) || e.key !== "s") return;
      e.preventDefault();
      save();
    }
    function reset() {
      const { engine, composition, notify } = useDirector.getState();
      if (!engine) return notify(t("d3c.viewportNotReady"));
      syncPlugin(engine, composition, true);
    }
    function revoke() {
      setTrusted(false);
      trusted.value = isTrusted();
      syncPlugin(useDirector.getState().engine, scene(), true);
    }
    function run() {
      const { engine, composition, notify } = useDirector.getState();
      if (!setTrusted(true)) return notify(t("d3c.trustStorageFailed"));
      trusted.value = true;
      if (!engine) notify(t("d3c.viewportNotReady"));
      syncPlugin(engine, composition, true);
      trust.value = false;
    }
    return (_ctx, _cache) => {
      var _a2, _b;
      return openBlock(), createElementBlock("div", _hoisted_1$O, [
        createBaseVNode("div", _hoisted_2$F, [
          createBaseVNode("span", {
            class: normalizeClass(["d3c-chip", `is-${unref(plugin).status}`])
          }, toDisplayString(unref(t)(dirty.value ? "d3c.unsaved" : STATUS[unref(plugin).status])), 3),
          createBaseVNode("span", {
            class: normalizeClass(["d3c-chip", `is-mcp-${mcp.value}`])
          }, toDisplayString(unref(t)(`d3c.mcp.${mcp.value}`)), 3)
        ]),
        unref(plugin).status === "storedUntrusted" ? (openBlock(), createElementBlock("div", _hoisted_3$y, [
          createTextVNode(toDisplayString(unref(t)("d3c.untrustedHint")) + " ", 1),
          createBaseVNode("button", {
            onClick: _cache[0] || (_cache[0] = ($event) => trust.value = true)
          }, toDisplayString(unref(t)("d3c.trustRun")), 1)
        ])) : createCommentVNode("", true),
        withDirectives(createBaseVNode("textarea", {
          "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => draft.value = $event),
          class: "d3c-code",
          spellcheck: "false",
          placeholder: placeholder.value,
          onKeydown: key
        }, null, 40, _hoisted_4$q), [
          [vModelText, draft.value]
        ]),
        unref(plugin).status === "error" && unref(plugin).error ? (openBlock(), createElementBlock("div", _hoisted_5$o, toDisplayString(unref(plugin).error), 1)) : createCommentVNode("", true),
        createBaseVNode("button", {
          class: "d3-primary",
          disabled: !draft.value.trim() && !((_a2 = unref(saved)) == null ? void 0 : _a2.code),
          onClick: save
        }, toDisplayString(unref(t)("d3c.saveRun")), 9, _hoisted_6$k),
        createBaseVNode("div", _hoisted_7$f, [
          createBaseVNode("button", {
            disabled: !dirty.value,
            onClick: _cache[2] || (_cache[2] = ($event) => {
              var _a3;
              return draft.value = ((_a3 = unref(saved)) == null ? void 0 : _a3.code) ?? "";
            })
          }, toDisplayString(unref(t)("d3c.restore")), 9, _hoisted_8$f),
          createBaseVNode("button", {
            disabled: unref(plugin).status !== "running" && unref(plugin).status !== "error",
            onClick: reset
          }, toDisplayString(unref(t)("d3c.reset")), 9, _hoisted_9$d),
          createBaseVNode("button", {
            disabled: !((_b = unref(saved)) == null ? void 0 : _b.enabled),
            onClick: _cache[3] || (_cache[3] = ($event) => unref(commit)({ ...unref(scene)(), plugin: { code: unref(saved).code, enabled: false } }))
          }, toDisplayString(unref(t)("d3c.disable")), 9, _hoisted_10$c),
          createBaseVNode("button", {
            disabled: !trusted.value,
            onClick: revoke
          }, toDisplayString(unref(t)("d3c.revoke")), 9, _hoisted_11$7)
        ]),
        trust.value ? (openBlock(), createBlock(Teleport, {
          key: 2,
          to: unref(portalTarget)()
        }, [
          createBaseVNode("div", {
            class: "d3-sheet-mask d3-scope",
            onClick: _cache[6] || (_cache[6] = ($event) => trust.value = false)
          }, [
            createBaseVNode("div", {
              class: "d3c-trust",
              role: "dialog",
              onClick: _cache[5] || (_cache[5] = withModifiers(() => {
              }, ["stop"]))
            }, [
              createBaseVNode("b", null, toDisplayString(unref(t)("d3c.trustTitle")), 1),
              createBaseVNode("p", null, toDisplayString(unref(t)("d3c.trustDescription")), 1),
              createBaseVNode("div", _hoisted_12$4, [
                createBaseVNode("button", {
                  onClick: _cache[4] || (_cache[4] = ($event) => trust.value = false)
                }, toDisplayString(unref(t)("d3c.cancel")), 1),
                createBaseVNode("button", {
                  class: "is-primary",
                  onClick: run
                }, toDisplayString(unref(t)("d3c.trustRun")), 1)
              ])
            ])
          ])
        ], 8, ["to"])) : createCommentVNode("", true)
      ]);
    };
  }
});
const PANORAMA_IMAGE_PROMPT = "Remove every person from the reference image, so only the empty place is left: no people, no animals and no vehicles in the foreground. Show that empty place as a seamless 360 degree equirectangular panorama, 2:1, continuous horizon, no borders, keeping its architecture, style and lighting.";
const SEAM_BAND = 256;
const SEAM_FEATHER = 96;
const SEAM_DENOISE = 0.8;
const SIZE$1 = [2048, 1024];
const seed = () => Math.floor(Math.random() * 2 ** 31);
function roll(g, prefix, image, width, height) {
  const half = width / 2;
  g[`${prefix}a`] = { class_type: "ImageCrop", inputs: { image, width: half, height, x: half, y: 0 } };
  g[`${prefix}b`] = { class_type: "ImageCrop", inputs: { image, width: half, height, x: 0, y: 0 } };
  g[`${prefix}c`] = {
    class_type: "ImageStitch",
    inputs: { image1: [`${prefix}a`, 0], image2: [`${prefix}b`, 0], direction: "right", match_image_size: false, spacing_width: 0, spacing_color: "white" }
  };
  return [`${prefix}c`, 0];
}
function withSeamFix(g, sampler, save, [width, height]) {
  const s = g[sampler].inputs;
  const vae = g[g[save].inputs.images[0]].inputs.vae;
  const rolled = roll(g, "sr", g[save].inputs.images, width, height);
  Object.assign(g, {
    sm1: { class_type: "SolidMask", inputs: { value: 0, width, height } },
    sm2: { class_type: "SolidMask", inputs: { value: 1, width: SEAM_BAND, height } },
    sm3: { class_type: "FeatherMask", inputs: { mask: ["sm2", 0], left: SEAM_FEATHER, top: 0, right: SEAM_FEATHER, bottom: 0 } },
    sm4: { class_type: "MaskComposite", inputs: { destination: ["sm1", 0], source: ["sm3", 0], x: (width - SEAM_BAND) / 2, y: 0, operation: "add" } },
    se1: { class_type: "VAEEncode", inputs: { pixels: rolled, vae } },
    se2: { class_type: "SetLatentNoiseMask", inputs: { samples: ["se1", 0], mask: ["sm4", 0] } },
    se3: { class_type: "KSampler", inputs: { ...s, latent_image: ["se2", 0], seed: Number(s.seed) + 1, denoise: SEAM_DENOISE } },
    se4: { class_type: "VAEDecode", inputs: { samples: ["se3", 0], vae } },
    se5: { class_type: "ImageCompositeMasked", inputs: { destination: rolled, source: ["se4", 0], x: 0, y: 0, resize_source: false, mask: ["sm4", 0] } }
  });
  g[save].inputs.images = roll(g, "su", ["se5", 0], width, height);
}
async function panoramaGraph(reference) {
  const { graph: g, id } = await loadNamed("edit-qwen-image-2.1.api.json", "image", "prompt", "sampler", "decode", "save");
  g[id.image].inputs.image = annotated(reference);
  g[id.prompt].inputs.prompt = PANORAMA_IMAGE_PROMPT;
  g[id.sampler].inputs.seed = seed();
  g.l1 = { class_type: "EmptyLatentImage", inputs: { width: SIZE$1[0], height: SIZE$1[1], batch_size: 1 } };
  g[id.sampler].inputs.latent_image = ["l1", 0];
  withSeamFix(g, id.sampler, id.save, SIZE$1);
  return { graph: g, result: id.save };
}
async function generatePanorama(reference) {
  const { graph, result } = await panoramaGraph(reference);
  const [url] = await waitForFiles(await queuePrompt(graph), result);
  return url;
}
const _hoisted_1$N = ["aria-label"];
const _hoisted_2$E = ["title"];
const _hoisted_3$x = { class: "cr-d3i-body" };
const _hoisted_4$p = {
  key: 0,
  class: "cr-d3i-pano-hint"
};
const _hoisted_5$n = ["disabled"];
const _hoisted_6$j = { class: "cr-d3i-box" };
const _hoisted_7$e = { key: 0 };
const _hoisted_8$e = ["disabled"];
const GAP = 120;
const _sfc_main$V = /* @__PURE__ */ defineComponent({
  __name: "PanoramaSources",
  setup(__props) {
    const open = ref(null);
    const picked = ref("");
    const uploading = ref(false);
    const ai = computed(() => open.value === "ai");
    function pick(kind) {
      picked.value = "";
      open.value = kind;
    }
    function attach(nodeId, data, source) {
      var _a;
      const director = nodeById(nodeId);
      if (!director) return null;
      const [w] = sizeFor(2);
      const { addNode, link, setGraph } = useReel.getState();
      const id = addNode("image", { x: director.position.x - w - GAP, y: director.position.y }, { aspect: 2, ...data });
      const { nodes, edges } = useReel.getState();
      setGraph(nodes.map((n) => n.id === id ? { ...n, selected: false } : n), edges.filter((e) => e.target !== nodeId));
      link(id, nodeId);
      useReel.getState().patch(nodeId, { panorama: { url: ((_a = data.outputs) == null ? void 0 : _a[0]) ?? "", source, nodeId: id } });
      return id;
    }
    async function toInput(url) {
      const name = new URL(url, location.origin).searchParams.get("filename") ?? "panorama.png";
      return uploadFile(await (await fetch(mediaSrc(url))).blob(), name);
    }
    async function generate(nodeId, reference) {
      try {
        const input = await toInput(await generatePanorama(await toInput(reference)));
        attach(nodeId, { outputs: [input], name: t("d3i.pano.aiName") }, "image_to_panorama");
      } catch (e) {
        useDirector.getState().notify(e instanceof Error ? e.message : String(e));
      }
    }
    async function upload2() {
      const file = await chooseFile("image/*");
      if (!file) return;
      uploading.value = true;
      try {
        picked.value = await uploadFile(file, file.name);
      } finally {
        uploading.value = false;
      }
    }
    async function apply(url) {
      const { nodeId, notify } = useDirector.getState();
      if (!nodeId) return;
      const generating = ai.value;
      open.value = null;
      if (generating) {
        notify(t("d3i.pano.generating"));
        return generate(nodeId, url);
      }
      attach(nodeId, { outputs: [await toInput(url)], name: t("d3i.pano.historyName") }, "generation_history");
      notify(t("d3.panoramaConnected"));
    }
    function choose(url) {
      if (ai.value) picked.value = url;
      else if (url) void apply(url);
    }
    function down(e) {
      if (e.target === e.currentTarget) open.value = null;
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock(Fragment, null, [
        createBaseVNode("button", {
          class: "d3-list-item",
          onClick: _cache[0] || (_cache[0] = ($event) => pick("history"))
        }, [
          createVNode(unref(IconHistory), { size: 16 }),
          createBaseVNode("span", null, toDisplayString(unref(t)("d3i.pano.history")), 1)
        ]),
        createBaseVNode("button", {
          class: "d3-list-item",
          onClick: _cache[1] || (_cache[1] = ($event) => pick("ai"))
        }, [
          createVNode(unref(IconSpark)),
          createBaseVNode("span", null, toDisplayString(unref(t)("d3i.pano.ai")), 1)
        ]),
        open.value ? (openBlock(), createBlock(Teleport, {
          key: 0,
          to: unref(portalTarget)()
        }, [
          createBaseVNode("div", {
            class: "cr-dialog-mask cr-d3i-mask d3-scope",
            onPointerdown: down
          }, [
            createBaseVNode("div", {
              class: "cr-d3i cr-d3i-pano",
              role: "dialog",
              "aria-label": unref(t)(ai.value ? "d3i.pano.ai" : "d3i.pano.history")
            }, [
              createBaseVNode("header", null, [
                createBaseVNode("b", null, toDisplayString(unref(t)(ai.value ? "d3i.pano.ai" : "d3i.pano.history")), 1),
                createBaseVNode("button", {
                  class: "cr-d3i-close",
                  title: unref(t)("d3i.close"),
                  onClick: _cache[2] || (_cache[2] = ($event) => open.value = null)
                }, [
                  createVNode(unref(IconClose), { size: 14 })
                ], 8, _hoisted_2$E)
              ]),
              createBaseVNode("div", _hoisted_3$x, [
                ai.value ? (openBlock(), createElementBlock("p", _hoisted_4$p, toDisplayString(unref(t)("d3i.pano.aiHint")), 1)) : createCommentVNode("", true),
                ai.value && !picked.value ? (openBlock(), createElementBlock("button", {
                  key: 1,
                  class: "cr-d3i-small",
                  disabled: uploading.value,
                  onClick: upload2
                }, toDisplayString(uploading.value ? unref(t)("d3i.analyzing") : unref(t)("d3i.clickUpload")), 9, _hoisted_5$n)) : createCommentVNode("", true),
                createBaseVNode("div", _hoisted_6$j, [
                  createVNode(_sfc_main$1a, {
                    picked: picked.value,
                    onPick: choose
                  }, null, 8, ["picked"])
                ])
              ]),
              ai.value ? (openBlock(), createElementBlock("footer", _hoisted_7$e, [
                createBaseVNode("span", null, toDisplayString(unref(t)("d3i.pano.closeHint")), 1),
                createBaseVNode("button", {
                  class: "cr-d3i-go",
                  disabled: !picked.value,
                  onClick: _cache[3] || (_cache[3] = ($event) => apply(picked.value))
                }, toDisplayString(unref(t)("d3i.pano.generate")), 9, _hoisted_8$e)
              ])) : createCommentVNode("", true)
            ], 8, _hoisted_1$N)
          ], 32)
        ], 8, ["to"])) : createCommentVNode("", true)
      ], 64);
    };
  }
});
const _hoisted_1$M = { class: "d3-list" };
const _sfc_main$U = /* @__PURE__ */ defineComponent({
  __name: "PanoramaPanel",
  setup(__props) {
    const nodeId = useDirector((s) => s.nodeId);
    async function upload2() {
      const file = await chooseFile("image/*");
      if (!file || !nodeId.value) return;
      useDirector.getState().notify(t("d3.uploading"));
      await uploadPanorama(nodeId.value, file);
      useDirector.getState().notify(t("d3.panoramaConnected"));
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$M, [
        createBaseVNode("button", {
          class: "d3-list-item",
          onClick: upload2
        }, [
          createVNode(unref(IconUpload), { size: 16 }),
          createBaseVNode("span", null, toDisplayString(unref(t)("d3.localUpload")), 1)
        ]),
        createVNode(_sfc_main$V)
      ]);
    };
  }
});
const cameraMove = '你是导演台的运镜助手。根据用户的运镜描述、参考图（当前导演台视角）和场景数据，为主机位生成一条可编辑的运镜轨迹。\r\n坐标规则：单位米，Y 轴向上，地面 y=0，角色站在 position 上，头部约在 y=1.6。机位朝向由 look_at 决定。\r\n运镜规则：\r\n- 输出 2 到 12 个关键帧，t 为秒，从 0 开始，不超过时间轴时长，按时间递增。\r\n- 第一个关键帧从机位当前位置附近开始，除非描述明确要求换位置。\r\n- 机位离地不低于 0.3 米，离任何角色不少于 0.8 米。\r\n- 推拉、环绕、升降等动作要平滑，景别变化与描述一致；fov 在 20 到 80 之间。\r\n- 曲线运动（环绕、弧线）用 catmullRom，直线运动用 linear。\r\n只输出 JSON：{"interpolation":"catmullRom"|"linear","keyframes":[{"t":0,"position":[x,y,z],"look_at":[x,y,z],"fov":50}]}\r\n';
const RULES = fill(cameraMove);
const vec = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === "number" && Number.isFinite(n)) ? { x: v[0], y: v[1], z: v[2] } : null;
const r3$2 = (n) => Math.round(n * 1e3) / 1e3;
const rv = (v) => ({ x: r3$2(v.x), y: r3$2(Math.max(0.3, v.y)), z: r3$2(v.z) });
function sceneData(c) {
  const cam = mainCamera(c);
  return {
    ...summarizeScene(c),
    target_camera: { id: cam.id, label: cam.label, position: [cam.position.x, cam.position.y, cam.position.z], look_at: [cam.lookAt.x, cam.lookAt.y, cam.lookAt.z], fov: cam.fov },
    character_positions_m: c.characters.map((ch) => ({ id: ch.id, label: ch.label, position: [ch.position.x, ch.position.y, ch.position.z], facing_deg: ch.rotation.y })),
    duration_sec: c.animation.duration
  };
}
function parseKeys(text, duration) {
  const raw = extractJson(text);
  const keys = ((raw == null ? void 0 : raw.keyframes) ?? []).flatMap((k) => {
    const position = vec(k.position);
    const lookAt = vec(k.look_at);
    if (!position || !lookAt || typeof k.t !== "number") return [];
    return [{ time: r3$2(Math.min(duration, Math.max(0, k.t))), position: rv(position), lookAt: { x: r3$2(lookAt.x), y: r3$2(lookAt.y), z: r3$2(lookAt.z) }, fov: r3$2(Math.min(80, Math.max(20, k.fov ?? 50))) }];
  });
  if (keys.length < 2) throw new Error(t("d3m.ai.failed"));
  return { keys, interpolation: (raw == null ? void 0 : raw.interpolation) === "linear" ? "linear" : "catmullRom" };
}
async function aiCameraMove(prompt, cameraName) {
  const { engine, commit: commit2 } = useDirector.getState();
  const before = scene();
  const revision = sceneRevision(before);
  const shot = await engine.shots.image("__editor__", 1024, 576);
  const url = await uploadFile(shot, `director-ai-camera-${Date.now()}.jpg`);
  const text = `${prompt}

场景数据：
${JSON.stringify(sceneData(before))}`;
  const { keys, interpolation } = parseKeys(await ask$1(`${RULES}

运镜描述：${text}`, JSON_ONLY_SYSTEM, [url]), before.animation.duration);
  const current = scene();
  if (sceneRevision(current) !== revision) throw new Error(t("d3m.ai.sceneChanged"));
  const [base, { track }] = ensureTrack(current, mainCamera(current).id, cameraName);
  let keyframes = [];
  for (const k of keys) keyframes = upsertKey(keyframes, k);
  const next = { ...track, keyframes, interpolation, motionPathId: void 0, motionPath: void 0 };
  commit2(replaceTrack(base, "camera", next));
}
const _hoisted_1$L = ["disabled"];
const _hoisted_2$D = ["placeholder"];
const _hoisted_3$w = ["disabled"];
const _sfc_main$T = /* @__PURE__ */ defineComponent({
  __name: "AiCameraMove",
  props: {
    disabled: { type: Boolean }
  },
  setup(__props) {
    const anchor = ref(null);
    const open = ref(false);
    const prompt = ref("");
    const busy = ref(false);
    function close() {
      if (!busy.value) open.value = false;
    }
    async function run() {
      const { notify } = useDirector.getState();
      busy.value = true;
      try {
        await aiCameraMove(prompt.value.trim(), t("d3t.mainCamera"));
        notify(t("d3m.ai.success"));
        useTimeline.getState().set({ open: true });
        open.value = false;
      } catch (e) {
        notify(e instanceof Error && e.message === t("d3m.ai.sceneChanged") ? e.message : t("d3m.ai.failed"));
      } finally {
        busy.value = false;
      }
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock(Fragment, null, [
        createBaseVNode("button", {
          ref_key: "anchor",
          ref: anchor,
          class: "d3t-wide d3m-ai-btn",
          disabled: __props.disabled,
          onClick: _cache[0] || (_cache[0] = ($event) => open.value = !open.value)
        }, [
          _cache[3] || (_cache[3] = createBaseVNode("svg", {
            width: "14",
            height: "14",
            viewBox: "0 0 20 20",
            fill: "none",
            stroke: "currentColor",
            "stroke-width": "1.5"
          }, [
            createBaseVNode("path", { d: "M10 2.5l1.8 4.7 4.7 1.8-4.7 1.8L10 15.5l-1.8-4.7L3.5 9l4.7-1.8zM15.5 13.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" })
          ], -1)),
          createTextVNode(" " + toDisplayString(unref(t)("d3m.ai.button")), 1)
        ], 8, _hoisted_1$L),
        createVNode(_sfc_main$1c, {
          anchor: anchor.value,
          open: open.value,
          placement: "bottom",
          class: "d3-menu d3m-ai",
          onClose: close
        }, {
          default: withCtx(() => [
            createBaseVNode("b", null, toDisplayString(unref(t)("d3m.ai.title")), 1),
            createBaseVNode("p", null, toDisplayString(unref(t)("d3m.ai.desc")), 1),
            createBaseVNode("label", null, toDisplayString(unref(t)("d3m.ai.prompt")), 1),
            withDirectives(createBaseVNode("textarea", {
              "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => prompt.value = $event),
              placeholder: unref(t)("d3m.ai.placeholder"),
              rows: "4",
              onKeydown: _cache[2] || (_cache[2] = withModifiers(() => {
              }, ["stop"]))
            }, null, 40, _hoisted_2$D), [
              [vModelText, prompt.value]
            ]),
            createBaseVNode("ul", null, [
              createBaseVNode("li", null, toDisplayString(unref(t)("d3m.ai.reference")), 1),
              createBaseVNode("li", null, toDisplayString(unref(t)("d3m.ai.preset")), 1)
            ]),
            createBaseVNode("button", {
              class: "d3-primary",
              disabled: busy.value || !prompt.value.trim(),
              onClick: run
            }, [
              busy.value ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
                _cache[4] || (_cache[4] = createBaseVNode("span", { class: "cr-spinner cr-spinner-sm" }, null, -1)),
                createTextVNode(toDisplayString(unref(t)("d3m.ai.generating")), 1)
              ], 64)) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                createTextVNode(toDisplayString(unref(t)("d3m.ai.generate")), 1)
              ], 64))
            ], 8, _hoisted_3$w)
          ]),
          _: 1
        }, 8, ["anchor", "open"])
      ], 64);
    };
  }
});
const ECC_PER_BLOCK = [
  [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  [13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
];
const BLOCKS = [
  [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
];
const LEVELS = [0, 1, 2, 3];
const FORMAT_BITS = [1, 0, 3, 2];
const MAX_VERSION = 40;
function rawModules(version) {
  let n = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const align = Math.floor(version / 7) + 2;
    n -= (25 * align - 10) * align - 55;
    if (version >= 7) n -= 36;
  }
  return n;
}
const dataCodewords = (version, level2) => Math.floor(rawModules(version) / 8) - ECC_PER_BLOCK[level2][version - 1] * BLOCKS[level2][version - 1];
function multiply(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = z << 1 ^ (z >>> 7) * 285;
    z ^= (y >>> i & 1) * x;
  }
  return z;
}
function divisor(degree) {
  const out = Array(degree).fill(0);
  out[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      out[j] = multiply(out[j], root);
      if (j + 1 < degree) out[j] ^= out[j + 1];
    }
    root = multiply(root, 2);
  }
  return out;
}
function remainder(data, div) {
  const out = div.map(() => 0);
  for (const b of data) {
    const factor = b ^ out.shift();
    out.push(0);
    div.forEach((coef, i) => {
      out[i] ^= multiply(coef, factor);
    });
  }
  return out;
}
function interleave(data, version, level2) {
  const blocks = BLOCKS[level2][version - 1];
  const ecc = ECC_PER_BLOCK[level2][version - 1];
  const raw = Math.floor(rawModules(version) / 8);
  const short = blocks - raw % blocks;
  const shortLen = Math.floor(raw / blocks);
  const div = divisor(ecc);
  const parts = [];
  for (let i = 0, k = 0; i < blocks; i++) {
    const body = data.slice(k, k + shortLen - ecc + (i < short ? 0 : 1));
    k += body.length;
    const tail = remainder(body, div);
    if (i < short) body.push(0);
    parts.push(body.concat(tail));
  }
  const out = [];
  for (let i = 0; i < parts[0].length; i++) {
    parts.forEach((part, j) => {
      if (i !== shortLen - ecc || j >= short) out.push(part[i]);
    });
  }
  return out;
}
function alignment(version, size) {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const step = Math.floor((version * 8 + count * 3 + 5) / (count * 4 - 4)) * 2;
  const out = [6];
  for (let pos = size - 7; out.length < count; pos -= step) out.splice(1, 0, pos);
  return out;
}
const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => x * y % 2 + x * y % 3 === 0,
  (x, y) => (x * y % 2 + x * y % 3) % 2 === 0,
  (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0
];
function finderPatterns(history) {
  const n = history[1];
  const core = n > 0 && history[2] === n && history[3] === n * 3 && history[4] === n && history[5] === n;
  return (core && history[0] >= n * 4 && history[6] >= n ? 1 : 0) + (core && history[6] >= n * 4 && history[0] >= n ? 1 : 0);
}
function linePenalty(line) {
  const size = line.length;
  const history = [0, 0, 0, 0, 0, 0, 0];
  const add = (n) => {
    const run2 = history[0] === 0 ? n + size : n;
    history.pop();
    history.unshift(run2);
  };
  let result = 0;
  let color = false;
  let run = 0;
  for (const cell of line) {
    if (cell === color) {
      run++;
      if (run === 5) result += 3;
      else if (run > 5) result++;
      continue;
    }
    add(run);
    if (!color) result += finderPatterns(history) * 40;
    color = cell;
    run = 1;
  }
  if (color) {
    add(run);
    run = 0;
  }
  add(run + size);
  return result + finderPatterns(history) * 40;
}
class Grid {
  constructor(version, level2, size = version * 4 + 17) {
    __publicField(this, "modules");
    __publicField(this, "fixed");
    this.version = version;
    this.level = level2;
    this.size = size;
    this.modules = Array.from({ length: size }, () => Array(size).fill(false));
    this.fixed = Array.from({ length: size }, () => Array(size).fill(false));
    for (let i = 0; i < size; i++) {
      this.set(6, i, i % 2 === 0);
      this.set(i, 6, i % 2 === 0);
    }
    for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4]]) this.finder(x, y);
    const at = alignment(version, size);
    at.forEach((x, i) => at.forEach((y, j) => {
      if (!(i === 0 && j === 0 || i === 0 && j === at.length - 1 || i === at.length - 1 && j === 0)) this.align(x, y);
    }));
    this.format(0);
    this.versionInfo();
  }
  set(x, y, dark) {
    this.modules[y][x] = dark;
    this.fixed[y][x] = true;
  }
  finder(cx, cy) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        const [x, y] = [cx + dx, cy + dy];
        if (x >= 0 && x < this.size && y >= 0 && y < this.size) this.set(x, y, dist !== 2 && dist !== 4);
      }
    }
  }
  align(cx, cy) {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) this.set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }
  format(mask) {
    const data = FORMAT_BITS[this.level] << 3 | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = rem << 1 ^ (rem >>> 9) * 1335;
    const bits = (data << 10 | rem) ^ 21522;
    const bit = (i) => (bits >>> i & 1) !== 0;
    for (let i = 0; i <= 5; i++) this.set(8, i, bit(i));
    this.set(8, 7, bit(6));
    this.set(8, 8, bit(7));
    this.set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) this.set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) this.set(this.size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) this.set(8, this.size - 15 + i, bit(i));
    this.set(8, this.size - 8, true);
  }
  versionInfo() {
    if (this.version < 7) return;
    let rem = this.version;
    for (let i = 0; i < 12; i++) rem = rem << 1 ^ (rem >>> 11) * 7973;
    const bits = this.version << 12 | rem;
    for (let i = 0; i < 18; i++) {
      const dark = (bits >>> i & 1) !== 0;
      const a = this.size - 11 + i % 3;
      const b = Math.floor(i / 3);
      this.set(a, b, dark);
      this.set(b, a, dark);
    }
  }
  place(codewords) {
    let i = 0;
    for (let right = this.size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < this.size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const up = (right + 1 & 2) === 0;
          const y = up ? this.size - 1 - vert : vert;
          if (this.fixed[y][x] || i >= codewords.length * 8) continue;
          this.modules[y][x] = (codewords[i >>> 3] >>> 7 - (i & 7) & 1) !== 0;
          i++;
        }
      }
    }
  }
  mask(index) {
    for (let y = 0; y < this.size; y++) for (let x = 0; x < this.size; x++) if (!this.fixed[y][x] && MASKS[index](x, y)) this.modules[y][x] = !this.modules[y][x];
  }
  penalty() {
    const { size, modules } = this;
    let result = 0;
    for (const row2 of modules) result += linePenalty(row2);
    for (let x = 0; x < size; x++) result += linePenalty(modules.map((row2) => row2[x]));
    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const c = modules[y][x];
        if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) result += 3;
      }
    }
    const dark = modules.reduce((sum, row2) => sum + row2.filter(Boolean).length, 0);
    const total = size * size;
    return result + (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
  }
}
function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const used = (version2) => 4 + (version2 < 10 ? 8 : 16) + bytes.length * 8;
  let version = 1;
  while (version <= MAX_VERSION && used(version) > dataCodewords(version, 0) * 8) version++;
  if (version > MAX_VERSION) throw new Error("the text is too long for a QR code");
  const level2 = LEVELS.filter((l) => used(version) <= dataCodewords(version, l) * 8).at(-1);
  const bits = [];
  const push = (value, length) => {
    for (let i = length - 1; i >= 0; i--) bits.push(value >>> i & 1);
  };
  push(4, 4);
  push(bytes.length, version < 10 ? 8 : 16);
  for (const b of bytes) push(b, 8);
  const capacity = dataCodewords(version, level2) * 8;
  push(0, Math.min(4, capacity - bits.length));
  push(0, (8 - bits.length % 8) % 8);
  for (let pad = 236; bits.length < capacity; pad ^= 236 ^ 17) push(pad, 8);
  const data = Array.from({ length: bits.length / 8 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((v, b) => v << 1 | b, 0));
  const grid = new Grid(version, level2);
  grid.place(interleave(data, version, level2));
  let best = 0;
  let low = Infinity;
  for (let i = 0; i < MASKS.length; i++) {
    grid.mask(i);
    grid.format(i);
    const score = grid.penalty();
    if (score < low) [best, low] = [i, score];
    grid.mask(i);
  }
  grid.mask(best);
  grid.format(best);
  return grid.modules;
}
function qrPath(modules) {
  const ops = [];
  modules.forEach((row2, y) => {
    let start = null;
    row2.forEach((cell, x) => {
      if (!cell && start !== null) {
        ops.push(`M${start} ${y}h${x - start}v1H${start}z`);
        start = null;
        return;
      }
      if (x === row2.length - 1) {
        if (!cell) return;
        ops.push(start === null ? `M${x},${y} h1v1H${x}z` : `M${start},${y} h${x + 1 - start}v1H${start}z`);
        return;
      }
      if (cell && start === null) start = x;
    });
  });
  return ops.join("");
}
const _hoisted_1$K = ["height", "width", "viewBox"];
const _hoisted_2$C = ["d"];
const _hoisted_3$v = ["d"];
const _sfc_main$S = /* @__PURE__ */ defineComponent({
  __name: "Qr",
  props: {
    value: {},
    size: {}
  },
  setup(__props) {
    const props = __props;
    const modules = computed(() => qrMatrix(props.value));
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("svg", {
        height: __props.size,
        width: __props.size,
        viewBox: `0 0 ${modules.value.length} ${modules.value.length}`,
        role: "img"
      }, [
        createBaseVNode("path", {
          fill: "#FFFFFF",
          d: `M0,0 h${modules.value.length}v${modules.value.length}H0z`,
          "shape-rendering": "crispEdges"
        }, null, 8, _hoisted_2$C),
        createBaseVNode("path", {
          fill: "#000000",
          d: unref(qrPath)(modules.value),
          "shape-rendering": "crispEdges"
        }, null, 8, _hoisted_3$v)
      ], 8, _hoisted_1$K);
    };
  }
});
const SPEED = 5;
const LOOK_SPEED = Math.PI / 4;
const MAX_PITCH = Math.PI / 2 - 0.01;
const MAX_STEP = 0.08;
const FOV_TAU = 0.06;
const q = (a) => new Quaternion(a[0], a[1], a[2], a[3]).normalize();
const arr = (v) => v.toArray();
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : 0));
function level(rot) {
  const forward = new Vector3(0, 0, -1).applyQuaternion(rot);
  if (Math.abs(forward.y) > 1 - 1e-6) return rot;
  return new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(new Vector3(), forward, new Vector3(0, 1, 0)));
}
const smoothing = (stability, dt) => {
  const s = clamp(stability, 0, 1);
  return s <= 1e-6 ? 1 : 1 - Math.exp(-dt / (s * s * 0.4));
};
class VcamRig {
  constructor(start) {
    __publicField(this, "position");
    __publicField(this, "rotation");
    __publicField(this, "target");
    __publicField(this, "focus");
    __publicField(this, "phone", null);
    __publicField(this, "lastT", -Infinity);
    __publicField(this, "fov");
    __publicField(this, "fovTarget");
    __publicField(this, "held", false);
    this.position = new Vector3(start.position.x, start.position.y, start.position.z);
    this.focus = new Vector3(start.lookAt.x, start.lookAt.y, start.lookAt.z);
    this.rotation = this.facing(this.focus);
    this.target = this.rotation.clone();
    this.fov = this.fovTarget = clamp(start.fov, 15, 90);
  }
  facing(at) {
    if (at.distanceToSquared(this.position) < 1e-12) return new Quaternion();
    return new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(this.position, at, new Vector3(0, 1, 0)));
  }
  handle(p) {
    if (p.t <= this.lastT) return;
    const dt = Number.isFinite(this.lastT) ? clamp((p.t - this.lastT) / 1e3, 0, MAX_STEP) : 0;
    this.lastT = p.t;
    if (this.held) return;
    if (p.gyro) {
      const now = q(p.q);
      if (this.phone) {
        this.target.multiply(this.phone.clone().invert().multiply(now)).normalize();
        if (p.keepLevel) this.target = level(this.target);
        this.rotation.slerp(this.target, smoothing(p.stability, dt));
      }
      this.phone = now;
    } else {
      this.phone = null;
      const e = new Euler().setFromQuaternion(this.rotation, "YXZ");
      e.y -= clamp(p.look[0], -1, 1) * LOOK_SPEED * dt;
      e.x = clamp(e.x + clamp(p.look[1], -1, 1) * LOOK_SPEED * dt, -MAX_PITCH, MAX_PITCH);
      this.rotation.setFromEuler(e);
      if (p.keepLevel) this.rotation = level(this.rotation);
      this.target.copy(this.rotation);
    }
    const flat2 = (v) => v.applyQuaternion(this.rotation).setY(0).normalize();
    this.position.addScaledVector(flat2(new Vector3(1, 0, 0)), SPEED * clamp(p.joy[0], -1, 1) * dt);
    this.position.addScaledVector(flat2(new Vector3(0, 0, -1)), SPEED * clamp(p.joy[1], -1, 1) * dt);
    this.position.y += SPEED * clamp(p.elev, -1, 1) * dt;
  }
  hold(on) {
    this.held = on;
    this.target.copy(this.rotation);
    this.phone = null;
  }
  recenter() {
    this.rotation = this.facing(this.focus);
    this.target.copy(this.rotation);
    this.phone = null;
  }
  setFov(v) {
    this.fovTarget = clamp(v, 15, 90);
  }
  advance(dt) {
    if (this.fov === this.fovTarget) return false;
    this.fov += (this.fovTarget - this.fov) * (1 - Math.exp(-dt / FOV_TAU));
    if (Math.abs(this.fovTarget - this.fov) < 1e-3) this.fov = this.fovTarget;
    return true;
  }
  pose() {
    const p = this.position;
    return { position: { x: p.x, y: p.y, z: p.z }, quaternion: arr(this.rotation), fov: this.fov };
  }
}
const FPS = 30;
const MAX_BITRATE = 6e6;
function withLanHost(c, lanIp) {
  var _a;
  const parts = (c.candidate ?? "").split(" ");
  if (!lanIp || !((_a = parts[4]) == null ? void 0 : _a.endsWith(".local"))) return null;
  parts[0] = `${parts[0]}L`;
  parts[4] = lanIp;
  return { ...c, candidate: parts.join(" ") };
}
class VcamPublisher {
  constructor(canvas, lanIp, send2) {
    __publicField(this, "peer", new RTCPeerConnection({ iceServers: [] }));
    __publicField(this, "stream");
    this.lanIp = lanIp;
    this.send = send2;
    this.stream = canvas.captureStream(FPS);
    const track = this.stream.getVideoTracks()[0];
    track.contentHint = "motion";
    this.peer.addTransceiver(track, {
      direction: "sendonly",
      streams: [this.stream],
      sendEncodings: [{ maxBitrate: MAX_BITRATE, maxFramerate: FPS, scaleResolutionDownBy: Math.max(1, canvas.height / 1080) }]
    });
    this.peer.onicecandidate = (e) => {
      if (!e.candidate) return;
      const c = e.candidate.toJSON();
      this.send({ candidate: c });
      const lan = withLanHost(c, this.lanIp);
      if (lan) this.send({ candidate: lan });
    };
  }
  async start() {
    const offer = await this.peer.createOffer();
    await this.peer.setLocalDescription(offer);
    this.send({ type: "offer", sdp: offer.sdp });
  }
  async signal(s) {
    if ("candidate" in s) await this.peer.addIceCandidate(s.candidate).catch(() => {
    });
    else if (s.type === "answer") await this.peer.setRemoteDescription(s);
  }
  close() {
    this.stream.getTracks().forEach((tr) => tr.stop());
    this.peer.close();
  }
}
const CLOSE_UNAUTHORIZED = 4001;
const CLOSE_REPLACED = 4002;
const RETRY_BASE_MS = 500;
const RETRY_MAX_MS = 8e3;
function randomId(length) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => chars[b % chars.length]).join("");
}
class VcamSocket {
  constructor(role, session, token, on) {
    __publicField(this, "ws", null);
    __publicField(this, "retry", 0);
    __publicField(this, "cancelRetry", null);
    __publicField(this, "stopped", false);
    this.role = role;
    this.session = session;
    this.token = token;
    this.on = on;
  }
  connect() {
    this.stopped = false;
    this.open();
  }
  send(message) {
    var _a;
    if (((_a = this.ws) == null ? void 0 : _a.readyState) === WebSocket.OPEN) this.ws.send(JSON.stringify(message));
  }
  close() {
    var _a, _b;
    this.stopped = true;
    (_a = this.cancelRetry) == null ? void 0 : _a.call(this);
    (_b = this.ws) == null ? void 0 : _b.close(1e3);
    this.ws = null;
    this.on.status("closed");
  }
  open() {
    const url = new URL("/api/comfytv/director3d/vcam/ws", location.href);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    url.search = new URLSearchParams({ role: this.role, session: this.session, token: this.token }).toString();
    const ws = new WebSocket(url);
    this.ws = ws;
    this.on.status("connecting");
    ws.onopen = () => {
      this.retry = 0;
      this.on.status("open");
    };
    ws.onmessage = (e) => {
      let msg;
      try {
        msg = JSON.parse(String(e.data));
      } catch {
        return;
      }
      if (msg && typeof msg.type === "string") this.on.message(msg);
    };
    ws.onclose = (e) => {
      if (this.ws !== ws) return;
      this.ws = null;
      if (e.code === CLOSE_UNAUTHORIZED || e.code === CLOSE_REPLACED) return this.on.status("rejected");
      this.on.status("closed");
      if (!this.stopped) this.cancelRetry = useTimeoutFn(() => this.open(), Math.min(RETRY_MAX_MS, RETRY_BASE_MS * 2 ** this.retry++)).stop;
    };
  }
}
const SAMPLE_MS = 1e3 / 30;
const MOVE_TOLERANCE = 0.025;
const TURN_TOLERANCE = 0.01;
const FOV_TOLERANCE = 0.08;
class Take {
  constructor(at) {
    __publicField(this, "samples", []);
    __publicField(this, "started", performance.now());
    __publicField(this, "last", -Infinity);
    this.at = at;
  }
  push(pose, force = false) {
    const now = performance.now();
    if (!force && now - this.last < SAMPLE_MS) return;
    this.last = now;
    this.samples.push({ ms: now - this.started, pose });
  }
}
const r3$1 = (n) => Math.round(n * 1e3) / 1e3;
const v3$1 = (v) => new Vector3(v.x, v.y, v.z);
const p3 = (v) => ({ x: r3$1(v.x), y: r3$1(v.y), z: r3$1(v.z) });
const quat = (a) => new Quaternion(...a);
function split(count, error, tolerance) {
  const keep = /* @__PURE__ */ new Set([0, count - 1]);
  const visit = (from, to) => {
    let worst = tolerance;
    let at = -1;
    for (let i = from + 1; i < to; i++) {
      const e = error(from, to, i);
      if (e > worst) [worst, at] = [e, i];
    }
    if (at < 0) return;
    keep.add(at);
    visit(from, at);
    visit(at, to);
  };
  visit(0, count - 1);
  return keep;
}
function simplify(take, at) {
  var _a;
  const room = (MAX_DURATION - at) * 1e3;
  const samples = take.filter((s) => s.ms - take[0].ms <= room).map((s) => ({ ...s, ms: s.ms - take[0].ms }));
  const length = (((_a = samples.at(-1)) == null ? void 0 : _a.ms) ?? 0) / 1e3;
  if (samples.length < 2 || length < 1 / 30) return null;
  const turns = samples.map((s) => quat(s.pose.quaternion).normalize());
  for (let i = 1; i < turns.length; i++) if (turns[i].dot(turns[i - 1]) < 0) turns[i].set(-turns[i].x, -turns[i].y, -turns[i].z, -turns[i].w);
  const points = samples.map((s) => v3$1(s.pose.position));
  const moved = split(samples.length, (a, b, i) => new Line3(points[a], points[b]).closestPointToPoint(points[i], true, new Vector3()).distanceTo(points[i]), MOVE_TOLERANCE);
  const turned = split(samples.length, (a, b, i) => turns[a].clone().slerp(turns[b], (samples[i].ms - samples[a].ms) / Math.max(samples[b].ms - samples[a].ms, 1)).angleTo(turns[i]), TURN_TOLERANCE);
  const fovs = samples.map((s) => s.pose.fov);
  const zoomed = /* @__PURE__ */ new Set();
  if (fovs.some((f) => Math.abs(f - fovs[0]) > FOV_TOLERANCE)) {
    zoomed.add(0).add(fovs.length - 1);
    for (let i = 1; i < fovs.length - 1; i++) if (Math.abs(fovs[i] - (fovs[i - 1] + fovs[i + 1]) / 2) > FOV_TOLERANCE) zoomed.add(i);
  }
  const keys = [.../* @__PURE__ */ new Set([...moved, ...turned, ...zoomed])].sort((a, b) => a - b).map((i) => ({
    time: r3$1(at + samples[i].ms / 1e3),
    ...moved.has(i) && { position: p3(samples[i].pose.position) },
    ...turned.has(i) && { quaternion: turns[i].toArray() },
    ...zoomed.has(i) && { fov: r3$1(fovs[i]) }
  }));
  const anchors = [...moved].sort((a, b) => a - b);
  const path = anchors.map((i, k) => {
    const p = p3(samples[i].pose.position);
    const d = v3$1(samples[anchors[k + 1] ?? i].pose.position).sub(v3$1(samples[anchors[k - 1] ?? i].pose.position)).multiplyScalar(1 / 6);
    return {
      anchor: p,
      in: k > 0 ? { x: p.x - d.x, y: p.y - d.y, z: p.z - d.z } : void 0,
      out: k < anchors.length - 1 ? { x: p.x + d.x, y: p.y + d.y, z: p.z + d.z } : void 0,
      handleMode: "asymmetric",
      timeRatio: samples[i].ms / 1e3 / length
    };
  });
  return { keys, path, length };
}
function importTake(c, take, cameraId, trackName) {
  const done = simplify(take.samples, take.at);
  if (!done) return null;
  const first = take.samples[0].pose;
  const rotation = quat(first.quaternion);
  const ahead = new Vector3(0, 0, -10).applyQuaternion(rotation).add(v3$1(first.position));
  const pose = {
    position: p3(first.position),
    lookAtTarget: NO_TARGET,
    cameraQuaternion: first.quaternion,
    cameraRotation: rotationOf(rotation),
    fov: r3$1(first.fov),
    lookAt: { x: r3$1(ahead.x), y: r3$1(ahead.y), z: r3$1(ahead.z) }
  };
  const tl = c.animation;
  const old = tl.cameraTracks[0];
  const path = { ...makePath(done.path, take.at, take.at + done.length, (old == null ? void 0 : old.name) ?? trackName), orientToPath: false };
  const track = { ...newCameraTrack(mainCamera(c).id, (old == null ? void 0 : old.name) ?? trackName, (old == null ? void 0 : old.id) ?? MAIN_CAMERA_TRACK_ID), keyframes: done.keys, motionPathId: path.id };
  return {
    ...c,
    cameras: c.cameras.map((e) => e.id === cameraId ? { ...e, ...pose } : e),
    animation: {
      ...tl,
      cameraTracks: [track],
      motionPaths: [...tl.motionPaths.filter((p) => p.id !== (old == null ? void 0 : old.motionPathId)), path],
      activeCameraTrackId: track.id,
      duration: Math.max(tl.duration, Math.min(MAX_DURATION, Math.ceil((take.at + done.length) * 10) / 10))
    }
  };
}
const _hoisted_1$J = { class: "d3v" };
const _hoisted_2$B = {
  key: 0,
  class: "d3v-qr"
};
const _hoisted_3$u = { key: 1 };
const _hoisted_4$o = {
  key: 0,
  class: "d3v-note"
};
const _hoisted_5$m = {
  key: 1,
  class: "d3v-note"
};
const _hoisted_6$i = {
  key: 2,
  class: "d3v-note"
};
const _hoisted_7$d = {
  key: 3,
  class: "d3v-note"
};
const _hoisted_8$d = ["href"];
const _hoisted_9$c = {
  key: 2,
  class: "d3v-rec"
};
const _hoisted_10$b = { class: "d3v-actions" };
const _hoisted_11$6 = ["disabled"];
const STREAM_FPS = 30;
const _sfc_main$R = /* @__PURE__ */ defineComponent({
  __name: "PhoneCamera",
  props: {
    cameraId: {},
    disabled: { type: Boolean }
  },
  setup(__props) {
    const props = __props;
    const LOOPBACK = ["localhost", "127.0.0.1", "[::1]"];
    const phoneLink = (origin, session, token) => `${origin}/comfytv/director3d/vcam/#${new URLSearchParams({ s: session, t: token })}`;
    function lanOrigin(info2) {
      const host = LOOPBACK.includes(location.hostname) && info2.ips[0] ? info2.ips[0] : location.hostname;
      return `${location.protocol}//${host}${location.port ? `:${location.port}` : ""}`;
    }
    function phoneOrigin(info2) {
      if (info2.phone_port) return `https://${info2.ips[0]}:${info2.phone_port}`;
      return info2.lan ? lanOrigin(info2) : location.origin;
    }
    const phase = ref("preparing");
    const info = ref(null);
    const link = ref("");
    const paired = ref(false);
    const recording = ref(false);
    const error = ref("");
    const attempt2 = ref(0);
    const room = ref(0);
    const live = { rig: null, take: null, socket: null, takes: 0, loop: true, send: () => {
    } };
    const status = computed(() => props.disabled ? t("d3v.disableFollow") : phase.value === "unsupported" ? t("d3v.unsupported") : phase.value === "preparing" ? t("d3v.preparing") : phase.value === "starting" ? t("d3v.starting") : phase.value === "error" ? error.value || t("d3v.startFailed") : paired.value ? t("d3v.paired") : t("d3v.waiting"));
    const stopTimer = useTimeoutFn(() => stopRecording(), () => room.value * 1e3, { immediate: false });
    function stopRecording(cameraId = props.cameraId) {
      var _a;
      const take = live.take;
      if (!take) return;
      stopTimer.stop();
      if (live.rig) take.push(live.rig.pose(), true);
      live.take = null;
      recording.value = false;
      useTimeline.getState().set({ playing: false, loop: live.loop });
      const { commit: commit2, notify } = useDirector.getState();
      const next = importTake(scene(), take, cameraId, t("d3v.trackName", live.takes + 1));
      if (next) {
        live.takes++;
        commit2(next);
        useTimeline.getState().set({ open: true });
        useDirector.setState({ view: "camera", activeCamera: cameraId });
      }
      notify(t(next ? "d3v.imported" : "d3v.takeEmpty"));
      live.send({ type: "state", recording: false, fov: ((_a = live.rig) == null ? void 0 : _a.fovTarget) ?? 50, takeCount: live.takes });
    }
    function startRecording() {
      const { time, loop, set } = useTimeline.getState();
      room.value = MAX_DURATION - time;
      if (room.value <= 0.05) return useDirector.getState().notify(t("d3v.noRoom"));
      if (!live.rig || live.take) return;
      live.take = new Take(time);
      live.take.push(live.rig.pose(), true);
      live.loop = loop;
      set({ playing: true, loop: false });
      stopTimer.start();
      recording.value = true;
      live.send({ type: "state", recording: true, fov: live.rig.fovTarget, takeCount: live.takes });
    }
    watch([() => props.cameraId, () => props.disabled, attempt2], ([cameraId, disabled], _, onCleanup) => {
      if (disabled) return;
      const engine = useDirector.getState().engine;
      let rtc = null;
      let lanIp = "";
      let closed = false;
      let since = 0;
      const start = engine && { ...engine.viewCamera(), fov: engine.editorCamera.fov };
      const stream = document.createElement("canvas");
      const pen = stream.getContext("2d");
      const fail = (message2) => {
        phase.value = "error";
        error.value = message2;
      };
      const frame2 = (dt) => {
        var _a;
        if (!live.rig) return;
        live.rig.advance(dt);
        engine.drive(live.rig.pose());
        (_a = live.take) == null ? void 0 : _a.push(live.rig.pose());
        since += dt;
        if (!rtc || !pen || since < 1 / STREAM_FPS) return;
        since = 0;
        pen.drawImage(engine.shots.render(live.rig.pose(), stream.width, stream.height), 0, 0);
      };
      const endDrive = () => {
        engine == null ? void 0 : engine.frameHooks.delete(frame2);
        engine == null ? void 0 : engine.drive(null);
        rtc == null ? void 0 : rtc.close();
        rtc = null;
        live.rig = null;
        paired.value = false;
      };
      const message = (m) => {
        const rig = live.rig;
        if (m.type === "paired") {
          if (!start || !engine) return;
          live.rig = new VcamRig(start);
          engine.frameHooks.add(frame2);
          paired.value = true;
          rtc == null ? void 0 : rtc.close();
          Object.assign(stream, { width: engine.canvas.width, height: engine.canvas.height });
          rtc = new VcamPublisher(stream, lanIp, (signal) => live.send({ type: "rtc", payload: signal }));
          void rtc.start();
          live.send({ type: "state", recording: !!live.take, fov: live.rig.fovTarget, takeCount: live.takes });
        } else if (m.type === "peer-left") {
          stopRecording(cameraId);
          endDrive();
        } else if (m.type === "rtc") void (rtc == null ? void 0 : rtc.signal(m.payload));
        else if (!rig) return;
        else if (m.type === "pose") rig.handle(m);
        else if (m.type === "fov") rig.setFov(Number(m.value));
        else if (m.type === "recenter") rig.recenter();
        else if (m.type === "hold") rig.hold(!!m.active);
        else if (m.type === "record") (m.action === "start" ? startRecording : stopRecording)();
      };
      phase.value = "preparing";
      paired.value = false;
      error.value = "";
      void (async () => {
        if (typeof WebSocket === "undefined") return phase.value = "unsupported";
        if (!engine) return fail(t("d3v.sceneNotReady"));
        const res = await api("/comfytv/director3d/vcam/info").catch(() => null);
        const next = (res == null ? void 0 : res.ok) ? await res.json() : null;
        if (closed) return;
        if (!next) return fail(t("d3v.startFailed"));
        info.value = next;
        lanIp = next.ips[0] ?? "";
        phase.value = "starting";
        const session = randomId(16);
        const token = randomId(24);
        link.value = phoneLink(phoneOrigin(next), session, token);
        const socket = new VcamSocket("desktop", session, token, { message, status: (s) => {
          if (s === "open") phase.value = "ready";
          if (s === "rejected") phase.value = "error";
        } });
        live.socket = socket;
        live.send = (m) => socket.send(m);
        socket.connect();
      })();
      onCleanup(() => {
        var _a;
        closed = true;
        stopRecording(cameraId);
        endDrive();
        (_a = live.socket) == null ? void 0 : _a.close();
        live.socket = null;
        live.send = () => {
        };
      });
    }, { immediate: true });
    return (_ctx, _cache) => {
      var _a, _b;
      return openBlock(), createElementBlock("section", _hoisted_1$J, [
        createBaseVNode("b", null, toDisplayString(unref(t)("d3v.title")), 1),
        createBaseVNode("p", null, toDisplayString(status.value), 1),
        !paired.value && !__props.disabled ? (openBlock(), createElementBlock("div", _hoisted_2$B, [
          phase.value === "ready" && link.value ? (openBlock(), createBlock(_sfc_main$S, {
            key: 0,
            value: link.value,
            size: 168
          }, null, 8, ["value"])) : (openBlock(), createElementBlock("span", _hoisted_3$u, toDisplayString(status.value), 1))
        ])) : createCommentVNode("", true),
        !paired.value && phase.value === "ready" && info.value ? (openBlock(), createElementBlock(Fragment, { key: 1 }, [
          !info.value.phone_port && !info.value.lan ? (openBlock(), createElementBlock("div", _hoisted_4$o, toDisplayString(unref(t)("d3v.listenHint", info.value.port)), 1)) : createCommentVNode("", true),
          !info.value.phone_port && info.value.lan && !info.value.tls && !!((_a = info.value.phone_busy) == null ? void 0 : _a.length) ? (openBlock(), createElementBlock("div", _hoisted_5$m, toDisplayString(unref(t)("d3v.portBusy", `${info.value.phone_busy[0]}–${info.value.phone_busy.at(-1)}`)), 1)) : createCommentVNode("", true),
          !info.value.phone_port && info.value.lan && !info.value.tls && !((_b = info.value.phone_busy) == null ? void 0 : _b.length) ? (openBlock(), createElementBlock("div", _hoisted_6$i, toDisplayString(unref(t)("d3v.httpsHint")), 1)) : createCommentVNode("", true),
          info.value.phone_port || info.value.tls ? (openBlock(), createElementBlock("div", _hoisted_7$d, toDisplayString(unref(t)("d3v.selfSigned")), 1)) : createCommentVNode("", true),
          createBaseVNode("a", {
            class: "d3v-link",
            href: link.value,
            target: "_blank",
            rel: "noreferrer"
          }, toDisplayString(link.value), 9, _hoisted_8$d)
        ], 64)) : createCommentVNode("", true),
        recording.value ? (openBlock(), createElementBlock("div", _hoisted_9$c, toDisplayString(unref(t)("d3v.recording")), 1)) : createCommentVNode("", true),
        createBaseVNode("div", _hoisted_10$b, [
          createBaseVNode("button", {
            class: normalizeClass({ "is-recording": recording.value }),
            disabled: __props.disabled || !paired.value,
            onClick: _cache[0] || (_cache[0] = ($event) => recording.value ? stopRecording() : startRecording())
          }, toDisplayString(unref(t)(recording.value ? "d3v.stopRecord" : "d3v.startRecord")), 11, _hoisted_11$6),
          createBaseVNode("button", {
            onClick: _cache[1] || (_cache[1] = ($event) => attempt2.value++)
          }, toDisplayString(unref(t)("d3v.retry")), 1)
        ])
      ]);
    };
  }
});
const pathBound = (c, targetId) => {
  const ref2 = trackFor(c.animation, targetId);
  return !!ref2 && (!!ref2.track.motionPathId || trailKeys(ref2).length > 0);
};
function pickTool(composition, targetId, tool, commit2) {
  const { time, set } = useTimeline.getState();
  set({ drawMenu: null });
  if (!keyable(composition, targetId)) return;
  if (tool === "pencil" || tool === "pen") return set({ drawing: { targetId, tool }, playing: false, picked: null, open: true });
  commit2(attachPath(composition, targetId, tool, void 0, t("d3t.mainCamera"), t("d3t.pathNumbered", t(`d3t.draw.${tool}`), 1), time));
  set({ open: true });
  pickPathOf(targetId);
}
function openDrawMenu(button) {
  const r = button.getBoundingClientRect();
  useTimeline.getState().set({ drawMenu: { owner: button.dataset.drawOwner, targetId: button.dataset.drawTarget, x: r.left - 60, y: r.top } });
}
const IconPlay = icon(16, "M6 4.5v11l9-5.5z");
const IconPause = icon(16, "M7 4.5v11M13 4.5v11");
const IconLoop = icon(16, "M4 9V8a2.5 2.5 0 012.5-2.5H15M12.5 3l2.5 2.5L12.5 8M16 11v1a2.5 2.5 0 01-2.5 2.5H5M7.5 17L5 14.5 7.5 12");
const IconPath = icon(14, ["circle", { cx: 10, cy: 10, r: 6.5 }], ["circle", { cx: 10, cy: 10, r: 2 }], "M16.5 10h1.5");
const IconLine = icon(16, "M3.5 10h13");
const IconRect = icon(16, ["rect", { x: 4, y: 4, width: 12, height: 12, rx: 1.5 }]);
const IconPencil = icon(16, "M4 16l1-4 8.5-8.5a2.1 2.1 0 013 3L8 15zM12 5l3 3");
const IconPen = icon(16, "M10 3l5 6-3.5 7h-3L5 9z", ["circle", { cx: 10, cy: 10, r: 1.3 }], "M10 3v5.7");
const IconMove = icon(16, "M15.5 9a5.5 5.5 0 10-1.6 4.1", "M15.5 4.5V9H11", ["circle", { cx: 9.5, cy: 10, r: 1.4 }]);
const IconTimeline = icon(20, "M3.5 6h13M3.5 10h13M3.5 14h13", ["path", { d: "M7 4.5v3M12.5 8.5v3M9 12.5v3", "stroke-width": 2 }]);
const IconPrev = icon(10, "M12.5 5l-5 5 5 5");
const IconNext = icon(10, "M7.5 5l5 5-5 5");
const IconDiamond = (p) => h("svg", { width: p.size ?? 12, height: p.size ?? 12, viewBox: "0 0 12 12", "aria-hidden": "true" }, [
  h("path", { d: "M6 1l5 5-5 5-5-5z", fill: p.filled ? "currentColor" : "none", stroke: "currentColor", "stroke-width": 1.2 })
]);
IconDiamond.props = { size: Number, filled: Boolean };
const _hoisted_1$I = ["title", "data-draw-owner", "data-draw-target"];
const _hoisted_2$A = ["data-guide", "onClick"];
const _sfc_main$Q = /* @__PURE__ */ defineComponent({
  __name: "DrawMenu",
  props: {
    targetId: {},
    composition: {},
    commit: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const TOOLS = [
      ["ring", IconCircle],
      ["line", IconLine],
      ["rectangle", IconRect],
      ["pencil", IconPencil],
      ["pen", IconPen]
    ];
    const owner = useId();
    const menu = useTimeline((s) => s.drawMenu);
    const at = computed(() => {
      var _a;
      return ((_a = menu.value) == null ? void 0 : _a.owner) === owner ? menu.value : null;
    });
    const following = computed(() => {
      var _a;
      return !!((_a = props.composition.cameras.find((e) => e.id === props.targetId)) == null ? void 0 : _a.followTargetId);
    });
    const close = () => useTimeline.getState().set({ drawMenu: null });
    function open(e) {
      e.stopPropagation();
      if (following.value) return useDirector.getState().notify(t("d3t.pathFollowBlocked"));
      openDrawMenu(e.currentTarget);
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock(Fragment, null, [
        createBaseVNode("button", {
          class: normalizeClass(["d3t-draw", { "is-bound": unref(pathBound)(__props.composition, __props.targetId) }]),
          title: following.value ? unref(t)("d3t.pathFollowBlocked") : void 0,
          "data-draw-owner": unref(owner),
          "data-draw-target": __props.targetId,
          onClick: open
        }, [
          createVNode(unref(IconPath)),
          createTextVNode(" " + toDisplayString(unref(t)("d3t.drawPath")), 1)
        ], 10, _hoisted_1$I),
        at.value ? (openBlock(), createBlock(Teleport, {
          key: 0,
          to: unref(portalTarget)()
        }, [
          createBaseVNode("div", {
            class: "d3t-menu-mask d3-scope",
            onPointerdown: close,
            onClick: _cache[1] || (_cache[1] = withModifiers(() => {
            }, ["stop"]))
          }, [
            createBaseVNode("div", {
              class: "d3t-menu is-up",
              style: normalizeStyle({ left: `${at.value.x}px`, top: `${at.value.y}px` }),
              onPointerdown: _cache[0] || (_cache[0] = withModifiers(() => {
              }, ["stop"]))
            }, [
              (openBlock(), createElementBlock(Fragment, null, renderList(TOOLS, ([tool, icon2]) => {
                return createBaseVNode("button", {
                  key: tool,
                  "data-guide": tool === "ring" ? "ring" : void 0,
                  onClick: ($event) => unref(pickTool)(__props.composition, __props.targetId, tool, __props.commit)
                }, [
                  (openBlock(), createBlock(resolveDynamicComponent(icon2), { size: 16 })),
                  createTextVNode(toDisplayString(unref(t)(`d3t.draw.${tool}`)), 1)
                ], 8, _hoisted_2$A);
              }), 64))
            ], 36)
          ], 32)
        ], 8, ["to"])) : createCommentVNode("", true)
      ], 64);
    };
  }
});
const r3 = (v) => Math.round(v * 1e3) / 1e3 + 0;
function mapPath(path, f) {
  const at = (p) => {
    const q2 = f(p);
    return { x: r3(q2.x), y: r3(q2.y), z: r3(q2.z) };
  };
  const points = bezierPointsOf(path).map((b) => ({ ...b, anchor: at(b.anchor), in: b.in && at(b.in), out: b.out && at(b.out) }));
  return { ...path, bezierPoints: points, points: points.map((b) => b.anchor) };
}
function pathCenter(path) {
  const all = bezierPointsOf(path).flatMap((b) => [b.anchor, b.in, b.out].filter((p) => !!p));
  const mid = (k) => r3((Math.min(...all.map((p) => p[k])) + Math.max(...all.map((p) => p[k]))) / 2);
  return all.length ? { x: mid("x"), y: mid("y"), z: mid("z") } : { x: 0, y: 0, z: 0 };
}
function pathHeading(path) {
  var _a, _b;
  const points = bezierPointsOf(path);
  const [a, b] = [(_a = points[0]) == null ? void 0 : _a.anchor, (_b = points.at(-1)) == null ? void 0 : _b.anchor];
  if (!a || !b || Math.hypot(b.x - a.x, b.z - a.z) < 1e-3) return 0;
  return Math.round(Math.atan2(b.x - a.x, b.z - a.z) * 1800 / Math.PI) / 10;
}
const movePath = (path, d) => mapPath(path, (p) => ({ x: p.x + d.x, y: p.y + d.y, z: p.z + d.z }));
function turnPath(path, degrees) {
  const c = pathCenter(path);
  const q2 = new Quaternion().setFromEuler(new Euler(...[degrees.x, degrees.y, degrees.z].map(MathUtils.degToRad)));
  return mapPath(path, (p) => new Vector3(p.x - c.x, p.y - c.y, p.z - c.z).applyQuaternion(q2).add(new Vector3(c.x, c.y, c.z)));
}
function scalePath(path, k) {
  const c = pathCenter(path);
  return mapPath(path, (p) => ({ x: c.x + (p.x - c.x) * k.x, y: c.y + (p.y - c.y) * k.y, z: c.z + (p.z - c.z) * k.z }));
}
const _hoisted_1$H = {
  key: 0,
  class: "d3-hint"
};
const _hoisted_2$z = { class: "d3t-chips" };
const _hoisted_3$t = ["onClick"];
const _hoisted_4$n = { class: "d3t-row-btns" };
const _sfc_main$P = /* @__PURE__ */ defineComponent({
  __name: "PathPanel",
  props: {
    c: {},
    path: {},
    track: {},
    camera: { type: Boolean }
  },
  setup(__props) {
    const props = __props;
    const ONE = { x: 1, y: 1, z: 1 };
    const add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
    const r2 = (v) => ({ x: Math.round(v.x * 100) / 100, y: Math.round(v.y * 100) / 100, z: Math.round(v.z * 100) / 100 });
    const { commit: commit2 } = useDirector.getState();
    const picked = useTimeline((s) => s.picked);
    const section = ref(null);
    const turn = ref({ x: 0, y: pathHeading(props.path), z: 0 });
    const scale = ref(ONE);
    const uniform = ref(1);
    let scaling = null;
    let turning = null;
    const points = computed(() => bezierPointsOf(props.path));
    const mine = computed(() => picked.value && picked.value.kind !== "key" && picked.value.pathId === props.path.id ? picked.value : null);
    const point = computed(() => {
      var _a;
      return ((_a = mine.value) == null ? void 0 : _a.kind) === "point" && mine.value.index < points.value.length ? mine.value.index : null;
    });
    const offset = computed(() => props.path.offset ?? { x: 0, y: 0, z: 0 });
    const span = computed(() => Math.max(0.1, props.c.animation.duration - props.path.start));
    const save = (next, transient = false) => commit2(patchPath(props.c, next), transient);
    function reveal() {
      var _a;
      if (mine.value) (_a = section.value) == null ? void 0 : _a.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    onMounted(reveal);
    watch(mine, reveal, { flush: "post" });
    function rescale(from, to, transient) {
      const base = scaling ?? (scaling = { path: props.path, scale: from });
      save(scalePath(base.path, { x: to.x / base.scale.x, y: to.y / base.scale.y, z: to.z / base.scale.z }), transient);
      if (!transient) scaling = null;
    }
    function setMode(m) {
      const all = points.value;
      save({ ...props.path, bezierPoints: point.value === null ? all.reduce((acc, _, i) => setAnchorMode(acc, i, m), all) : setAnchorMode(all, point.value, m) });
    }
    const movePoint = (v, transient) => save({ ...props.path, bezierPoints: moveAnchor(points.value, point.value, add(v, offset.value, -1)) }, transient);
    const setLength = (v, transient) => save({ ...props.path, end: Math.round((props.path.start + v) * 1e3) / 1e3 }, transient);
    const move = (v, transient) => save(movePath(props.path, add(v, add(pathCenter(props.path), offset.value), -1)), transient);
    function rotate(v, transient) {
      const base = turning ?? (turning = { path: props.path, turn: turn.value });
      turn.value = v;
      save(turnPath(base.path, add(v, base.turn, -1)), transient);
      if (!transient) turning = null;
    }
    function stretch(v, transient) {
      const from = scale.value;
      const to = r2({ x: Math.max(0.01, v.x), y: Math.max(0.01, v.y), z: Math.max(0.01, v.z) });
      scale.value = to;
      rescale(from, to, transient);
    }
    function zoom(v, transient) {
      const from = uniform.value;
      uniform.value = v;
      rescale({ x: from, y: from, z: from }, { x: v, y: v, z: v }, transient);
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", {
        ref_key: "section",
        ref: section,
        class: "d3t-path"
      }, [
        mine.value ? (openBlock(), createElementBlock("div", _hoisted_1$H, toDisplayString(point.value === null ? unref(t)("d3t.pickedPath") : unref(t)("d3t.pickedPoint", point.value + 1)), 1)) : createCommentVNode("", true),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3t.pathName")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$11), {
              value: __props.path.name ?? "",
              onChange: _cache[0] || (_cache[0] = (name) => save({ ...__props.path, name }))
            }, null, 8, ["value"])
          ]),
          _: 1
        }, 8, ["label"]),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3t.pathEnabled")
        }, {
          extra: withCtx(() => [
            createVNode(unref(_sfc_main$10), {
              on: __props.path.enabled,
              label: unref(t)("d3t.pathEnabled"),
              onChange: _cache[1] || (_cache[1] = (enabled) => save({ ...__props.path, enabled }))
            }, null, 8, ["on", "label"])
          ]),
          _: 1
        }, 8, ["label"]),
        createVNode(unref(_sfc_main$16), {
          label: point.value === null ? unref(t)("d3t.anchorType") : unref(t)("d3t.pointAnchorType", point.value + 1)
        }, {
          default: withCtx(() => [
            createBaseVNode("div", _hoisted_2$z, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(unref(ANCHOR_MODES), (m) => {
                return openBlock(), createElementBlock("button", {
                  key: m,
                  class: normalizeClass({ "is-on": (point.value === null ? points.value : [points.value[point.value]]).every((p) => (p.handleMode ?? "vertex") === m) }),
                  onClick: ($event) => setMode(m)
                }, toDisplayString(unref(t)(`d3t.anchor.${m}`)), 11, _hoisted_3$t);
              }), 128))
            ])
          ]),
          _: 1
        }, 8, ["label"]),
        point.value !== null ? (openBlock(), createBlock(unref(_sfc_main$$), {
          key: 1,
          label: unref(t)("d3t.pointPosition", point.value + 1),
          value: add(points.value[point.value].anchor, offset.value),
          onChange: movePoint
        }, null, 8, ["label", "value"])) : createCommentVNode("", true),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3t.pathDuration")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$13), {
              value: Math.min(span.value, Math.max(0.1, __props.path.end - __props.path.start)),
              min: 0.1,
              max: span.value,
              step: 0.1,
              digits: 1,
              wide: "",
              onChange: setLength
            }, null, 8, ["value", "max"])
          ]),
          _: 1
        }, 8, ["label"]),
        createVNode(unref(_sfc_main$$), {
          label: unref(t)("d3t.pathPosition"),
          value: add(unref(pathCenter)(__props.path), offset.value),
          onChange: move
        }, null, 8, ["label", "value"]),
        createVNode(unref(_sfc_main$$), {
          label: unref(t)("d3t.pathRotation"),
          value: turn.value,
          step: 1,
          digits: 1,
          onChange: rotate
        }, null, 8, ["label", "value"]),
        createVNode(unref(_sfc_main$$), {
          label: unref(t)("d3t.pathScale"),
          value: scale.value,
          step: 0.05,
          onChange: stretch
        }, null, 8, ["label", "value"]),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3t.pathUniformScale")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$13), {
              value: uniform.value,
              min: 0.1,
              max: 10,
              step: 0.05,
              digits: 2,
              wide: "",
              onChange: zoom
            }, null, 8, ["value"])
          ]),
          _: 1
        }, 8, ["label"]),
        !__props.camera ? (openBlock(), createBlock(unref(_sfc_main$16), {
          key: 2,
          label: unref(t)("d3t.orientToPath")
        }, {
          extra: withCtx(() => [
            createVNode(unref(_sfc_main$10), {
              on: __props.path.orientToPath,
              label: unref(t)("d3t.orientToPath"),
              onChange: _cache[2] || (_cache[2] = (orientToPath) => save({ ...__props.path, orientToPath }))
            }, null, 8, ["on", "label"])
          ]),
          _: 1
        }, 8, ["label"])) : createCommentVNode("", true),
        createBaseVNode("div", _hoisted_4$n, [
          createBaseVNode("button", {
            class: "is-danger",
            onClick: _cache[3] || (_cache[3] = ($event) => unref(commit2)(unref(detachPath)(__props.c, __props.track)))
          }, toDisplayString(unref(t)("d3t.removePath")), 1)
        ])
      ], 512);
    };
  }
});
const _hoisted_1$G = { class: "d3t-chips" };
const _hoisted_2$y = ["onClick"];
const _sfc_main$O = /* @__PURE__ */ defineComponent({
  __name: "TrailPoint",
  props: {
    c: {},
    track: {},
    index: {}
  },
  setup(__props) {
    const props = __props;
    function toPath(mode) {
      const made = pathFromKeys(props.c, props.track.track.targetId, t(`d3t.autoPath.${props.track.kind}`));
      const path = made.animation.motionPaths.at(-1);
      useDirector.getState().commit(patchPath(made, { ...path, bezierPoints: setAnchorMode(bezierPointsOf(path), props.index, mode) }));
      pickPath(path.id, props.index);
    }
    return (_ctx, _cache) => {
      return openBlock(), createBlock(unref(_sfc_main$16), {
        label: unref(t)("d3t.pointAnchorType", __props.index + 1)
      }, {
        default: withCtx(() => [
          createBaseVNode("div", _hoisted_1$G, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(unref(ANCHOR_MODES), (m) => {
              return openBlock(), createElementBlock("button", {
                key: m,
                class: normalizeClass({ "is-on": m === "vertex" }),
                onClick: ($event) => toPath(m)
              }, toDisplayString(unref(t)(`d3t.anchor.${m}`)), 11, _hoisted_2$y);
            }), 128))
          ])
        ]),
        _: 1
      }, 8, ["label"]);
    };
  }
});
const _hoisted_1$F = { class: "d3-props" };
const _hoisted_2$x = ["disabled", "title"];
const _hoisted_3$s = {
  key: 0,
  class: "d3m-hint"
};
const _hoisted_4$m = { class: "d3t-menu-title" };
const _hoisted_5$l = ["onClick"];
const _sfc_main$N = /* @__PURE__ */ defineComponent({
  __name: "MotionTab",
  props: {
    targetId: {}
  },
  setup(__props) {
    const props = __props;
    const c = useDirector((s) => s.composition);
    const { commit: commit2, notify } = useDirector.getState();
    const time = useTimeline((s) => s.time);
    const picked = useTimeline((s) => s.picked);
    const anchor = ref(null);
    const open = ref(false);
    const camera = computed(() => c.value.cameras.find((e) => e.id === props.targetId));
    const isCamera = computed(() => !!camera.value);
    const following = computed(() => {
      var _a;
      return !!((_a = camera.value) == null ? void 0 : _a.followTargetId);
    });
    const track = computed(() => trackFor(c.value.animation, props.targetId));
    const path = computed(() => {
      var _a;
      return ((_a = track.value) == null ? void 0 : _a.track.motionPathId) ? c.value.animation.motionPaths.find((p) => p.id === track.value.track.motionPathId) : void 0;
    });
    const duration = computed(() => c.value.animation.duration);
    const trailPoint = computed(() => {
      const at = picked.value;
      if (!track.value || path.value || (at == null ? void 0 : at.kind) !== "key" || at.trackId !== track.value.track.id || at.prop !== "position") return -1;
      const keys = trailKeys(track.value);
      return keys.length >= 2 ? keys.findIndex((k) => sameTime(k.time, at.time)) : -1;
    });
    function preset(move, append) {
      var _a;
      open.value = false;
      const shot = mainCamera(c.value).id;
      if ((_a = c.value.cameras.find((e) => e.id === shot)) == null ? void 0 : _a.followTargetId) return notify(t("d3m.move.followBlocked"));
      const made = applyCameraMove(c.value, move, append, time.value, t("d3t.mainCamera"), t("d3t.autoPath.camera"));
      if (!made) return notify(t("d3t.noRoom"));
      const [next, start] = made;
      commit2(next);
      useTimeline.getState().set({ open: true, playing: false, time: start });
      pickPathOf(shot);
    }
    const setDuration = (v, transient) => commit2({ ...c.value, animation: { ...c.value.animation, duration: Math.round(v * 10) / 10 } }, transient);
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$F, [
        isCamera.value ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
          createVNode(_sfc_main$R, {
            "camera-id": __props.targetId,
            disabled: following.value
          }, null, 8, ["camera-id", "disabled"]),
          createBaseVNode("button", {
            ref_key: "anchor",
            ref: anchor,
            class: "d3t-wide",
            disabled: following.value,
            title: following.value ? unref(t)("d3m.move.followBlocked") : void 0,
            onClick: _cache[0] || (_cache[0] = ($event) => open.value = !open.value)
          }, [
            createVNode(unref(IconMove)),
            createTextVNode(toDisplayString(unref(t)("d3t.cameraMoves")), 1)
          ], 8, _hoisted_2$x),
          following.value ? (openBlock(), createElementBlock("div", _hoisted_3$s, toDisplayString(unref(t)("d3m.move.followBlocked")), 1)) : createCommentVNode("", true),
          createVNode(_sfc_main$T, { disabled: following.value }, null, 8, ["disabled"]),
          createVNode(_sfc_main$1c, {
            anchor: anchor.value,
            open: open.value,
            placement: "bottom",
            class: "d3-menu d3t-move-menu",
            onClose: _cache[1] || (_cache[1] = ($event) => open.value = false)
          }, {
            default: withCtx(() => [
              (openBlock(), createElementBlock(Fragment, null, renderList([false, true], (append) => {
                return createBaseVNode("div", {
                  key: String(append)
                }, [
                  createBaseVNode("div", _hoisted_4$m, toDisplayString(unref(t)(append ? "d3t.appendMove" : "d3t.replaceMove")), 1),
                  (openBlock(true), createElementBlock(Fragment, null, renderList(unref(CAMERA_MOVES), (m) => {
                    return openBlock(), createElementBlock("button", {
                      key: m,
                      class: "cr-menu-item",
                      onClick: ($event) => preset(m, append)
                    }, [
                      createVNode(unref(IconMove), { size: 14 }),
                      createBaseVNode("span", null, toDisplayString(unref(t)(`d3t.move.${m}`)), 1)
                    ], 8, _hoisted_5$l);
                  }), 128))
                ]);
              }), 64))
            ]),
            _: 1
          }, 8, ["anchor", "open"])
        ], 64)) : createCommentVNode("", true),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3t.duration")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$13), {
              value: duration.value,
              min: 1,
              max: unref(MAX_DURATION),
              step: 0.1,
              digits: 1,
              wide: "",
              onChange: setDuration
            }, null, 8, ["value", "max"])
          ]),
          _: 1
        }, 8, ["label"]),
        path.value && track.value ? (openBlock(), createBlock(_sfc_main$P, {
          key: path.value.id,
          c: unref(c),
          path: path.value,
          track: track.value,
          camera: isCamera.value
        }, null, 8, ["c", "path", "track", "camera"])) : (openBlock(), createBlock(_sfc_main$Q, {
          key: 2,
          "target-id": __props.targetId,
          composition: unref(c),
          commit: unref(commit2)
        }, null, 8, ["target-id", "composition", "commit"])),
        track.value && trailPoint.value >= 0 && !following.value ? (openBlock(), createBlock(_sfc_main$O, {
          key: 3,
          c: unref(c),
          track: track.value,
          index: trailPoint.value
        }, null, 8, ["c", "track", "index"])) : createCommentVNode("", true)
      ]);
    };
  }
});
const useMotionTab = () => useDirector((s) => s.selected.length === 1);
function openTab(id, tab) {
  var _a;
  const pathId = tab === "motion" ? (_a = trackFor(scene().animation, id)) == null ? void 0 : _a.track.motionPathId : void 0;
  if (pathId) pickPath(pathId);
  else if (useDirector.getState().tab === "motion" && tab !== "motion") useTimeline.getState().set({ picked: null });
  useDirector.setState({ tab });
}
const _hoisted_1$E = { class: "d3-cam-preview" };
const _hoisted_2$w = { class: "d3-fov-badge" };
const _hoisted_3$r = ["title"];
const PREVIEW_MS = 200;
const PREVIEW_ASPECT = 16 / 9;
const _sfc_main$M = /* @__PURE__ */ defineComponent({
  __name: "CameraPreview",
  props: {
    camera: {}
  },
  setup(__props) {
    const props = __props;
    const canvas = ref(null);
    const engine = useDirector((s) => s.engine);
    useIntervalFn(() => {
      const el = canvas.value;
      const g = el == null ? void 0 : el.getContext("2d");
      if (!engine.value || !el || !g || !el.clientWidth) return;
      const w = el.clientWidth * 2;
      const h2 = Math.round(w / PREVIEW_ASPECT);
      if (el.width !== w || el.height !== h2) Object.assign(el, { width: w, height: h2 });
      g.drawImage(engine.value.shots.render(props.camera.id, w, h2), 0, 0, w, h2);
    }, PREVIEW_MS);
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$E, [
        createBaseVNode("canvas", {
          ref_key: "canvas",
          ref: canvas,
          style: normalizeStyle({ aspectRatio: PREVIEW_ASPECT })
        }, null, 4),
        createBaseVNode("span", _hoisted_2$w, "FOV " + toDisplayString(__props.camera.fov.toFixed(0)) + "°", 1),
        createBaseVNode("button", {
          title: unref(t)("d3.switchToCamera"),
          onClick: _cache[0] || (_cache[0] = ($event) => unref(useDirector).setState({ view: "camera", activeCamera: __props.camera.id }))
        }, [
          createVNode(unref(IconFullscreen))
        ], 8, _hoisted_3$r)
      ]);
    };
  }
});
const _hoisted_1$D = ["aria-label"];
const _hoisted_2$v = ["title"];
const _hoisted_3$q = ["aria-label"];
const _hoisted_4$l = { class: "d3m-preview-body" };
const _hoisted_5$k = ["src", "alt"];
const _sfc_main$L = /* @__PURE__ */ defineComponent({
  __name: "ShotPreview",
  props: {
    title: {},
    url: {},
    onClose: { type: Function }
  },
  setup(__props) {
    const box = ref(null);
    const fullscreen = ref(false);
    useEventListener(box, "fullscreenchange", () => {
      fullscreen.value = document.fullscreenElement === box.value;
    });
    const toggle = () => fullscreen.value ? document.exitFullscreen() : box.value.requestFullscreen();
    return (_ctx, _cache) => {
      return openBlock(), createBlock(Teleport, {
        to: unref(portalTarget)()
      }, [
        createBaseVNode("div", {
          class: "d3m-preview-mask d3-scope",
          role: "dialog",
          "aria-modal": "true",
          "aria-label": __props.title,
          onClick: _cache[2] || (_cache[2] = ($event) => __props.onClose())
        }, [
          createBaseVNode("div", {
            ref_key: "box",
            ref: box,
            class: "d3m-preview",
            onClick: _cache[1] || (_cache[1] = withModifiers(() => {
            }, ["stop"]))
          }, [
            createBaseVNode("header", null, [
              createBaseVNode("b", null, toDisplayString(__props.title), 1),
              createBaseVNode("button", {
                title: unref(t)(fullscreen.value ? "d3m.shot.exitFullscreen" : "d3m.shot.fullscreen"),
                onClick: toggle
              }, [
                createVNode(unref(IconFullscreen))
              ], 8, _hoisted_2$v),
              createBaseVNode("button", {
                "aria-label": unref(t)("d3m.shot.close"),
                onClick: _cache[0] || (_cache[0] = ($event) => __props.onClose())
              }, [
                createVNode(unref(IconClose), { size: 16 })
              ], 8, _hoisted_3$q)
            ]),
            createBaseVNode("div", _hoisted_4$l, [
              createBaseVNode("img", {
                src: unref(mediaSrc)(__props.url),
                alt: __props.title
              }, null, 8, _hoisted_5$k)
            ])
          ], 512)
        ], 8, _hoisted_1$D)
      ], 8, ["to"]);
    };
  }
});
const removeShot = (c, cameraId, shotId) => ({ ...c, cameras: c.cameras.map((e) => e.id === cameraId ? { ...e, screenshots: e.screenshots.filter((s) => s.id !== shotId) } : e) });
const clearShots = (c) => ({ ...c, cameras: c.cameras.map((e) => ({ ...e, screenshots: [] })) });
async function captureShot(cameraId) {
  var _a;
  const { engine, nodeId, notify, uploading } = useDirector.getState();
  if (!engine || !nodeId || uploading) return;
  const c = scene();
  const view = cameraId ? null : cameraFromView();
  const [draft, id] = view ? addCamera(c, view) : [c, cameraId];
  const cam = draft.cameras.find((e) => e.id === id);
  if (!cam) return;
  const label = `shot-${String(cam.screenshots.length + 1).padStart(2, "0")}`;
  const { width, height } = shotSize(c.aspectRatio);
  const canvas = engine.canvas;
  const seen = shown().cameras.find((e) => e.id === id) ?? cam;
  const pose = cameraPose(shown(), seen);
  const from = {
    position: { x: pose.position.x, y: pose.position.y, z: pose.position.z },
    quaternion: pose.quaternion.toArray(),
    fov: shotFov(seen.fov, c.aspectRatio, canvas.clientWidth, canvas.clientHeight)
  };
  useDirector.setState({ uploading: true });
  let imageUrl;
  try {
    const blob = await engine.shots.image(from, width, height);
    notify(t("d3.uploading"));
    imageUrl = await uploadShot(blob, `${((_a = nodeById(nodeId)) == null ? void 0 : _a.data.name) ?? ""}-${cam.label}-${label}`);
  } catch (e) {
    notify(t("d3.uploadFailed", e instanceof Error ? e.message : String(e)));
    return;
  } finally {
    useDirector.setState({ uploading: false });
  }
  if (useDirector.getState().nodeId !== nodeId) return;
  const shot = {
    id: `shot-${newId()}`,
    label,
    imageUrl,
    createdAt: Date.now(),
    cameraId: id,
    hasPanorama: !!c.environment.panoramaUrl,
    panoramaSource: c.environment.panoramaUrl ? "canvas_connection" : "none"
  };
  const latest = scene();
  if (cameraId) {
    const current = latest.cameras.find((e) => e.id === id);
    if (!current) return;
    commit(updateEntity(latest, { kind: "camera", id }, { screenshots: [...current.screenshots, shot] }));
  } else {
    commit({ ...latest, cameras: [...latest.cameras, { ...cam, screenshots: [shot] }] });
    useDirector.getState().select([id]);
    useDirector.setState({ view: "camera", activeCamera: id });
  }
  notify(t("d3.shotTaken"));
}
function sendShots(cameraId, shots) {
  const { nodeId, notify } = useDirector.getState();
  const c = scene();
  const cam = c.cameras.find((e) => e.id === cameraId);
  if (!nodeId || !cam) return;
  const { width, height } = shotSize(c.aspectRatio);
  for (const shot of shots) sendShotToCanvas(nodeId, cam, shot, width / height);
  notify(t("d3.sentToCanvas"));
}
const _hoisted_1$C = { class: "d3-shot-group" };
const _hoisted_2$u = {
  key: 0,
  class: "d3-shot-group-title"
};
const _hoisted_3$p = { class: "d3-shot-grid" };
const _hoisted_4$k = ["src", "onClick"];
const _hoisted_5$j = { class: "d3-shot-acts" };
const _hoisted_6$h = ["title", "aria-label", "onClick"];
const _hoisted_7$c = ["title", "aria-label", "onClick"];
const _hoisted_8$c = ["title", "aria-label", "onClick"];
const _hoisted_9$b = ["title", "onClick"];
const _hoisted_10$a = ["title", "aria-label", "onClick"];
const _sfc_main$K = /* @__PURE__ */ defineComponent({
  __name: "CameraShots",
  props: {
    camera: {},
    title: {}
  },
  setup(__props) {
    const props = __props;
    const full = ref(null);
    const name = (s) => `${props.camera.label}-${s.label}`;
    const generate = (s, video) => void shotToGeneration(props.camera.id, s.id, video ? "video" : "image");
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("section", _hoisted_1$C, [
        __props.title ? (openBlock(), createElementBlock("div", _hoisted_2$u, toDisplayString(__props.title), 1)) : createCommentVNode("", true),
        createBaseVNode("div", _hoisted_3$p, [
          (openBlock(true), createElementBlock(Fragment, null, renderList(__props.camera.screenshots, (s) => {
            return openBlock(), createElementBlock("figure", {
              key: s.id,
              class: "d3-shot"
            }, [
              createBaseVNode("img", {
                src: unref(mediaSrc)(s.imageUrl),
                onClick: ($event) => full.value = { title: name(s), url: s.imageUrl }
              }, null, 8, _hoisted_4$k),
              createBaseVNode("div", _hoisted_5$j, [
                createBaseVNode("button", {
                  title: unref(t)("d3.sendToCanvas"),
                  "aria-label": unref(t)("d3.sendShot", name(s)),
                  onClick: ($event) => unref(sendShots)(__props.camera.id, [s])
                }, [
                  createVNode(unref(IconSend))
                ], 8, _hoisted_6$h),
                createBaseVNode("button", {
                  title: unref(t)("d3g.toImage"),
                  "aria-label": unref(t)("d3g.toImage"),
                  onClick: ($event) => generate(s, false)
                }, [
                  createVNode(unref(IconImage$1), { size: 14 })
                ], 8, _hoisted_7$c),
                createBaseVNode("button", {
                  title: unref(t)("d3g.toVideo"),
                  "aria-label": unref(t)("d3g.toVideo"),
                  onClick: ($event) => generate(s, true)
                }, [
                  createVNode(unref(IconVideo), { size: 14 })
                ], 8, _hoisted_8$c),
                createBaseVNode("button", {
                  title: unref(t)("d3.delete"),
                  onClick: ($event) => unref(commit)(unref(removeShot)(unref(scene)(), __props.camera.id, s.id))
                }, [
                  createVNode(unref(IconTrash), { size: 14 })
                ], 8, _hoisted_9$b),
                createBaseVNode("button", {
                  title: unref(t)("d3m.shot.fullscreen"),
                  "aria-label": unref(t)("d3m.shot.fullscreenView", name(s)),
                  onClick: ($event) => full.value = { title: name(s), url: s.imageUrl }
                }, [
                  createVNode(unref(IconFullscreen))
                ], 8, _hoisted_10$a)
              ]),
              createBaseVNode("figcaption", null, toDisplayString(name(s)), 1)
            ]);
          }), 128))
        ]),
        full.value ? (openBlock(), createBlock(_sfc_main$L, {
          key: 1,
          title: full.value.title,
          url: full.value.url,
          onClose: _cache[0] || (_cache[0] = ($event) => full.value = null)
        }, null, 8, ["title", "url"])) : createCommentVNode("", true)
      ]);
    };
  }
});
const _hoisted_1$B = ["aria-pressed", "aria-label", "title"];
const _sfc_main$J = /* @__PURE__ */ defineComponent({
  __name: "KeyButton",
  props: {
    id: {},
    prop: {}
  },
  setup(__props) {
    const props = __props;
    const c = useDirector((s) => s.composition);
    const timeline = useTimeline();
    const track = computed(() => trackFor(c.value.animation, props.id));
    const at = computed(() => track.value && keyTimes(track.value, props.prop).find((k) => sameTime(k, timeline.value.time)));
    const label = computed(() => t(at.value !== void 0 ? "d3t.keyHere" : "d3t.keyNone"));
    function toggle(e) {
      e.preventDefault();
      const { time, set } = timeline.value;
      if (track.value && at.value !== void 0) {
        commit(deleteKey(c.value, track.value, props.prop, at.value));
        return set({ picked: null });
      }
      const next = setKey(c.value, props.id, [props.prop], time, t("d3t.mainCamera"));
      commit(next);
      set({ picked: { kind: "key", trackId: trackFor(next.animation, props.id).track.id, prop: props.prop, time } });
    }
    return (_ctx, _cache) => {
      var _a;
      return unref(timeline).open && (track.value || ((_a = unref(mainCamera)(unref(c))) == null ? void 0 : _a.id) === __props.id) ? (openBlock(), createElementBlock("button", {
        key: 0,
        type: "button",
        class: normalizeClass(["d3-key-btn", { "is-on": at.value !== void 0 }]),
        "aria-pressed": at.value !== void 0,
        "aria-label": label.value,
        title: label.value,
        onClick: toggle
      }, [
        createVNode(unref(IconDiamond), {
          size: 12,
          filled: at.value !== void 0
        }, null, 8, ["filled"])
      ], 10, _hoisted_1$B)) : createCommentVNode("", true);
    };
  }
});
function useShown() {
  const c = useDirector((s) => s.composition);
  const open = useTimeline((s) => s.open);
  const time = useTimeline((s) => s.time);
  return computed(() => open.value ? sampleComposition(c.value, time.value) : c.value);
}
const _hoisted_1$A = { class: "d3-props" };
const _hoisted_2$t = ["title"];
const _hoisted_3$o = { class: "d3-lens-chips" };
const _hoisted_4$j = ["onClick"];
const _hoisted_5$i = ["title"];
const _hoisted_6$g = { class: "d3-section-title" };
const _sfc_main$I = /* @__PURE__ */ defineComponent({
  __name: "CameraAttrs",
  props: {
    camera: {}
  },
  setup(__props) {
    const props = __props;
    const c = useShown();
    const camera = computed(() => c.value.cameras.find((e) => e.id === props.camera.id) ?? props.camera);
    const targets = computed(() => [...c.value.characters, ...c.value.emptyObjects, ...c.value.characterGroups].map((e) => ({ value: e.id, label: e.label })));
    const follows = computed(() => [{ value: "", label: t("d3.noFollow") }, ...targets.value]);
    const MODES = computed(() => [{ value: "thirdPerson", label: t("d3.thirdPerson") }, { value: "firstPerson", label: t("d3.firstPerson") }]);
    const set = (patch, transient = false) => patchEntity({ kind: "camera", id: camera.value.id }, patch, transient);
    function lookAt(lookAtTarget) {
      set({ lookAtTarget, cameraQuaternion: void 0, ...lookAtTarget === NO_TARGET && { cameraRotation: rotationOf(cameraPose(c.value, camera.value).quaternion) } });
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$A, [
        createVNode(_sfc_main$M, { camera: camera.value }, null, 8, ["camera"]),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3.name")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$11), {
              value: camera.value.label,
              onChange: _cache[0] || (_cache[0] = (label) => set({ label }))
            }, null, 8, ["value"])
          ]),
          _: 1
        }, 8, ["label"]),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3.switchCamera")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$14), {
              value: camera.value.id,
              options: unref(c).cameras.map((e) => ({ value: e.id, label: e.label })),
              onChange: _cache[1] || (_cache[1] = (id) => unref(useDirector).getState().select([id]))
            }, null, 8, ["value", "options"])
          ]),
          _: 1
        }, 8, ["label"]),
        camera.value.followTargetId ? (openBlock(), createBlock(unref(_sfc_main$$), {
          key: 0,
          label: unref(t)("d3.followOffset"),
          value: camera.value.followOffset ?? unref(vec$2)(),
          onChange: _cache[2] || (_cache[2] = (followOffset, transient) => set({ followOffset }, transient))
        }, {
          keyButton: withCtx(() => [
            createVNode(_sfc_main$J, {
              id: camera.value.id,
              prop: "position"
            }, null, 8, ["id"])
          ]),
          _: 1
        }, 8, ["label", "value"])) : (openBlock(), createBlock(unref(_sfc_main$$), {
          key: 1,
          label: unref(t)("d3.position"),
          value: camera.value.position,
          onChange: _cache[3] || (_cache[3] = (position, transient) => set({ position }, transient))
        }, {
          keyButton: withCtx(() => [
            createVNode(_sfc_main$J, {
              id: camera.value.id,
              prop: "position"
            }, null, 8, ["id"])
          ]),
          _: 1
        }, 8, ["label", "value"])),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3.followTarget")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$14), {
              value: camera.value.followTargetId ?? "",
              options: follows.value,
              onChange: _cache[4] || (_cache[4] = (id) => unref(followWith)(camera.value.id, id))
            }, null, 8, ["value", "options"])
          ]),
          _: 1
        }, 8, ["label"]),
        camera.value.followTargetId ? (openBlock(), createBlock(unref(_sfc_main$16), {
          key: 2,
          label: unref(t)("d3.followMode")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$14), {
              value: camera.value.followViewMode ?? "thirdPerson",
              options: MODES.value,
              onChange: _cache[5] || (_cache[5] = (mode) => unref(setFollowMode)(camera.value.id, mode))
            }, null, 8, ["value", "options"])
          ]),
          _: 1
        }, 8, ["label"])) : createCommentVNode("", true),
        createVNode(unref(_sfc_main$$), {
          label: unref(t)("d3.rotation"),
          value: camera.value.lookAtTarget === unref(NO_TARGET) && !camera.value.cameraQuaternion ? camera.value.cameraRotation : unref(rotationOf)(unref(cameraPose)(unref(c), camera.value).quaternion),
          step: 1,
          onChange: _cache[6] || (_cache[6] = (cameraRotation, transient) => set({ cameraRotation, cameraQuaternion: void 0, lookAtTarget: unref(NO_TARGET) }, transient))
        }, {
          keyButton: withCtx(() => [
            createVNode(_sfc_main$J, {
              id: camera.value.id,
              prop: "lookAt"
            }, null, 8, ["id"])
          ]),
          _: 1
        }, 8, ["label", "value"]),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3.lookAtTarget")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$14), {
              value: camera.value.lookAtTarget,
              options: [{ value: "", label: unref(t)("d3.manualPoint") }, { value: unref(NO_TARGET), label: unref(t)("d3.manualRotation") }, ...targets.value],
              onChange: lookAt
            }, null, 8, ["value", "options"])
          ]),
          _: 1
        }, 8, ["label"]),
        camera.value.lookAtTarget === "" ? (openBlock(), createBlock(unref(_sfc_main$$), {
          key: 3,
          label: unref(t)("d3.lookAtPoint"),
          value: camera.value.lookAt,
          onChange: _cache[7] || (_cache[7] = (lookAt2, transient) => set({ lookAt: lookAt2 }, transient))
        }, null, 8, ["label", "value"])) : createCommentVNode("", true),
        createVNode(unref(_sfc_main$16), null, {
          label: withCtx(() => [
            createTextVNode(toDisplayString(unref(t)("d3.fov")), 1),
            createBaseVNode("span", {
              class: "d3-help",
              title: unref(t)("d3.fovHint")
            }, "?", 8, _hoisted_2$t)
          ]),
          default: withCtx(() => [
            createVNode(unref(_sfc_main$13), {
              value: camera.value.fov,
              min: 15,
              max: 90,
              step: 1,
              wide: "",
              onChange: _cache[8] || (_cache[8] = (fov, transient) => set({ fov }, transient))
            }, {
              keyButton: withCtx(() => [
                createVNode(_sfc_main$J, {
                  id: camera.value.id,
                  prop: "fov"
                }, null, 8, ["id"])
              ]),
              _: 1
            }, 8, ["value"])
          ]),
          _: 1
        }),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3.focalLength", Math.round(unref(fovToFocal)(camera.value.fov)))
        }, {
          default: withCtx(() => [
            createBaseVNode("div", _hoisted_3$o, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(unref(LENSES), (mm) => {
                return openBlock(), createElementBlock("button", {
                  key: mm,
                  class: normalizeClass({ "is-on": unref(nearestLens)(camera.value.fov) === mm }),
                  onClick: ($event) => unref(setLens)(camera.value.id, mm)
                }, toDisplayString(mm), 11, _hoisted_4$j);
              }), 128))
            ])
          ]),
          _: 1
        }, 8, ["label"]),
        createBaseVNode("button", {
          class: "d3-wide-btn",
          title: unref(t)("d3.applyViewHint"),
          onClick: _cache[9] || (_cache[9] = ($event) => unref(frameCamera)(camera.value.id))
        }, [
          createTextVNode(toDisplayString(unref(t)("d3.applyView")), 1),
          _cache[11] || (_cache[11] = createBaseVNode("kbd", null, "C", -1))
        ], 8, _hoisted_5$i),
        createBaseVNode("div", _hoisted_6$g, toDisplayString(unref(t)("d3.cameraShot")), 1),
        createBaseVNode("button", {
          class: "d3-wide-btn",
          onClick: _cache[10] || (_cache[10] = ($event) => unref(captureShot)(camera.value.id))
        }, [
          createVNode(unref(IconShot), { size: 16 }),
          createTextVNode(toDisplayString(unref(t)("d3.captureCamera")), 1)
        ]),
        createVNode(_sfc_main$K, { camera: camera.value }, null, 8, ["camera"])
      ]);
    };
  }
});
const _hoisted_1$z = ["title"];
const _hoisted_2$s = ["checked"];
const _sfc_main$H = /* @__PURE__ */ defineComponent({
  __name: "PreciseToggle",
  setup(__props) {
    const precise = usePrecise((s) => s.precise);
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("label", {
        class: "d3-precise",
        title: unref(t)("d3g.preciseHint")
      }, [
        createBaseVNode("input", {
          type: "checkbox",
          checked: unref(precise),
          onChange: _cache[0] || (_cache[0] = ($event) => unref(setPrecise)($event.target.checked))
        }, null, 40, _hoisted_2$s),
        createTextVNode(" " + toDisplayString(unref(t)("d3g.precise")), 1)
      ], 8, _hoisted_1$z);
    };
  }
});
const _hoisted_1$y = { class: "d3-shots" };
const _hoisted_2$r = { class: "d3-section-title" };
const _hoisted_3$n = {
  key: 0,
  class: "d3-empty-hint"
};
const _hoisted_4$i = { class: "d3-shot-foot" };
const _hoisted_5$h = { class: "d3-shot-clear" };
const _hoisted_6$f = {
  key: 0,
  class: "d3-confirm-pop",
  role: "alertdialog"
};
const _hoisted_7$b = ["disabled"];
const _hoisted_8$b = ["disabled"];
const _sfc_main$G = /* @__PURE__ */ defineComponent({
  __name: "ShotsTab",
  setup(__props) {
    const composition = useDirector((s) => s.composition);
    const asking = ref(false);
    const shot = computed(() => {
      var _a;
      return (((_a = composition.value) == null ? void 0 : _a.cameras) ?? []).filter((e) => e.screenshots.length);
    });
    function clear() {
      commit(clearShots(scene()));
      asking.value = false;
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$y, [
        createBaseVNode("div", _hoisted_2$r, [
          createTextVNode(toDisplayString(unref(t)("d3.tabShots")), 1),
          createVNode(_sfc_main$H)
        ]),
        !shot.value.length ? (openBlock(), createElementBlock("div", _hoisted_3$n, toDisplayString(unref(t)("d3.noShots")), 1)) : createCommentVNode("", true),
        (openBlock(true), createElementBlock(Fragment, null, renderList(shot.value, (camera) => {
          return openBlock(), createBlock(_sfc_main$K, {
            key: camera.id,
            camera,
            title: unref(t)("d3.cameraShots", camera.label)
          }, null, 8, ["camera", "title"]);
        }), 128)),
        createBaseVNode("footer", _hoisted_4$i, [
          createBaseVNode("div", _hoisted_5$h, [
            asking.value ? (openBlock(), createElementBlock("div", _hoisted_6$f, [
              createBaseVNode("p", null, toDisplayString(unref(t)("d3.clearShotsConfirm")), 1),
              createBaseVNode("div", null, [
                createBaseVNode("button", {
                  onClick: _cache[0] || (_cache[0] = ($event) => asking.value = false)
                }, toDisplayString(unref(t)("d3c.cancel")), 1),
                createBaseVNode("button", {
                  class: "d3-danger",
                  onClick: clear
                }, toDisplayString(unref(t)("d3.confirm")), 1)
              ])
            ])) : createCommentVNode("", true),
            createBaseVNode("button", {
              disabled: !shot.value.length,
              onClick: _cache[1] || (_cache[1] = ($event) => asking.value = true)
            }, toDisplayString(unref(t)("d3.clearShots")), 9, _hoisted_7$b)
          ]),
          createBaseVNode("button", {
            class: "d3-primary",
            disabled: !shot.value.length,
            onClick: _cache[2] || (_cache[2] = ($event) => shot.value.forEach((e) => unref(sendShots)(e.id, e.screenshots)))
          }, toDisplayString(unref(t)("d3.sendToCanvas")), 9, _hoisted_8$b)
        ])
      ]);
    };
  }
});
const _sfc_main$F = /* @__PURE__ */ defineComponent({
  __name: "CameraPanel",
  props: {
    id: {}
  },
  setup(__props) {
    const props = __props;
    const state = useDirector();
    const camera = computed(() => {
      var _a;
      return (_a = state.value.composition) == null ? void 0 : _a.cameras.find((e) => e.id === props.id);
    });
    const tab = computed(() => state.value.tab);
    const motion = useMotionTab();
    const tabs = computed(() => [{ id: "attrs", label: t("d3.tabAttrs") }, ...motion.value ? [{ id: "motion", label: t("d3t.tabMotion") }] : [], { id: "shots", label: t("d3.tabShots") }]);
    return (_ctx, _cache) => {
      return camera.value ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
        createVNode(unref(_sfc_main$12), {
          value: tab.value === "shots" || tab.value === "motion" && unref(motion) ? tab.value : "attrs",
          tabs: tabs.value,
          onChange: _cache[0] || (_cache[0] = (v) => unref(openTab)(camera.value.id, v))
        }, null, 8, ["value", "tabs"]),
        tab.value === "shots" ? (openBlock(), createBlock(_sfc_main$G, { key: 0 })) : tab.value === "motion" && unref(motion) ? (openBlock(), createBlock(_sfc_main$N, {
          key: 1,
          "target-id": camera.value.id
        }, null, 8, ["target-id"])) : (openBlock(), createBlock(_sfc_main$I, {
          key: 2,
          camera: camera.value
        }, null, 8, ["camera"]))
      ], 64)) : createCommentVNode("", true);
    };
  }
});
const _hoisted_1$x = { class: "d3-color" };
const _hoisted_2$q = ["value"];
const _hoisted_3$m = { class: "d3-hex" };
const _sfc_main$E = /* @__PURE__ */ defineComponent({
  __name: "ColorField",
  props: {
    kind: {},
    value: {}
  },
  setup(__props) {
    const props = __props;
    const read = (e) => e.target.value;
    const set = (color, transient = false) => patchSelected(props.kind, () => ({ color }), transient);
    function hex(v) {
      if (/^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v)) set(`#${v.replace(/^#/, "")}`);
    }
    return (_ctx, _cache) => {
      return openBlock(), createBlock(unref(_sfc_main$16), {
        label: unref(t)("d3.color")
      }, {
        default: withCtx(() => [
          createBaseVNode("div", _hoisted_1$x, [
            createBaseVNode("input", {
              type: "color",
              value: __props.value,
              onInput: _cache[0] || (_cache[0] = ($event) => set(read($event), true)),
              onBlur: _cache[1] || (_cache[1] = ($event) => set(read($event)))
            }, null, 40, _hoisted_2$q),
            createBaseVNode("label", _hoisted_3$m, [
              _cache[2] || (_cache[2] = createBaseVNode("span", null, "#", -1)),
              createVNode(unref(_sfc_main$11), {
                value: __props.value.replace(/^#/, "").toUpperCase(),
                onChange: hex
              }, null, 8, ["value"])
            ])
          ])
        ]),
        _: 1
      }, 8, ["label"]);
    };
  }
});
const _hoisted_1$w = { class: "d3-section d3m-bones" };
const _hoisted_2$p = { class: "d3-section-title" };
const _hoisted_3$l = { class: "d3t-chips" };
const _hoisted_4$h = ["onClick"];
const _hoisted_5$g = ["aria-label"];
const _hoisted_6$e = ["onClick"];
const _hoisted_7$a = {
  key: 0,
  class: "d3m-hint"
};
const _hoisted_8$a = { class: "d3-pose-head" };
const _hoisted_9$a = { class: "d3-pose-head" };
const _sfc_main$D = /* @__PURE__ */ defineComponent({
  __name: "BoneControls",
  props: {
    character: {}
  },
  setup(__props) {
    const GROUPS = ["all", "upperBody", "leftArm", "leftHand", "rightArm", "rightHand", "lowerBody", "other"];
    const ZERO = { x: 0, y: 0, z: 0 };
    const AXES = ["x", "y", "z"];
    function groupOf(name) {
      const n = name.toLowerCase();
      const side = /left|(^|[_.:\s])l($|[_.\s])/.test(n) ? "left" : /right|(^|[_.:\s])r($|[_.\s])/.test(n) ? "right" : "";
      if (side && /thumb|index|middle|ring|pinky|finger/.test(n)) return side === "left" ? "leftHand" : "rightHand";
      if (side && /clavicle|shoulder|arm|elbow|hand|wrist/.test(n)) return side === "left" ? "leftArm" : "rightArm";
      if (/pelvis|hip|thigh|upleg|calf|leg|knee|foot|ankle|toe|ball/.test(n)) return "lowerBody";
      if (/spine|chest|neck|head|waist|torso|root/.test(n)) return "upperBody";
      return "other";
    }
    const props = __props;
    const engine = useDirector((s) => s.engine);
    const names = ref([]);
    const group = ref("all");
    const bone = ref(null);
    watch(() => [engine.value, props.character.id, props.character.bodyType, props.character.modelUrl], ([e, id], _, onCleanup) => {
      let live = true;
      onCleanup(() => {
        live = false;
      });
      void (e == null ? void 0 : e.whenLoaded().then(() => {
        if (live) names.value = e.sync.boneNames(id);
      }));
    }, { immediate: true });
    const adjustments = computed(() => props.character.boneAdjustments ?? {});
    const current = computed(() => bone.value ? adjustments.value[bone.value] ?? { rotation: ZERO, translation: ZERO } : null);
    const shown2 = computed(() => names.value.filter((n) => group.value === "all" || groupOf(n) === group.value));
    function set(channel, axis, value, transient) {
      const name = bone.value;
      if (!name) return;
      patchSelected("character", (ch) => {
        const all = { ...ch.boneAdjustments };
        const prev = all[name] ?? { rotation: ZERO, translation: ZERO };
        all[name] = { ...prev, [channel]: { ...prev[channel], [axis]: value } };
        return { boneAdjustments: all };
      }, transient);
    }
    const reset = () => patchSelected("character", (ch) => {
      const all = { ...ch.boneAdjustments };
      if (bone.value) delete all[bone.value];
      return { boneAdjustments: all };
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$w, [
        createBaseVNode("div", _hoisted_2$p, [
          createTextVNode(toDisplayString(unref(t)("d3m.bone.controls")) + " ", 1),
          bone.value ? (openBlock(), createElementBlock("button", {
            key: 0,
            class: "d3-link",
            onClick: reset
          }, toDisplayString(unref(t)("d3.reset")), 1)) : createCommentVNode("", true)
        ]),
        createBaseVNode("div", _hoisted_3$l, [
          (openBlock(), createElementBlock(Fragment, null, renderList(GROUPS, (g) => {
            return createBaseVNode("button", {
              key: g,
              class: normalizeClass({ "is-on": group.value === g }),
              onClick: ($event) => group.value = g
            }, toDisplayString(unref(t)(`d3m.bone.group.${g}`)), 11, _hoisted_4$h);
          }), 64))
        ]),
        createBaseVNode("div", {
          class: "d3m-bone-list",
          "aria-label": unref(t)("d3m.bone.list")
        }, [
          (openBlock(true), createElementBlock(Fragment, null, renderList(shown2.value, (n) => {
            return openBlock(), createElementBlock("button", {
              key: n,
              class: normalizeClass({ "is-on": bone.value === n, "is-edited": !!adjustments.value[n] }),
              onClick: ($event) => bone.value = n
            }, toDisplayString(n), 11, _hoisted_6$e);
          }), 128))
        ], 8, _hoisted_5$g),
        !current.value ? (openBlock(), createElementBlock("div", _hoisted_7$a, toDisplayString(unref(t)("d3m.bone.selectHint")), 1)) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
          createBaseVNode("div", _hoisted_8$a, toDisplayString(unref(t)("d3m.bone.rotation")), 1),
          (openBlock(), createElementBlock(Fragment, null, renderList(AXES, (a) => {
            return createVNode(unref(_sfc_main$13), {
              key: `r${a}`,
              label: a.toUpperCase(),
              min: -180,
              max: 180,
              value: current.value.rotation[a],
              onChange: (v, transient) => set("rotation", a, v, transient)
            }, null, 8, ["label", "value", "onChange"]);
          }), 64)),
          createBaseVNode("div", _hoisted_9$a, toDisplayString(unref(t)("d3m.bone.translation")), 1),
          (openBlock(), createElementBlock(Fragment, null, renderList(AXES, (a) => {
            return createVNode(unref(_sfc_main$13), {
              key: `t${a}`,
              label: a.toUpperCase(),
              min: -0.5,
              max: 0.5,
              step: 0.01,
              digits: 2,
              value: current.value.translation[a],
              onChange: (v, transient) => set("translation", a, v, transient)
            }, null, 8, ["label", "value", "onChange"]);
          }), 64))
        ], 64))
      ]);
    };
  }
});
const _hoisted_1$v = {
  key: 0,
  class: "d3-pose"
};
const _hoisted_2$o = {
  key: 1,
  class: "d3-pose"
};
const _hoisted_3$k = { class: "d3-section" };
const _hoisted_4$g = { class: "d3-section-title" };
const _hoisted_5$f = { class: "d3-pose-grid" };
const _hoisted_6$d = ["onClick"];
const _hoisted_7$9 = { class: "d3-section" };
const _hoisted_8$9 = { class: "d3-section-title" };
const _hoisted_9$9 = { class: "d3-pose-head" };
const _hoisted_10$9 = {
  key: 0,
  class: "d3-pose-side"
};
const _sfc_main$C = /* @__PURE__ */ defineComponent({
  __name: "PoseTab",
  props: {
    character: {}
  },
  setup(__props) {
    function set(joint, key, value, transient) {
      patchSelected("character", (c) => ({ jointAngles: { ...cloneAngles(c.jointAngles), [joint]: { ...c.jointAngles[joint], [key]: value } }, pose: "custom" }), transient);
    }
    const preset = (id) => patchSelected("character", () => ({ jointAngles: cloneAngles(POSES[id]), pose: id }));
    const reset = () => patchSelected("character", () => ({ jointAngles: cloneAngles(DEFAULT_JOINT_ANGLES), pose: "stand" }));
    return (_ctx, _cache) => {
      return __props.character.samSkinnedMesh ? (openBlock(), createElementBlock("div", _hoisted_1$v, [
        createVNode(_sfc_main$D, { character: __props.character }, null, 8, ["character"])
      ])) : (openBlock(), createElementBlock("div", _hoisted_2$o, [
        createBaseVNode("div", _hoisted_3$k, [
          createBaseVNode("div", _hoisted_4$g, toDisplayString(unref(t)("d3.posePresets")), 1),
          createBaseVNode("div", _hoisted_5$f, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(unref(POSE_IDS), (id) => {
              return openBlock(), createElementBlock("button", {
                key: id,
                class: normalizeClass({ "is-on": __props.character.pose === id }),
                onClick: ($event) => preset(id)
              }, toDisplayString(unref(t)(`d3.pose.${id}`)), 11, _hoisted_6$d);
            }), 128))
          ])
        ]),
        createBaseVNode("div", _hoisted_7$9, [
          createBaseVNode("div", _hoisted_8$9, [
            createTextVNode(toDisplayString(unref(t)("d3.poseAdjust")) + " ", 1),
            createBaseVNode("button", {
              class: "d3-link",
              onClick: reset
            }, toDisplayString(unref(t)("d3.reset")), 1)
          ]),
          (openBlock(true), createElementBlock(Fragment, null, renderList(unref(POSE_SECTIONS), (section) => {
            return openBlock(), createElementBlock("div", {
              key: section.id,
              class: "d3-pose-group"
            }, [
              createBaseVNode("div", _hoisted_9$9, toDisplayString(unref(t)(`d3.joint.${section.id}`)), 1),
              (openBlock(true), createElementBlock(Fragment, null, renderList(section.sliders, (row2, side) => {
                return openBlock(), createElementBlock("div", { key: side }, [
                  section.sides ? (openBlock(), createElementBlock("div", _hoisted_10$9, toDisplayString(unref(t)(side ? "d3.right" : "d3.left")), 1)) : createCommentVNode("", true),
                  (openBlock(true), createElementBlock(Fragment, null, renderList(row2, (s) => {
                    return openBlock(), createBlock(unref(_sfc_main$13), {
                      key: `${s.joint}.${s.key}`,
                      label: unref(t)(`d3.axis.${section.id}.${s.key}`),
                      min: s.min,
                      max: s.max,
                      value: __props.character.jointAngles[s.joint][s.key],
                      onChange: (v, transient) => set(s.joint, s.key, v, transient)
                    }, null, 8, ["label", "min", "max", "value", "onChange"]);
                  }), 128))
                ]);
              }), 128))
            ]);
          }), 128))
        ]),
        createVNode(_sfc_main$D, { character: __props.character }, null, 8, ["character"])
      ]));
    };
  }
});
const _hoisted_1$u = {
  key: 0,
  class: "d3m-hint"
};
const _sfc_main$B = /* @__PURE__ */ defineComponent({
  __name: "TransformFields",
  props: {
    entity: {},
    kind: {}
  },
  setup(__props) {
    const props = __props;
    const shown2 = useShown();
    const state = useDirector();
    const entity = computed(() => (props.kind === "character" ? shown2.value.characters : shown2.value.props).find((e) => e.id === props.entity.id) ?? props.entity);
    const multi = computed(() => state.value.selected.length > 1);
    const locked = computed(() => !multi.value && !!state.value.composition && yawLocked(state.value.composition, props.entity.id));
    const set = (key) => (v, transient) => {
      const from = entity.value[key];
      const d = { x: v.x - from.x, y: v.y - from.y, z: v.z - from.z };
      patchSelected(props.kind, (e) => ({ [key]: key === "scale" ? v : { x: e[key].x + d.x, y: e[key].y + d.y, z: e[key].z + d.z } }), transient);
    };
    const uniform = (v, transient) => patchSelected(props.kind, () => ({ uniformScale: v }), transient);
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock(Fragment, null, [
        createVNode(unref(_sfc_main$$), {
          label: unref(t)("d3.position"),
          value: entity.value.position,
          "on-change": set("position")
        }, createSlots({ _: 2 }, [
          !multi.value ? {
            name: "keyButton",
            fn: withCtx(() => [
              createVNode(_sfc_main$J, {
                id: entity.value.id,
                prop: "position"
              }, null, 8, ["id"])
            ]),
            key: "0"
          } : void 0
        ]), 1032, ["label", "value", "on-change"]),
        createVNode(unref(_sfc_main$$), {
          label: unref(t)("d3.rotation"),
          value: entity.value.rotation,
          step: 1,
          "on-change": set("rotation")
        }, createSlots({ _: 2 }, [
          !multi.value ? {
            name: "keyButton",
            fn: withCtx(() => [
              createVNode(_sfc_main$J, {
                id: entity.value.id,
                prop: "rotation"
              }, null, 8, ["id"])
            ]),
            key: "0"
          } : void 0
        ]), 1032, ["label", "value", "on-change"]),
        locked.value ? (openBlock(), createElementBlock("div", _hoisted_1$u, toDisplayString(unref(t)("d3t.yawLocked")), 1)) : createCommentVNode("", true),
        createVNode(unref(_sfc_main$$), {
          label: unref(t)("d3.scale"),
          value: entity.value.scale,
          step: 0.05,
          "on-change": set("scale")
        }, createSlots({ _: 2 }, [
          !multi.value ? {
            name: "keyButton",
            fn: withCtx(() => [
              createVNode(_sfc_main$J, {
                id: entity.value.id,
                prop: "scale"
              }, null, 8, ["id"])
            ]),
            key: "0"
          } : void 0
        ]), 1032, ["label", "value", "on-change"]),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3.uniformScale")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$13), {
              value: entity.value.uniformScale,
              min: 0.1,
              max: 10,
              step: 0.05,
              digits: 2,
              wide: "",
              onChange: uniform
            }, null, 8, ["value"])
          ]),
          _: 1
        }, 8, ["label"])
      ], 64);
    };
  }
});
const _hoisted_1$t = {
  key: 2,
  class: "d3-props"
};
const _hoisted_2$n = {
  key: 0,
  class: "d3-hint"
};
const _hoisted_3$j = {
  key: 2,
  class: "d3-row-toggle"
};
const _sfc_main$A = /* @__PURE__ */ defineComponent({
  __name: "CharacterPanel",
  props: {
    character: {},
    multi: {}
  },
  setup(__props) {
    const props = __props;
    const tab = useDirector((s) => s.tab);
    const space = useDirector((s) => {
      var _a;
      return !!((_a = s.composition) == null ? void 0 : _a.environment.space);
    });
    const motion = useMotionTab();
    const tabs = computed(() => [{ id: "attrs", label: t("d3.tabAttrs") }, { id: "pose", label: t("d3.tabPose") }, ...motion.value ? [{ id: "motion", label: t("d3t.tabMotion") }] : []]);
    function snap(on) {
      var _a;
      const { character } = props;
      const p = character.position;
      const y = on && props.multi < 2 ? (_a = useDirector.getState().engine) == null ? void 0 : _a.groundAt(p.x, p.z, p.y) : null;
      if (typeof y !== "number") return patchSelected("character", () => ({ panoramaGroundSnapEnabled: on }));
      patchEntity({ kind: "character", id: character.id }, { panoramaGroundSnapEnabled: on, position: { ...p, y: Math.round(y * 1e3) / 1e3 } });
    }
    function body(bodyType) {
      patchSelected("character", () => {
        const s = bodyPreset(bodyType).scale;
        return { bodyType, scale: { x: s, y: s, z: s }, modelUrl: void 0, modelName: void 0 };
      });
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock(Fragment, null, [
        createVNode(unref(_sfc_main$12), {
          value: unref(tab) === "pose" || unref(tab) === "motion" && unref(motion) ? unref(tab) : "attrs",
          tabs: tabs.value,
          onChange: _cache[0] || (_cache[0] = (v) => unref(openTab)(__props.character.id, v))
        }, null, 8, ["value", "tabs"]),
        unref(tab) === "motion" && unref(motion) ? (openBlock(), createBlock(_sfc_main$N, {
          key: 0,
          "target-id": __props.character.id
        }, null, 8, ["target-id"])) : unref(tab) === "pose" ? (openBlock(), createBlock(_sfc_main$C, {
          key: 1,
          character: __props.character
        }, null, 8, ["character"])) : (openBlock(), createElementBlock("div", _hoisted_1$t, [
          __props.multi > 1 ? (openBlock(), createElementBlock("div", _hoisted_2$n, toDisplayString(unref(t)("d3.multiCharacters", __props.multi)), 1)) : createCommentVNode("", true),
          __props.multi < 2 ? (openBlock(), createBlock(unref(_sfc_main$16), {
            key: 1,
            label: unref(t)("d3.name")
          }, {
            default: withCtx(() => [
              createVNode(unref(_sfc_main$11), {
                value: __props.character.label,
                onChange: _cache[1] || (_cache[1] = (label) => unref(patchEntity)({ kind: "character", id: __props.character.id }, { label }))
              }, null, 8, ["value"])
            ]),
            _: 1
          }, 8, ["label"])) : createCommentVNode("", true),
          unref(space) ? (openBlock(), createElementBlock("div", _hoisted_3$j, [
            createTextVNode(toDisplayString(unref(t)("d3.groundSnap")), 1),
            createVNode(unref(_sfc_main$10), {
              on: !!__props.character.panoramaGroundSnapEnabled,
              onChange: snap
            }, null, 8, ["on"])
          ])) : createCommentVNode("", true),
          createVNode(unref(_sfc_main$16), {
            label: unref(t)("d3.bodyType")
          }, {
            default: withCtx(() => [
              createVNode(unref(_sfc_main$14), {
                value: __props.character.bodyType,
                options: unref(BODIES).map((b) => ({ value: b.id, label: unref(t)(`d3.body.${b.id}`) })),
                onChange: body
              }, null, 8, ["value", "options"])
            ]),
            _: 1
          }, 8, ["label"]),
          createVNode(_sfc_main$B, {
            entity: __props.character,
            kind: "character"
          }, null, 8, ["entity"]),
          !__props.character.modelUrl ? (openBlock(), createBlock(_sfc_main$E, {
            key: 3,
            kind: "character",
            value: __props.character.color
          }, null, 8, ["value"])) : createCommentVNode("", true)
        ]))
      ], 64);
    };
  }
});
const _hoisted_1$s = { class: "d3-section" };
const _hoisted_2$m = { class: "d3-section-title" };
const _hoisted_3$i = { class: "d3-color" };
const _hoisted_4$f = ["value"];
const _hoisted_5$e = ["value"];
const _sfc_main$z = /* @__PURE__ */ defineComponent({
  __name: "LightingSection",
  props: {
    value: {},
    onChange: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const l = computed(() => props.value ?? DEFAULT_LIGHTING);
    const read = (e) => e.target.value;
    const set = (patch, transient = false) => props.onChange({ ...l.value, ...patch }, transient);
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$s, [
        createBaseVNode("div", _hoisted_2$m, [
          createTextVNode(toDisplayString(unref(t)("d3.lighting")) + " ", 1),
          createBaseVNode("button", {
            class: "d3-link",
            onClick: _cache[0] || (_cache[0] = ($event) => __props.onChange(unref(DEFAULT_LIGHTING), false))
          }, toDisplayString(unref(t)("d3.reset")), 1)
        ]),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3.keyLight")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$13), {
              value: l.value.key,
              min: 0,
              max: 4,
              step: 0.05,
              digits: 2,
              wide: "",
              onChange: _cache[1] || (_cache[1] = (key, tr) => set({ key }, tr))
            }, null, 8, ["value"])
          ]),
          _: 1
        }, 8, ["label"]),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3.keyColor")
        }, {
          default: withCtx(() => [
            createBaseVNode("div", _hoisted_3$i, [
              createBaseVNode("input", {
                type: "color",
                value: l.value.keyColor,
                onInput: _cache[2] || (_cache[2] = ($event) => set({ keyColor: read($event) }, true)),
                onBlur: _cache[3] || (_cache[3] = ($event) => set({ keyColor: read($event) }))
              }, null, 40, _hoisted_4$f),
              createBaseVNode("input", {
                class: "d3-text",
                readonly: "",
                value: l.value.keyColor.toUpperCase()
              }, null, 8, _hoisted_5$e)
            ])
          ]),
          _: 1
        }, 8, ["label"]),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3.keyAzimuth")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$13), {
              value: l.value.keyAzimuth,
              min: 0,
              max: 360,
              suffix: "°",
              wide: "",
              onChange: _cache[4] || (_cache[4] = (keyAzimuth, tr) => set({ keyAzimuth }, tr))
            }, null, 8, ["value"])
          ]),
          _: 1
        }, 8, ["label"]),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3.keyElevation")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$13), {
              value: l.value.keyElevation,
              min: 5,
              max: 90,
              suffix: "°",
              wide: "",
              onChange: _cache[5] || (_cache[5] = (keyElevation, tr) => set({ keyElevation }, tr))
            }, null, 8, ["value"])
          ]),
          _: 1
        }, 8, ["label"]),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3.fillLight")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$13), {
              value: l.value.fill,
              min: 0,
              max: 3,
              step: 0.05,
              digits: 2,
              wide: "",
              onChange: _cache[6] || (_cache[6] = (fill2, tr) => set({ fill: fill2 }, tr))
            }, null, 8, ["value"])
          ]),
          _: 1
        }, 8, ["label"]),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3.ambientLight")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$13), {
              value: l.value.ambient,
              min: 0,
              max: 2,
              step: 0.05,
              digits: 2,
              wide: "",
              onChange: _cache[7] || (_cache[7] = (ambient, tr) => set({ ambient }, tr))
            }, null, 8, ["value"])
          ]),
          _: 1
        }, 8, ["label"])
      ]);
    };
  }
});
const useProgress = create(() => ({}));
let watching = false;
function watchProgress() {
  const events = app.api;
  if (watching || !events) return;
  watching = true;
  events.addEventListener("progress", ({ detail: d }) => {
    if ((d == null ? void 0 : d.prompt_id) && d.max) useProgress.setState({ [d.prompt_id]: Number(d.value) / Number(d.max) });
  });
}
const _hoisted_1$r = { class: "d3-section" };
const _hoisted_2$l = { class: "d3-section-title" };
const _hoisted_3$h = { class: "cr-d3i-space-row" };
const _hoisted_4$e = ["title"];
const _hoisted_5$d = { class: "cr-d3i-space-row" };
const _hoisted_6$c = ["disabled"];
const _hoisted_7$8 = { class: "d3t-chips" };
const _hoisted_8$8 = ["onClick"];
const _hoisted_9$8 = { class: "d3-row-toggle" };
const _hoisted_10$8 = { class: "d3-row-toggle" };
const _sfc_main$y = /* @__PURE__ */ defineComponent({
  __name: "SplatSection",
  props: {
    space: {},
    onChange: { type: Function },
    onRemove: { type: Function }
  },
  setup(__props) {
    const QUALITY = [0, 1, 2];
    const QUALITY_KEY = ["d3m.splat.fast", "d3m.splat.standard", "d3m.splat.high"];
    const splat = useSplat();
    const engine = useDirector((s) => s.engine);
    const debug = ref(false);
    function toggleDebug(on) {
      var _a;
      debug.value = on;
      (_a = engine.value) == null ? void 0 : _a.splat.showGround(on);
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$r, [
        createBaseVNode("div", _hoisted_2$l, toDisplayString(unref(t)("d3m.splat.title")), 1),
        createBaseVNode("div", _hoisted_3$h, [
          createBaseVNode("span", {
            title: __props.space.name
          }, toDisplayString(unref(splat).loading ? unref(t)("d3m.splat.loading") : unref(splat).failed ? unref(t)("d3m.splat.failed") : __props.space.name), 9, _hoisted_4$e),
          createBaseVNode("button", {
            class: "cr-d3i-small",
            onClick: _cache[0] || (_cache[0] = ($event) => __props.onRemove())
          }, toDisplayString(unref(t)("d3m.splat.remove")), 1)
        ]),
        createBaseVNode("div", _hoisted_5$d, [
          createBaseVNode("span", {
            class: normalizeClass(`d3m-ground is-${unref(splat).ground}`)
          }, toDisplayString(unref(t)(`d3m.ground.${unref(splat).ground}`)), 3),
          createBaseVNode("button", {
            class: "cr-d3i-small",
            disabled: unref(splat).ground === "building" || unref(splat).loading,
            onClick: _cache[1] || (_cache[1] = ($event) => {
              var _a;
              return (_a = unref(engine)) == null ? void 0 : _a.splat.rebuild();
            })
          }, toDisplayString(unref(t)("d3m.ground.redetect")), 9, _hoisted_6$c)
        ]),
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3m.splat.quality")
        }, {
          default: withCtx(() => [
            createBaseVNode("div", _hoisted_7$8, [
              (openBlock(), createElementBlock(Fragment, null, renderList(QUALITY, (q2) => {
                return createBaseVNode("button", {
                  key: q2,
                  class: normalizeClass({ "is-on": __props.space.shDegree === q2 }),
                  onClick: ($event) => __props.onChange({ shDegree: q2 })
                }, toDisplayString(unref(t)(QUALITY_KEY[q2])), 11, _hoisted_8$8);
              }), 64))
            ])
          ]),
          _: 1
        }, 8, ["label"]),
        createVNode(unref(_sfc_main$$), {
          label: unref(t)("d3m.splat.translation"),
          value: __props.space.position,
          onChange: _cache[2] || (_cache[2] = (position, transient) => __props.onChange({ position }, transient))
        }, null, 8, ["label", "value"]),
        createVNode(unref(_sfc_main$$), {
          label: unref(t)("d3m.splat.rotation"),
          value: __props.space.rotation,
          step: 1,
          onChange: _cache[3] || (_cache[3] = (rotation, transient) => __props.onChange({ rotation }, transient))
        }, null, 8, ["label", "value"]),
        createVNode(unref(_sfc_main$$), {
          label: unref(t)("d3m.splat.scale"),
          value: __props.space.scale,
          step: 0.05,
          onChange: _cache[4] || (_cache[4] = (scale, transient) => __props.onChange({ scale }, transient))
        }, null, 8, ["label", "value"]),
        createBaseVNode("div", _hoisted_9$8, [
          createTextVNode(toDisplayString(unref(t)("d3m.splat.groundSnap")), 1),
          createVNode(unref(_sfc_main$10), {
            on: __props.space.groundSnap,
            onChange: _cache[5] || (_cache[5] = (groundSnap) => __props.onChange({ groundSnap }))
          }, null, 8, ["on"])
        ]),
        createBaseVNode("div", _hoisted_10$8, [
          createTextVNode(toDisplayString(unref(t)("d3m.splat.debug")), 1),
          createVNode(unref(_sfc_main$10), {
            on: debug.value,
            onChange: toggleDebug
          }, null, 8, ["on"])
        ])
      ]);
    };
  }
});
const _hoisted_1$q = {
  key: 1,
  class: "d3-section cr-d3i-space"
};
const _hoisted_2$k = { class: "d3-section-title" };
const _hoisted_3$g = ["disabled"];
const _hoisted_4$d = { key: 0 };
const _hoisted_5$c = {
  key: 1,
  class: "cr-d3i-space-error"
};
const _hoisted_6$b = { class: "cr-d3i-space-row" };
const _sfc_main$x = /* @__PURE__ */ defineComponent({
  __name: "SpaceSection",
  props: {
    nodeId: {},
    environment: {},
    panorama: {},
    onChange: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const jobs = usePano3d();
    const job = computed(() => jobs.value[props.nodeId]);
    const running = computed(() => {
      var _a;
      return !!((_a = job.value) == null ? void 0 : _a.promptId);
    });
    const all = useProgress();
    const progress2 = computed(() => {
      var _a;
      return ((_a = job.value) == null ? void 0 : _a.promptId) ? all.value[job.value.promptId] : void 0;
    });
    const space = computed(() => props.environment.space);
    watchProgress();
    function edit(patch, transient = false) {
      if (space.value) props.onChange({ space: { ...space.value, ...patch } }, transient);
    }
    return (_ctx, _cache) => {
      var _a, _b;
      return ((_a = space.value) == null ? void 0 : _a.kind) === "splat" ? (openBlock(), createBlock(_sfc_main$y, {
        key: 0,
        space: space.value,
        onChange: edit,
        onRemove: _cache[0] || (_cache[0] = ($event) => __props.onChange({ space: void 0 }))
      }, null, 8, ["space"])) : (openBlock(), createElementBlock("div", _hoisted_1$q, [
        createBaseVNode("div", _hoisted_2$k, toDisplayString(unref(t)("d3i.space.title")), 1),
        createBaseVNode("button", {
          class: "cr-d3i-space-go",
          disabled: !__props.panorama || running.value,
          onClick: _cache[1] || (_cache[1] = ($event) => unref(panoramaTo3d)(__props.nodeId, __props.panorama))
        }, [
          running.value ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
            _cache[4] || (_cache[4] = createBaseVNode("span", { class: "cr-spinner cr-spinner-sm" }, null, -1)),
            createTextVNode(" " + toDisplayString(progress2.value === void 0 ? unref(t)("d3i.space.generating") : unref(t)("d3i.space.progress", Math.round(progress2.value * 100))), 1)
          ], 64)) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
            createTextVNode(toDisplayString(unref(t)("d3i.space.convert")), 1)
          ], 64))
        ], 8, _hoisted_3$g),
        !__props.panorama ? (openBlock(), createElementBlock("p", _hoisted_4$d, toDisplayString(unref(t)("d3i.space.missing")), 1)) : createCommentVNode("", true),
        ((_b = job.value) == null ? void 0 : _b.error) ? (openBlock(), createElementBlock("p", _hoisted_5$c, toDisplayString(unref(t)("d3i.space.failed", job.value.error)), 1)) : createCommentVNode("", true),
        space.value ? (openBlock(), createElementBlock(Fragment, { key: 2 }, [
          createBaseVNode("div", _hoisted_6$b, [
            createBaseVNode("span", null, toDisplayString(unref(t)("d3i.space.mesh")), 1),
            createBaseVNode("button", {
              class: "cr-d3i-small",
              onClick: _cache[2] || (_cache[2] = ($event) => __props.onChange({ space: void 0 }))
            }, toDisplayString(unref(t)("d3i.space.remove")), 1)
          ]),
          createVNode(unref(_sfc_main$16), {
            label: unref(t)("d3i.space.rotate")
          }, {
            default: withCtx(() => [
              createVNode(unref(_sfc_main$13), {
                value: space.value.rotation.y,
                min: 0,
                max: 360,
                suffix: "°",
                wide: "",
                onChange: _cache[3] || (_cache[3] = (y, transient) => edit({ rotation: { ...space.value.rotation, y } }, transient))
              }, null, 8, ["value"])
            ]),
            _: 1
          }, 8, ["label"])
        ], 64)) : createCommentVNode("", true)
      ]));
    };
  }
});
const _hoisted_1$p = {
  key: 0,
  class: "d3-props d3-env"
};
const _hoisted_2$j = { class: "d3-section" };
const _hoisted_3$f = { class: "d3-section-title" };
const _hoisted_4$c = {
  key: 0,
  class: "d3-pano-card"
};
const _hoisted_5$b = ["src"];
const _hoisted_6$a = ["title"];
const _hoisted_7$7 = {
  key: 1,
  class: "d3-pano-hint"
};
const _hoisted_8$7 = { class: "d3-color" };
const _hoisted_9$7 = ["value"];
const _hoisted_10$7 = { class: "d3-section" };
const _hoisted_11$5 = { class: "d3-section-title" };
const _hoisted_12$3 = { class: "d3-row-toggle" };
const _hoisted_13$3 = { class: "d3-row-toggle" };
const _hoisted_14$3 = { class: "d3-section" };
const _hoisted_15$1 = { class: "d3-row-toggle is-title" };
const _sfc_main$w = /* @__PURE__ */ defineComponent({
  __name: "EnvPanel",
  setup(__props) {
    const state = useDirector();
    const composition = computed(() => state.value.composition);
    const nodeId = computed(() => state.value.nodeId);
    const env = computed(() => composition.value.environment);
    const panorama = usePanorama(() => composition.value, () => nodeId.value);
    const read = (e) => e.target.value;
    const set = (patch, transient = false) => commit({ ...scene(), environment: { ...scene().environment, ...patch } }, transient);
    const hex = (v) => /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? v.startsWith("#") ? v : `#${v}` : null;
    function sky(v) {
      const c = hex(v);
      if (c) set({ skyColor: c });
    }
    return (_ctx, _cache) => {
      return composition.value && nodeId.value ? (openBlock(), createElementBlock("div", _hoisted_1$p, [
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3.sceneScale")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$13), {
              value: Math.round(env.value.sceneScale * 100),
              min: 10,
              max: 1e3,
              step: 10,
              suffix: "%",
              wide: "",
              onChange: _cache[0] || (_cache[0] = (v, transient) => set({ sceneScale: v / 100 }, transient))
            }, null, 8, ["value"])
          ]),
          _: 1
        }, 8, ["label"]),
        createVNode(unref(_sfc_main$$), {
          label: unref(t)("d3.sceneTranslation"),
          value: env.value.sceneTranslation,
          onChange: _cache[1] || (_cache[1] = (sceneTranslation, transient) => set({ sceneTranslation }, transient))
        }, null, 8, ["label", "value"]),
        createVNode(unref(_sfc_main$$), {
          label: unref(t)("d3.sceneRotation"),
          value: env.value.sceneRotation,
          step: 1,
          onChange: _cache[2] || (_cache[2] = (sceneRotation, transient) => set({ sceneRotation }, transient))
        }, null, 8, ["label", "value"]),
        createBaseVNode("div", _hoisted_2$j, [
          createBaseVNode("div", _hoisted_3$f, toDisplayString(unref(t)("d3.panoramaBackground")), 1),
          createVNode(unref(_sfc_main$16), {
            label: unref(t)("d3.connectedPanorama")
          }, {
            default: withCtx(() => [
              unref(panorama) ? (openBlock(), createElementBlock("div", _hoisted_4$c, [
                createBaseVNode("img", {
                  src: unref(mediaSrc)(unref(panorama))
                }, null, 8, _hoisted_5$b),
                createBaseVNode("button", {
                  title: unref(t)("d3.unlinkPanorama"),
                  onClick: _cache[3] || (_cache[3] = ($event) => unref(removePanorama)(nodeId.value))
                }, [
                  createVNode(unref(IconTrash), { size: 14 })
                ], 8, _hoisted_6$a)
              ])) : (openBlock(), createElementBlock("div", _hoisted_7$7, toDisplayString(unref(t)("d3.connectPanoramaHint")), 1))
            ]),
            _: 1
          }, 8, ["label"]),
          createVNode(unref(_sfc_main$16), {
            label: unref(t)("d3.skyColor")
          }, {
            default: withCtx(() => [
              createBaseVNode("div", _hoisted_8$7, [
                createBaseVNode("input", {
                  type: "color",
                  value: env.value.skyColor.length === 7 ? env.value.skyColor : "#060608",
                  onInput: _cache[4] || (_cache[4] = ($event) => set({ skyColor: read($event) }, true)),
                  onBlur: _cache[5] || (_cache[5] = ($event) => set({ skyColor: read($event) }))
                }, null, 40, _hoisted_9$7),
                createVNode(unref(_sfc_main$11), {
                  value: env.value.skyColor.toUpperCase(),
                  onChange: sky
                }, null, 8, ["value"])
              ])
            ]),
            _: 1
          }, 8, ["label"])
        ]),
        createBaseVNode("div", _hoisted_10$7, [
          createBaseVNode("div", _hoisted_11$5, toDisplayString(unref(t)("d3.panoramaSphere")), 1),
          createVNode(unref(_sfc_main$16), {
            label: unref(t)("d3.horizontalRotation")
          }, {
            default: withCtx(() => [
              createVNode(unref(_sfc_main$13), {
                value: env.value.panoramaRotationY,
                min: 0,
                max: 360,
                suffix: "°",
                wide: "",
                onChange: _cache[6] || (_cache[6] = (v, transient) => set({ panoramaRotationY: v }, transient))
              }, null, 8, ["value"])
            ]),
            _: 1
          }, 8, ["label"]),
          createVNode(unref(_sfc_main$16), {
            label: unref(t)("d3.sphereRadius")
          }, {
            default: withCtx(() => [
              createVNode(unref(_sfc_main$13), {
                value: env.value.panoramaRadius,
                min: 10,
                max: 500,
                step: 10,
                wide: "",
                onChange: _cache[7] || (_cache[7] = (v, transient) => set({ panoramaRadius: v }, transient))
              }, null, 8, ["value"])
            ]),
            _: 1
          }, 8, ["label"])
        ]),
        createVNode(_sfc_main$z, {
          value: env.value.lighting,
          onChange: unref(setLighting)
        }, null, 8, ["value", "onChange"]),
        createVNode(_sfc_main$x, {
          "node-id": nodeId.value,
          environment: env.value,
          panorama: unref(panorama),
          onChange: set
        }, null, 8, ["node-id", "environment", "panorama"]),
        createBaseVNode("div", _hoisted_12$3, [
          createTextVNode(toDisplayString(unref(t)("d3.characterLabels")), 1),
          createVNode(unref(_sfc_main$10), {
            on: unref(state).labels,
            onChange: _cache[8] || (_cache[8] = (on) => unref(useDirector).setState({ labels: on }))
          }, null, 8, ["on"])
        ]),
        createBaseVNode("div", _hoisted_13$3, [
          createTextVNode(toDisplayString(unref(t)("d3.gridSnap")), 1),
          createVNode(unref(_sfc_main$10), {
            on: unref(state).snap,
            onChange: _cache[9] || (_cache[9] = (on) => unref(useDirector).setState({ snap: on }))
          }, null, 8, ["on"])
        ]),
        createBaseVNode("div", _hoisted_14$3, [
          createBaseVNode("div", _hoisted_15$1, [
            createTextVNode(toDisplayString(unref(t)("d3.ground")), 1),
            createVNode(unref(_sfc_main$10), {
              on: env.value.groundVisible,
              onChange: _cache[10] || (_cache[10] = (groundVisible) => set({ groundVisible }))
            }, null, 8, ["on"])
          ]),
          env.value.groundVisible ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
            createVNode(unref(_sfc_main$16), {
              label: unref(t)("d3.opacity")
            }, {
              default: withCtx(() => [
                createVNode(unref(_sfc_main$13), {
                  value: env.value.groundOpacity,
                  min: 0,
                  max: 1,
                  step: 0.05,
                  digits: 2,
                  wide: "",
                  onChange: _cache[11] || (_cache[11] = (v, transient) => set({ groundOpacity: v }, transient))
                }, null, 8, ["value"])
              ]),
              _: 1
            }, 8, ["label"]),
            createVNode(unref(_sfc_main$16), {
              label: unref(t)("d3.height")
            }, {
              default: withCtx(() => [
                createVNode(unref(_sfc_main$13), {
                  value: env.value.groundHeight,
                  min: -2,
                  max: 2,
                  step: 0.05,
                  digits: 2,
                  wide: "",
                  onChange: _cache[12] || (_cache[12] = (v, transient) => set({ groundHeight: v }, transient))
                }, null, 8, ["value"])
              ]),
              _: 1
            }, 8, ["label"])
          ], 64)) : createCommentVNode("", true)
        ])
      ])) : createCommentVNode("", true);
    };
  }
});
const _sfc_main$v = /* @__PURE__ */ defineComponent({
  __name: "MotionTabs",
  props: {
    id: {}
  },
  setup(__props) {
    const tab = useDirector((s) => s.tab);
    const motion = useMotionTab();
    return (_ctx, _cache) => {
      return !unref(motion) ? renderSlot(_ctx.$slots, "default", { key: 0 }) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
        createVNode(unref(_sfc_main$12), {
          value: unref(tab) === "motion" ? "motion" : "attrs",
          tabs: [{ id: "attrs", label: unref(t)("d3.tabAttrs") }, { id: "motion", label: unref(t)("d3t.tabMotion") }],
          onChange: _cache[0] || (_cache[0] = (v) => unref(openTab)(__props.id, v))
        }, null, 8, ["value", "tabs"]),
        unref(tab) === "motion" ? (openBlock(), createBlock(_sfc_main$N, {
          key: 0,
          "target-id": __props.id
        }, null, 8, ["target-id"])) : renderSlot(_ctx.$slots, "default", { key: 1 })
      ], 64));
    };
  }
});
const _hoisted_1$o = { class: "d3-props" };
const _sfc_main$u = /* @__PURE__ */ defineComponent({
  __name: "PropPanel",
  props: {
    prop: {}
  },
  setup(__props) {
    const props = __props;
    const entityRef = computed(() => ({ kind: "prop", id: props.prop.id }));
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$o, [
        createVNode(unref(_sfc_main$16), {
          label: unref(t)("d3.name")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$11), {
              value: __props.prop.label,
              onChange: _cache[0] || (_cache[0] = (label) => unref(patchEntity)(entityRef.value, { label }))
            }, null, 8, ["value"])
          ]),
          _: 1
        }, 8, ["label"]),
        createVNode(_sfc_main$B, {
          entity: __props.prop,
          kind: "prop"
        }, null, 8, ["entity"]),
        !__props.prop.modelUrl ? (openBlock(), createBlock(_sfc_main$E, {
          key: 0,
          kind: "prop",
          value: __props.prop.color ?? "#d7e7ff"
        }, null, 8, ["value"])) : createCommentVNode("", true),
        unref(isLight)(__props.prop.assetId) ? (openBlock(), createBlock(unref(_sfc_main$16), {
          key: 1,
          label: unref(t)("d3.lightIntensity")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$13), {
              value: __props.prop.intensity ?? 5,
              min: 0,
              max: 20,
              step: 0.5,
              digits: 1,
              wide: "",
              onChange: _cache[1] || (_cache[1] = (intensity, transient) => unref(patchSelected)("prop", () => ({ intensity }), transient))
            }, null, 8, ["value"])
          ]),
          _: 1
        }, 8, ["label"])) : createCommentVNode("", true),
        __props.prop.assetId === "light_spot" ? (openBlock(), createBlock(unref(_sfc_main$16), {
          key: 2,
          label: unref(t)("d3.spotAngle")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$13), {
              value: __props.prop.spotAngle ?? 35,
              min: 5,
              max: 80,
              suffix: "°",
              wide: "",
              onChange: _cache[2] || (_cache[2] = (spotAngle, transient) => unref(patchSelected)("prop", () => ({ spotAngle }), transient))
            }, null, 8, ["value"])
          ]),
          _: 1
        }, 8, ["label"])) : createCommentVNode("", true),
        __props.prop.assetId === "image_board" ? (openBlock(), createBlock(unref(_sfc_main$16), {
          key: 3,
          label: unref(t)("d3.imageUrl")
        }, {
          default: withCtx(() => [
            createVNode(unref(_sfc_main$11), {
              value: __props.prop.imageUrl ?? "",
              onChange: _cache[3] || (_cache[3] = (imageUrl) => unref(patchEntity)(entityRef.value, { imageUrl }))
            }, null, 8, ["value"])
          ]),
          _: 1
        }, 8, ["label"])) : createCommentVNode("", true)
      ]);
    };
  }
});
const LINEAR = curveOf("linear");
const clamp01 = (n) => Math.min(1, Math.max(0, n));
function parseCurve(s) {
  const n = s.split(",").map((v) => Number.parseFloat(v.trim()));
  if (n.length !== 4 || n.some((v) => !Number.isFinite(v))) return null;
  return { preset: "custom", x1: clamp01(n[0]), y1: n[1], x2: clamp01(n[2]), y2: n[3] };
}
function segmentCurve(ref2, prop, span) {
  var _a, _b, _c;
  const own = (_b = (_a = ref2.track.speedCurveSegments) == null ? void 0 : _a.find((s) => s.propertyKey === prop && sameTime(s.start, span[0]) && sameTime(s.end, span[1]))) == null ? void 0 : _b.curve;
  return own ?? (((_c = ref2.track.speedCurveSegments) == null ? void 0 : _c.length) ? void 0 : ref2.track.speedCurve);
}
function liveSegment(refs, seg, selectedId) {
  const ref2 = refs.find((r) => r.track.id === seg.trackId);
  if (!ref2 || ref2.track.targetId !== selectedId) return null;
  const times = keyTimes(ref2, seg.prop);
  return times.some((k, i) => i > 0 && sameTime(times[i - 1], seg.span[0]) && sameTime(k, seg.span[1])) ? ref2 : null;
}
const _hoisted_1$n = {
  width: "12",
  height: "12",
  viewBox: "0 0 12 12",
  fill: "none",
  "aria-hidden": "true"
};
const _hoisted_2$i = ["d"];
const _sfc_main$t = /* @__PURE__ */ defineComponent({
  __name: "CurveGlyph",
  props: {
    curve: { default: () => LINEAR }
  },
  setup(__props) {
    const at = (v) => 2.6 + v * 6.8;
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("svg", _hoisted_1$n, [
        _cache[0] || (_cache[0] = createBaseVNode("rect", {
          x: "1.5",
          y: "1.5",
          width: "9",
          height: "9",
          rx: "1.5",
          stroke: "currentColor",
          "stroke-width": "0.9"
        }, null, -1)),
        createBaseVNode("path", {
          d: `M2.6 9.4C${at(unref(clamp01)(__props.curve.x1))} ${12 - at(__props.curve.y1)} ${at(unref(clamp01)(__props.curve.x2))} ${12 - at(__props.curve.y2)} 9.4 2.6`,
          stroke: "currentColor",
          "stroke-width": "0.95",
          "stroke-linecap": "round"
        }, null, 8, _hoisted_2$i)
      ]);
    };
  }
});
const _hoisted_1$m = ["aria-label"];
const _hoisted_2$h = ["x2", "y1", "y2"];
const _hoisted_3$e = ["x2", "y1", "y2"];
const _hoisted_4$b = ["x1", "y1", "x2", "y2"];
const _hoisted_5$a = ["x1", "y1", "x2", "y2", "onPointerdown"];
const _hoisted_6$9 = ["d"];
const _hoisted_7$6 = ["onPointerdown"];
const _hoisted_8$6 = ["cx", "cy"];
const _hoisted_9$6 = ["x", "y"];
const _hoisted_10$6 = { class: "d3t-curve-values" };
const _hoisted_11$4 = ["value", "aria-label", "title"];
const SIZE = 249;
const PAD = 20;
const _sfc_main$s = /* @__PURE__ */ defineComponent({
  __name: "CurveEditor",
  props: {
    curve: { default: () => LINEAR },
    onChange: {}
  },
  setup(__props) {
    const props = __props;
    const BOX = SIZE - PAD * 2;
    const PRESETS = Object.keys(SPEED_PRESETS);
    const px = (v) => PAD + v * BOX;
    const py = (v) => PAD + (1 - v) * BOX;
    const r2 = (n) => Math.round(n * 100) / 100;
    const text = (c) => [c.x1, c.y1, c.x2, c.y2].map(r2).join(", ");
    const svg = ref(null);
    const draft = ref(null);
    let cancelled = false;
    const options = computed(() => ["custom", ...PRESETS].map((p) => ({ value: p, label: t(`d3t.curve.${p}`) })));
    const path = computed(() => Array.from({ length: 61 }, (_, i) => `${i ? "L" : "M"}${px(i / 60)},${py(ease(props.curve, i / 60))}`).join(""));
    const handles = computed(() => [[0, props.curve.x1, props.curve.y1], [1, props.curve.x2, props.curve.y2]]);
    function preset(p) {
      if (p !== "custom") props.onChange(curveOf(p));
    }
    function drag(handle, e) {
      const el = e.currentTarget;
      el.setPointerCapture(e.pointerId);
      let latest = props.curve;
      let moved = false;
      const move = (ev) => {
        const r = svg.value.getBoundingClientRect();
        const x = r2(clamp01((ev.clientX - r.left - PAD) / BOX));
        const y = r2(1 - (ev.clientY - r.top - PAD) / BOX);
        moved = true;
        latest = { ...latest, preset: "custom", ...handle === 1 ? { x1: x, y1: y } : { x2: x, y2: y } };
        props.onChange(latest, true);
      };
      const up = () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        if (moved) props.onChange(latest);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
    }
    function submit() {
      const next = draft.value === null || cancelled ? null : parseCurve(draft.value);
      if (next) props.onChange(next);
      draft.value = null;
    }
    function key(e) {
      if (e.key === "Enter") e.currentTarget.blur();
      if (e.key === "Escape") {
        cancelled = true;
        useTimeline.getState().set({ curve: null });
      }
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", {
        class: "d3t-curve",
        onPointerdown: _cache[1] || (_cache[1] = withModifiers(() => {
        }, ["stop"]))
      }, [
        createVNode(unref(_sfc_main$14), {
          value: __props.curve.preset,
          options: options.value,
          onChange: preset
        }, null, 8, ["value", "options"]),
        (openBlock(), createElementBlock("svg", {
          ref_key: "svg",
          ref: svg,
          class: "d3t-curve-graph",
          width: SIZE,
          height: SIZE,
          "aria-label": unref(t)("d3t.curveGraph")
        }, [
          createBaseVNode("line", {
            x1: PAD,
            x2: SIZE - PAD,
            y1: py(1),
            y2: py(1),
            class: "d3t-curve-rule"
          }, null, 8, _hoisted_2$h),
          createBaseVNode("line", {
            x1: PAD,
            x2: SIZE - PAD,
            y1: py(0),
            y2: py(0),
            class: "d3t-curve-rule"
          }, null, 8, _hoisted_3$e),
          (openBlock(true), createElementBlock(Fragment, null, renderList(handles.value, ([end, x, y], i) => {
            return openBlock(), createElementBlock("g", {
              key: `arm-${end}`
            }, [
              createBaseVNode("line", {
                x1: px(end),
                y1: py(end),
                x2: px(x),
                y2: py(y),
                class: "d3t-curve-arm"
              }, null, 8, _hoisted_4$b),
              createBaseVNode("line", {
                x1: px(end),
                y1: py(end),
                x2: px(x),
                y2: py(y),
                class: "d3t-curve-hit",
                onPointerdown: ($event) => drag(i ? 2 : 1, $event)
              }, null, 40, _hoisted_5$a)
            ]);
          }), 128)),
          createBaseVNode("path", {
            d: path.value,
            class: "d3t-curve-line"
          }, null, 8, _hoisted_6$9),
          (openBlock(true), createElementBlock(Fragment, null, renderList(handles.value, ([end, x, y], i) => {
            return openBlock(), createElementBlock("g", {
              key: `handle-${end}`,
              class: "d3t-curve-handle",
              onPointerdown: ($event) => drag(i ? 2 : 1, $event)
            }, [
              createBaseVNode("circle", {
                cx: px(x),
                cy: py(y),
                r: "8"
              }, null, 8, _hoisted_8$6),
              createBaseVNode("rect", {
                x: px(x) - 3,
                y: py(y) - 3,
                width: "6",
                height: "6"
              }, null, 8, _hoisted_9$6)
            ], 40, _hoisted_7$6);
          }), 128))
        ], 8, _hoisted_1$m)),
        createBaseVNode("label", _hoisted_10$6, [
          createVNode(_sfc_main$t, { curve: __props.curve }, null, 8, ["curve"]),
          createBaseVNode("input", {
            value: draft.value ?? text(__props.curve),
            "aria-label": unref(t)("d3t.curveValues"),
            title: unref(t)("d3t.curveValues"),
            onInput: _cache[0] || (_cache[0] = ($event) => draft.value = $event.target.value),
            onBlur: submit,
            onKeydown: key
          }, null, 40, _hoisted_11$4)
        ])
      ], 32);
    };
  }
});
const _hoisted_1$l = {
  key: 0,
  class: "d3-right"
};
const _hoisted_2$g = { class: "d3-right-head" };
const _hoisted_3$d = { class: "d3-right-body" };
const _sfc_main$r = /* @__PURE__ */ defineComponent({
  __name: "SegmentCurvePanel",
  setup(__props) {
    const seg = useTimeline((s) => s.curve);
    const c = useDirector((s) => s.composition);
    const selectedId = useDirector((s) => s.selected[0]);
    const track = computed(() => seg.value && c.value ? liveSegment(tracksOf(c.value.animation), seg.value, selectedId.value) : null);
    watch([seg, track], () => {
      if (seg.value && !track.value) useTimeline.getState().set({ curve: null });
    }, { immediate: true });
    function change(curve, transient) {
      const at = seg.value;
      const { composition, commit: commit2 } = useDirector.getState();
      const now = composition && at && liveSegment(tracksOf(composition.animation), at, selectedId.value);
      if (now) commit2(setSpeedCurve(composition, now, at.prop, at.span, curve), transient);
    }
    return (_ctx, _cache) => {
      return unref(seg) && track.value ? (openBlock(), createElementBlock("aside", _hoisted_1$l, [
        createBaseVNode("header", _hoisted_2$g, toDisplayString(unref(t)("d3t.curveTitle")), 1),
        createBaseVNode("div", _hoisted_3$d, [
          createVNode(_sfc_main$s, {
            curve: unref(segmentCurve)(track.value, unref(seg).prop, unref(seg).span),
            onChange: change
          }, null, 8, ["curve"])
        ])
      ])) : createCommentVNode("", true);
    };
  }
});
const _hoisted_1$k = {
  key: 1,
  class: "d3-right"
};
const _hoisted_2$f = { class: "d3-right-head" };
const _hoisted_3$c = { class: "d3-right-body" };
const _hoisted_4$a = {
  key: 3,
  class: "d3-props"
};
const _hoisted_5$9 = { class: "d3-props" };
const _sfc_main$q = /* @__PURE__ */ defineComponent({
  __name: "Properties",
  setup(__props) {
    const TITLES = { character: "d3.titleCharacter", prop: "d3.titleProp", camera: "d3.titleCamera", emptyObject: "d3.titleEmpty", group: "d3.titleGroup" };
    const composition = useDirector((s) => s.composition);
    const selected = useDirector((s) => s.selected);
    const curve = useTimeline((s) => s.open && !!s.curve);
    const refs = computed(() => composition.value ? selected.value.map((id) => findEntity(composition.value, id)).filter((r) => !!r) : []);
    const first = computed(() => refs.value[refs.value.length - 1]);
    const entity = computed(() => first.value && composition.value ? entityOf(composition.value, first.value) : void 0);
    const people = computed(() => refs.value.filter((r) => r.kind === "character").length);
    const title = computed(() => !first.value || !entity.value ? t("d3.titleScene") : first.value.kind === "character" && people.value > 1 ? t("d3.titleCharacters", people.value) : t(first.value.kind === "prop" && isLight(entity.value.assetId) ? "d3.titleLight" : TITLES[first.value.kind]));
    const label = computed(() => {
      var _a;
      return ((_a = entity.value) == null ? void 0 : _a.label) ?? "";
    });
    const rename = (label2) => patchEntity(first.value, { label: label2 });
    return (_ctx, _cache) => {
      return unref(composition) && unref(curve) ? (openBlock(), createBlock(_sfc_main$r, { key: 0 })) : unref(composition) ? (openBlock(), createElementBlock("aside", _hoisted_1$k, [
        createBaseVNode("header", _hoisted_2$f, toDisplayString(title.value), 1),
        createBaseVNode("div", _hoisted_3$c, [
          !first.value || !entity.value ? (openBlock(), createBlock(_sfc_main$w, { key: 0 })) : first.value.kind === "character" ? (openBlock(), createBlock(_sfc_main$A, {
            key: 1,
            character: entity.value,
            multi: people.value
          }, null, 8, ["character", "multi"])) : first.value.kind === "prop" ? (openBlock(), createBlock(_sfc_main$v, {
            key: 2,
            id: first.value.id
          }, {
            default: withCtx(() => [
              createVNode(_sfc_main$u, {
                prop: entity.value
              }, null, 8, ["prop"])
            ]),
            _: 1
          }, 8, ["id"])) : first.value.kind === "emptyObject" ? (openBlock(), createElementBlock("div", _hoisted_4$a, [
            createVNode(unref(_sfc_main$16), {
              label: unref(t)("d3.name")
            }, {
              default: withCtx(() => [
                createVNode(unref(_sfc_main$11), {
                  value: label.value,
                  onChange: rename
                }, null, 8, ["value"])
              ]),
              _: 1
            }, 8, ["label"]),
            createVNode(unref(_sfc_main$$), {
              label: unref(t)("d3.position"),
              value: entity.value.position,
              onChange: _cache[0] || (_cache[0] = (position, transient) => unref(patchEntity)(first.value, { position }, transient))
            }, null, 8, ["label", "value"])
          ])) : first.value.kind === "camera" ? (openBlock(), createBlock(_sfc_main$F, {
            key: 4,
            id: first.value.id
          }, null, 8, ["id"])) : (openBlock(), createBlock(_sfc_main$v, {
            key: 5,
            id: first.value.id
          }, {
            default: withCtx(() => [
              createBaseVNode("div", _hoisted_5$9, [
                createVNode(unref(_sfc_main$16), {
                  label: unref(t)("d3.name")
                }, {
                  default: withCtx(() => [
                    createVNode(unref(_sfc_main$11), {
                      value: label.value,
                      onChange: rename
                    }, null, 8, ["value"])
                  ]),
                  _: 1
                }, 8, ["label"])
              ])
            ]),
            _: 1
          }, 8, ["id"]))
        ])
      ])) : createCommentVNode("", true);
    };
  }
});
const focus = (on) => on ? { onVnodeMounted: (v) => v.el.focus() } : {};
function ask({ title, message, confirm, cancel, danger }) {
  const host = document.body.appendChild(document.createElement("div"));
  return new Promise((resolve) => {
    const done = (ok) => {
      render(null, host);
      host.remove();
      resolve(ok);
    };
    render(h("div", {
      class: "cr-ask-mask d3-scope",
      onPointerdown: (e) => {
        if (e.target === e.currentTarget) done(false);
      },
      onKeydown: (e) => {
        e.stopPropagation();
        if (e.key === "Escape") done(false);
      }
    }, [
      h("div", { class: "cr-ask-dialog", role: "alertdialog" }, [
        h("header", [h("b", title), h("button", { title: t("ask.cancel"), onClick: () => done(false) }, [h(IconClose, { size: 16 })])]),
        h("p", message),
        h("footer", [
          h("button", { onClick: () => done(false), ...focus(true) }, cancel ?? t("ask.cancel")),
          h("button", { class: "is-danger", onClick: () => done(true), ...focus(!danger) }, confirm ?? t("ask.ok"))
        ])
      ])
    ]), host);
  });
}
const _sfc_main$p = /* @__PURE__ */ defineComponent({
  __name: "TreeLabel",
  props: {
    text: {},
    onRename: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const draft = ref(null);
    const input = ref(null);
    let closed = false;
    async function edit() {
      var _a;
      closed = false;
      draft.value = props.text;
      await nextTick();
      (_a = input.value) == null ? void 0 : _a.focus();
    }
    function close(keep) {
      if (closed || draft.value === null) return;
      closed = true;
      const label = draft.value.trim();
      if (keep && label && label !== props.text) props.onRename(label);
      draft.value = null;
    }
    function key(e) {
      if (e.key === "Enter") close(true);
      else if (e.key === "Escape") close(false);
    }
    return (_ctx, _cache) => {
      return draft.value === null ? (openBlock(), createElementBlock("span", {
        key: 0,
        class: "d3-tree-label",
        onDblclick: withModifiers(edit, ["stop"])
      }, toDisplayString(__props.text), 33)) : withDirectives((openBlock(), createElementBlock("input", {
        key: 1,
        ref_key: "input",
        ref: input,
        "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => draft.value = $event),
        class: "d3-tree-rename",
        onFocus: _cache[1] || (_cache[1] = ($event) => $event.target.select()),
        onBlur: _cache[2] || (_cache[2] = ($event) => close(true)),
        onClick: _cache[3] || (_cache[3] = withModifiers(() => {
        }, ["stop"])),
        onDblclick: _cache[4] || (_cache[4] = withModifiers(() => {
        }, ["stop"])),
        onKeydown: key
      }, null, 544)), [
        [vModelText, draft.value]
      ]);
    };
  }
});
function setAll(rows, key, value) {
  let next = scene();
  for (const r of rows) next = updateEntity(next, { kind: r.kind, id: r.id }, { [key]: value });
  commit(next);
}
const _hoisted_1$j = ["disabled", "onClick"];
const WIDTH = 144;
const HEIGHT = 184;
const _sfc_main$o = /* @__PURE__ */ defineComponent({
  __name: "TreeMenu",
  props: {
    menu: {},
    onClose: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const { innerWidth: innerWidth2, innerHeight: innerHeight2 } = window;
    const mask = ref(null);
    onMounted(() => {
      var _a;
      return (_a = mask.value) == null ? void 0 : _a.focus();
    });
    const items = computed(() => {
      const { menu } = props;
      const own = menu.rows.filter((r) => r.kind !== "emptyObject");
      const ids = menu.rows.map((r) => r.id);
      const shown2 = own.length > 0 && own.every((r) => r.visible);
      const locked = own.length > 0 && own.every((r) => r.locked);
      const first = menu.ungroupId ? { icon: IconUngroup, size: 14, label: t("d3.ungroup"), run: () => ungroupSelection([menu.ungroupId]) } : { icon: IconUngroup, size: 14, label: t("d3.group"), run: () => groupSelection(menu.rows), disabled: !menu.canGroup };
      const mine = own.length > 0 ? [
        { icon: shown2 ? IconEye : IconEyeOff, size: 14, label: t("d3.toggleVisible"), run: () => setAll(own, "visible", !shown2) },
        { icon: locked ? IconLock : IconUnlock, label: t("d3.toggleLock"), run: () => setAll(own, "locked", !locked) },
        { icon: IconCopy, size: 14, label: t("d3.duplicate"), run: () => duplicateSelection(own.map((r) => r.id)) }
      ] : [];
      return [first, ...mine, { icon: IconTrash, size: 14, label: t("d3.delete"), run: () => deleteSelection(ids) }];
    });
    function run(item) {
      item.run();
      props.onClose();
    }
    function down(e) {
      if (e.target === e.currentTarget) props.onClose();
    }
    function key(e) {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      props.onClose();
    }
    return (_ctx, _cache) => {
      return openBlock(), createBlock(Teleport, {
        to: unref(portalTarget)()
      }, [
        createBaseVNode("div", {
          ref_key: "mask",
          ref: mask,
          class: "d3-ctx-mask d3-scope",
          tabindex: "-1",
          onPointerdown: down,
          onContextmenu: _cache[0] || (_cache[0] = withModifiers(($event) => __props.onClose(), ["prevent"])),
          onKeydown: key
        }, [
          createBaseVNode("div", {
            class: "cr-popover d3-menu d3-ctx",
            role: "menu",
            style: normalizeStyle({ left: `${Math.min(__props.menu.x, unref(innerWidth2) - WIDTH - 8)}px`, top: `${Math.min(__props.menu.y, unref(innerHeight2) - HEIGHT - 8)}px` })
          }, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(items.value, (item, i) => {
              return openBlock(), createElementBlock("button", {
                key: i,
                class: "cr-menu-item",
                disabled: item.disabled,
                onClick: ($event) => run(item)
              }, [
                (openBlock(), createBlock(resolveDynamicComponent(item.icon), {
                  size: item.size
                }, null, 8, ["size"])),
                createBaseVNode("span", null, toDisplayString(item.label), 1)
              ], 8, _hoisted_1$j);
            }), 128))
          ], 4)
        ], 544)
      ], 8, ["to"]);
    };
  }
});
const _hoisted_1$i = ["title"];
const _hoisted_2$e = ["title"];
const _sfc_main$n = /* @__PURE__ */ defineComponent({
  __name: "TreeSwitches",
  props: {
    list: {},
    pinned: { type: Boolean }
  },
  setup(__props) {
    const props = __props;
    const visible = computed(() => props.list.every((r) => r.visible));
    const locked = computed(() => props.list.length > 0 && props.list.every((r) => r.locked));
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock(Fragment, null, [
        createBaseVNode("button", {
          class: normalizeClass({ "is-pinned": !visible.value }),
          title: unref(t)(visible.value ? "d3.hide" : "d3.show"),
          onClick: _cache[0] || (_cache[0] = withModifiers(($event) => unref(setAll)(__props.list, "visible", !visible.value), ["stop"]))
        }, [
          visible.value ? (openBlock(), createBlock(unref(IconEye), {
            key: 0,
            size: 14
          })) : (openBlock(), createBlock(unref(IconEyeOff), {
            key: 1,
            size: 14
          }))
        ], 10, _hoisted_1$i),
        createBaseVNode("button", {
          class: normalizeClass({ "is-pinned": locked.value && __props.pinned }),
          title: unref(t)(locked.value ? "d3.unlock" : "d3.lock"),
          onClick: _cache[1] || (_cache[1] = withModifiers(($event) => unref(setAll)(__props.list, "locked", !locked.value), ["stop"]))
        }, [
          locked.value ? (openBlock(), createBlock(unref(IconLock), { key: 0 })) : (openBlock(), createBlock(unref(IconUnlock), { key: 1 }))
        ], 10, _hoisted_2$e)
      ], 64);
    };
  }
});
const _hoisted_1$h = { class: "d3-tree-icon" };
const _sfc_main$m = /* @__PURE__ */ defineComponent({
  __name: "TreeRow",
  props: {
    row: {},
    selected: { type: Boolean },
    depth: { default: 0 },
    onPick: {},
    onMenu: {}
  },
  setup(__props) {
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", {
        class: normalizeClass(["d3-tree-row", { "is-on": __props.selected, "is-hidden": !__props.row.visible }]),
        style: normalizeStyle({ paddingLeft: `${12 + __props.depth * 16}px` }),
        onClick: _cache[1] || (_cache[1] = ($event) => __props.onPick($event, __props.row.id)),
        onContextmenu: _cache[2] || (_cache[2] = ($event) => __props.onMenu($event, __props.row))
      }, [
        createBaseVNode("span", _hoisted_1$h, [
          (openBlock(), createBlock(resolveDynamicComponent(__props.row.icon)))
        ]),
        createVNode(_sfc_main$p, {
          text: __props.row.label,
          onRename: _cache[0] || (_cache[0] = (label) => unref(patchEntity)({ kind: __props.row.kind, id: __props.row.id }, { label }))
        }, null, 8, ["text"]),
        __props.row.kind !== "emptyObject" ? (openBlock(), createBlock(_sfc_main$n, {
          key: 0,
          list: [__props.row],
          pinned: ""
        }, null, 8, ["list"])) : createCommentVNode("", true)
      ], 38);
    };
  }
});
const _hoisted_1$g = {
  key: 0,
  class: "d3-tree"
};
const _hoisted_2$d = { class: "d3-search" };
const _hoisted_3$b = ["placeholder"];
const _hoisted_4$9 = {
  key: 0,
  class: "d3-tree-pano"
};
const _hoisted_5$8 = ["src"];
const _hoisted_6$8 = { class: "d3-tree-list" };
const _hoisted_7$5 = ["onClick", "onContextmenu"];
const _hoisted_8$5 = ["onClick"];
const _hoisted_9$5 = { class: "d3-tree-icon" };
const _hoisted_10$5 = {
  key: 0,
  class: "d3-empty-hint"
};
const _hoisted_11$3 = {
  key: 1,
  class: "d3-empty-hint"
};
const _sfc_main$l = /* @__PURE__ */ defineComponent({
  __name: "SceneTree",
  setup(__props) {
    const IconCubeSmall = () => h(IconCube, { size: 14 });
    const SHAPES = { mesh_sphere: IconSphere, mesh_cylinder: IconCylinder, mesh_torus: IconTorus, mesh_cone: IconCone };
    const iconFor = (kind, asset = "") => kind === "character" ? IconPersonSmall : kind === "camera" ? IconCameraSmall : kind === "emptyObject" ? IconEmpty : asset.startsWith("light_") ? IconLight : SHAPES[asset] ?? IconCubeSmall;
    const state = useDirector();
    const c = computed(() => state.value.composition);
    const nodeId = computed(() => state.value.nodeId);
    const query = ref("");
    const closed = ref(/* @__PURE__ */ new Set());
    const menu = ref(null);
    const q2 = computed(() => query.value.trim().toLowerCase());
    const rows = computed(() => {
      const s = c.value;
      if (!s) return [];
      return [
        ...s.props.map((e) => ({ id: e.id, kind: "prop", label: e.label, icon: iconFor("prop", e.assetId), visible: e.visible, locked: e.locked })),
        ...s.cameras.map((e) => ({ id: e.id, kind: "camera", label: e.label, icon: iconFor("camera"), visible: e.visible, locked: e.locked })),
        ...s.emptyObjects.map((e) => ({ id: e.id, kind: "emptyObject", label: e.label, icon: iconFor("emptyObject"), visible: e.visible !== false, locked: !!e.locked })),
        ...s.characters.map((e) => ({ id: e.id, kind: "character", label: e.label, icon: iconFor("character"), visible: e.visible, locked: e.locked }))
      ];
    });
    const byId = computed(() => new Map(rows.value.map((r) => [r.id, r])));
    const match = (r) => !q2.value || r.label.toLowerCase().includes(q2.value);
    const groups = computed(() => {
      var _a;
      return (((_a = c.value) == null ? void 0 : _a.characterGroups) ?? []).flatMap((group) => {
        const members = group.members.map((m) => byId.value.get(m.id)).filter((r) => !!r);
        const shown2 = members.filter(match);
        if (q2.value && !shown2.length && !group.label.toLowerCase().includes(q2.value)) return [];
        return [{ group, members, shown: shown2, open: !!q2.value || !closed.value.has(group.id) }];
      });
    });
    const loose = computed(() => {
      var _a;
      const grouped = new Set((((_a = c.value) == null ? void 0 : _a.characterGroups) ?? []).flatMap((g) => g.members.map((m) => m.id)));
      return rows.value.filter((r) => !grouped.has(r.id) && match(r));
    });
    const panorama = usePanorama(() => c.value, () => nodeId.value);
    function click(e, id) {
      const { selected, select } = state.value;
      if (e.shiftKey || e.ctrlKey || e.metaKey) select(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
      else select([id]);
    }
    function context(e, r) {
      e.preventDefault();
      const { selected, select } = state.value;
      const s = c.value;
      const chosen = expandGroups(s, selected).map((id) => byId.value.get(id)).filter((x) => !!x);
      const has = chosen.some((x) => x.id === r.id);
      const acted = chosen.length > 1 && has ? chosen : chosen.length && !has ? [...chosen, r] : [r];
      if (acted.length === 1) select([r.id]);
      const holder = s.characterGroups.find((g) => acted.every((x) => g.members.some((m) => m.id === x.id)));
      menu.value = { x: e.clientX, y: e.clientY, rows: acted, canGroup: !holder && acted.length > 1, ungroupId: holder == null ? void 0 : holder.id };
    }
    function groupContext(e, g, members) {
      e.preventDefault();
      state.value.select([g.id]);
      menu.value = { x: e.clientX, y: e.clientY, rows: members, canGroup: false, ungroupId: g.id };
    }
    function fold(id, open) {
      const next = new Set(closed.value);
      if (open) next.add(id);
      else next.delete(id);
      closed.value = next;
    }
    return (_ctx, _cache) => {
      return c.value && nodeId.value ? (openBlock(), createElementBlock("div", _hoisted_1$g, [
        createBaseVNode("label", _hoisted_2$d, [
          withDirectives(createBaseVNode("input", {
            "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => query.value = $event),
            placeholder: unref(t)("d3.search")
          }, null, 8, _hoisted_3$b), [
            [vModelText, query.value]
          ]),
          createVNode(unref(IconSearch))
        ]),
        unref(panorama) ? (openBlock(), createElementBlock("div", _hoisted_4$9, [
          createBaseVNode("img", {
            src: unref(mediaSrc)(unref(panorama))
          }, null, 8, _hoisted_5$8),
          createBaseVNode("button", {
            onClick: _cache[1] || (_cache[1] = ($event) => unref(removePanorama)(nodeId.value))
          }, toDisplayString(unref(t)("d3.unlinkPanorama")), 1)
        ])) : createCommentVNode("", true),
        createBaseVNode("div", _hoisted_6$8, [
          (openBlock(true), createElementBlock(Fragment, null, renderList(groups.value, (g) => {
            return openBlock(), createElementBlock("div", {
              key: g.group.id
            }, [
              createBaseVNode("div", {
                class: normalizeClass(["d3-tree-row is-group", { "is-on": unref(state).selected.includes(g.group.id) }]),
                onClick: ($event) => click($event, g.group.id),
                onContextmenu: ($event) => groupContext($event, g.group, g.members)
              }, [
                createBaseVNode("button", {
                  class: normalizeClass(["d3-tree-fold", { "is-open": g.open }]),
                  onClick: withModifiers(($event) => fold(g.group.id, g.open), ["stop"])
                }, [
                  createVNode(unref(IconChevron), { size: 12 })
                ], 10, _hoisted_8$5),
                createBaseVNode("span", _hoisted_9$5, [
                  createVNode(unref(IconGroup))
                ]),
                createVNode(_sfc_main$p, {
                  text: g.group.label,
                  onRename: (label) => unref(patchEntity)({ kind: "group", id: g.group.id }, { label })
                }, null, 8, ["text", "onRename"]),
                createVNode(_sfc_main$n, {
                  list: g.members.filter((r) => r.kind !== "emptyObject"),
                  pinned: false
                }, null, 8, ["list"])
              ], 42, _hoisted_7$5),
              g.open ? (openBlock(true), createElementBlock(Fragment, { key: 0 }, renderList(q2.value ? g.shown : g.members, (r) => {
                return openBlock(), createBlock(_sfc_main$m, {
                  key: r.id,
                  row: r,
                  depth: 1,
                  selected: unref(state).selected.includes(r.id),
                  onPick: click,
                  onMenu: context
                }, null, 8, ["row", "selected"]);
              }), 128)) : createCommentVNode("", true)
            ]);
          }), 128)),
          (openBlock(true), createElementBlock(Fragment, null, renderList(loose.value, (r) => {
            return openBlock(), createBlock(_sfc_main$m, {
              key: r.id,
              row: r,
              selected: unref(state).selected.includes(r.id),
              onPick: click,
              onMenu: context
            }, null, 8, ["row", "selected"]);
          }), 128)),
          rows.value.length <= 1 && !c.value.characterGroups.length ? (openBlock(), createElementBlock("div", _hoisted_10$5, toDisplayString(unref(t)("d3.emptyScene")), 1)) : createCommentVNode("", true),
          q2.value && !groups.value.length && !loose.value.length ? (openBlock(), createElementBlock("div", _hoisted_11$3, toDisplayString(unref(t)("d3.noSearchResults")), 1)) : createCommentVNode("", true)
        ]),
        menu.value ? (openBlock(), createBlock(_sfc_main$o, {
          key: 1,
          menu: menu.value,
          onClose: _cache[2] || (_cache[2] = ($event) => menu.value = null)
        }, null, 8, ["menu"])) : createCommentVNode("", true)
      ])) : createCommentVNode("", true);
    };
  }
});
const TEMPLATES = ["blank", "dialogue2", "dialogue3", "chase", "interview", "lecture", "meeting", "monologue", "outdoorWalk"];
const SPECS = {
  blank: { people: [], cameras: [] },
  dialogue2: { people: [[-0.8, 0], [0.8, 0]], face: [0, 0], cameras: ["front_medium"] },
  dialogue3: { people: [[0, -0.8], [-0.9, 0.5], [0.9, 0.5]], face: [0, 0], cameras: ["front_wide"] },
  chase: { people: [[0, -1.5, 0, "run"], [0, 1.5, 0, "run"]], cameras: ["side_tracking", "low_angle"] },
  interview: { people: [[-0.9, 0, 90, "sit"], [0.9, 0, -90, "sit"]], props: [["round_table", 0, 0]], cameras: ["over_shoulder_l", "over_shoulder_r"] },
  lecture: { people: [[0, -2, 0], [-1.2, 1, 180, "sit"], [0, 1, 180, "sit"], [1.2, 1, 180, "sit"]], cameras: ["front_wide"] },
  meeting: { people: [[0, -1, 0, "sit"], [1, 0, 0, "sit"], [0, 1, 0, "sit"], [-1, 0, 0, "sit"]], face: [0, 0], props: [["square_table", 0, 0]], cameras: ["top_45"] },
  monologue: { people: [[0, 0]], cameras: ["front_closeup"] },
  outdoorWalk: { people: [[0, -0.4, 90, "walk"], [0, 0.4, 90, "walk"]], cameras: ["front_medium"] }
};
function applyTemplate(current, id, cameraLabel) {
  var _a;
  const spec = SPECS[id];
  const base = newComposition(cameraLabel);
  let c = {
    ...base,
    environment: current.environment,
    aspectRatio: current.aspectRatio,
    cameras: [{ ...base.cameras[0], label: ((_a = current.cameras.find((e) => e.id === MAIN_CAMERA_ID)) == null ? void 0 : _a.label) ?? cameraLabel }]
  };
  for (const [asset, x, z] of spec.props ?? []) c = addProp(c, asset, vec$2(x, 0, z))[0];
  for (const [x, z, yaw, pose] of spec.people) {
    const at = vec$2(x, 0, z);
    const turn = spec.face ? facingYaw(at, vec$2(spec.face[0], 0, spec.face[1])) : yaw ?? 0;
    let place = { position: at, rotation: vec$2(0, turn, 0) };
    if (pose === "sit") {
      const [next, chairId] = addProp(c, "chair", at, { rotation: vec$2(0, turn, 0) });
      c = next;
      place = seatPlace(c.props.find((p) => p.id === chairId));
    }
    c = addCharacter(c, "mannequin", place.position, place.rotation.y, pose ? { pose, jointAngles: cloneAngles(POSES[pose]) } : {})[0];
  }
  spec.cameras.forEach((name, i) => {
    const preset = CAMERA_PRESETS.find((p) => p.id === name);
    const pose = { position: { ...preset.position }, lookAt: { ...preset.lookAt }, fov: preset.fov };
    if (i === 0) c = { ...c, cameras: [{ ...c.cameras[0], ...pose }] };
    else c = addCamera(c, pose)[0];
  });
  return c;
}
const hasContent = (c) => c.characters.length > 0 || c.props.length > 0 || c.cameras.length > 1 || c.emptyObjects.length > 0;
const _hoisted_1$f = { class: "d3m-tabs" };
const _hoisted_2$c = {
  key: 1,
  class: "d3m-templates"
};
const _hoisted_3$a = ["onClick"];
const _sfc_main$k = /* @__PURE__ */ defineComponent({
  __name: "ScenePanel",
  setup(__props) {
    const tab = ref("edit");
    async function apply(id) {
      if (hasContent(scene()) && !await ask({ title: t("d3m.template.replaceTitle"), message: t("d3m.template.replaceMessage", t(`d3m.template.${id}`)), confirm: t("d3m.template.replace"), danger: true })) return;
      commit(applyTemplate(scene(), id, t("d3.cameraLabel", 1)));
      useDirector.getState().select([]);
      tab.value = "edit";
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock(Fragment, null, [
        createBaseVNode("div", _hoisted_1$f, [
          createBaseVNode("button", {
            class: normalizeClass({ "is-on": tab.value === "edit" }),
            onClick: _cache[0] || (_cache[0] = ($event) => tab.value = "edit")
          }, toDisplayString(unref(t)("d3m.scene.edit")), 3),
          createBaseVNode("button", {
            class: normalizeClass({ "is-on": tab.value === "template" }),
            onClick: _cache[1] || (_cache[1] = ($event) => tab.value = "template")
          }, toDisplayString(unref(t)("d3m.scene.template")), 3)
        ]),
        tab.value === "edit" ? (openBlock(), createBlock(_sfc_main$l, { key: 0 })) : (openBlock(), createElementBlock("div", _hoisted_2$c, [
          (openBlock(true), createElementBlock(Fragment, null, renderList(unref(TEMPLATES), (id) => {
            return openBlock(), createElementBlock("button", {
              key: id,
              onClick: ($event) => apply(id)
            }, [
              createBaseVNode("b", null, toDisplayString(unref(t)(`d3m.template.${id}`)), 1),
              createBaseVNode("span", null, toDisplayString(unref(t)(`d3m.template.${id}.desc`)), 1)
            ], 8, _hoisted_3$a);
          }), 128))
        ]))
      ], 64);
    };
  }
});
const _sfc_main$j = /* @__PURE__ */ defineComponent({
  __name: "Player",
  setup(__props) {
    const engine = useDirector((s) => s.engine);
    const c = useDirector((s) => s.composition);
    const timeline = useTimeline();
    const duration = computed(() => {
      var _a;
      return ((_a = c.value) == null ? void 0 : _a.animation.duration) ?? 0;
    });
    const busy = computed(() => timeline.value.playing || timeline.value.exporting !== null);
    watch(duration, (d) => {
      if (useTimeline.getState().time > d) timeline.value.set({ time: d });
    }, { immediate: true });
    watch([engine, c, () => timeline.value.time, () => timeline.value.open, () => timeline.value.playing], ([e, scene2, time, open, playing]) => {
      if (e && scene2 && (open || playing)) Playback.of(e).seek(time);
    }, { immediate: true });
    const frames = useRafFn(({ delta }) => {
      const { time: at, loop, set } = useTimeline.getState();
      let next = at + delta / 1e3;
      if (next >= duration.value) {
        if (!loop) return set({ time: duration.value, playing: false });
        next %= duration.value;
      }
      set({ time: next });
    }, { immediate: false });
    watch(() => timeline.value.playing && !!duration.value, (on) => on ? frames.resume() : frames.pause(), { immediate: true });
    watch(() => timeline.value.playing, (playing, _, onCleanup) => {
      if (playing) onCleanup(lookThroughTimeline());
    }, { immediate: true });
    watch([engine, busy], ([e, b]) => e == null ? void 0 : e.gizmo.setEnabled(!b), { immediate: true });
    return (_ctx, _cache) => {
      return createCommentVNode("", true);
    };
  }
});
const _hoisted_1$e = ["aria-label", "title"];
const _hoisted_2$b = { class: "d3t-menu-title" };
const _hoisted_3$9 = { class: "d3m-hint" };
const _hoisted_4$8 = { class: "d3t-chips" };
const _hoisted_5$7 = ["onClick"];
const _hoisted_6$7 = { class: "d3t-chips" };
const _hoisted_7$4 = ["onClick"];
const _hoisted_8$4 = { class: "d3m-hint" };
const _hoisted_9$4 = { class: "d3t-chips" };
const _hoisted_10$4 = ["onClick"];
const _sfc_main$i = /* @__PURE__ */ defineComponent({
  __name: "ExportSettings",
  props: {
    duration: {}
  },
  setup(__props) {
    const props = __props;
    const RATIOS = ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"];
    const FPS2 = [30, 60];
    const anchor = ref(null);
    const open = ref(false);
    const state = useTimeline();
    const length = computed(() => Math.min(state.value.exportDuration ?? props.duration, props.duration));
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock(Fragment, null, [
        createBaseVNode("button", {
          ref_key: "anchor",
          ref: anchor,
          class: "d3t-icon-btn",
          "aria-label": unref(t)("d3m.export.settings"),
          title: unref(t)("d3m.export.settings"),
          onClick: _cache[0] || (_cache[0] = ($event) => open.value = !open.value)
        }, [..._cache[5] || (_cache[5] = [
          createBaseVNode("svg", {
            width: "14",
            height: "14",
            viewBox: "0 0 20 20",
            fill: "none",
            stroke: "currentColor",
            "stroke-width": "1.5"
          }, [
            createBaseVNode("path", { d: "M3 5.5h8M15 5.5h2M3 14.5h2M9 14.5h8" }),
            createBaseVNode("circle", {
              cx: "13",
              cy: "5.5",
              r: "2"
            }),
            createBaseVNode("circle", {
              cx: "7",
              cy: "14.5",
              r: "2"
            })
          ], -1)
        ])], 8, _hoisted_1$e),
        createVNode(_sfc_main$1c, {
          anchor: anchor.value,
          open: open.value,
          placement: "top",
          class: "d3-menu d3m-export",
          onClose: _cache[4] || (_cache[4] = ($event) => open.value = false)
        }, {
          default: withCtx(() => [
            createBaseVNode("div", _hoisted_2$b, toDisplayString(unref(t)("d3m.export.settings")), 1),
            createVNode(unref(_sfc_main$16), {
              label: unref(t)("d3m.export.duration")
            }, {
              default: withCtx(() => [
                createVNode(unref(_sfc_main$13), {
                  value: length.value,
                  min: 0.5,
                  max: __props.duration,
                  step: 0.1,
                  digits: 1,
                  suffix: "s",
                  wide: "",
                  onChange: _cache[1] || (_cache[1] = (v) => unref(state).set({ exportDuration: Math.round(v * 10) / 10 }))
                }, null, 8, ["value", "max"])
              ]),
              _: 1
            }, 8, ["label"]),
            createBaseVNode("div", _hoisted_3$9, toDisplayString(unref(t)("d3m.export.durationHelp")), 1),
            createVNode(unref(_sfc_main$16), {
              label: unref(t)("d3m.export.aspect")
            }, {
              default: withCtx(() => [
                createBaseVNode("div", _hoisted_4$8, [
                  createBaseVNode("button", {
                    class: normalizeClass({ "is-on": unref(state).exportAspect === null }),
                    onClick: _cache[2] || (_cache[2] = ($event) => unref(state).set({ exportAspect: null }))
                  }, toDisplayString(unref(t)("d3m.export.sceneAspect")), 3),
                  (openBlock(), createElementBlock(Fragment, null, renderList(RATIOS, (r) => {
                    return createBaseVNode("button", {
                      key: r,
                      class: normalizeClass({ "is-on": unref(state).exportAspect === unref(ASPECT_RATIOS)[r] }),
                      onClick: ($event) => unref(state).set({ exportAspect: unref(ASPECT_RATIOS)[r] })
                    }, toDisplayString(r), 11, _hoisted_5$7);
                  }), 64))
                ])
              ]),
              _: 1
            }, 8, ["label"]),
            createVNode(unref(_sfc_main$16), {
              label: unref(t)("d3m.export.size")
            }, {
              default: withCtx(() => [
                createBaseVNode("div", _hoisted_6$7, [
                  createBaseVNode("button", {
                    class: normalizeClass({ "is-on": unref(state).exportSide === null }),
                    onClick: _cache[3] || (_cache[3] = ($event) => unref(state).set({ exportSide: null }))
                  }, toDisplayString(unref(t)("d3m.export.defaultSize")), 3),
                  (openBlock(true), createElementBlock(Fragment, null, renderList(unref(EXPORT_SIDES), (s) => {
                    return openBlock(), createElementBlock("button", {
                      key: s,
                      class: normalizeClass({ "is-on": unref(state).exportSide === s }),
                      onClick: ($event) => unref(state).set({ exportSide: s })
                    }, toDisplayString(s) + "p", 11, _hoisted_7$4);
                  }), 128))
                ])
              ]),
              _: 1
            }, 8, ["label"]),
            createBaseVNode("div", _hoisted_8$4, toDisplayString(unref(t)("d3m.export.sizeHelp")), 1),
            createVNode(unref(_sfc_main$16), {
              label: unref(t)("d3m.export.fps")
            }, {
              default: withCtx(() => [
                createBaseVNode("div", _hoisted_9$4, [
                  (openBlock(), createElementBlock(Fragment, null, renderList(FPS2, (f) => {
                    return createBaseVNode("button", {
                      key: f,
                      class: normalizeClass({ "is-on": unref(state).fps === f }),
                      onClick: ($event) => unref(state).set({ fps: f })
                    }, toDisplayString(unref(t)("d3t.fps", f)), 11, _hoisted_10$4);
                  }), 64))
                ])
              ]),
              _: 1
            }, 8, ["label"])
          ]),
          _: 1
        }, 8, ["anchor", "open"])
      ], 64);
    };
  }
});
const KEY = "comfytv.director3dTimelineGuide";
let ended = false;
function guideSeen() {
  if (ended) return true;
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true;
  }
}
function endGuide() {
  ended = true;
  try {
    localStorage.setItem(KEY, "1");
  } catch {
  }
  useTimeline.getState().set({ guide: null });
}
const trackable = (c, id) => !!id && ["character", "prop", "group"].includes(trackKind(c, id) ?? "");
function guideTarget(c, selected) {
  var _a, _b;
  return trackable(c, selected[0]) ? selected[0] : ((_a = c.characters[0]) == null ? void 0 : _a.id) ?? ((_b = c.props[0]) == null ? void 0 : _b.id) ?? null;
}
const ownsTrack = (c, selected) => trackable(c, selected[0]) && !!trackFor(c.animation, selected[0]);
function followGuide(step, f) {
  if (step === 0) return f.owned ? 1 : void 0;
  if (step === 1) return f.menu ? 2 : void 0;
  if (step === 2) return f.menu ? void 0 : f.bound ? 3 : null;
  if (step === 3) return f.playing ? 4 : void 0;
  return void 0;
}
const PATH_COLOR = "#5ddcff";
const MARK_COLOR = "#ffffff";
const KNOB_COLOR = "#b8c2cc";
const v3 = (p) => new Vector3(p.x, p.y, p.z);
const shift = (p, o) => o ? { x: p.x + o.x, y: p.y + o.y, z: p.z + o.z } : p;
function helper(o) {
  o.layers.set(HELPER_LAYER);
  o.traverse((x) => x.layers.set(HELPER_LAYER));
  o.renderOrder = 10;
  return o;
}
function clearMeshes(group) {
  disposeObject(group);
  group.clear();
}
function lineOf(points, color = PATH_COLOR, opacity = 1) {
  const material = new LineBasicMaterial({ color, depthTest: false, transparent: true, opacity });
  return helper(new Line(new BufferGeometry().setFromPoints(points.map(v3)), material));
}
function dot(p, r, color) {
  const m = helper(new Mesh(new SphereGeometry(r, 12, 8), new MeshBasicMaterial({ color, depthTest: false, transparent: true })));
  m.position.copy(v3(p));
  return m;
}
function drawPath(group, kind, path, picked) {
  const base = path.offset;
  const line = lineOf(polyline(path).map((p) => shift(p, base)), LINE_COLOR[kind], (picked == null ? void 0 : picked.kind) !== "key" && (picked == null ? void 0 : picked.pathId) === path.id ? 1 : 0.8);
  line.userData.pathId = path.id;
  group.add(line);
  if (!editing(picked, path.id)) return;
  const at = (picked == null ? void 0 : picked.kind) === "point" ? picked.index : -1;
  bezierPointsOf(path).forEach((b, index) => {
    const anchor = dot(shift(b.anchor, base), index === at ? 0.115 : 0.09, index === at ? MARK_COLOR : ANCHOR_COLOR[kind]);
    anchor.userData.handle = { path, index, role: "anchor", offset: base };
    group.add(anchor);
    if (index !== at) return;
    for (const role of ["in", "out"]) {
      const h2 = b[role];
      if (!h2) continue;
      group.add(lineOf([shift(b.anchor, base), shift(h2, base)], MARK_COLOR, 0.36));
      const knob = dot(shift(h2, base), 0.065, KNOB_COLOR);
      knob.userData.handle = { path, index, role, offset: base };
      group.add(knob);
    }
  });
}
function drawTrail(group, ref2, trail, picked) {
  for (const line of [trail.line, ...trail.aims]) group.add(lineOf(line, LINE_COLOR[ref2.kind], 0.8));
  for (const k of trail.keys) {
    const on = (picked == null ? void 0 : picked.kind) === "key" && picked.trackId === ref2.track.id && sameTime(picked.time, k.time);
    const d = dot(k.position, on ? 0.105 : 0.075, on ? MARK_COLOR : KEY_COLOR[ref2.kind]);
    d.userData.trailKey = { trackId: ref2.track.id, targetId: ref2.track.targetId, ...k };
    group.add(d);
  }
}
function drawTracks(group, c, refs, picked) {
  clearMeshes(group);
  return refs.filter((ref2) => {
    const path = trackPath(ref2.track, c.animation.motionPaths);
    if (path == null ? void 0 : path.enabled) drawPath(group, ref2.kind, path, picked);
    const trail = keyTrail(c, ref2);
    if (trail) drawTrail(group, ref2, trail, picked);
    return !!(path == null ? void 0 : path.enabled) || !!trail;
  });
}
const _hoisted_1$d = { class: "d3t-draw-hint" };
const _sfc_main$h = /* @__PURE__ */ defineComponent({
  __name: "PathSketch",
  props: {
    engine: {},
    drawing: {},
    composition: {},
    commit: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const FINISH = ["Enter", "Escape"];
    const UNDO = ["Backspace", "Delete"];
    let sketch = null;
    function start(engine, drawing) {
      const canvas = engine.canvas;
      const preview = new Group();
      engine.root.add(preview);
      engine.gizmo.controls.enabled = false;
      const pencil = drawing.tool === "pencil";
      const from = drawStart(props.composition, drawing.targetId, useTimeline.getState().time);
      const lead = (points) => from ? leadOut(points, from.forward) : points;
      const anchors = from && !pencil ? [{ anchor: from.position }] : [];
      const stroke = from && pencil ? [from.position] : [];
      let release = () => {
      };
      const redraw = () => {
        clearMeshes(preview);
        const pts = pencil ? stroke : polyline(makePath(lead(autoHandles(anchors)), 0, 1, "", "preview"));
        if (pts.length > 1) preview.add(lineOf(pts));
        for (const p of pencil ? stroke.slice(0, 1) : anchors.map((a) => a.anchor)) preview.add(dot(p, 0.07, "#ffffff"));
        engine.invalidate();
      };
      redraw();
      const finish = () => {
        release();
        const points = lead(pencil ? smoothStroke(stroke) : autoHandles(dropRepeats(anchors)));
        useTimeline.getState().set({ drawing: null });
        if (points.length < 2) return;
        props.commit(attachPath(props.composition, drawing.targetId, null, points, t("d3t.mainCamera"), t("d3t.pathNumbered", t("d3t.drawnPath"), 1)));
        pickPathOf(drawing.targetId);
      };
      const down = (e) => {
        if (e.button !== 0) return;
        const g = engine.pointer.groundPoint(e.clientX, e.clientY);
        if (!g) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        engine.controls.enabled = false;
        canvas.setPointerCapture(e.pointerId);
        if (pencil) stroke.push(g);
        else anchors.push({ anchor: g });
        redraw();
        const move = (ev) => {
          const p = engine.pointer.groundPoint(ev.clientX, ev.clientY);
          if (!p) return;
          if (pencil) {
            const last2 = stroke[stroke.length - 1];
            if (stroke.length < MAX_PENCIL_POINTS && (!last2 || Math.hypot(p.x - last2.x, p.z - last2.z) >= 0.08)) stroke.push(p);
          } else {
            const a = anchors[anchors.length - 1];
            anchors[anchors.length - 1] = { ...a, out: p, in: { x: 2 * a.anchor.x - p.x, y: p.y, z: 2 * a.anchor.z - p.z }, handleMode: "symmetric" };
          }
          redraw();
        };
        const up = () => {
          release();
          if (pencil) finish();
        };
        release = () => {
          canvas.removeEventListener("pointermove", move);
          canvas.removeEventListener("pointerup", up);
          engine.controls.enabled = true;
          release = () => {
          };
        };
        canvas.addEventListener("pointermove", move);
        canvas.addEventListener("pointerup", up);
      };
      const dbl = (e) => {
        e.stopImmediatePropagation();
        finish();
      };
      const key = (e) => {
        var _a, _b;
        if ((_b = (_a = e.target).closest) == null ? void 0 : _b.call(_a, 'input, textarea, select, [contenteditable="true"]')) return;
        if (FINISH.includes(e.key)) finish();
        else if (UNDO.includes(e.key)) {
          if (pencil) stroke.pop();
          else anchors.pop();
          redraw();
        } else return;
        e.preventDefault();
        e.stopPropagation();
      };
      const stop = () => {
        release();
        engine.root.remove(preview);
        clearMeshes(preview);
        engine.invalidate();
        engine.controls.enabled = true;
        engine.gizmo.controls.enabled = true;
      };
      return { down, dbl, key, stop };
    }
    watch(() => [props.engine, props.drawing], ([engine, drawing], _, onCleanup) => {
      const made = start(engine, drawing);
      sketch = made;
      onCleanup(() => {
        made.stop();
        if (sketch === made) sketch = null;
      });
    }, { immediate: true });
    useEventListener(() => props.engine.canvas, "pointerdown", (e) => sketch == null ? void 0 : sketch.down(e), true);
    useEventListener(() => props.engine.canvas, "dblclick", (e) => sketch == null ? void 0 : sketch.dbl(e), true);
    useEventListener(document, "keydown", (e) => sketch == null ? void 0 : sketch.key(e), true);
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$d, toDisplayString(unref(t)(__props.drawing.tool === "pen" ? "d3t.penHint" : "d3t.pencilHint")), 1);
    };
  }
});
const _sfc_main$g = /* @__PURE__ */ defineComponent({
  __name: "PathDrawer",
  props: {
    engine: {},
    composition: {},
    commit: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const drawing = useTimeline((s) => s.drawing);
    const picked = useTimeline((s) => s.picked);
    const hidden = useTimeline((s) => s.playing || s.exporting !== null);
    const time = useTimeline((s) => s.time);
    const selected = useDirector((s) => s.selected);
    const layer = new Group();
    const paths = new Group();
    const marks = new Group();
    const drawn = shallowRef([]);
    const ray = new Raycaster();
    ray.layers.set(HELPER_LAYER);
    let before2 = [null, null];
    layer.name = "MotionPaths";
    layer.add(paths, marks);
    watch(() => props.engine, (engine, _, onCleanup) => {
      engine.root.add(layer);
      engine.invalidate();
      onCleanup(() => {
        engine.root.remove(layer);
        clearMeshes(paths);
        clearMeshes(marks);
        engine.invalidate();
      });
    }, { immediate: true });
    watch(() => [props.engine, props.composition, picked.value, selected.value], ([engine, c, at, ids]) => {
      drawn.value = drawTracks(paths, c, shownTracks(c, ids, at), at);
      engine.invalidate();
    }, { immediate: true });
    watch(() => [props.engine, props.composition, drawn.value, time.value], ([engine, c, refs, at]) => {
      clearMeshes(marks);
      for (const ref2 of refs) {
        const spot = shownAt(c, ref2, at);
        if (spot) marks.add(dot(spot, 0.105, MARK_COLOR));
      }
      engine.invalidate();
    }, { immediate: true });
    watch(() => [props.engine, hidden.value], ([engine, hide]) => {
      layer.visible = !hide;
      engine.invalidate();
    }, { immediate: true });
    const aim = (e) => ray.setFromCamera(props.engine.pointer.ndc(e.clientX, e.clientY), props.engine.editorCamera);
    function pick(e) {
      const engine = props.engine;
      aim(e);
      ray.params.Line = { threshold: Math.max(0.08, engine.editorCamera.position.distanceTo(engine.controls.target) * 0.012) };
      return ray.intersectObjects(paths.children, false);
    }
    function planeAt(e, y) {
      aim(e);
      const local = ray.ray.clone().applyMatrix4(props.engine.root.matrixWorld.clone().invert());
      const hit = local.intersectPlane(new Plane(new Vector3(0, 1, 0), -y), new Vector3());
      return hit && { x: hit.x, y, z: hit.z };
    }
    function extension(e) {
      const sel = useTimeline.getState().picked;
      if ((sel == null ? void 0 : sel.kind) !== "point") return null;
      const path = props.composition.animation.motionPaths.find((p) => p.id === sel.pathId);
      const end = path && bezierPointsOf(path)[sel.index];
      if (!path || !end) return null;
      const o = path.offset ?? { x: 0, y: 0, z: 0 };
      const g = planeAt(e, end.anchor.y + o.y);
      const grown = g && extendAt(bezierPointsOf(path), sel.index, { x: g.x - o.x, y: end.anchor.y, z: g.z - o.z });
      return grown ? { path: { ...path, bezierPoints: grown.points, points: grown.points.map((p) => p.anchor) }, index: grown.index, role: "anchor", offset: path.offset } : null;
    }
    function dragKey(e, key, ball) {
      const engine = props.engine;
      const canvas = engine.canvas;
      const before = props.composition;
      const from = { x: e.clientX, y: e.clientY };
      let next = null;
      const move = (ev) => {
        const g = (next || Math.hypot(ev.clientX - from.x, ev.clientY - from.y) > 4) && planeAt(ev, key.position.y);
        if (!g) return;
        next = setKey(before, key.targetId, ["position"], key.time, t("d3t.mainCamera"), { position: g });
        ball.position.set(g.x, g.y, g.z);
        engine.invalidate();
      };
      const up = () => {
        canvas.removeEventListener("pointermove", move);
        canvas.removeEventListener("pointerup", up);
        engine.controls.enabled = true;
        if (next) return props.commit(next);
        useDirector.getState().select([key.targetId]);
        useDirector.setState({ tab: "motion" });
        useTimeline.getState().set({ picked: { kind: "key", trackId: key.trackId, prop: "position", time: key.time }, time: key.time, playing: false });
      };
      engine.controls.enabled = false;
      canvas.setPointerCapture(e.pointerId);
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerup", up);
    }
    function down(e) {
      const engine = props.engine;
      const canvas = engine.canvas;
      before2 = [before2[1], useTimeline.getState().picked];
      if (useTimeline.getState().drawing || e.button !== 0 || engine.gizmo.controls.axis || useDirector.getState().view === "camera") return;
      const hits = pick(e);
      const hit = hits.find((h2) => h2.object.userData.handle) ?? hits.find((h2) => h2.object.userData.trailKey) ?? hits.find((h2) => h2.object.userData.pathId);
      const grown = hit ? null : extension(e);
      if (!hit && !grown) return;
      e.stopImmediatePropagation();
      if (hit == null ? void 0 : hit.object.userData.trailKey) return dragKey(e, hit.object.userData.trailKey, hit.object);
      const handle = grown ?? hit.object.userData.handle;
      const from = { x: e.clientX, y: e.clientY };
      const before = props.composition;
      let moved = false;
      let next = (grown == null ? void 0 : grown.path) ?? null;
      if (grown) useDirector.getState().commit(patchPath(before, grown.path), true);
      engine.controls.enabled = false;
      canvas.setPointerCapture(e.pointerId);
      const move = (ev) => {
        var _a, _b, _c;
        moved || (moved = Math.hypot(ev.clientX - from.x, ev.clientY - from.y) > 4);
        if (!moved || !handle) return;
        const start = bezierPointsOf(handle.path)[handle.index];
        const y = (handle.role === "anchor" ? start.anchor : start[handle.role]).y;
        const g = planeAt(ev, y + (((_a = handle.offset) == null ? void 0 : _a.y) ?? 0));
        if (!g) return;
        const at = { x: g.x - (((_b = handle.offset) == null ? void 0 : _b.x) ?? 0), y, z: g.z - (((_c = handle.offset) == null ? void 0 : _c.z) ?? 0) };
        const old = bezierPointsOf(handle.path);
        const points = handle.role === "anchor" ? moveAnchor(old, handle.index, at) : old.map((p, i) => i === handle.index ? moveHandle(p, handle.role, at) : p);
        next = { ...handle.path, bezierPoints: points, points: points.map((p) => p.anchor) };
        if (grown) useDirector.getState().commit(patchPath(before, next), true);
        else hit.object.position.set(g.x, g.y, g.z);
        engine.invalidate();
      };
      const up = () => {
        canvas.removeEventListener("pointermove", move);
        canvas.removeEventListener("pointerup", up);
        engine.controls.enabled = true;
        if (next) props.commit(patchPath(before, next));
        if (grown) pickPath(grown.path.id, grown.index);
        else if (!moved) pickPath((handle == null ? void 0 : handle.path.id) ?? hit.object.userData.pathId, handle == null ? void 0 : handle.index);
      };
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerup", up);
    }
    function dbl(e) {
      if (useTimeline.getState().drawing || useDirector.getState().view === "camera") return;
      const hit = pick(e).find((h2) => h2.object.userData.pathId && h2.index !== void 0);
      const owner = hit && props.composition.animation.motionPaths.find((p) => p.id === hit.object.userData.pathId);
      if (!owner || !editing(before2[0], owner.id)) return;
      const points = bezierPointsOf(owner);
      const spot = lineSpot(points, hit.index);
      const split2 = splitAt(points, spot.segment, spot.t);
      props.commit(patchPath(props.composition, { ...owner, bezierPoints: split2.points }));
      pickPath(owner.id, split2.index);
    }
    useEventListener(() => props.engine.canvas, "pointerdown", down, true);
    useEventListener(() => props.engine.canvas, "dblclick", dbl);
    return (_ctx, _cache) => {
      return unref(drawing) ? (openBlock(), createBlock(_sfc_main$h, {
        key: 0,
        engine: __props.engine,
        drawing: unref(drawing),
        composition: __props.composition,
        commit: __props.commit
      }, null, 8, ["engine", "drawing", "composition", "commit"])) : createCommentVNode("", true);
    };
  }
});
const _hoisted_1$c = { class: "d3g d3-scope" };
const _hoisted_2$a = { class: "d3g-foot" };
const EDGE = 12;
const RING = 60;
const _sfc_main$f = /* @__PURE__ */ defineComponent({
  __name: "TimelineGuide",
  setup(__props) {
    const STEPS2 = [
      { anchor: "add-track", width: 260, dx: -80 },
      { anchor: "draw", width: 300, dx: -64 },
      { anchor: "ring", width: 360, dx: -48 },
      { anchor: "play", width: 300, dx: 12 },
      { anchor: "export", width: 360, dx: -268 }
    ];
    const clamp2 = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const drawButton = (id) => id ? document.querySelector(`.d3t-dock [data-draw-target="${id}"]`) : null;
    const byGuide = (name) => document.querySelector(`[data-guide="${name}"]`);
    function anchorOf(at, target2) {
      const name = STEPS2[at].anchor;
      if (name === "export") return byGuide(name);
      return (name === "draw" ? drawButton(target2) : byGuide(name)) ?? (name === "ring" ? drawButton(target2) : null) ?? byGuide("add-track");
    }
    function next(at) {
      const { selected: selected2, select, commit: commit2 } = useDirector.getState();
      const { drawMenu, set } = useTimeline.getState();
      const c2 = scene();
      const id = guideTarget(c2, selected2);
      if (at === 0) {
        if (!id) return endGuide();
        select([id]);
        const made = trackFor(c2.animation, id) ? null : newTrack(c2, id, t("d3t.mainCamera"));
        if (made) commit2(made[0]);
        return set({ guide: 1 });
      }
      if (at === 1) {
        const button2 = id && trackFor(c2.animation, id) ? drawButton(id) : null;
        if (!button2) return endGuide();
        openDrawMenu(button2);
        return set({ guide: 2 });
      }
      if (at === 2) {
        if (!drawMenu) return endGuide();
        pickTool(c2, drawMenu.targetId, "ring", commit2);
        return set({ guide: 3 });
      }
      if (at === 3) return set({ playing: true, guide: 4 });
      const button = byGuide("export");
      if (button && !button.disabled) button.click();
      endGuide();
    }
    const c = useDirector((s) => s.composition);
    const selected = useDirector((s) => s.selected);
    const state = useTimeline();
    const bubble = ref(null);
    const spot = ref(null);
    const tick = ref(0);
    const step = computed(() => state.value.guide);
    const target = computed(() => guideTarget(c.value, selected.value));
    watch([step, target], () => {
      if (step.value === null && target.value && !guideSeen()) state.value.set({ guide: 0 });
    }, { immediate: true });
    watchEffect(() => {
      const at = step.value;
      if (at === null) return;
      const { drawMenu, playing, set } = state.value;
      const to = followGuide(at, { owned: ownsTrack(c.value, selected.value), menu: !!drawMenu, bound: !!target.value && pathBound(c.value, target.value), playing });
      if (to === null) endGuide();
      else if (to !== void 0) set({ guide: to });
    });
    useResizeObserver(() => document.querySelector(".d3-editor"), () => {
      tick.value++;
    });
    function place() {
      var _a;
      const at = step.value;
      const el = at === null || state.value.collapsed ? null : anchorOf(at, target.value);
      if (!el) {
        spot.value = null;
        return;
      }
      const r = el.getBoundingClientRect();
      const icon2 = (el.querySelector("svg") ?? el).getBoundingClientRect();
      const { width, dx } = STEPS2[at];
      const w = Math.min(width, innerWidth - EDGE * 2);
      const x = icon2.left + icon2.width / 2;
      const above = r.top - (((_a = bubble.value) == null ? void 0 : _a.offsetHeight) ?? 112) - 2;
      const to = { left: clamp2(x + dx, EDGE, innerWidth - w - EDGE), top: above >= EDGE ? above : clamp2(r.bottom + 14, EDGE, innerHeight - 120), width: w, x, y: icon2.top + icon2.height / 2 };
      const p = spot.value;
      if (!p || !Object.keys(to).every((k) => Math.abs(p[k] - to[k]) < 0.5)) spot.value = to;
    }
    onMounted(place);
    watch([state, c, selected, tick, spot], place, { flush: "post" });
    return (_ctx, _cache) => {
      return step.value !== null && spot.value ? (openBlock(), createBlock(Teleport, {
        key: 0,
        to: unref(portalTarget)()
      }, [
        createBaseVNode("div", _hoisted_1$c, [
          createBaseVNode("div", {
            ref_key: "bubble",
            ref: bubble,
            class: "d3g-bubble",
            style: normalizeStyle({ left: `${spot.value.left}px`, top: `${spot.value.top}px`, width: `${spot.value.width}px` }),
            onPointerdown: _cache[2] || (_cache[2] = withModifiers(() => {
            }, ["stop"]))
          }, [
            createBaseVNode("p", null, toDisplayString(unref(t)(`d3t.guide.${step.value + 1}`)), 1),
            createBaseVNode("div", _hoisted_2$a, [
              createBaseVNode("span", null, toDisplayString(step.value + 1) + "/" + toDisplayString(STEPS2.length), 1),
              createBaseVNode("button", {
                type: "button",
                onClick: _cache[0] || (_cache[0] = //@ts-ignore
                (...args) => unref(endGuide) && unref(endGuide)(...args))
              }, toDisplayString(unref(t)("d3t.guide.skip")), 1),
              createBaseVNode("button", {
                type: "button",
                class: "is-primary",
                onClick: _cache[1] || (_cache[1] = ($event) => next(step.value))
              }, toDisplayString(unref(t)(step.value === STEPS2.length - 1 ? "d3t.guide.done" : "d3t.guide.next")), 1)
            ])
          ], 36),
          createBaseVNode("span", {
            class: "d3g-ring",
            style: normalizeStyle({ left: `${spot.value.x - RING / 2}px`, top: `${spot.value.y - RING / 2}px` })
          }, [..._cache[3] || (_cache[3] = [
            createBaseVNode("i", null, null, -1)
          ])], 4)
        ])
      ], 8, ["to"])) : createCommentVNode("", true);
    };
  }
});
const MAX_ZOOM = 8;
const WHEEL_ZOOM = 1.15;
const scaleRange = (fit) => [fit, fit * MAX_ZOOM];
const clampScale = (scale, [lo, hi]) => Math.min(hi, Math.max(lo, scale));
function wheelAction(e, scale, range, rowsOverflow) {
  const [dx, dy] = [Math.abs(e.deltaX), Math.abs(e.deltaY)];
  if (e.ctrlKey || e.metaKey) return { scale: clampScale(scale * (e.deltaY > 0 ? 1 / WHEEL_ZOOM : WHEEL_ZOOM), range) };
  if (dx > dy) return { pan: e.deltaX };
  return dy > 0 && (e.shiftKey || !rowsOverflow) ? { pan: e.deltaY } : null;
}
function useWheel(body, fit) {
  useEventListener(body, "wheel", (e) => {
    const el = body.value;
    const range = scaleRange(fit());
    const { scale: stored, time, set } = useTimeline.getState();
    const scale = clampScale(stored, range);
    const act = wheelAction(e, scale, range, el.scrollHeight - el.clientHeight > 1);
    if (!act) return;
    e.preventDefault();
    if ("pan" in act) return void (el.scrollLeft += act.pan);
    if (Math.abs(act.scale - scale) < 1e-3) return;
    const left = el.scrollLeft + time * (act.scale - scale);
    set({ scale: act.scale });
    requestAnimationFrame(() => {
      el.scrollLeft = left;
    });
  }, { passive: false });
}
const LABEL_W = 400;
const PROPS = {
  character: ["position", "rotation", "scale", "pose"],
  prop: ["position", "rotation", "scale"],
  group: ["position", "rotation", "scale"],
  camera: ["position", "lookAt", "fov"]
};
function nameOf(c, ref2) {
  var _a;
  if (ref2.kind === "camera") return t("d3t.mainCamera");
  return ((_a = [...c.characters, ...c.props, ...c.characterGroups].find((e) => e.id === ref2.track.targetId)) == null ? void 0 : _a.label) ?? "";
}
function heldBy(c, targetId) {
  const cam = c.cameras.find((e) => e.id === targetId);
  const label = (id) => {
    var _a;
    return id ? (_a = [...c.characters, ...c.characterGroups, ...c.props, ...c.emptyObjects].find((e) => e.id === id)) == null ? void 0 : _a.label : void 0;
  };
  const follow = label(cam == null ? void 0 : cam.followTargetId);
  const look = (cam == null ? void 0 : cam.lookAtTarget) !== NO_TARGET ? label(cam == null ? void 0 : cam.lookAtTarget) : void 0;
  return { ...follow && { position: t("d3t.following", follow) }, ...look && { lookAt: t("d3t.lookingAt", look) } };
}
const row = (c, key, targetId, name, ref2, kind) => {
  const held2 = heldBy(c, targetId);
  return { key, targetId, name, ref: ref2, held: held2, props: PROPS[kind].filter((p) => held2[p] || ref2 && keyTimes(ref2, p).length) };
};
function rowsOf(c) {
  const rows = tracksOf(c.animation).map((ref2) => row(c, ref2.track.id, ref2.track.targetId, nameOf(c, ref2), ref2, ref2.kind));
  const main = mainCamera(c);
  if (main && !rows.some((r) => r.targetId === main.id)) rows.push(row(c, `main-${main.id}`, main.id, t("d3t.mainCamera"), null, "camera"));
  return rows;
}
const fmt = (v) => {
  if (typeof v === "number") return String(Math.round(v * 100) / 100);
  if (v && typeof v === "object" && "x" in v) return [v.x, v.y, v.z].map(fmt).join(",");
  return "";
};
function valueOf(ref2, prop, time) {
  var _a;
  if (!ref2 || prop === "pose") return "";
  const tr = ref2.track;
  const keys = ref2.kind === "character" ? tr.transformKeyframes : tr.keyframes;
  const set = keys.filter((k) => k[prop] !== void 0);
  return fmt((_a = [...set].reverse().find((k) => k.time <= time + 1e-3) ?? set[0]) == null ? void 0 : _a[prop]);
}
const _sfc_main$e = /* @__PURE__ */ defineComponent({
  __name: "PointMenu",
  props: {
    x: {},
    y: {}
  },
  setup(__props) {
    const props = __props;
    const el = ref(null);
    const pos = ref(null);
    const style = computed(() => pos.value ? { left: `${pos.value.left}px`, top: `${pos.value.top}px` } : { left: `${props.x}px`, top: `${props.y}px`, visibility: "hidden" });
    function place() {
      if (!el.value) return;
      const r = el.value.getBoundingClientRect();
      pos.value = pointPlace(props.x, props.y, r.width, r.height, innerWidth, innerHeight);
    }
    onMounted(place);
    watch(() => [props.x, props.y], place, { flush: "post" });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", {
        ref_key: "el",
        ref: el,
        class: "d3-scope",
        style: normalizeStyle(style.value),
        onPointerdown: _cache[0] || (_cache[0] = withModifiers(() => {
        }, ["stop"]))
      }, [
        renderSlot(_ctx.$slots, "default")
      ], 36);
    };
  }
});
const _sfc_main$d = /* @__PURE__ */ defineComponent({
  __name: "MenuMask",
  props: {
    onClose: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const el = ref(null);
    let before = null;
    onMounted(() => {
      var _a;
      before = document.activeElement;
      (_a = el.value) == null ? void 0 : _a.focus();
    });
    onUnmounted(() => before == null ? void 0 : before.focus());
    function key(e) {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      props.onClose();
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", {
        ref_key: "el",
        ref: el,
        class: "d3t-menu-mask",
        tabindex: "-1",
        onPointerdown: _cache[0] || (_cache[0] = //@ts-ignore
        (...args) => __props.onClose && __props.onClose(...args)),
        onKeydown: key
      }, [
        renderSlot(_ctx.$slots, "default")
      ], 544);
    };
  }
});
const _hoisted_1$b = ["title"];
const DRAG_PX = 6;
const _sfc_main$c = /* @__PURE__ */ defineComponent({
  __name: "TrackKey",
  props: {
    composition: {},
    track: {},
    prop: {},
    time: {},
    pps: {},
    commit: { type: Function },
    select: { type: Function },
    seek: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const chosen = useTimeline((s) => s.picked);
    const picked = computed(() => {
      const p = chosen.value;
      return (p == null ? void 0 : p.kind) === "key" && p.trackId === props.track.track.id && p.prop === props.prop && sameTime(p.time, props.time);
    });
    function down(e) {
      e.stopPropagation();
      const { composition: c, track, prop, time, pps, commit: commit2, select, seek } = props;
      const pick = (at) => useTimeline.getState().set({ picked: { kind: "key", trackId: track.track.id, prop, time: at } });
      select([track.track.targetId]);
      pick(time);
      seek(time);
      const el = e.currentTarget;
      const lane = el.parentElement;
      el.setPointerCapture(e.pointerId);
      const x0 = e.clientX;
      let to = time;
      let moved = false;
      const move = (ev) => {
        if (!moved && Math.abs(ev.clientX - x0) < DRAG_PX) return;
        const at = Math.min(c.animation.duration, Math.max(0, Math.round((time + (ev.clientX - x0) / pps) * 100) / 100));
        if (at === to) return;
        to = at;
        if (!moved) lane.setPointerCapture(ev.pointerId);
        moved = true;
        commit2(to === time ? c : moveKey(c, track, time, to, prop ?? void 0), true);
        pick(to);
        seek(to);
      };
      const up = () => {
        lane.removeEventListener("pointermove", move);
        lane.removeEventListener("pointerup", up);
        if (moved) commit2(to === time ? { ...c } : moveKey(c, track, time, to, prop ?? void 0));
      };
      lane.addEventListener("pointermove", move);
      lane.addEventListener("pointerup", up);
    }
    function remove(e) {
      e.stopPropagation();
      props.commit(deleteKey(props.composition, props.track, props.prop, props.time));
      useTimeline.getState().set({ picked: null });
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("span", {
        class: normalizeClass(["d3t-key", { "is-summary": !__props.prop, "is-picked": picked.value }]),
        style: normalizeStyle({ left: `${Math.min(__props.time, __props.composition.animation.duration) * __props.pps}px` }),
        title: __props.prop ? unref(t)("d3t.keyTip", __props.time.toFixed(2)) : void 0,
        onPointerdown: down,
        onDblclick: _cache[0] || (_cache[0] = ($event) => __props.prop && remove($event))
      }, [
        createVNode(unref(IconDiamond), {
          size: __props.prop ? 12 : 10,
          filled: ""
        }, null, 8, ["size"])
      ], 46, _hoisted_1$b);
    };
  }
});
function keySpan(ref2) {
  const tr = ref2.track;
  const times = (ref2.kind === "character" ? [...tr.transformKeyframes, ...tr.poseKeyframes] : tr.keyframes).map((k) => k.time);
  return times.length ? [Math.min(...times), Math.max(...times)] : null;
}
const remap = (from, to, duration) => (time) => {
  const k = from[1] - from[0] > 1e-3 ? (time - from[0]) / (from[1] - from[0]) : 0;
  return Math.min(duration, Math.max(0, Math.round((to[0] + k * (to[1] - to[0])) * 1e3) / 1e3));
};
function rescaleTrack(c, ref2, from, to) {
  var _a;
  const map = remap(from, to, c.animation.duration);
  const tr = ref2.track;
  const keys = (list) => list.map((k) => ({ ...k, time: map(k.time) })).sort((a, b) => a.time - b.time);
  const segments = (_a = tr.speedCurveSegments) == null ? void 0 : _a.flatMap((s) => map(s.end) > map(s.start) + 1e-3 ? [{ ...s, start: map(s.start), end: map(s.end) }] : []);
  const own = tr.motionPathStart !== void 0 && tr.motionPathEnd !== void 0 && map(tr.motionPathEnd) > map(tr.motionPathStart) + 1e-3;
  const paths = c.animation.motionPaths.map((p) => p.id === tr.motionPathId && map(p.end) > map(p.start) + 1e-3 ? { ...p, start: map(p.start), end: map(p.end) } : p);
  return replaceTrack(withTimeline(c, { motionPaths: paths }), ref2.kind, {
    ...tr,
    ...ref2.kind === "character" ? { transformKeyframes: keys(tr.transformKeyframes), poseKeyframes: keys(tr.poseKeyframes) } : { keyframes: keys(tr.keyframes) },
    speedCurveSegments: (segments == null ? void 0 : segments.length) ? segments : void 0,
    ...own ? { motionPathStart: map(tr.motionPathStart), motionPathEnd: map(tr.motionPathEnd) } : null
  });
}
const _hoisted_1$a = ["title"];
const _hoisted_2$9 = ["title"];
const MIN_SPAN = 0.1;
const _sfc_main$b = /* @__PURE__ */ defineComponent({
  __name: "TrackRange",
  props: {
    composition: {},
    track: {},
    pps: {},
    commit: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const span = computed(() => keySpan(props.track));
    const resizable = computed(() => !!span.value && span.value[1] - span.value[0] > 1e-3);
    const from = computed(() => Math.min(span.value[0], props.composition.animation.duration) * props.pps);
    const to = computed(() => Math.min(span.value[1], props.composition.animation.duration) * props.pps);
    function drag(edge, e) {
      e.stopPropagation();
      const { composition: c, track, pps, commit: commit2 } = props;
      const start = span.value;
      const el = e.currentTarget;
      el.setPointerCapture(e.pointerId);
      const x0 = e.clientX;
      let range = start;
      const duration = c.animation.duration;
      const move = (ev) => {
        if (range === start && Math.abs(ev.clientX - x0) < 2) return;
        const at = Math.round((start[edge] + (ev.clientX - x0) / pps) * 100) / 100;
        const next = edge ? [start[0], Math.min(duration, Math.max(at, start[0] + MIN_SPAN))] : [Math.max(0, Math.min(at, start[1] - MIN_SPAN)), start[1]];
        if (next[0] === range[0] && next[1] === range[1]) return;
        range = next;
        commit2(rescaleTrack(c, track, start, range), true);
      };
      const up = () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        if (range === start) return;
        commit2(rescaleTrack(c, track, start, range));
        const { picked, set } = useTimeline.getState();
        if ((picked == null ? void 0 : picked.kind) === "key" && picked.trackId === track.track.id) set({ picked: { ...picked, time: remap(start, range, duration)(picked.time) } });
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
    }
    return (_ctx, _cache) => {
      return span.value ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
        createBaseVNode("div", {
          class: "d3t-bar",
          style: normalizeStyle({ left: `${from.value}px`, width: `${Math.max(2, to.value - from.value)}px` })
        }, null, 4),
        resizable.value ? (openBlock(), createElementBlock("span", {
          key: 0,
          class: "d3t-bar-edge",
          style: normalizeStyle({ left: `${from.value - 12}px` }),
          title: unref(t)("d3t.rangeEdge"),
          onPointerdown: _cache[0] || (_cache[0] = ($event) => drag(0, $event))
        }, null, 44, _hoisted_1$a)) : createCommentVNode("", true),
        resizable.value ? (openBlock(), createElementBlock("span", {
          key: 1,
          class: "d3t-bar-edge",
          style: normalizeStyle({ left: `${to.value + 7}px` }),
          title: unref(t)("d3t.rangeEdge"),
          onPointerdown: _cache[1] || (_cache[1] = ($event) => drag(1, $event))
        }, null, 44, _hoisted_2$9)) : createCommentVNode("", true)
      ], 64)) : createCommentVNode("", true);
    };
  }
});
const _hoisted_1$9 = ["onClick"];
const _hoisted_2$8 = ["onClick"];
const _hoisted_3$8 = {
  key: 1,
  class: "d3t-chev"
};
const _hoisted_4$7 = { class: "d3t-name" };
const _hoisted_5$6 = ["onPointerdown"];
const _hoisted_6$6 = ["onContextmenu"];
const _hoisted_7$3 = { class: "d3t-prop-name" };
const _hoisted_8$3 = {
  key: 0,
  class: "d3t-keynav"
};
const _hoisted_9$3 = ["aria-label", "onClick"];
const _hoisted_10$3 = ["aria-label", "onClick"];
const _hoisted_11$2 = ["aria-label", "onClick"];
const _hoisted_12$2 = { class: "d3t-value" };
const _hoisted_13$2 = ["onPointerdown"];
const _hoisted_14$2 = ["title", "aria-label", "onClick"];
const SEGMENT_MIN_PX = 36;
const _sfc_main$a = /* @__PURE__ */ defineComponent({
  __name: "TrackRows",
  props: {
    composition: {},
    pps: {},
    selected: {},
    commit: { type: Function },
    select: { type: Function },
    seek: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const time = useTimeline((s) => s.time);
    const expanded = useTimeline((s) => s.expanded);
    const curve = useTimeline((s) => s.curve);
    const set = useTimeline.getState().set;
    const menu = ref(null);
    const width = computed(() => props.composition.animation.duration * props.pps);
    const rows = computed(() => rowsOf(props.composition));
    const focus2 = computed(() => rows.value.find((r) => r.targetId === props.selected[0]));
    const focusKey = computed(() => {
      var _a;
      return ((_a = focus2.value) == null ? void 0 : _a.props.length) ? focus2.value.key : null;
    });
    const keyProps = computed(() => ({ composition: props.composition, pps: props.pps, commit: props.commit, select: props.select, seek: props.seek }));
    const isOpen = (row2, prop, a, b) => {
      var _a;
      return ((_a = curve.value) == null ? void 0 : _a.trackId) === row2.ref.track.id && curve.value.prop === prop && sameTime(curve.value.span[0], a) && sameTime(curve.value.span[1], b);
    };
    const view = computed(() => rows.value.map((row2) => {
      const track = row2.ref;
      return {
        row: row2,
        open: expanded.value.includes(row2.key) && row2.props.length > 0,
        isSel: props.selected.includes(row2.targetId),
        all: track ? [...new Set(PROPS[track.kind].filter((p) => !row2.held[p]).flatMap((p) => keyTimes(track, p)))].sort((a, b) => a - b) : [],
        clips: (track == null ? void 0 : track.kind) === "character" ? track.track.motionClips : [],
        props: row2.props.map((prop) => {
          const held2 = row2.held[prop];
          const times = track && !held2 ? keyTimes(track, prop) : [];
          const segs = times.slice(1).flatMap((b, i) => (b - times[i]) * props.pps < SEGMENT_MIN_PX ? [] : [{ a: times[i], b, on: isOpen(row2, prop, times[i], b) }]);
          return { prop, held: held2, times, here: times.some((k) => sameTime(k, time.value)), segs };
        })
      };
    }));
    let opened = null;
    watch([() => {
      var _a;
      return (_a = focus2.value) == null ? void 0 : _a.key;
    }, focusKey], () => {
      if (!focus2.value) opened = null;
      if (!focusKey.value || opened === focusKey.value) return;
      opened = focusKey.value;
      const { expanded: now, set: put } = useTimeline.getState();
      if (!now.includes(opened)) put({ expanded: [...now, opened] });
    }, { immediate: true });
    const toggle = (key) => set({ expanded: expanded.value.includes(key) ? expanded.value.filter((k) => k !== key) : [...expanded.value, key] });
    function toggleKey(row2, prop) {
      var _a;
      const c = props.composition;
      const at = row2.ref ? keyTimes(row2.ref, prop).find((k) => sameTime(k, time.value)) : void 0;
      const next = at !== void 0 ? deleteKey(c, row2.ref, prop, at) : setKey(c, row2.targetId, [prop], time.value, t("d3t.mainCamera"));
      props.commit(next);
      const trackId = (_a = trackFor(next.animation, row2.targetId)) == null ? void 0 : _a.track.id;
      set({ picked: at === void 0 && trackId ? { kind: "key", trackId, prop, time: time.value } : null });
    }
    function openCurve(row2, prop, span) {
      const same2 = isOpen(row2, prop, span[0], span[1]);
      props.select([row2.targetId]);
      set({ curve: same2 ? null : { trackId: row2.ref.track.id, prop, span } });
    }
    function jump(row2, prop, dir) {
      const times = row2.ref ? keyTimes(row2.ref, prop) : [];
      const next = dir > 0 ? times.find((k) => k > time.value + 1e-3) : [...times].reverse().find((k) => k < time.value - 1e-3);
      if (next !== void 0) props.seek(next);
    }
    function openMenu(row2, prop, e) {
      if (row2.ref) menu.value = { row: row2, prop, x: e.clientX, y: e.clientY };
    }
    const closeMenu = () => {
      menu.value = null;
    };
    function removeProperty() {
      const { row: row2, prop } = menu.value;
      props.commit(deleteProperty(props.composition, row2.ref, prop));
      set({ picked: null });
      menu.value = null;
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock(Fragment, null, [
        (openBlock(true), createElementBlock(Fragment, null, renderList(view.value, ({ row: row2, open, isSel, all, clips, props: lanes }) => {
          return openBlock(), createElementBlock("div", {
            key: row2.key,
            class: "d3t-group"
          }, [
            createBaseVNode("div", {
              class: normalizeClass(["d3t-row", "d3t-track", { "is-selected": isSel }])
            }, [
              createBaseVNode("div", {
                class: "d3t-label",
                style: normalizeStyle({ width: `${unref(LABEL_W)}px` }),
                onClick: ($event) => __props.select([row2.targetId])
              }, [
                row2.props.length ? (openBlock(), createElementBlock("button", {
                  key: 0,
                  class: "d3t-chev",
                  onClick: withModifiers(($event) => toggle(row2.key), ["stop"])
                }, [
                  open ? (openBlock(), createBlock(unref(IconChevron), {
                    key: 0,
                    size: 10
                  })) : (openBlock(), createBlock(unref(IconChevronRight), {
                    key: 1,
                    size: 10
                  }))
                ], 8, _hoisted_2$8)) : (openBlock(), createElementBlock("span", _hoisted_3$8)),
                createBaseVNode("span", _hoisted_4$7, toDisplayString(row2.name), 1),
                createVNode(_sfc_main$Q, {
                  "target-id": row2.targetId,
                  composition: __props.composition,
                  commit: __props.commit
                }, null, 8, ["target-id", "composition", "commit"])
              ], 12, _hoisted_1$9),
              createBaseVNode("div", {
                class: "d3t-lane",
                style: normalizeStyle({ width: `${width.value}px` }),
                onPointerdown: ($event) => __props.select([row2.targetId])
              }, [
                row2.ref ? (openBlock(), createBlock(_sfc_main$b, {
                  key: 0,
                  composition: __props.composition,
                  track: row2.ref,
                  pps: __props.pps,
                  commit: __props.commit
                }, null, 8, ["composition", "track", "pps", "commit"])) : createCommentVNode("", true),
                (openBlock(true), createElementBlock(Fragment, null, renderList(clips, (m) => {
                  return openBlock(), createElementBlock(Fragment, {
                    key: m.id
                  }, [
                    (m.end - m.start) * __props.pps > 0.5 ? (openBlock(), createElementBlock("div", {
                      key: 0,
                      class: "d3t-span",
                      style: normalizeStyle({ left: `${m.start * __props.pps}px`, width: `${Math.max(1, (m.end - m.start) * __props.pps)}px` })
                    }, null, 4)) : createCommentVNode("", true)
                  ], 64);
                }), 128)),
                !open ? (openBlock(true), createElementBlock(Fragment, { key: 1 }, renderList(all, (k) => {
                  return openBlock(), createBlock(_sfc_main$c, mergeProps({
                    key: k,
                    track: row2.ref,
                    prop: null,
                    time: k
                  }, { ref_for: true }, keyProps.value), null, 16, ["track", "time"]);
                }), 128)) : createCommentVNode("", true)
              ], 44, _hoisted_5$6)
            ], 2),
            open ? (openBlock(true), createElementBlock(Fragment, { key: 0 }, renderList(lanes, ({ prop, held: held2, times, here, segs }) => {
              return openBlock(), createElementBlock("div", {
                key: prop,
                class: "d3t-row d3t-prop"
              }, [
                createBaseVNode("div", {
                  class: "d3t-label",
                  style: normalizeStyle({ width: `${unref(LABEL_W)}px` }),
                  onContextmenu: withModifiers(($event) => openMenu(row2, prop, $event), ["prevent"])
                }, [
                  createBaseVNode("span", _hoisted_7$3, toDisplayString(unref(t)(`d3t.prop.${prop}`)), 1),
                  !held2 ? (openBlock(), createElementBlock("span", _hoisted_8$3, [
                    createBaseVNode("button", {
                      "aria-label": unref(t)("d3t.prevKey"),
                      onClick: ($event) => jump(row2, prop, -1)
                    }, [
                      createVNode(unref(IconPrev))
                    ], 8, _hoisted_9$3),
                    createBaseVNode("button", {
                      class: normalizeClass({ "is-on": here }),
                      "aria-label": unref(t)(here ? "d3t.removeKey" : "d3t.addKey"),
                      onClick: ($event) => toggleKey(row2, prop)
                    }, [
                      createVNode(unref(IconDiamond), {
                        size: 12,
                        filled: here
                      }, null, 8, ["filled"])
                    ], 10, _hoisted_10$3),
                    createBaseVNode("button", {
                      "aria-label": unref(t)("d3t.nextKey"),
                      onClick: ($event) => jump(row2, prop, 1)
                    }, [
                      createVNode(unref(IconNext))
                    ], 8, _hoisted_11$2)
                  ])) : createCommentVNode("", true),
                  createBaseVNode("span", _hoisted_12$2, toDisplayString(held2 ?? unref(valueOf)(row2.ref, prop, unref(time))), 1)
                ], 44, _hoisted_6$6),
                createBaseVNode("div", {
                  class: "d3t-lane",
                  style: normalizeStyle({ width: `${width.value}px` }),
                  onPointerdown: ($event) => __props.select([row2.targetId])
                }, [
                  (openBlock(true), createElementBlock(Fragment, null, renderList(segs, (s) => {
                    return openBlock(), createElementBlock("div", {
                      key: `seg-${s.b}`,
                      class: normalizeClass(["d3t-seg", { "is-open": s.on }]),
                      style: normalizeStyle({ left: `${s.a * __props.pps}px`, width: `${(s.b - s.a) * __props.pps}px` })
                    }, [
                      createBaseVNode("button", {
                        class: normalizeClass(["d3t-seg-curve", { "is-on": s.on || isSel }]),
                        title: unref(t)("d3t.editCurve"),
                        "aria-label": unref(t)("d3t.editCurve"),
                        onPointerdown: _cache[0] || (_cache[0] = withModifiers(() => {
                        }, ["stop"])),
                        onClick: ($event) => openCurve(row2, prop, [s.a, s.b])
                      }, [
                        createVNode(_sfc_main$t, {
                          curve: unref(segmentCurve)(row2.ref, prop, [s.a, s.b])
                        }, null, 8, ["curve"])
                      ], 42, _hoisted_14$2)
                    ], 6);
                  }), 128)),
                  (openBlock(true), createElementBlock(Fragment, null, renderList(times, (k) => {
                    return openBlock(), createBlock(_sfc_main$c, mergeProps({
                      key: k,
                      track: row2.ref,
                      prop,
                      time: k
                    }, { ref_for: true }, keyProps.value), null, 16, ["track", "prop", "time"]);
                  }), 128))
                ], 44, _hoisted_13$2)
              ]);
            }), 128)) : createCommentVNode("", true)
          ]);
        }), 128)),
        menu.value ? (openBlock(), createBlock(_sfc_main$d, {
          key: 0,
          "on-close": closeMenu
        }, {
          default: withCtx(() => [
            createVNode(_sfc_main$e, {
              class: "d3t-menu",
              x: menu.value.x,
              y: menu.value.y
            }, {
              default: withCtx(() => [
                createBaseVNode("button", {
                  class: "is-danger",
                  onClick: removeProperty
                }, toDisplayString(unref(t)("d3t.deleteProperty")), 1)
              ]),
              _: 1
            }, 8, ["x", "y"])
          ]),
          _: 1
        })) : createCommentVNode("", true)
      ], 64);
    };
  }
});
const _hoisted_1$8 = ["title"];
const _hoisted_2$7 = { class: "d3t-row d3t-head" };
const _hoisted_3$7 = ["aria-label"];
const _hoisted_4$6 = ["aria-pressed", "aria-label", "title"];
const _hoisted_5$5 = ["aria-label"];
const _hoisted_6$5 = { class: "d3t-time" };
const _hoisted_7$2 = ["title"];
const _hoisted_8$2 = ["disabled", "title"];
const _hoisted_9$2 = { key: 0 };
const _hoisted_10$2 = ["value", "aria-label"];
const _hoisted_11$1 = { class: "d3t-fps" };
const _hoisted_12$1 = ["value"];
const _hoisted_13$1 = ["value"];
const _hoisted_14$1 = ["disabled", "title"];
const _hoisted_15 = ["disabled"];
const _hoisted_16 = ["aria-label", "title"];
const _hoisted_17 = { class: "d3t-rows" };
const _hoisted_18 = {
  key: 0,
  class: "d3t-empty"
};
const _sfc_main$9 = /* @__PURE__ */ defineComponent({
  __name: "Dock",
  props: {
    nodeId: {},
    engine: {},
    composition: {},
    selected: {}
  },
  setup(__props) {
    const props = __props;
    const r2 = (n) => Math.round(n * 100) / 100;
    const major = (v) => Math.abs(v - Math.round(v)) < 1e-6;
    const { commit: commit2, select, notify } = useDirector.getState();
    const rendering = useDirector((s) => s.rendering);
    const state = useTimeline();
    const set = useTimeline.getState().set;
    const { height: viewport } = useWindowSize();
    const body = ref(null);
    const tools = ref(null);
    const laneW = ref(800);
    const still = ref(state.value.time);
    const duration = computed(() => props.composition.animation.duration);
    const range = computed(() => scaleRange(laneW.value / duration.value));
    const pps = computed(() => clampScale(state.value.scale, range.value));
    const ticks = computed(() => Array.from({ length: Math.floor(duration.value * 10) + 1 }, (_, i) => i / 10));
    const kind = computed(() => props.selected[0] ? trackKind(props.composition, props.selected[0]) : null);
    const own = computed(() => props.selected[0] ? trackFor(props.composition.animation, props.selected[0]) : void 0);
    const shown2 = (v) => state.value.ms ? Math.round(v * 1e3) : v;
    const parse = (v) => state.value.ms ? v / 1e3 : v;
    const seek = (v) => set({ time: r2(Math.min(duration.value, Math.max(0, v))) });
    watch([() => state.value.time, () => state.value.playing], ([time, playing]) => {
      if (!playing) still.value = time;
    }, { immediate: true });
    onMounted(() => set({ collapsed: false }));
    onBeforeUnmount(() => set({ curve: null, drawMenu: null, guide: null }));
    useResizeObserver(body, () => {
      laneW.value = Math.max(200, body.value.clientWidth - LABEL_W - tools.value.offsetWidth - 24);
    });
    useWheel(body, () => laneW.value / duration.value);
    function resize(e) {
      if (state.value.collapsed) return set({ collapsed: false });
      const el = e.currentTarget;
      el.setPointerCapture(e.pointerId);
      const y0 = e.clientY;
      const h0 = state.value.height;
      const move = (ev) => set({ height: dockHeight(h0 + y0 - ev.clientY, innerHeight) });
      const up = () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
    }
    function scrub(e, at) {
      const el = e.currentTarget;
      el.setPointerCapture(e.pointerId);
      seek(at(e.clientX));
      const move = (ev) => seek(at(ev.clientX));
      const up = () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
    }
    function fromRuler(e) {
      const left = e.currentTarget.getBoundingClientRect().left;
      const scale = pps.value;
      scrub(e, (x) => (x - left) / scale);
    }
    function fromGrip(e) {
      e.stopPropagation();
      const [x0, t0, scale] = [e.clientX, state.value.time, pps.value];
      scrub(e, (x) => t0 + (x - x0) / scale);
    }
    function trackButton() {
      const c = props.composition;
      const target = props.selected[0];
      if (own.value) {
        commit2(removeTrack(c, own.value));
        return set({ picked: null });
      }
      const made = target && newTrack(c, target, t("d3t.mainCamera"));
      if (made) commit2(made[0]);
    }
    async function exportVideo() {
      const { exportAspect, exportDuration, exportSide, fps } = useTimeline.getState();
      const c = props.composition;
      const size = exportSize(exportAspect ?? c.aspectRatio, exportSide);
      set({ playing: false, exporting: 0 });
      notify(t("d3t.exportStarted"));
      try {
        const rec = await recordAnimation(props.engine, c, size, fps, (k) => set({ exporting: k }), exportDuration ?? c.animation.duration);
        await videoToCanvas(props.nodeId, rec);
        notify(t("d3t.exportDone"));
      } catch (e) {
        notify(e instanceof ExportError ? e.message : t("d3t.exportFailed"));
      } finally {
        set({ exporting: null });
        Playback.of(props.engine).seek(useTimeline.getState().time);
      }
    }
    function exportClick() {
      if (useTimeline.getState().guide !== null) endGuide();
      void exportVideo();
    }
    async function exportMotion() {
      set({ playing: false });
      try {
        await exportMotionReference(useTimeline.getState().fps);
      } catch {
        notify(t("d3t.exportFailed"));
      } finally {
        Playback.of(props.engine).seek(useTimeline.getState().time);
      }
    }
    function setDuration(v) {
      const c = props.composition;
      commit2({ ...c, animation: { ...c.animation, duration: r2(Math.min(MAX_DURATION, Math.max(1, parse(v)))) } });
    }
    function zoom(e) {
      const [lo, hi] = range.value;
      set({ scale: lo + Number(e.target.value) / 100 * (hi - lo) });
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", {
        class: normalizeClass(["d3t-dock", { "is-collapsed": unref(state).collapsed }]),
        style: normalizeStyle({ height: unref(state).collapsed ? void 0 : `${unref(dockHeight)(unref(state).height, unref(viewport))}px` })
      }, [
        createBaseVNode("div", {
          class: "d3t-resize",
          title: unref(t)(unref(state).collapsed ? "d3t.expandDock" : "d3t.resize"),
          onPointerdown: resize
        }, null, 40, _hoisted_1$8),
        createBaseVNode("div", {
          ref_key: "body",
          ref: body,
          class: "d3t-scroll"
        }, [
          createBaseVNode("div", _hoisted_2$7, [
            createBaseVNode("div", {
              class: "d3t-label d3t-controls",
              style: normalizeStyle({ width: `${unref(LABEL_W)}px` })
            }, [
              createBaseVNode("button", {
                class: "d3t-icon-btn",
                "data-guide": "play",
                "aria-label": unref(t)(unref(state).playing ? "d3t.pause" : "d3t.play"),
                onClick: _cache[0] || (_cache[0] = //@ts-ignore
                (...args) => unref(togglePlay) && unref(togglePlay)(...args))
              }, [
                unref(state).playing ? (openBlock(), createBlock(unref(IconPause), { key: 0 })) : (openBlock(), createBlock(unref(IconPlay), { key: 1 }))
              ], 8, _hoisted_3$7),
              createBaseVNode("button", {
                class: normalizeClass(["d3t-icon-btn", { "is-on": unref(state).autoKey }]),
                "aria-pressed": unref(state).autoKey,
                "aria-label": unref(t)("d3t.autoKey"),
                title: unref(t)("d3t.autoKey"),
                onClick: _cache[1] || (_cache[1] = ($event) => unref(set)({ autoKey: !unref(state).autoKey }))
              }, [
                createVNode(unref(IconDiamond), {
                  filled: unref(state).autoKey
                }, null, 8, ["filled"])
              ], 10, _hoisted_4$6),
              createBaseVNode("button", {
                class: normalizeClass(["d3t-icon-btn", { "is-on": unref(state).loop }]),
                "aria-label": unref(t)("d3t.loop"),
                onClick: _cache[2] || (_cache[2] = ($event) => unref(set)({ loop: !unref(state).loop }))
              }, [
                createVNode(unref(IconLoop))
              ], 10, _hoisted_5$5),
              createBaseVNode("span", _hoisted_6$5, [
                createVNode(unref(_sfc_main$15), {
                  value: shown2(still.value),
                  digits: unref(state).ms ? 0 : 2,
                  fixed: "",
                  onChange: _cache[3] || (_cache[3] = (v) => seek(parse(v)))
                }, null, 8, ["value", "digits"]),
                createVNode(unref(_sfc_main$15), {
                  value: shown2(duration.value),
                  digits: unref(state).ms ? 0 : 2,
                  fixed: "",
                  onChange: setDuration
                }, null, 8, ["value", "digits"]),
                createBaseVNode("button", {
                  title: unref(t)("d3t.switchUnit", unref(t)(unref(state).ms ? "d3t.unitSeconds" : "d3t.unitMs")),
                  onClick: _cache[4] || (_cache[4] = ($event) => unref(set)({ ms: !unref(state).ms }))
                }, toDisplayString(unref(t)(unref(state).ms ? "d3t.unitMs" : "d3t.unitSeconds")), 9, _hoisted_7$2)
              ]),
              kind.value !== "camera" ? (openBlock(), createElementBlock("button", {
                key: 0,
                class: "d3t-add",
                "data-guide": "add-track",
                disabled: !kind.value,
                title: unref(t)(own.value ? "d3t.removeTrackTip" : "d3t.newTrackTip"),
                onClick: trackButton
              }, [
                own.value ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
                  createTextVNode(toDisplayString(unref(t)("d3t.removeTrack")), 1)
                ], 64)) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                  createVNode(unref(IconPlus), { size: 12 }),
                  createTextVNode(toDisplayString(unref(t)("d3t.newTrack")), 1)
                ], 64))
              ], 8, _hoisted_8$2)) : createCommentVNode("", true)
            ], 4),
            createBaseVNode("div", {
              class: "d3t-ruler",
              style: normalizeStyle({ width: `${duration.value * pps.value}px` }),
              onPointerdown: fromRuler
            }, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(ticks.value, (v) => {
                return openBlock(), createElementBlock("span", {
                  key: v,
                  class: normalizeClass(["d3t-tick", { "is-major": major(v) }]),
                  style: normalizeStyle({ left: `${v * pps.value}px` })
                }, [
                  major(v) ? (openBlock(), createElementBlock("em", _hoisted_9$2, toDisplayString(`${Math.round(v)}s`), 1)) : createCommentVNode("", true)
                ], 6);
              }), 128)),
              createBaseVNode("span", {
                class: "d3t-playhead-grip",
                style: normalizeStyle({ left: `${unref(state).time * pps.value}px` }),
                onPointerdown: fromGrip
              }, null, 36)
            ], 36),
            createBaseVNode("div", {
              ref_key: "tools",
              ref: tools,
              class: "d3t-tools"
            }, [
              createBaseVNode("input", {
                type: "range",
                min: "0",
                max: "100",
                value: (pps.value - range.value[0]) / (range.value[1] - range.value[0]) * 100,
                "aria-label": unref(t)("d3t.zoom"),
                onInput: zoom
              }, null, 40, _hoisted_10$2),
              createBaseVNode("label", _hoisted_11$1, [
                createBaseVNode("select", {
                  value: unref(state).fps,
                  onChange: _cache[5] || (_cache[5] = ($event) => unref(set)({ fps: Number($event.target.value) }))
                }, [
                  (openBlock(), createElementBlock(Fragment, null, renderList([30, 60], (f) => {
                    return createBaseVNode("option", {
                      key: f,
                      value: f
                    }, toDisplayString(unref(t)("d3t.fps", f)), 9, _hoisted_13$1);
                  }), 64))
                ], 40, _hoisted_12$1),
                createVNode(unref(IconChevron), { size: 10 })
              ]),
              createVNode(_sfc_main$i, { duration: duration.value }, null, 8, ["duration"]),
              createVNode(_sfc_main$H),
              createBaseVNode("button", {
                class: "d3t-export is-ghost",
                disabled: unref(state).exporting !== null || unref(rendering) !== null,
                title: unref(t)("d3g.motionHint"),
                onClick: exportMotion
              }, toDisplayString(unref(rendering) === null ? unref(t)("d3g.motion") : unref(t)("d3g.rendering", Math.round(unref(rendering) * 100))), 9, _hoisted_14$1),
              createBaseVNode("button", {
                class: "d3t-export",
                "data-guide": "export",
                disabled: unref(state).exporting !== null,
                onClick: exportClick
              }, toDisplayString(unref(state).exporting === null ? unref(t)("d3t.export") : unref(t)("d3t.exporting", Math.round(unref(state).exporting * 100))), 9, _hoisted_15),
              createBaseVNode("button", {
                class: normalizeClass(["d3t-icon-btn", "d3t-collapse", { "is-on": unref(state).collapsed }]),
                "aria-label": unref(t)(unref(state).collapsed ? "d3t.expandDock" : "d3t.collapseDock"),
                title: unref(t)(unref(state).collapsed ? "d3t.expandDock" : "d3t.collapseDock"),
                onClick: _cache[6] || (_cache[6] = ($event) => unref(set)({ collapsed: !unref(state).collapsed }))
              }, [
                createVNode(unref(IconChevron), { size: 12 })
              ], 10, _hoisted_16)
            ], 512)
          ]),
          createBaseVNode("div", _hoisted_17, [
            createVNode(_sfc_main$a, {
              composition: __props.composition,
              pps: pps.value,
              selected: __props.selected,
              commit: unref(commit2),
              select: unref(select),
              seek
            }, null, 8, ["composition", "pps", "selected", "commit", "select"]),
            !__props.composition.characters.length && !__props.composition.props.length && !__props.composition.animation.characterTracks.length ? (openBlock(), createElementBlock("div", _hoisted_18, toDisplayString(unref(t)("d3t.emptyHint")), 1)) : createCommentVNode("", true),
            createBaseVNode("div", {
              class: "d3t-playhead",
              style: normalizeStyle({ left: `${unref(LABEL_W) + unref(state).time * pps.value}px` })
            }, null, 4)
          ])
        ], 512),
        createVNode(_sfc_main$g, {
          engine: __props.engine,
          composition: __props.composition,
          commit: unref(commit2)
        }, null, 8, ["engine", "composition", "commit"]),
        createVNode(_sfc_main$f)
      ], 6);
    };
  }
});
const _sfc_main$8 = /* @__PURE__ */ defineComponent({
  __name: "TimelineDock",
  setup(__props) {
    const state = useDirector();
    return (_ctx, _cache) => {
      return unref(state).nodeId && unref(state).engine && unref(state).composition ? (openBlock(), createBlock(_sfc_main$9, {
        key: 0,
        "node-id": unref(state).nodeId,
        engine: unref(state).engine,
        composition: unref(state).composition,
        selected: unref(state).selected
      }, null, 8, ["node-id", "engine", "composition", "selected"])) : createCommentVNode("", true);
    };
  }
});
const stage = `[The user is writing from inside 3D director node {node} and wants the described scene staged in it. Call only director_apply with target_node="{node}" (pass base_revision when the scene already has content) and add everything in one call: one add_character per person with a fitting pose, facing and at, the main objects as add_prop, and at least one add_camera aimed at the subject; for a camera between the four sides use azimuth_deg. Name every ref (people, props, cameras) in the language the user writes in. Do not start generations. If the tool returns an error, fix the command from its message and retry. Finish with one or two sentences on what was staged, written in the user's language.]\r
`;
const stageContext = (nodeId) => fill(stage, { node: nodeId });
const useComposer = create(() => ({}));
const isRunning = (rows) => {
  var _a;
  return ((_a = rows.at(-1)) == null ? void 0 : _a.role) === "assistant" && rows.at(-1).status === "streaming";
};
const isTool = (b) => b.type === "tool_call";
const toolName = (name) => name.split("__").at(-1);
function stepLabel(call) {
  const state = call.status === "running" ? "run" : call.status === "error" ? "fail" : "done";
  const name = toolName(call.tool_name);
  const key = `agent.tool.${name}.${state}`;
  const label = t(key);
  return label === key ? t(`pask.tool.${state}`, comfyToolLabel(name)) : label;
}
function progress(rows) {
  const m = rows.at(-1);
  if ((m == null ? void 0 : m.role) !== "assistant") return t("d3t.generating");
  const step = [...m.content.blocks ?? []].reverse().find((b) => isTool(b) && b.status === "running");
  return step ? stepLabel(step) : m.content.text.trim() || t("d3t.generating");
}
const inputName = (src) => {
  const q2 = new URL(src, location.origin).searchParams;
  const sub = q2.get("subfolder");
  return `${sub ? `${sub}/` : ""}${q2.get("filename")}`;
};
async function refresh(nodeId) {
  var _a;
  const session = useComposer.getState()[nodeId];
  if (!session) return;
  const res = await api(`/comfytv/agent/threads/${session.threadId}/messages`, { cache: "no-store" });
  if (!res.ok) return;
  const rows = await res.json();
  if (((_a = useComposer.getState()[nodeId]) == null ? void 0 : _a.threadId) === session.threadId) useComposer.setState({ [nodeId]: { ...session, rows } });
}
async function sendMessage(nodeId, text, refs) {
  var _a, _b;
  const threadId = ((_a = useComposer.getState()[nodeId]) == null ? void 0 : _a.threadId) ?? "new";
  const res = await api(`/comfytv/agent/threads/${threadId}/messages`, send("POST", { content: text, attachments: refs.map((r) => inputName(r.src)), context: stageContext(nodeId) }));
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(String(body.error ?? t("llm.agentCallFailed", res.status)));
  useComposer.setState({ [nodeId]: { threadId: String(body.thread_id), rows: ((_b = useComposer.getState()[nodeId]) == null ? void 0 : _b.rows) ?? [] } });
  await refresh(nodeId);
}
const _hoisted_1$7 = ["aria-label"];
const _hoisted_2$6 = {
  key: 0,
  class: "cr-msg-user"
};
const _hoisted_3$6 = {
  key: 0,
  class: "cr-msg-media"
};
const _hoisted_4$5 = ["src"];
const _hoisted_5$4 = {
  key: 1,
  class: "cr-bubble"
};
const _hoisted_6$4 = {
  key: 1,
  class: "cr-msg-bot"
};
const _hoisted_7$1 = {
  key: 0,
  class: "cr-spinner cr-spinner-xs"
};
const _hoisted_8$1 = {
  key: 1,
  class: "cr-step-dot"
};
const _hoisted_9$1 = {
  key: 2,
  class: "cr-step-state"
};
const _hoisted_10$1 = {
  key: 1,
  class: "d3t-reply"
};
const _hoisted_11 = {
  key: 2,
  class: "cr-notice"
};
const _hoisted_12 = {
  key: 0,
  class: "cr-thinking"
};
const _hoisted_13 = {
  key: 1,
  class: "cr-notice"
};
const _hoisted_14 = {
  key: 2,
  class: "cr-msg-stopped"
};
const MIN_DURATION_MS = 100;
const _sfc_main$7 = /* @__PURE__ */ defineComponent({
  __name: "AgentHistory",
  props: {
    rows: {},
    onClose: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const list = ref(null);
    const state = (b) => b.status === "running" ? t("bot.running") : b.status === "error" ? t("bot.failed") : (b.duration_ms ?? 0) >= MIN_DURATION_MS ? `${(b.duration_ms / 1e3).toFixed(1)}s` : "";
    const working = (m) => {
      var _a;
      return !!((_a = m.content.blocks) == null ? void 0 : _a.some((b) => b.type === "tool_call" && b.status === "running"));
    };
    watch(() => props.rows, () => void nextTick(() => {
      var _a;
      return (_a = list.value) == null ? void 0 : _a.scrollTo({ top: list.value.scrollHeight });
    }), { immediate: true });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("section", {
        class: "d3t-history",
        "aria-label": unref(t)("d3t.history")
      }, [
        createBaseVNode("button", {
          class: "d3t-history-head",
          onClick: _cache[0] || (_cache[0] = //@ts-ignore
          (...args) => __props.onClose && __props.onClose(...args))
        }, [
          createBaseVNode("span", null, toDisplayString(unref(t)("d3t.history")), 1),
          createVNode(unref(IconChevron), { size: 14 })
        ]),
        createBaseVNode("div", {
          ref_key: "list",
          ref: list,
          class: "d3t-history-list"
        }, [
          (openBlock(true), createElementBlock(Fragment, null, renderList(__props.rows, (m) => {
            var _a;
            return openBlock(), createElementBlock(Fragment, {
              key: m.id
            }, [
              m.role === "user" ? (openBlock(), createElementBlock("div", _hoisted_2$6, [
                ((_a = m.content.attachments) == null ? void 0 : _a.length) ? (openBlock(), createElementBlock("div", _hoisted_3$6, [
                  (openBlock(true), createElementBlock(Fragment, null, renderList(m.content.attachments, (a) => {
                    var _a2;
                    return openBlock(), createElementBlock("img", {
                      key: a,
                      src: unref(mediaSrc)((_a2 = m.content.attachment_previews) == null ? void 0 : _a2[a])
                    }, null, 8, _hoisted_4$5);
                  }), 128))
                ])) : createCommentVNode("", true),
                m.content.text ? (openBlock(), createElementBlock("div", _hoisted_5$4, toDisplayString(m.content.text), 1)) : createCommentVNode("", true)
              ])) : (openBlock(), createElementBlock("div", _hoisted_6$4, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(m.content.blocks ?? [], (b, i) => {
                  return openBlock(), createElementBlock(Fragment, { key: i }, [
                    b.type === "tool_call" ? (openBlock(), createElementBlock("div", {
                      key: 0,
                      class: normalizeClass(["cr-step", { "is-error": b.status === "error" }])
                    }, [
                      createBaseVNode("button", null, [
                        b.status === "running" ? (openBlock(), createElementBlock("span", _hoisted_7$1)) : (openBlock(), createElementBlock("span", _hoisted_8$1)),
                        createBaseVNode("b", null, toDisplayString(unref(stepLabel)(b)), 1),
                        state(b) ? (openBlock(), createElementBlock("span", _hoisted_9$1, toDisplayString(state(b)), 1)) : createCommentVNode("", true)
                      ])
                    ], 2)) : b.type === "text" ? (openBlock(), createElementBlock("div", _hoisted_10$1, toDisplayString(b.text), 1)) : b.type === "notice" ? (openBlock(), createElementBlock("div", _hoisted_11, toDisplayString(b.text), 1)) : createCommentVNode("", true)
                  ], 64);
                }), 128)),
                m.status === "streaming" ? (openBlock(), createElementBlock("div", _hoisted_12, [
                  _cache[1] || (_cache[1] = createBaseVNode("span", { class: "cr-spinner cr-spinner-sm" }, null, -1)),
                  createTextVNode(toDisplayString(unref(t)(working(m) ? "bot.working" : "pask.thinking")), 1)
                ])) : createCommentVNode("", true),
                m.status === "error" ? (openBlock(), createElementBlock("div", _hoisted_13, toDisplayString(unref(t)("pask.interrupted")), 1)) : createCommentVNode("", true),
                m.status === "interrupted" ? (openBlock(), createElementBlock("div", _hoisted_14, toDisplayString(unref(t)("bot.stopped")), 1)) : createCommentVNode("", true)
              ]))
            ], 64);
          }), 128))
        ], 512)
      ], 8, _hoisted_1$7);
    };
  }
});
const _hoisted_1$6 = {
  key: 0,
  class: "d3t-status is-done",
  role: "status"
};
const _hoisted_2$5 = {
  key: 1,
  class: "d3t-status is-running"
};
const _hoisted_3$5 = {
  key: 2,
  class: "d3t-status"
};
const _sfc_main$6 = /* @__PURE__ */ defineComponent({
  __name: "ComposerStatus",
  props: {
    done: { type: Boolean },
    running: { type: Boolean },
    rows: {}
  },
  setup(__props) {
    return (_ctx, _cache) => {
      return __props.done ? (openBlock(), createElementBlock("span", _hoisted_1$6, [
        createVNode(unref(IconCheck), { size: 14 }),
        createTextVNode(toDisplayString(unref(t)("d3t.taskDone")), 1)
      ])) : __props.running ? (openBlock(), createElementBlock("span", _hoisted_2$5, toDisplayString(unref(progress)(__props.rows)), 1)) : (openBlock(), createElementBlock("span", _hoisted_3$5, toDisplayString(unref(t)("d3t.history")), 1));
    };
  }
});
const _hoisted_1$5 = ["src", "alt"];
const _hoisted_2$4 = ["aria-label"];
const _hoisted_3$4 = ["disabled", "aria-label"];
const _hoisted_4$4 = ["disabled", "placeholder"];
const _hoisted_5$3 = ["disabled", "aria-label", "title"];
const _hoisted_6$3 = {
  key: 1,
  class: "cr-spinner cr-spinner-sm"
};
const DONE_MS = 5e3;
const POLL_MS = 1500;
const _sfc_main$5 = /* @__PURE__ */ defineComponent({
  __name: "AgentComposer",
  props: {
    expanded: { type: Boolean },
    onExpand: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const NONE = [];
    const nodeId = useDirector((s) => s.nodeId);
    const sessions = useComposer();
    const rows = computed(() => {
      var _a;
      return nodeId.value ? ((_a = sessions.value[nodeId.value]) == null ? void 0 : _a.rows) ?? NONE : NONE;
    });
    const running = computed(() => isRunning(rows.value));
    const text = ref("");
    const refs = ref([]);
    const sending = ref(false);
    const history = ref(false);
    const done = ref(false);
    const showHistory = computed(() => props.expanded && history.value && rows.value.length > 0);
    const strip = computed(() => props.expanded && !showHistory.value && (done.value || running.value || rows.value.length > 0));
    const { start: hideDone } = useTimeoutFn(() => {
      done.value = false;
    }, DONE_MS, { immediate: false });
    const poll = useIntervalFn(() => {
      if (nodeId.value) void refresh(nodeId.value);
    }, POLL_MS, { immediate: false });
    function saveShot() {
      const { engine, composition: c, nodeId: id, activeCamera } = useDirector.getState();
      if (!engine || !(c == null ? void 0 : c.cameras.length) || !id) return;
      const shot = coverShot(engine, id, c, (c.cameras.find((e) => e.id === activeCamera) ?? c.cameras[0]).id);
      if (shot) attempt(shot.then((blob) => saveCover(id, c, blob)));
    }
    watch(running, (now, before) => {
      if (now) return poll.resume();
      poll.pause();
      if (!before) return;
      saveShot();
      done.value = true;
      hideDone();
    }, { immediate: true });
    watch(() => props.expanded, (open) => {
      if (!open) history.value = false;
    });
    function openHistory() {
      props.onExpand();
      history.value = true;
    }
    async function attach() {
      const picked = await pickFiles("image/*", false);
      refs.value = picked.map((p) => ({ src: p.url, name: p.name }));
    }
    async function submit() {
      const id = nodeId.value;
      if (!id || !text.value.trim() || sending.value || running.value) return;
      sending.value = true;
      try {
        await sendMessage(id, text.value.trim(), refs.value);
        text.value = "";
        refs.value = [];
      } catch (e) {
        useDirector.getState().notify(e instanceof Error ? e.message : String(e));
      } finally {
        sending.value = false;
      }
    }
    function key(e) {
      if (e.key === "Enter" && !e.isComposing) void submit();
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", {
        class: normalizeClass(["d3t-composer-wrap", { "is-open": __props.expanded }])
      }, [
        showHistory.value ? (openBlock(), createBlock(_sfc_main$7, {
          key: 0,
          rows: rows.value,
          "on-close": () => history.value = false
        }, null, 8, ["rows", "on-close"])) : createCommentVNode("", true),
        strip.value ? (openBlock(), createElementBlock("button", {
          key: 1,
          class: "d3t-strip",
          onClick: _cache[0] || (_cache[0] = ($event) => history.value = rows.value.length > 0)
        }, [
          createVNode(_sfc_main$6, {
            done: done.value,
            running: running.value,
            rows: rows.value
          }, null, 8, ["done", "running", "rows"]),
          createVNode(unref(IconChevronRight), { size: 14 })
        ])) : createCommentVNode("", true),
        createBaseVNode("div", {
          class: "d3t-composer",
          onFocusin: _cache[3] || (_cache[3] = //@ts-ignore
          (...args) => __props.onExpand && __props.onExpand(...args))
        }, [
          !__props.expanded && (running.value || done.value) ? (openBlock(), createElementBlock("button", {
            key: 0,
            class: "d3t-composer-busy",
            onClick: openHistory
          }, [
            createVNode(_sfc_main$6, {
              done: done.value,
              running: running.value,
              rows: rows.value
            }, null, 8, ["done", "running", "rows"])
          ])) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(refs.value, (r) => {
              return openBlock(), createElementBlock("span", {
                key: r.src,
                class: "d3t-composer-ref"
              }, [
                createBaseVNode("img", {
                  src: unref(mediaSrc)(r.src),
                  alt: r.name
                }, null, 8, _hoisted_1$5),
                createBaseVNode("button", {
                  "aria-label": unref(t)("d3t.removeRef"),
                  onClick: _cache[1] || (_cache[1] = ($event) => refs.value = [])
                }, [
                  createVNode(unref(IconClose), { size: 10 })
                ], 8, _hoisted_2$4)
              ]);
            }), 128)),
            !refs.value.length ? (openBlock(), createElementBlock("button", {
              key: 0,
              class: "d3t-composer-add",
              disabled: running.value,
              "aria-label": unref(t)("d3t.addRef"),
              onClick: attach
            }, [
              createVNode(unref(IconPlus), { size: 16 })
            ], 8, _hoisted_3$4)) : createCommentVNode("", true),
            withDirectives(createBaseVNode("input", {
              "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => text.value = $event),
              disabled: running.value,
              placeholder: unref(t)(rows.value.length ? "d3t.composerMore" : "d3t.composerEmpty"),
              onKeydown: key
            }, null, 40, _hoisted_4$4), [
              [vModelText, text.value]
            ])
          ], 64)),
          createBaseVNode("button", {
            class: normalizeClass(["d3t-composer-send", { "is-running": running.value }]),
            disabled: running.value || !text.value.trim() || sending.value,
            "aria-label": unref(t)(running.value ? "d3t.generating" : "d3t.send"),
            title: unref(t)(running.value ? "d3t.generating" : "d3t.send"),
            onClick: submit
          }, [
            running.value ? (openBlock(), createBlock(unref(IconStop), {
              key: 0,
              size: 10
            })) : sending.value ? (openBlock(), createElementBlock("span", _hoisted_6$3)) : (openBlock(), createBlock(unref(IconArrowUp), {
              key: 2,
              size: 16
            }))
          ], 10, _hoisted_5$3)
        ], 32)
      ], 2);
    };
  }
});
const _hoisted_1$4 = ["title", "aria-pressed"];
const _sfc_main$4 = /* @__PURE__ */ defineComponent({
  __name: "FrameGuide",
  setup(__props) {
    const box = ref(null);
    const size = ref("");
    const thirds = ref(false);
    const engine = useDirector((s) => s.engine);
    const view = useDirector((s) => s.view);
    const playing = useTimeline((s) => s.playing);
    const aspect = useDirector((s) => {
      var _a;
      return (_a = s.composition) == null ? void 0 : _a.aspectRatio;
    });
    useResizeObserver(box, () => {
      const el = box.value;
      if (el) size.value = `${el.clientWidth}x${el.clientHeight}`;
    });
    const rect = computed(() => {
      var _a;
      void [size.value, view.value, playing.value, aspect.value];
      return (_a = engine.value) == null ? void 0 : _a.guideRect();
    });
    const at = computed(() => rect.value && { left: `${rect.value.x}px`, top: `${rect.value.y}px`, width: `${rect.value.width}px`, height: `${rect.value.height}px` });
    const hole = computed(() => {
      if (!at.value) return void 0;
      const position = `0 0, ${at.value.left} ${at.value.top}`;
      const maskSize = `100% 100%, ${at.value.width} ${at.value.height}`;
      return { WebkitMaskPosition: position, WebkitMaskSize: maskSize, maskPosition: position, maskSize };
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", {
        ref_key: "box",
        ref: box,
        class: "d3-guide"
      }, [
        at.value ? (openBlock(), createElementBlock("div", {
          key: 0,
          class: "d3-guide-mask",
          style: normalizeStyle(hole.value)
        }, null, 4)) : createCommentVNode("", true),
        at.value ? (openBlock(), createElementBlock("div", {
          key: 1,
          class: "d3-guide-frame",
          style: normalizeStyle(at.value)
        }, null, 4)) : createCommentVNode("", true),
        at.value && thirds.value ? (openBlock(), createElementBlock("div", {
          key: 2,
          class: "d3-guide-thirds",
          style: normalizeStyle(at.value)
        }, [..._cache[1] || (_cache[1] = [
          createBaseVNode("i", null, null, -1),
          createBaseVNode("i", null, null, -1),
          createBaseVNode("i", null, null, -1),
          createBaseVNode("i", null, null, -1)
        ])], 4)) : createCommentVNode("", true),
        rect.value ? (openBlock(), createElementBlock("button", {
          key: 3,
          class: normalizeClass(["d3-guide-toggle", { "is-on": thirds.value }]),
          style: normalizeStyle({ left: `${rect.value.x + rect.value.width - 40}px`, top: `${rect.value.y + 8}px` }),
          title: unref(t)("d3.thirds"),
          "aria-pressed": thirds.value,
          onClick: _cache[0] || (_cache[0] = ($event) => thirds.value = !thirds.value)
        }, [
          createVNode(unref(IconGrid), { size: 16 })
        ], 14, _hoisted_1$4)) : createCommentVNode("", true)
      ], 512);
    };
  }
});
const _hoisted_1$3 = ["title"];
const _hoisted_2$3 = {
  width: "64",
  height: "64",
  viewBox: "0 0 64 64",
  "aria-hidden": "true"
};
const _hoisted_3$3 = ["x2", "y2", "stroke"];
const _hoisted_4$3 = ["cx", "cy", "r", "fill"];
const _sfc_main$3 = /* @__PURE__ */ defineComponent({
  __name: "OrientationBall",
  props: {
    engine: {}
  },
  setup(__props) {
    const props = __props;
    const AXES = [["x", "#f87171", 1, 0, 0], ["y", "#4ade80", 0, 1, 0], ["z", "#60a5fa", 0, 0, 1]];
    function read() {
      const inv = props.engine.editorCamera.quaternion.clone().invert();
      return AXES.flatMap(([k, color, x, y, z]) => [1, -1].map((s) => {
        const v = new Vector3(x * s, y * s, z * s).applyQuaternion(inv);
        return { k: `${k}${s}`, color, s, x: 32 + v.x * 22, y: 32 - v.y * 22, z: v.z };
      })).sort((a, b) => a.z - b.z);
    }
    const points = ref(read());
    const turn = () => {
      points.value = read();
    };
    const engine = props.engine;
    engine.onTurn.add(turn);
    onBeforeUnmount(() => engine.onTurn.delete(turn));
    function reset() {
      useDirector.setState({ view: "director" });
      showView(props.engine, "default", true);
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("button", {
        class: "d3-orient",
        title: unref(t)("d3.resetView"),
        onClick: reset
      }, [
        (openBlock(), createElementBlock("svg", _hoisted_2$3, [
          _cache[0] || (_cache[0] = createBaseVNode("circle", {
            cx: "32",
            cy: "32",
            r: "31",
            fill: "rgba(20, 24, 34, 0.85)"
          }, null, -1)),
          (openBlock(true), createElementBlock(Fragment, null, renderList(points.value, (p) => {
            return openBlock(), createElementBlock("g", {
              key: p.k
            }, [
              p.s > 0 ? (openBlock(), createElementBlock("line", {
                key: 0,
                x1: "32",
                y1: "32",
                x2: p.x,
                y2: p.y,
                stroke: p.color,
                "stroke-width": "2"
              }, null, 8, _hoisted_3$3)) : createCommentVNode("", true),
              createBaseVNode("circle", {
                cx: p.x,
                cy: p.y,
                r: p.s > 0 ? 4.5 : 3.5,
                fill: p.s > 0 ? p.color : "#3a4152"
              }, null, 8, _hoisted_4$3)
            ]);
          }), 128))
        ])),
        createBaseVNode("span", null, toDisplayString(unref(t)("d3.resetView")), 1)
      ], 8, _hoisted_1$3);
    };
  }
});
const _hoisted_1$2 = { class: "d3-toolbar" };
const _hoisted_2$2 = ["title"];
const _hoisted_3$2 = ["onClick"];
const _hoisted_4$2 = ["disabled", "title"];
const _hoisted_5$2 = {
  key: 0,
  class: "cr-spinner cr-spinner-sm"
};
const _hoisted_6$2 = ["title"];
const _sfc_main$2 = /* @__PURE__ */ defineComponent({
  __name: "ViewToolbar",
  setup(__props) {
    const MODES = [
      { id: "translate", icon: IconMove$1, key: "V" },
      { id: "rotate", icon: IconRotate, key: "R" },
      { id: "scale", icon: IconScale, key: "F" }
    ];
    const state = useDirector();
    const timeline = useTimeline((s) => s.open);
    const anchor = ref(null);
    const open = ref(false);
    const shoot = () => captureShot(state.value.view === "camera" ? useDirector.getState().activeCamera : null);
    function pick(mode) {
      useDirector.getState().setMode(mode);
      open.value = false;
    }
    return (_ctx, _cache) => {
      var _a;
      return openBlock(), createElementBlock("div", _hoisted_1$2, [
        createBaseVNode("button", {
          ref_key: "anchor",
          ref: anchor,
          class: normalizeClass(["d3-tool", { "is-on": open.value }]),
          title: unref(t)(`d3.mode.${unref(state).mode}`),
          onClick: _cache[0] || (_cache[0] = ($event) => open.value = !open.value)
        }, [
          unref(state).mode === "translate" ? (openBlock(), createBlock(unref(IconSelect), { key: 0 })) : unref(state).mode === "rotate" ? (openBlock(), createBlock(unref(IconRotate), {
            key: 1,
            size: 20
          })) : (openBlock(), createBlock(unref(IconScale), {
            key: 2,
            size: 20
          }))
        ], 10, _hoisted_2$2),
        createVNode(_sfc_main$1c, {
          anchor: anchor.value,
          open: open.value,
          placement: "top",
          class: "d3-menu",
          onClose: _cache[1] || (_cache[1] = ($event) => open.value = false)
        }, {
          default: withCtx(() => [
            (openBlock(), createElementBlock(Fragment, null, renderList(MODES, (m) => {
              return createBaseVNode("button", {
                key: m.id,
                class: normalizeClass(["cr-menu-item", { "is-on": unref(state).mode === m.id }]),
                onClick: ($event) => pick(m.id)
              }, [
                (openBlock(), createBlock(resolveDynamicComponent(m.icon))),
                createBaseVNode("span", null, toDisplayString(unref(t)(`d3.mode.${m.id}`)), 1),
                createBaseVNode("kbd", null, toDisplayString(m.key), 1)
              ], 10, _hoisted_3$2);
            }), 64))
          ]),
          _: 1
        }, 8, ["anchor", "open"]),
        createBaseVNode("button", {
          class: "d3-tool",
          disabled: unref(state).uploading || !((_a = unref(state).composition) == null ? void 0 : _a.cameras.length),
          title: unref(t)("d3.screenshot"),
          onClick: shoot
        }, [
          unref(state).uploading ? (openBlock(), createElementBlock("span", _hoisted_5$2)) : (openBlock(), createBlock(unref(IconShot), {
            key: 1,
            size: 20
          }))
        ], 8, _hoisted_4$2),
        createBaseVNode("button", {
          class: normalizeClass(["d3-tool", { "is-on": unref(timeline) }]),
          title: unref(t)("d3t.timeline"),
          onClick: _cache[2] || (_cache[2] = ($event) => unref(useTimeline).getState().set({ open: !unref(timeline), picked: null }))
        }, [
          createVNode(unref(IconTimeline))
        ], 10, _hoisted_6$2)
      ]);
    };
  }
});
const _hoisted_1$1 = { class: "d3-viewswitch" };
const _hoisted_2$1 = ["disabled"];
const _hoisted_3$1 = {
  key: 1,
  class: "d3-missing"
};
const _hoisted_4$1 = { class: "d3-bottom" };
const _hoisted_5$1 = ["title", "aria-label"];
const _hoisted_6$1 = {
  key: 2,
  class: "d3-toast is-busy"
};
const _sfc_main$1 = /* @__PURE__ */ defineComponent({
  __name: "Viewport",
  setup(__props) {
    function withPanorama(c, nodeId) {
      if (c.environment.panoramaUrl) return c;
      const pano = connectedPanorama(nodeId);
      return pano ? { ...c, environment: { ...c.environment, panoramaUrl: pano.url } } : c;
    }
    const host = ref(null);
    const state = useDirector();
    const missing = ref(false);
    const expanded = ref(false);
    let dispose = () => {
    };
    onMounted(() => {
      const e = new DirectorEngine(host.value, {
        pick: (id, additive) => {
          const { selected, select, composition: c } = useDirector.getState();
          if (c) select(pickSelection(c, selected, id, additive));
        },
        pickMember: (id) => useDirector.getState().select([id]),
        transform: applyTransform,
        view: () => {
          missing.value = assets.missing;
        },
        modelFailed: () => useDirector.getState().notify(t("d3.modelFailed"))
      });
      useDirector.setState({ engine: e });
      const sync = (s = useDirector.getState()) => {
        if (!s.composition || !s.nodeId) return;
        e.setAspect(s.composition.aspectRatio);
        e.applyComposition(withPanorama(s.composition, s.nodeId));
        e.setSelection(expandGroups(s.composition, s.selected));
        const character = s.selected.length === 1 && s.composition.characters.some((c) => c.id === s.selected[0]);
        e.showJoints(character && s.tab === "pose" ? s.selected[0] : null);
        e.setTransformMode(s.mode);
        e.setLabels(s.labels);
        e.setSnap(s.snap);
        e.setView(shownView(s));
      };
      sync();
      const stops = [
        useDirector.subscribe((s, prev) => {
          const changed = s.composition !== prev.composition || s.selected !== prev.selected || s.tab !== prev.tab || s.mode !== prev.mode || s.labels !== prev.labels || s.snap !== prev.snap || s.view !== prev.view || s.activeCamera !== prev.activeCamera;
          if (changed) sync(s);
        }),
        useReel.subscribe(() => sync()),
        useLookThrough.subscribe(() => e.setView(shownView())),
        watchPreview(),
        () => e.dispose()
      ];
      dispose = () => stops.forEach((stop) => stop());
    });
    onBeforeUnmount(() => dispose());
    return (_ctx, _cache) => {
      var _a;
      return openBlock(), createElementBlock("div", {
        class: "d3-viewport",
        onPointermove: _cache[4] || (_cache[4] = ($event) => Object.assign(unref(pointer), { x: $event.clientX, y: $event.clientY, inside: true })),
        onPointerleave: _cache[5] || (_cache[5] = ($event) => unref(pointer).inside = false)
      }, [
        createBaseVNode("div", {
          ref_key: "host",
          ref: host,
          class: "d3-canvas-host"
        }, null, 512),
        createVNode(_sfc_main$4),
        createBaseVNode("div", _hoisted_1$1, [
          createBaseVNode("button", {
            class: normalizeClass({ "is-on": unref(state).view === "director" }),
            onClick: _cache[0] || (_cache[0] = ($event) => unref(switchView)("director"))
          }, toDisplayString(unref(t)("d3.directorView")), 3),
          createBaseVNode("button", {
            class: normalizeClass({ "is-on": unref(state).view === "camera" }),
            disabled: !((_a = unref(state).composition) == null ? void 0 : _a.cameras.length),
            onClick: _cache[1] || (_cache[1] = ($event) => unref(switchView)("camera"))
          }, toDisplayString(unref(t)("d3.cameraView")), 11, _hoisted_2$1)
        ]),
        unref(state).engine ? (openBlock(), createBlock(_sfc_main$3, {
          key: 0,
          engine: unref(state).engine
        }, null, 8, ["engine"])) : createCommentVNode("", true),
        missing.value ? (openBlock(), createElementBlock("div", _hoisted_3$1, toDisplayString(unref(t)("d3.assetsMissing")), 1)) : createCommentVNode("", true),
        createBaseVNode("div", _hoisted_4$1, [
          expanded.value ? (openBlock(), createElementBlock("button", {
            key: 0,
            class: "d3-tools-folded",
            title: unref(t)("d3t.collapseComposer"),
            "aria-label": unref(t)("d3t.collapseComposer"),
            onClick: _cache[2] || (_cache[2] = ($event) => expanded.value = false)
          }, [
            createVNode(unref(IconChevronRight), { size: 16 })
          ], 8, _hoisted_5$1)) : (openBlock(), createBlock(_sfc_main$2, { key: 1 })),
          createVNode(_sfc_main$5, {
            expanded: expanded.value,
            "on-expand": () => expanded.value = true
          }, null, 8, ["expanded", "on-expand"])
        ]),
        unref(state).rendering !== null ? (openBlock(), createElementBlock("div", _hoisted_6$1, [
          _cache[6] || (_cache[6] = createBaseVNode("span", { class: "cr-spinner cr-spinner-xs" }, null, -1)),
          createTextVNode(toDisplayString(unref(t)("d3g.rendering", Math.round(unref(state).rendering * 100))), 1)
        ])) : createCommentVNode("", true),
        unref(state).rendering === null && unref(state).toast ? (openBlock(), createElementBlock("div", {
          key: 3,
          class: normalizeClass(["d3-toast", { "has-action": unref(state).toastAction }])
        }, [
          createTextVNode(toDisplayString(unref(state).toast) + " ", 1),
          unref(state).toastAction ? (openBlock(), createElementBlock("button", {
            key: 0,
            onClick: _cache[3] || (_cache[3] = //@ts-ignore
            (...args) => unref(state).toastAction.run && unref(state).toastAction.run(...args))
          }, toDisplayString(unref(state).toastAction.label), 1)) : createCommentVNode("", true)
        ], 2)) : createCommentVNode("", true)
      ], 32);
    };
  }
});
const _hoisted_1 = { class: "d3-main" };
const _hoisted_2 = { class: "d3-left-head" };
const _hoisted_3 = ["title"];
const _hoisted_4 = ["title"];
const _hoisted_5 = ["title"];
const _hoisted_6 = { class: "d3-left-body" };
const _hoisted_7 = { class: "d3-nav" };
const _hoisted_8 = ["title", "onClick"];
const _hoisted_9 = {
  key: 0,
  class: "d3-panel"
};
const _hoisted_10 = { class: "d3-panel-title" };
const SAVE_MS = 400;
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "Editor",
  props: {
    onClose: { type: Function }
  },
  setup(__props) {
    const props = __props;
    const NAV = [
      { id: "scene", icon: IconLayers },
      { id: "character", icon: IconCharacterNav },
      { id: "camera", icon: IconCameraNav },
      { id: "panorama", icon: IconPanoramaNav },
      { id: "aspect", icon: IconAspect },
      { id: "code", icon: IconCodeNav }
    ];
    const PANELS = {
      scene: _sfc_main$k,
      character: _sfc_main$Y,
      camera: _sfc_main$17,
      panorama: _sfc_main$U,
      aspect: _sfc_main$X,
      code: _sfc_main$W
    };
    const root = ref(null);
    const state = useDirector();
    const timeline = useTimeline((s) => s.open);
    const name = computed(() => {
      var _a;
      return state.value.nodeId ? (_a = nodeById(state.value.nodeId)) == null ? void 0 : _a.data.name : "";
    });
    let pending = null;
    const save = useTimeoutFn(() => {
      if (pending) saveComposition(pending.id, pending.composition);
    }, SAVE_MS, { immediate: false });
    const stop = useDirector.subscribe((s, prev) => {
      if (s.composition === prev.composition || s.dragging || !s.composition || !s.nodeId) return;
      pending = { id: s.nodeId, composition: s.composition };
      save.start();
    });
    watch([() => state.value.engine, () => {
      var _a;
      return (_a = state.value.composition) == null ? void 0 : _a.plugin;
    }], ([engine]) => syncPlugin(engine, useDirector.getState().composition), { immediate: true });
    watch(state, () => {
      var _a;
      if (document.activeElement === document.body) (_a = root.value) == null ? void 0 : _a.focus();
    }, { flush: "post" });
    onMounted(() => {
      var _a;
      return (_a = root.value) == null ? void 0 : _a.focus();
    });
    onBeforeUnmount(() => {
      stop();
      save.stop();
      closePlugin();
    });
    function blur(e) {
      if (!e.currentTarget.contains(e.relatedTarget)) walkUp(null);
    }
    let closing = false;
    async function close() {
      const { engine, composition, nodeId: id, uploading, notify } = useDirector.getState();
      if (uploading) return notify(t("d3.shotUploading"));
      if (closing) return;
      closing = true;
      if (engine && composition && id) {
        saveComposition(id, composition);
        const shot = coverShot(engine, id, composition, { ...engine.viewCamera(), fov: engine.editorCamera.fov });
        if (shot) {
          attempt(shot.then((blob) => saveCover(id, composition, blob)));
          await shot.catch(() => void 0);
        }
      }
      props.onClose();
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", {
        ref_key: "root",
        ref: root,
        class: "d3-editor d3-scope",
        tabindex: "-1",
        onKeydown: _cache[1] || (_cache[1] = //@ts-ignore
        (...args) => unref(onKey) && unref(onKey)(...args)),
        onKeyup: _cache[2] || (_cache[2] = //@ts-ignore
        (...args) => unref(onKeyUp) && unref(onKeyUp)(...args)),
        onPaste: _cache[3] || (_cache[3] = withModifiers(() => {
        }, ["stop"])),
        onCopy: _cache[4] || (_cache[4] = withModifiers(() => {
        }, ["stop"])),
        onCut: _cache[5] || (_cache[5] = withModifiers(() => {
        }, ["stop"])),
        onFocusout: blur
      }, [
        createBaseVNode("div", _hoisted_1, [
          createBaseVNode("aside", {
            class: normalizeClass(["d3-left", { "is-collapsed": !unref(state).navOpen }])
          }, [
            createBaseVNode("header", _hoisted_2, [
              createBaseVNode("button", {
                class: "d3-icon-btn",
                title: unref(t)("d3.close"),
                onClick: close
              }, [
                createVNode(unref(IconClose), { size: 18 })
              ], 8, _hoisted_3),
              unref(state).navOpen ? (openBlock(), createElementBlock("b", {
                key: 0,
                title: name.value
              }, toDisplayString(unref(t)("d3.title")), 9, _hoisted_4)) : createCommentVNode("", true),
              createBaseVNode("button", {
                class: "d3-icon-btn d3-collapse",
                title: unref(t)("d3.collapse"),
                onClick: _cache[0] || (_cache[0] = ($event) => unref(useDirector).setState({ navOpen: !unref(state).navOpen }))
              }, [
                createVNode(unref(IconPanel), { size: 18 })
              ], 8, _hoisted_5)
            ]),
            createBaseVNode("div", _hoisted_6, [
              createBaseVNode("nav", _hoisted_7, [
                (openBlock(), createElementBlock(Fragment, null, renderList(NAV, (n, i) => {
                  return createBaseVNode("div", {
                    key: n.id,
                    class: normalizeClass({ "d3-nav-first": i === 0 })
                  }, [
                    createBaseVNode("button", {
                      class: normalizeClass(["d3-nav-btn", { "is-on": unref(state).nav === n.id && unref(state).navOpen }]),
                      title: unref(t)(`d3.nav.${n.id}`),
                      onClick: ($event) => unref(useDirector).setState({ nav: n.id, navOpen: true })
                    }, [
                      (openBlock(), createBlock(resolveDynamicComponent(n.icon), { size: 20 }))
                    ], 10, _hoisted_8)
                  ], 2);
                }), 64)),
                createVNode(_sfc_main$18),
                _cache[6] || (_cache[6] = createBaseVNode("span", { class: "d3-nav-fill" }, null, -1)),
                createVNode(_sfc_main$1b)
              ]),
              unref(state).navOpen ? (openBlock(), createElementBlock("section", _hoisted_9, [
                createBaseVNode("div", _hoisted_10, toDisplayString(unref(t)(`d3.nav.${unref(state).nav}`)), 1),
                (openBlock(), createBlock(resolveDynamicComponent(PANELS[unref(state).nav])))
              ])) : createCommentVNode("", true)
            ])
          ], 2),
          createVNode(_sfc_main$1),
          createVNode(_sfc_main$q)
        ]),
        unref(timeline) ? (openBlock(), createBlock(_sfc_main$8, { key: 0 })) : createCommentVNode("", true),
        createVNode(_sfc_main$j),
        _cache[7] || (_cache[7] = createBaseVNode("div", { class: "d3-portal" }, null, -1))
      ], 544);
    };
  }
});
export {
  _sfc_main as default
};
//# sourceMappingURL=Editor-Dc7Sl13H.mjs.map
