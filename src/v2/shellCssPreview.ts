export const V2_CSS_PREVIEW = `
.v2-card[data-v2-height] .v2-preview { min-height: 0; }
.v2-preview {
  position: relative;
  flex: 1 1 auto;
  min-height: 170px;
  border-radius: 12px;
  overflow: visible;
  cursor: grab;
}
.v2-preview::before,
.v2-preview::after {
  content: '';
  display: none;
  position: absolute;
  inset: 0;
  border-radius: 12px;
  background: var(--v2-slab-bg);
  border: 1px solid var(--v2-media-border);
  z-index: -1;
}
.v2-preview::before { transform: translate(7px, 4px) rotate(1.6deg); opacity: .8; }
.v2-preview::after  { transform: translate(13px, 9px) rotate(3deg); opacity: .45; }
.v2-preview[data-stack="1"]::before,
.v2-preview[data-stack="2"]::before,
.v2-preview[data-stack="2"]::after { display: block; }
.v2-checker {
  background: var(--v2-checker);
  background-size: 18px 18px;
}
.v2-preview__media {
  position: absolute;
  inset: 0;
  border-radius: 12px;
  overflow: hidden;
  background: var(--v2-checker);
  background-size: 18px 18px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.v2-preview__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: none;
}
.v2-preview__img[data-live="1"] { display: block; }
.v2-preview__hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: var(--v2-text-faint);
  font: 500 12px/1.5 system-ui, sans-serif;
}
.v2-preview__hint svg { width: 26px; height: 26px; opacity: .55; }
.v2-preview__img[data-live="1"] ~ .v2-preview__hint { display: none; }
.v2-preview__busy {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: rgba(16,16,20,.6);
  border-radius: 12px;
  container-type: size;
}
.v2-preview__busy[data-show="1"] { display: flex; }
@container (max-height: 96px) {
  .v2-preview__busy[data-show="1"] > * { display: none; }
}
.v2-preview__live {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: none;
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: #101014;
  border-radius: 12px;
}
.v2-preview__live[data-on="1"] { display: block; }
.v2-preview__busy[data-live="1"] {
  align-items: flex-start;
  justify-content: flex-end;
  gap: 0;
  padding: 0 12px;
  background: linear-gradient(to top, rgba(16,16,20,.55), transparent 40%);
}
.v2-preview__busy[data-live="1"] > * { margin-bottom: 10px; }
.v2-preview__busy[data-live="1"] .v2-preview__spinner { display: none; }
.v2-preview__busy[data-live="1"] .v2-preview__busytext { align-items: flex-start; }
.v2-preview__note {
  color: #a9a9b2;
  font: 500 11px/1.3 system-ui, sans-serif;
  text-align: center;
  text-shadow: 0 1px 4px rgba(0,0,0,.6);
}
.v2-preview__busytext {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  color: #e2e2e8;
  font: 600 13px/1 system-ui, sans-serif;
  text-shadow: 0 1px 4px rgba(0,0,0,.6);
}
.v2-preview__busytext small {
  color: #a9a9b2;
  font: 500 10px/1.3 system-ui, sans-serif;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.v2-preview__spinner {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border-radius: 999px;
  border: 3px solid rgba(255,255,255,.25);
  border-top-color: #fff;
  animation: v2spin .8s linear infinite;
}
@keyframes v2spin { to { transform: rotate(360deg); } }
.v2-chip {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 2;
  display: none;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 999px;
  background: rgba(20,20,24,.85);
  color: #e6e6ea;
  font: 500 11px/1 system-ui, sans-serif;
}
.v2-chip[data-show="1"] { display: flex; }
.v2-chip[data-multi="1"] { cursor: pointer; }
.v2-chip[data-multi="1"]:hover { background: rgba(35,35,42,.9); }

.v2-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 2;
  width: 26px;
  height: 26px;
  border: none;
  border-radius: 999px;
  background: rgba(20,20,24,.82);
  color: #ececf1;
  display: none;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transition: opacity .15s ease;
}
.v2-nav svg { width: 13px; height: 13px; }
.v2-nav--prev { left: 8px; }
.v2-nav--next { right: 8px; }
.v2-preview[data-multi="1"] .v2-nav { display: flex; }
.v2-preview[data-multi="1"]:hover .v2-nav { opacity: 1; }
@media (hover: none) {
  .v2-preview[data-multi="1"] .v2-nav { opacity: 1; }
}
.v2-nav:hover { background: rgba(20,20,24,.9); }
`
