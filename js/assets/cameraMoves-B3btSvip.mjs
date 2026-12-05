import { de as moveHandle, bT as bezierPointsOf, bH as anchorRatio, eA as upsertKey, eb as splitAt, dU as sameTime, da as mainCamera, dV as sampleComposition, dh as newCharacterTrack, dk as newId, dl as newPropTrack, dg as newCameraTrack, az as MAIN_CAMERA_TRACK_ID, bX as call, e0 as send, bJ as api, bZ as canvasBlob, c7 as create, e$ as useTimeline, eG as useDirector, aA as MAX_DURATION, ef as t, eW as useReel, cz as feedsDownstream, bS as besideSource, ea as sizeFor, ew as uploadFile, db as makePath, eq as trackPath } from "./main-YpDvHWfs.mjs";
const ZERO = { x: 0, y: 0, z: 0 };
const r3$1 = (v) => Math.round(v * 1e3) / 1e3;
const r6 = (v) => Math.round(v * 1e6) / 1e6;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const same$1 = (a, b) => Math.abs(a.x - b.x) < 1e-3 && Math.abs(a.y - b.y) < 1e-3 && Math.abs(a.z - b.z) < 1e-3;
const isClosed = (points) => points.length > 2 && same$1(points[0].anchor, points[points.length - 1].anchor);
const anchorTimes = (path) => {
  const points = bezierPointsOf(path);
  return points.map((_, i) => r3$1(path.start + (path.end - path.start) * anchorRatio(points, i)));
};
const positionTimes = (keys) => keys.filter((k) => k.position).map((k) => k.time).sort((a, b) => a - b);
function timed(path, points, ratios) {
  let floor = 0;
  const next = points.map((p, i) => ({ ...p, timeRatio: floor = r6(Math.max(floor, clamp01(ratios[i]))) }));
  return { ...path, bezierPoints: next, points: next.map((p) => p.anchor) };
}
function retime(path, times) {
  const points = bezierPointsOf(path);
  if (points.length < 2 || times.length < 2) return path;
  const old = anchorTimes(path);
  const start = Math.min(path.start, times[0]);
  const end = Math.max(path.end, times[times.length - 1]);
  const span = Math.max(end - start, 1e-6);
  return timed({ ...path, start, end }, points, points.map((_, i) => ((times[i] ?? old[i]) - start) / span));
}
function placeAt(path, time, position, baseY) {
  let points = bezierPointsOf(path);
  if (points.length < 2) return path;
  const span = Math.max(path.end - path.start, 1e-6);
  const ratio = clamp01((time - path.start) / span);
  const o = path.offset ?? ZERO;
  const to = { x: r3$1(position.x - o.x), y: r3$1(position.y - baseY - o.y), z: r3$1(position.z - o.z) };
  let ratios = points.map((_, i) => anchorRatio(points, i));
  let index = ratios.findIndex((r) => Math.abs(r - ratio) <= 0.05 / span);
  if (index < 0) {
    let i = 0;
    while (i < ratios.length - 2 && ratios[i + 1] <= ratio) i++;
    const split = splitAt(points, i, clamp01((ratio - ratios[i]) / Math.max(ratios[i + 1] - ratios[i], 1e-6)));
    [points, index, ratios] = [split.points, split.index, [...ratios.slice(0, i + 1), ratio, ...ratios.slice(i + 1)]];
  }
  return timed(path, moveAnchor(points, index, to), ratios);
}
function moveAnchor(points, index, to) {
  const ends = isClosed(points) && (index === 0 || index === points.length - 1);
  return points.map((p, i) => i === index || ends && (i === 0 || i === points.length - 1) ? moveHandle(p, "anchor", to) : p);
}
function pathKeys(keys, path, baseY) {
  const o = path.offset ?? ZERO;
  const times = anchorTimes(path);
  const rest = keys.map((k) => k.position ? { ...k, position: void 0 } : k).filter((k) => Object.entries(k).some(([f, v]) => f !== "time" && v !== void 0));
  return bezierPointsOf(path).reduce(
    (acc, p, i) => upsertKey(acc, { time: times[i], position: { x: r3$1(p.anchor.x + o.x), y: r3$1(baseY + p.anchor.y + o.y), z: r3$1(p.anchor.z + o.z) } }),
    rest
  );
}
const LISTS = { character: "characterTracks", prop: "propTracks", group: "groupTracks", camera: "cameraTracks" };
function tracksOf(tl) {
  return [
    ...tl.groupTracks.map((track) => ({ kind: "group", track })),
    ...tl.characterTracks.map((track) => ({ kind: "character", track })),
    ...tl.propTracks.map((track) => ({ kind: "prop", track })),
    ...tl.cameraTracks.map((track) => ({ kind: "camera", track }))
  ];
}
const trackFor = (tl, targetId) => tracksOf(tl).find((r) => r.track.targetId === targetId);
function withTimeline(c, patch) {
  return { ...c, animation: { ...c.animation, ...patch } };
}
function replaceTrack(c, kind, track) {
  const key2 = LISTS[kind];
  const list = c.animation[key2];
  const next = list.some((tr) => tr.id === track.id) ? list.map((tr) => tr.id === track.id ? track : tr) : [...list, track];
  return withTimeline(c, { [key2]: next });
}
function trackKind(c, targetId) {
  const kind = c.characters.some((e) => e.id === targetId) ? "character" : c.props.some((e) => e.id === targetId) ? "prop" : c.cameras.some((e) => e.id === targetId) ? "camera" : c.characterGroups.some((e) => e.id === targetId) ? "group" : void 0;
  return kind ?? null;
}
const keyable = (c, id) => {
  var _a;
  return !c.cameras.some((e) => e.id === id) || ((_a = mainCamera(c)) == null ? void 0 : _a.id) === id;
};
function ensureTrack(c, targetId, cameraName) {
  const found = trackFor(c.animation, targetId);
  if (found) return [c, found];
  const kind = trackKind(c, targetId);
  if (!kind) return null;
  if (kind === "camera") {
    if (!keyable(c, targetId)) return null;
    const track2 = newCameraTrack(targetId, cameraName, MAIN_CAMERA_TRACK_ID);
    return [withTimeline(c, { cameraTracks: [track2], activeCameraTrackId: track2.id }), { kind, track: track2 }];
  }
  const track = kind === "character" ? newCharacterTrack(targetId, newId()) : newPropTrack(targetId, newId());
  return [replaceTrack(c, kind, track), { kind, track }];
}
function newTrack(c, targetId, cameraName) {
  const made = ensureTrack(c, targetId, cameraName);
  if ((made == null ? void 0 : made[1].kind) !== "group") return made;
  const next = setKey(made[0], targetId, ["position"], 0, cameraName);
  return [next, trackFor(next.animation, targetId)];
}
function groupCenter(c, id) {
  var _a;
  const members = ((_a = c.characterGroups.find((g) => g.id === id)) == null ? void 0 : _a.members) ?? [];
  const points = members.map((m) => {
    var _a2;
    return (_a2 = [...c.characters, ...c.props, ...c.emptyObjects].find((e) => e.id === m.id)) == null ? void 0 : _a2.position;
  }).filter((p) => !!p);
  if (!points.length) return null;
  return { x: points.reduce((s, p) => s + p.x, 0) / points.length, y: points.reduce((s, p) => s + p.y, 0) / points.length, z: points.reduce((s, p) => s + p.z, 0) / points.length };
}
function keyValues(c, targetId, props) {
  const ch = c.characters.find((e) => e.id === targetId);
  const prop = c.props.find((e) => e.id === targetId);
  const cam = c.cameras.find((e) => e.id === targetId);
  const out = {};
  for (const p of props) {
    if (p === "pose" && ch) out.jointAngles = ch.jointAngles;
    else if (cam && p === "position" && cam.followTargetId) out.position = cam.followOffset;
    else if (cam && (p === "position" || p === "lookAt" || p === "fov")) out[p] = cam[p];
    else if (cam && p === "quaternion" && cam.cameraQuaternion) out.quaternion = cam.cameraQuaternion;
    else if ((ch ?? prop) && (p === "position" || p === "rotation" || p === "scale")) out[p] = (ch ?? prop)[p];
    else if (p === "position" && c.characterGroups.some((g) => g.id === targetId)) out.position = groupCenter(c, targetId);
  }
  return out;
}
function setKey(c, targetId, props, time, cameraName, values) {
  const made = ensureTrack(c, targetId, cameraName);
  if (!made) return c;
  const [next, { kind, track }] = made;
  const v = values ?? keyValues(sampleComposition(next, time), targetId, props);
  if (kind === "character") {
    const tr2 = track;
    const { jointAngles, ...transform } = v;
    let out = tr2;
    if (Object.keys(transform).length) out = { ...out, transformKeyframes: upsertKey(out.transformKeyframes, { time, ...transform }) };
    if (jointAngles) out = { ...out, poseKeyframes: upsertKey(out.poseKeyframes, { time, jointAngles }) };
    return replaceTrack(next, kind, out);
  }
  const tr = track;
  return replaceTrack(next, kind, { ...tr, keyframes: upsertKey(tr.keyframes, { time, ...v }) });
}
const strip = (keys, time, prop) => keys.map((k) => time === null || sameTime(k.time, time) ? { ...k, [prop]: void 0 } : k).filter((k) => Object.entries(k).some(([f, v]) => f !== "time" && v !== void 0));
function deleteKey(c, ref, prop, time) {
  if (ref.kind === "character") {
    const tr2 = ref.track;
    return replaceTrack(c, "character", prop === "pose" ? { ...tr2, poseKeyframes: tr2.poseKeyframes.filter((k) => !sameTime(k.time, time)) } : { ...tr2, transformKeyframes: strip(tr2.transformKeyframes, time, prop) });
  }
  const tr = ref.track;
  return replaceTrack(c, ref.kind, { ...tr, keyframes: strip(tr.keyframes, time, prop) });
}
function deleteKeysAt(c, ref, time) {
  const keep = (keys) => keys.filter((k) => !sameTime(k.time, time));
  if (ref.kind === "character") {
    const tr2 = ref.track;
    return replaceTrack(c, "character", { ...tr2, transformKeyframes: keep(tr2.transformKeyframes), poseKeyframes: keep(tr2.poseKeyframes) });
  }
  const tr = ref.track;
  return replaceTrack(c, ref.kind, { ...tr, keyframes: keep(tr.keyframes) });
}
function deleteProperty(c, ref, prop) {
  var _a;
  const tr = ref.track;
  const next = replaceTrack(c, ref.kind, ref.kind !== "character" ? { ...tr, keyframes: strip(tr.keyframes, null, prop) } : prop === "pose" ? { ...tr, poseKeyframes: [] } : { ...tr, transformKeyframes: strip(tr.transformKeyframes, null, prop) });
  if (prop !== "position" || !(tr.motionPathId || tr.motionPath)) return next;
  const left = trackFor(next.animation, tr.targetId).track;
  const segments = (_a = left.speedCurveSegments) == null ? void 0 : _a.filter((seg) => seg.propertyKey !== "position");
  return replaceTrack(
    withTimeline(next, { motionPaths: next.animation.motionPaths.filter((p) => p.id !== tr.motionPathId) }),
    ref.kind,
    { ...left, motionPathId: void 0, motionPath: void 0, speedCurveSegments: segments }
  );
}
function moveWhole(keys, from, to) {
  const key2 = keys.find((k) => sameTime(k.time, from));
  return key2 ? upsertKey(keys.filter((k) => k !== key2), { ...key2, time: to }) : keys;
}
function moveField(keys, from, to, field) {
  var _a;
  const value = (_a = keys.find((k) => sameTime(k.time, from))) == null ? void 0 : _a[field];
  return value === void 0 ? keys : upsertKey(strip(keys, from, field), { time: to, [field]: value });
}
function movedKeys(c, ref, from, to, prop) {
  if (ref.kind === "character") {
    const tr2 = ref.track;
    const transform = prop === "pose" ? tr2.transformKeyframes : prop ? moveField(tr2.transformKeyframes, from, to, prop) : moveWhole(tr2.transformKeyframes, from, to);
    const poses = !prop || prop === "pose" ? moveWhole(tr2.poseKeyframes, from, to) : tr2.poseKeyframes;
    return [replaceTrack(c, "character", { ...tr2, transformKeyframes: transform, poseKeyframes: poses }), transform];
  }
  const tr = ref.track;
  const keys = tr.keyframes;
  const moved = prop && ref.kind !== "camera" ? moveField(keys, from, to, prop) : moveWhole(keys, from, to);
  return [replaceTrack(c, ref.kind, { ...tr, keyframes: moved }), moved];
}
function moveKey(c, ref, from, to, prop) {
  const [next, keys] = movedKeys(c, ref, from, to, prop);
  const id = ref.track.motionPathId;
  if (!id || prop && prop !== "position" && ref.kind !== "camera") return next;
  return withTimeline(next, { motionPaths: next.animation.motionPaths.map((p) => p.id === id ? retime(p, positionTimes(keys)) : p) });
}
function removeTrack(c, ref) {
  var _a;
  const key2 = LISTS[ref.kind];
  const tl = c.animation;
  const first = ref.kind === "character" ? (_a = ref.track.transformKeyframes.find((k) => k.position)) == null ? void 0 : _a.position : void 0;
  const base = first ? { ...c, characters: c.characters.map((e) => e.id === ref.track.targetId ? { ...e, position: { ...first } } : e) } : c;
  return withTimeline(base, {
    [key2]: tl[key2].filter((tr) => tr.id !== ref.track.id),
    motionPaths: tl.motionPaths.filter((p) => p.id !== ref.track.motionPathId)
  });
}
function patchTrack(c, ref, patch) {
  return replaceTrack(c, ref.kind, { ...ref.track, ...patch });
}
function setSpeedCurve(c, ref, prop, span, curve) {
  const rest = (ref.track.speedCurveSegments ?? []).filter((s) => !(s.propertyKey === prop && sameTime(s.start, span[0]) && sameTime(s.end, span[1])));
  return patchTrack(c, ref, { speedCurve: void 0, speedCurveSegments: [...rest, { propertyKey: prop, start: span[0], end: span[1], curve }] });
}
function keyTimes(ref, prop) {
  if (ref.kind === "character") {
    const tr = ref.track;
    return prop === "pose" ? tr.poseKeyframes.map((k) => k.time) : tr.transformKeyframes.filter((k) => k[prop] !== void 0).map((k) => k.time);
  }
  return ref.track.keyframes.filter((k) => k[prop] !== void 0).map((k) => k.time);
}
const snap = (v, step, min = step) => Math.max(min, Math.round(v / step) * step);
const TIMESCALE = 9e4;
const u8 = (n) => [n & 255];
const u16 = (n) => [n >> 8 & 255, n & 255];
const u32 = (n) => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255];
const ascii = (s) => Array.from(s, (c) => c.charCodeAt(0));
const zeros = (n) => Array.from({ length: n }, () => 0);
function concat(parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
function box(type, ...parts) {
  const body = concat(parts);
  return concat([u32(body.length + 8), ascii(type), body]);
}
const full = (type, version, flags, ...parts) => box(type, u8(version), [flags >> 16 & 255, flags >> 8 & 255, flags & 255], ...parts);
const COLR = box("colr", ascii("nclx"), u16(1), u16(13), u16(1), u8(0));
const MATRIX = [...u32(65536), ...u32(0), ...u32(0), ...u32(0), ...u32(65536), ...u32(0), ...u32(0), ...u32(0), ...u32(1073741824)];
function moov(samples, avcc, width, height, fps, offset) {
  const delta = Math.round(TIMESCALE / fps);
  const duration = delta * samples.length;
  const ms = Math.round(duration / TIMESCALE * 1e3);
  const keys = samples.flatMap((s, i) => s.key ? [i + 1] : []);
  const avc1 = box("avc1", zeros(6), u16(1), zeros(16), u16(width), u16(height), u32(4718592), u32(4718592), u32(0), u16(1), zeros(32), u16(24), u16(65535), box("avcC", avcc), COLR);
  const stbl = box(
    "stbl",
    full("stsd", 0, 0, u32(1), avc1),
    full("stts", 0, 0, u32(1), u32(samples.length), u32(delta)),
    full("stss", 0, 0, u32(keys.length), ...keys.map(u32)),
    full("stsc", 0, 0, u32(1), u32(1), u32(samples.length), u32(1)),
    full("stsz", 0, 0, u32(0), u32(samples.length), ...samples.map((s) => u32(s.data.length))),
    full("stco", 0, 0, u32(1), u32(offset))
  );
  const minf = box("minf", full("vmhd", 0, 1, zeros(8)), box("dinf", full("dref", 0, 0, u32(1), full("url ", 0, 1))), stbl);
  const mdia = box(
    "mdia",
    full("mdhd", 0, 0, u32(0), u32(0), u32(TIMESCALE), u32(duration), u16(21956), u16(0)),
    full("hdlr", 0, 0, u32(0), ascii("vide"), zeros(12), ascii("VideoHandler"), [0]),
    minf
  );
  const trak = box("trak", full("tkhd", 0, 3, u32(0), u32(0), u32(1), u32(0), u32(ms), zeros(8), u16(0), u16(0), u16(0), u16(0), MATRIX, u32(width << 16), u32(height << 16)), mdia);
  return box("moov", full("mvhd", 0, 0, u32(0), u32(0), u32(1e3), u32(ms), u32(65536), u16(256), zeros(10), MATRIX, zeros(24), u32(2)), trak);
}
function muxMp4(samples, avcc, width, height, fps) {
  const ftyp = box("ftyp", ascii("isom"), u32(512), ascii("isomiso2avc1mp41"));
  const size = moov(samples, avcc, width, height, fps, 0).length;
  const head = moov(samples, avcc, width, height, fps, ftyp.length + size + 8);
  const payload = samples.reduce((n, s) => n + s.data.length, 0);
  return new Blob([ftyp, head, new Uint8Array(u32(payload + 8)), new Uint8Array(ascii("mdat")), ...samples.map((s) => s.data)], { type: "video/mp4" });
}
const LEVELS = [
  [99, 64e3, 10],
  [396, 192e3, 11],
  [396, 384e3, 12],
  [396, 768e3, 13],
  [396, 2e6, 20],
  [792, 4e6, 21],
  [1620, 4e6, 22],
  [1620, 1e7, 30],
  [3600, 14e6, 31],
  [5120, 2e7, 32],
  [8192, 2e7, 40],
  [8192, 5e7, 41],
  [8704, 5e7, 42],
  [22080, 135e6, 50],
  [36864, 24e7, 51],
  [36864, 24e7, 52]
];
function encoderConfig(width, height, fps) {
  const bitrate = Math.ceil(3e6 * (width * height / (1920 * 1080)) ** 0.95 * 2 / 1e3) * 1e3;
  const blocks = Math.ceil(width / 16) * Math.ceil(height / 16);
  const level = (LEVELS.find(([most, rate]) => blocks <= most && bitrate <= rate) ?? LEVELS.at(-1))[2];
  return { codec: `avc1.6400${level.toString(16).padStart(2, "0")}`, width, height, framerate: fps, bitrate, avc: { format: "avc" } };
}
async function localConfig(width, height, fps) {
  if (typeof VideoEncoder === "undefined") return null;
  const config = encoderConfig(width, height, fps);
  const { supported } = await VideoEncoder.isConfigSupported(config).catch(() => ({ supported: false }));
  return supported ? config : null;
}
const frameCount = (duration, fps) => Math.max(1, Math.ceil(duration * fps));
async function eachFrame({ width, height, fps, duration, render, onFrame }, take) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const total = frameCount(duration, fps);
  for (let i = 0; i < total; i++) {
    const source = await render(i / fps);
    ctx.fillStyle = "#060608";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(source, 0, 0, width, height);
    await take(canvas, i);
    onFrame == null ? void 0 : onFrame(i, total, canvas);
  }
  return total;
}
async function encodeHere(options, config) {
  const { width, height, fps } = options;
  const samples = [];
  let avcc = null;
  let failure = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      var _a;
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      samples.push({ data, key: chunk.type === "key" });
      const description = (_a = meta == null ? void 0 : meta.decoderConfig) == null ? void 0 : _a.description;
      if (description && !avcc) avcc = (ArrayBuffer.isView(description) ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength) : new Uint8Array(description)).slice();
    },
    error: (e) => {
      failure = e;
    }
  });
  encoder.configure(config);
  const step = 1e6 / fps;
  let total = 0;
  try {
    total = await eachFrame(options, async (canvas, i) => {
      if (failure) throw failure;
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i * step), duration: Math.round(step) });
      encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
      frame.close();
      while (encoder.encodeQueueSize > 4) await new Promise((r) => encoder.addEventListener("dequeue", r, { once: true }));
    });
    await encoder.flush();
  } finally {
    if (encoder.state !== "closed") encoder.close();
  }
  if (failure) throw failure;
  if (!avcc || samples.length !== total) throw new Error("mp4_encode_failed");
  return muxMp4(samples, avcc, width, height, fps);
}
async function encodeOnServer(options) {
  const { width, height, fps } = options;
  const { id } = await call("/comfytv/director3d/encode", send("POST", { width, height, fps, bitrate: encoderConfig(width, height, fps).bitrate }));
  try {
    await eachFrame(options, async (canvas) => {
      const res2 = await api(`/comfytv/director3d/encode/${id}/frame`, { method: "POST", body: await canvasBlob(canvas, "image/jpeg", 0.95) });
      if (!res2.ok) throw new Error("mp4_encode_failed");
    });
    const res = await api(`/comfytv/director3d/encode/${id}/finish`, { method: "POST" });
    if (!res.ok) throw new Error("mp4_encode_failed");
    return new Blob([await res.arrayBuffer()], { type: "video/mp4" });
  } catch (e) {
    void api(`/comfytv/director3d/encode/${id}`, { method: "DELETE" }).catch(() => {
    });
    throw e;
  }
}
async function recordCanvas(options) {
  const config = await localConfig(options.width, options.height, options.fps);
  return config ? encodeHere(options, config) : encodeOnServer(options);
}
const playbacks = /* @__PURE__ */ new WeakMap();
const timelineCamera = (c) => {
  var _a;
  return c && ((_a = mainCamera(c)) == null ? void 0 : _a.id);
};
const useLookThrough = create(() => ({ main: false }));
function shownView(s = useDirector.getState()) {
  const id = timelineCamera(s.composition);
  if (id && (useTimeline.getState().playing || s.view === "camera" && useLookThrough.getState().main)) return { kind: "camera", id };
  return s.view === "camera" && s.activeCamera ? { kind: "camera", id: s.activeCamera } : { kind: "director" };
}
function watchPreview() {
  const scrub = useTimeline.subscribe((s, prev) => {
    if (s.time !== prev.time && !s.playing && !prev.playing && s.exporting === null && useDirector.getState().view === "camera") useLookThrough.setState({ main: true });
  });
  const pick = useDirector.subscribe((s, prev) => {
    if (s.view !== prev.view || s.activeCamera !== prev.activeCamera) useLookThrough.setState({ main: false });
  });
  return () => {
    scrub();
    pick();
    useLookThrough.setState({ main: false });
  };
}
function lookThroughTimeline() {
  const { composition: c, view, engine } = useDirector.getState();
  const id = timelineCamera(c);
  if (!id) return () => {
  };
  if (view === "camera") {
    useLookThrough.setState({ main: true });
    return () => useLookThrough.setState({ main: false });
  }
  if (!engine) return () => {
  };
  const [position, target, fov] = [engine.editorCamera.position.clone(), engine.controls.target.clone(), engine.editorCamera.fov];
  engine.setView({ kind: "camera", id });
  return () => {
    if (useDirector.getState().view === "camera") return useLookThrough.setState({ main: false });
    engine.setView({ kind: "director" });
    engine.editorCamera.position.copy(position);
    engine.controls.target.copy(target);
    engine.editorCamera.fov = fov;
    engine.editorCamera.updateProjectionMatrix();
    engine.controls.update();
    engine.invalidate();
  };
}
class Playback {
  constructor(engine) {
    this.engine = engine;
    engine.sampler = sampleComposition;
  }
  static of(engine) {
    let p = playbacks.get(engine);
    if (!p) playbacks.set(engine, p = new Playback(engine));
    return p;
  }
  seek(time) {
    this.engine.sampleAt(time);
  }
}
const ASPECT_RATIOS = { "1:1": 1, "3:4": 3 / 4, "4:3": 4 / 3, "9:16": 9 / 16, "16:9": 16 / 9, "21:9": 21 / 9 };
const EXPORT_SIDES = [480, 720, 1080];
function exportSize(aspect, side = null) {
  const ar = aspect ?? 16 / 9;
  if (side) return shortSide(ar, side);
  if (Math.abs(ar - 16 / 9) < 1e-3) return { width: 1280, height: 720 };
  if (Math.abs(ar - 9 / 16) < 1e-3) return { width: 720, height: 1280 };
  if (Math.abs(ar - 1) < 1e-3) return { width: 1080, height: 1080 };
  if (Math.abs(ar - 4 / 3) < 1e-3) return { width: 1440, height: 1080 };
  return shortSide(ar, 720);
}
const shortSide = (ar, side) => ar >= 1 ? { width: snap(side * ar, 2), height: side } : { width: side, height: snap(side / ar, 2) };
class ExportError extends Error {
}
const VIDEO_SLOT = 1;
async function stage(key2, work) {
  try {
    return await work();
  } catch {
    throw new ExportError(t(key2));
  }
}
async function recordAnimation(engine, c, size, fps, onProgress, length = c.animation.duration, pass = (id, w, h) => engine.shots.render(id, w, h, "film")) {
  const playback = Playback.of(engine);
  engine.applyComposition(c);
  await engine.whenLoaded();
  const duration = Math.min(length, c.animation.duration, MAX_DURATION);
  const cameraId = mainCamera(c).id;
  const total = frameCount(duration, fps);
  const review = /* @__PURE__ */ new Set([0, Math.floor((total - 1) / 2), total - 1]);
  const reviewFrames = [];
  try {
    const blob = await recordCanvas({
      ...size,
      fps,
      duration,
      render: async (t2) => {
        playback.seek(t2);
        await engine.shots.prepare(cameraId, size.width, size.height);
        return pass(cameraId, size.width, size.height);
      },
      onFrame: (i, n, canvas) => {
        onProgress == null ? void 0 : onProgress((i + 1) / n);
        if (review.has(i)) reviewFrames.push(canvasBlob(canvas, "image/jpeg", 0.82));
      }
    }).catch(() => {
      throw new ExportError(t("d3t.recordFailed"));
    });
    return { blob, duration, ...size, reviewFrames: await Promise.all(reviewFrames) };
  } finally {
    engine.applyComposition(c);
  }
}
function addChild(directorId, kind, data) {
  const { addNode, link } = useReel.getState();
  const director = useReel.getState().nodes.find((n) => n.id === directorId);
  const id = addNode(kind, besideSource(director, ...sizeFor(data.aspect ?? 16 / 9)), data);
  link(directorId, id);
  return id;
}
async function videoToCanvas(directorId, rec) {
  const director = useReel.getState().nodes.find((n) => n.id === directorId);
  const url = await stage("d3t.uploadFailed", () => uploadFile(rec.blob, `3d-director-animation-${Date.now()}.mp4`));
  useReel.getState().patch(directorId, { video: url });
  if (feedsDownstream(directorId, VIDEO_SLOT)) return { id: directorId, url };
  const id = await stage("d3t.nodeFailed", () => addChild(directorId, "video", { outputs: [url], name: t("d3t.exportNode", director.data.name), aspect: rec.width / rec.height }));
  return { id, url };
}
const same = (a, b) => Math.abs(a.x - b.x) <= 1e-3 && Math.abs(a.y - b.y) <= 1e-3 && Math.abs(a.z - b.z) <= 1e-3;
const vertex = (anchors) => anchors.map((anchor) => ({ anchor, handleMode: "vertex" }));
function arcPoints(anchors, center) {
  if (anchors.length < 3) return null;
  const angles = [];
  const radii = [];
  for (const a of anchors) {
    const r = Math.hypot(a.x - center.x, a.z - center.z);
    if (r <= 0.03) return null;
    let angle = Math.atan2(a.z - center.z, a.x - center.x);
    const prev = angles.at(-1);
    if (prev !== void 0) {
      while (angle - prev > Math.PI) angle -= 2 * Math.PI;
      while (angle - prev <= -Math.PI) angle += 2 * Math.PI;
    }
    angles.push(angle);
    radii.push(r);
  }
  const sweep = Math.abs(angles.at(-1) - angles[0]);
  if (sweep < 0.45 * Math.PI || sweep > 2.1 * Math.PI) return null;
  const points = anchors.map((anchor) => ({ anchor, handleMode: "symmetric" }));
  for (let i = 0; i < points.length - 1; i++) {
    const d = angles[i + 1] - angles[i];
    if (Math.abs(d) <= 1e-6) continue;
    const k = 4 / 3 * Math.tan(d / 4);
    const [a, b] = [points[i].anchor, points[i + 1].anchor];
    const rise = (b.y - a.y) / 3;
    points[i].out = { x: a.x - Math.sin(angles[i]) * k * radii[i], y: a.y + rise, z: a.z + Math.cos(angles[i]) * k * radii[i] };
    points[i + 1].in = { x: b.x + Math.sin(angles[i + 1]) * k * radii[i + 1], y: b.y - rise, z: b.z - Math.cos(angles[i + 1]) * k * radii[i + 1] };
  }
  return points;
}
const steadyAim = (keys) => {
  var _a;
  const aim = (_a = keys.find((k) => k.lookAt)) == null ? void 0 : _a.lookAt;
  return aim && keys.every((k) => !k.lookAt || same(k.lookAt, aim)) ? aim : void 0;
};
function keyPath(keys, curve, name, offset) {
  const keyed = keys.filter((k) => k.position).sort((a, b) => a.time - b.time);
  if (keyed.length < 2) return void 0;
  const o = offset ?? { x: 0, y: 0, z: 0 };
  const anchors = keyed.map((k) => ({ x: k.position.x - o.x, y: k.position.y - o.y, z: k.position.z - o.z }));
  const aim = curve ? steadyAim(keyed) : void 0;
  const points = aim && arcPoints(anchors, { x: aim.x - o.x, y: aim.y - o.y, z: aim.z - o.z }) || vertex(anchors);
  const path = { ...makePath(points, keyed[0].time, Math.max(keyed[0].time + 0.1, keyed.at(-1).time), name), orientToPath: false, offset };
  return retime(path, keyed.map((k) => k.time));
}
function joinPaths(head, tail) {
  const [a, b] = [bezierPointsOf(head), bezierPointsOf(tail)];
  const [last, first] = [a.at(-1), b[0]];
  const joined = same(last.anchor, first.anchor);
  const points = joined ? [...a.slice(0, -1), { ...last, out: first.out, handleMode: first.out ? first.handleMode : last.handleMode }, ...b.slice(1)] : [...a, ...b];
  const times = [...anchorTimes(head), ...anchorTimes(tail).slice(joined ? 1 : 0)];
  const start = Math.min(head.start, tail.start);
  const end = Math.max(head.end, tail.end);
  return retime({ ...head, enabled: true, orientToPath: false, start, end, points: points.map((p) => p.anchor), bezierPoints: points }, times);
}
const MOVE_LENGTH = 2;
const CAMERA_MOVES = ["orbit", "halfArc", "pushIn", "pullOut", "pedestalUp", "truckRight", "spiralUp"];
const CURVED = ["orbit", "halfArc", "spiralUp"];
const r3 = (n) => Number.isFinite(n) ? Math.round(n * 1e3) / 1e3 : 0;
const rv = (v) => ({ x: r3(v.x), y: r3(v.y), z: r3(v.z) });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const mul = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const key = (time, position, lookAt, fov) => ({ time: r3(time), position: rv(position), lookAt: rv(lookAt), fov: r3(fov) });
const lift = (pose) => Math.max(0.75, 0.35 * Math.hypot(...Object.values(sub(pose.position, pose.lookAt))));
const steps = (n) => Array.from({ length: n }, (_, i) => i / Math.max(1, n - 1));
function around(pose, angle, rise = 0) {
  const d = sub(pose.position, pose.lookAt);
  const r = Math.hypot(d.x, d.z);
  if (r <= 1e-6) return rv({ ...pose.position, y: pose.position.y + rise });
  const a = Math.atan2(d.z, d.x) + angle;
  return rv({ x: pose.lookAt.x + Math.cos(a) * r, y: pose.position.y + rise, z: pose.lookAt.z + Math.sin(a) * r });
}
const along = (pose, k) => add(pose.lookAt, mul(sub(pose.position, pose.lookAt), k));
function cameraMove(move, pose, start, duration) {
  const h = Math.max(0, duration);
  const p = { position: rv(pose.position), lookAt: rv(pose.lookAt), fov: r3(pose.fov) };
  const pair = (end) => [key(start, p.position, p.lookAt, p.fov), key(start + h, end, p.lookAt, p.fov)];
  const orbit = (n, sweep, rise) => steps(n).map((k) => key(start + h * k, around(p, sweep * k, rise * k), p.lookAt, p.fov));
  const keyframes = (() => {
    switch (move) {
      case "orbit":
        return orbit(5, 2 * Math.PI, 0);
      case "halfArc":
        return orbit(4, Math.PI, 0);
      case "pushIn":
        return pair(along(p, 0.65));
      case "pullOut":
        return pair(along(p, 1.35));
      case "pedestalUp":
        return pair({ ...p.position, y: p.position.y + lift(p) });
      case "truckRight": {
        const f = sub(p.lookAt, p.position);
        const len = Math.hypot(f.x, f.z);
        const dir = len <= 1e-6 ? { x: 0, z: -1 } : { x: f.x / len, z: f.z / len };
        return pair(add(p.position, mul({ x: dir.z, y: 0, z: -dir.x }, lift(p))));
      }
      case "spiralUp":
        return orbit(5, 2 * Math.PI, lift(p));
    }
  })();
  return { keyframes, interpolation: CURVED.includes(move) ? "catmullRom" : "linear", end: r3(start + h) };
}
function applyCameraMove(c, move, append, time, cameraName, pathName) {
  var _a;
  const cameraId = mainCamera(c).id;
  const made = ensureTrack(c, cameraId, cameraName);
  if (!made) return null;
  const [base, { track }] = made;
  const tr = track;
  const last = tr.keyframes.at(-1);
  const start = r3(append && last ? last.time : Math.max(0, time));
  const end = r3(Math.min(MAX_DURATION, start + MOVE_LENGTH));
  if (end - start < 0.1) return null;
  const tl = base.animation;
  const cam = sampleComposition(base, start).cameras.find((e) => e.id === cameraId);
  const result = cameraMove(move, { position: cam.position, lookAt: cam.lookAt, fov: cam.fov }, start, end - start);
  const keyframes = append && last ? result.keyframes.slice(1).reduce(upsertKey, tr.keyframes) : result.keyframes;
  const bound = trackPath(tr, tl.motionPaths);
  const before = append ? bound && bound.points.length >= 2 ? bound : keyPath(tr.keyframes, true, pathName) : void 0;
  const added = keyPath(result.keyframes, CURVED.includes(move), pathName, before && before === bound ? bound.offset : void 0);
  const path = before ? joinPaths(before, added) : added;
  const segments = (_a = tr.speedCurveSegments) == null ? void 0 : _a.filter((s) => !["position", "lookAt", "fov"].includes(s.propertyKey));
  const timed2 = withTimeline(base, { duration: Math.max(tl.duration, end), motionPaths: [...tl.motionPaths.filter((p) => p.id !== tr.motionPathId), path] });
  return [replaceTrack(timed2, "camera", {
    ...tr,
    keyframes,
    interpolation: result.interpolation,
    motionPathId: path.id,
    motionPath: void 0,
    speedCurveSegments: (segments == null ? void 0 : segments.length) ? segments : void 0,
    motionPathStart: void 0,
    motionPathEnd: void 0,
    motionPathOffset: void 0
  }), start];
}
export {
  ASPECT_RATIOS as A,
  shortSide as B,
  CAMERA_MOVES as C,
  shownView as D,
  EXPORT_SIDES as E,
  trackFor as F,
  trackKind as G,
  tracksOf as H,
  useLookThrough as I,
  videoToCanvas as J,
  watchPreview as K,
  withTimeline as L,
  Playback as P,
  ExportError as a,
  addChild as b,
  applyCameraMove as c,
  cameraMove as d,
  deleteKey as e,
  deleteKeysAt as f,
  deleteProperty as g,
  ensureTrack as h,
  exportSize as i,
  groupCenter as j,
  isClosed as k,
  keyTimes as l,
  keyable as m,
  lookThroughTimeline as n,
  moveAnchor as o,
  moveKey as p,
  newTrack as q,
  pathKeys as r,
  placeAt as s,
  positionTimes as t,
  recordAnimation as u,
  removeTrack as v,
  replaceTrack as w,
  retime as x,
  setKey as y,
  setSpeedCurve as z
};
//# sourceMappingURL=cameraMoves-B3btSvip.mjs.map
