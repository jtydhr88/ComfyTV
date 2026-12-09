import { cT as i18n } from "./main-CF6hf55Y.mjs";
function upperFirst(str) {
  return str.substring(0, 1).toUpperCase() + str.substring(1);
}
function comfyToolLabel(name) {
  const bare = name.replace(/^mcp__.+?__/, "");
  const key = `bot.tools.${bare}`;
  return i18n.global.te(key) ? i18n.global.t(key) : upperFirst(bare.replaceAll("_", " "));
}
export {
  comfyToolLabel as c
};
//# sourceMappingURL=toolNames-Cy-0TohD.mjs.map
