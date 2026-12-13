const SHELL = '.lg-node[data-v2-shell]'
const COL_IN = '[data-testid^="node-body-"] > div:first-child > div'
const COL = `${SHELL} ${COL_IN}`
const HANDLE_IN = '[data-testid="node-widgets"]:has(> [data-part="socket-row"])::before'
const HANDLE = `${SHELL} ${HANDLE_IN}`
const WIDGETS = `${SHELL} [data-testid="node-widgets"]`
const ROW = `${WIDGETS} > [data-part="socket-row"]`
const ROW_OPEN = `${WIDGETS}[data-v2-open] > [data-part="socket-row"]`
const OPEN_HANDLE = `${WIDGETS}[data-v2-open]:has(> [data-part="socket-row"])::before`

export const V2_CSS_SOCKETS = `
${SHELL} [data-testid^="node-body-"] > div:first-child {
  position: absolute;
  inset: 0;
  margin: 0;
  padding: 0;
  pointer-events: none;
  z-index: 30;
}
${COL},
${HANDLE} {
  position: absolute;
  top: var(--v2-socket-y, 150px);
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  pointer-events: auto;
  min-width: 22px;
  min-height: 22px;
  padding: 2px;
  border-radius: 999px;
  background: var(--v2-socket-bg);
  border: 1.5px solid var(--v2-socket-border);
  box-shadow: 0 2px 8px rgba(0,0,0,.55);
  opacity: 0;
  transition: opacity .15s ease;
}
${COL} > .lg-slot {
  grid-area: 1 / 1;
}
${SHELL}:hover ${COL_IN},
${SHELL}:hover ${HANDLE_IN},
${SHELL}[data-v2-selected] ${COL_IN},
${SHELL}[data-v2-selected] ${HANDLE_IN},
${SHELL}[data-v2-link-hover] ${COL_IN},
${SHELL}[data-v2-link-hover] ${HANDLE_IN} {
  opacity: 1;
}
${COL}:not(.ml-auto),
${HANDLE} { left: -11px; }
${COL}.ml-auto { right: -11px; left: auto; }
${COL}::after,
${HANDLE} {
  content: '+';
  font: 400 15px/1 system-ui, sans-serif;
  color: var(--v2-text-mid);
}
${COL}::after {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
${SHELL}:has([data-part="node-slots"] > div:not(.ml-auto)) { --v2-rows-dy: 26px; }
${HANDLE} {
  top: calc(var(--v2-socket-y, 150px) + var(--v2-rows-dy, 0px));
  pointer-events: none;
  z-index: 30;
}
${SHELL} .lg-slot--input,
${SHELL} .lg-slot--output {
  height: 6px;
  padding: 0;
  margin: 0;
  opacity: 0;
  transition: height .12s ease;
}
${SHELL} .lg-slot span { display: none; }
${SHELL} .lg-slot [class*="translate-x"] { transform: none; }

${ROW} {
  grid-area: 1 / 1;
  align-self: start;
  position: relative;
  z-index: 30;
  left: -11px;
  top: calc(var(--v2-socket-y, 150px) + var(--v2-rows-dy, 0px));
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px !important;
  margin: 0;
  padding: 0;
  pointer-events: auto;
}
${ROW_OPEN} {
  left: -3.5px;
  top: calc(var(--v2-socket-y, 150px) + var(--v2-rows-dy, 0px) + (var(--v2-i, 0) - (var(--v2-n, 1) - 1) / 2) * 21px);
  display: flex;
  align-items: center;
  width: auto;
  height: 21px !important;
}
${OPEN_HANDLE} {
  content: '';
  position: relative;
  grid-area: 1 / 1;
  align-self: start;
  left: -3.5px;
  margin: 0 -7.5px;
  min-width: 0;
  height: calc(var(--v2-n, 1) * 21px + 10px);
  border-radius: 12px;
}

${COL}[data-v2-open] {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 6px;
  border-radius: 12px;
}
${COL}.ml-auto[data-v2-open] { align-items: flex-end; }
${COL}:not(.ml-auto)[data-v2-open] { align-items: flex-start; }
${COL}[data-v2-open] > .lg-slot {
  grid-area: auto;
}
${COL}[data-v2-open]::after {
  content: '';
}
${COL}[data-v2-open] .lg-slot,
${ROW_OPEN} .lg-slot {
  height: 16px;
  opacity: 1;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 5px;
}
${COL}[data-v2-open] .lg-slot span,
${ROW_OPEN} .lg-slot span {
  display: inline-block;
  font: 500 10px/1 system-ui, sans-serif;
  color: var(--v2-text-mid);
  padding: 2px 6px;
  border-radius: 999px;
  background: var(--v2-hover-bg);
  white-space: nowrap;
}
${COL}[data-v2-open] [data-slot-key],
${ROW_OPEN} [data-slot-key] {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  flex: none;
  background: none;
  box-shadow: 0 0 0 2px var(--v2-slot-halo);
}
${SHELL} [data-v2-open] [data-slot-key] circle,
${SHELL} [data-v2-open] [data-slot-key] g { clip-path: none; }
body[data-v2-slot-hover] .p-tooltip { display: none !important; }
`
