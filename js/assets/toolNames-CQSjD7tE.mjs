import { cS as i18n } from "./main-D07rs8mD.mjs";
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
//# sourceMappingURL=toolNames-CQSjD7tE.mjs.map
