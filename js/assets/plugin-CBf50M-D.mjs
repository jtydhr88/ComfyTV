import { dr as nodeById, eJ as useDirector, dt as normalizeComposition, ei as t, eZ as useReel, c8 as create, V as Group, bh as THREE } from "./main-DjMPGUep.mjs";
const usePlugin = create(() => ({ status: "empty", error: "", agentAt: 0 }));
const TRUST_KEY = "comfytv.directorTrust";
const UNTRUSTED = "saved but not run: the user has to trust this project in the director Code panel first";
function trustKey() {
  let user = "";
  try {
    user = localStorage.getItem("Comfy.userId") ?? "";
  } catch {
    user = "";
  }
  return `${user}:${useReel.getState().id}`;
}
function trustList() {
  try {
    return JSON.parse(localStorage.getItem(TRUST_KEY) ?? "[]");
  } catch {
    return [];
  }
}
const isTrusted = () => trustList().includes(trustKey());
function setTrusted(on) {
  const key = trustKey();
  const next = trustList().filter((k) => k !== key);
  try {
    localStorage.setItem(TRUST_KEY, JSON.stringify(on ? [...next, key] : next));
  } catch {
    return false;
  }
  return isTrusted() === on;
}
let active = null;
let synced = null;
function closePlugin() {
  synced = null;
  stopPlugin();
}
function stopPlugin() {
  if (!active) return;
  const { engine, group, hooks, cleanup } = active;
  active = null;
  for (const h of hooks) engine.frameHooks.delete(h);
  try {
    if (typeof cleanup === "function") cleanup();
  } finally {
    group.removeFromParent();
    engine.invalidate();
  }
}
function startPlugin(engine, code) {
  stopPlugin();
  const group = new Group();
  group.name = "DirectorPlugin";
  engine.scene.add(group);
  const keepDrawing = () => {
  };
  const run = { engine, group, hooks: [keepDrawing], cleanup: void 0 };
  active = run;
  engine.frameHooks.add(keepDrawing);
  const fail = (e) => {
    if (active === run) stopPlugin();
    usePlugin.setState({ status: "error", error: e instanceof Error ? e.message : String(e) });
  };
  const director = {
    THREE,
    scene: engine.scene,
    root: engine.root,
    camera: engine.editorCamera,
    renderer: engine.renderer,
    group,
    composition: () => useDirector.getState().composition,
    find: (name) => {
      const c = useDirector.getState().composition;
      const all = c ? [...c.characters, ...c.props, ...c.cameras, ...c.emptyObjects] : [];
      const hit = all.find((e) => e.id === name || e.label === name || e.name === name);
      return hit ? engine.sync.objectOf(hit.id) : null;
    },
    names: () => {
      const c = useDirector.getState().composition;
      return c ? [...c.characters, ...c.props, ...c.cameras, ...c.emptyObjects].map((e) => ({ id: e.id, name: e.label ?? e.name ?? e.id })) : [];
    },
    onFrame: (fn) => {
      const hook = (dt) => {
        try {
          fn(dt);
        } catch (e) {
          fail(e);
        }
      };
      run.hooks.push(hook);
      engine.frameHooks.add(hook);
    }
  };
  try {
    run.cleanup = new Function("director", "THREE", code)(director, THREE);
    usePlugin.setState({ status: "running", error: "" });
  } catch (e) {
    fail(e);
  }
}
function syncPlugin(engine, c, force = false) {
  const plugin = c == null ? void 0 : c.plugin;
  if (!force && (synced == null ? void 0 : synced.engine) === engine && synced.plugin === plugin) return;
  synced = { engine, plugin };
  const idle = !(plugin == null ? void 0 : plugin.code.trim()) ? "empty" : !plugin.enabled ? "disabled" : !isTrusted() ? "storedUntrusted" : null;
  if (idle || !engine) {
    stopPlugin();
    if (idle) usePlugin.setState({ status: idle, error: "" });
    return;
  }
  startPlugin(engine, plugin.code);
}
function directorCode(args) {
  var _a, _b;
  const nodeId = typeof args.target_node === "string" ? args.target_node : "";
  const node = nodeById(nodeId);
  if ((node == null ? void 0 : node.type) !== "director3d") throw new Error(`no director node ${JSON.stringify(nodeId)}; call get_canvas for ids`);
  const editor = useDirector.getState();
  const open = editor.nodeId === nodeId && editor.composition ? editor : null;
  const current = open ? open.composition : normalizeComposition(node.data.composition, t("d3.cameraLabel", 1));
  if (typeof args.code !== "string") return { target_node: nodeId, code: ((_a = current.plugin) == null ? void 0 : _a.code) ?? "", enabled: !!((_b = current.plugin) == null ? void 0 : _b.enabled) };
  usePlugin.setState({ agentAt: Date.now() });
  const next = { ...current, plugin: { code: args.code, enabled: true } };
  if (!open) {
    useReel.getState().patch(nodeId, { composition: next });
    return { target_node: nodeId, status: isTrusted() ? "saved" : "storedUntrusted", note: isTrusted() ? "the code runs when the user opens this director node" : UNTRUSTED };
  }
  open.commit(next);
  syncPlugin(open.engine, next);
  const { status, error } = usePlugin.getState();
  return { target_node: nodeId, status, ...error ? { error } : {}, ...status === "storedUntrusted" ? { note: UNTRUSTED } : {} };
}
export {
  closePlugin,
  directorCode,
  isTrusted,
  setTrusted,
  syncPlugin,
  usePlugin
};
//# sourceMappingURL=plugin-CBf50M-D.mjs.map
