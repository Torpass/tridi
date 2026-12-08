// Pan / zoom / fullscreen viewer for the dynamic P&ID schematic (#/assembler).
//
// Real plant drawings (ZAKA: 300-500 tags) no longer fit a 940 px card, so pid_diagram.js now sizes
// the SVG to the plant and this viewer shows it like a CAD viewport: drag to pan, pinch or
// Ctrl/Cmd + wheel to zoom (plain wheel keeps scrolling the page), buttons for zoom / fit /
// fullscreen, and the selected tag is centered when it is picked from a table.
//
// assembler.js re-renders with innerHTML on every click, so the camera lives in a caller-owned
// `view` object ({ scale, tx, ty, fitted }) and is re-applied after each render.

const MIN_SCALE_FACTOR = 0.5; // relative to "fit"
const MAX_SCALE = 4;
const DRAG_THRESHOLD = 4; // px: below this a pointer gesture is a click on a node, not a pan

export function createPidView() {
  return { scale: 1, tx: 0, ty: 0, fitted: false, key: '' };
}

export function attachPidViewport(holder, view, { labels = {}, focusTag = null } = {}) {
  const svg = holder?.querySelector('svg');
  if (!svg) return () => {};
  const w = Number(svg.dataset.w) || svg.viewBox.baseVal.width || 940;
  const h = Number(svg.dataset.h) || svg.viewBox.baseVal.height || 600;

  holder.classList.add('pid-vp');
  const stage = document.createElement('div');
  stage.className = 'pid-vp-stage';
  svg.replaceWith(stage);
  stage.append(svg);
  svg.style.width = `${w}px`;
  svg.style.height = `${h}px`;
  svg.style.maxHeight = 'none';

  const controls = document.createElement('div');
  controls.className = 'pid-vp-controls asm-no-print';
  controls.innerHTML = `
    <button type="button" data-vp="in" aria-label="${labels.zoomIn ?? 'Zoom in'}">+</button>
    <button type="button" data-vp="out" aria-label="${labels.zoomOut ?? 'Zoom out'}">−</button>
    <button type="button" data-vp="fit" aria-label="${labels.fit ?? 'Fit'}">${labels.fitShort ?? 'Fit'}</button>
    <button type="button" data-vp="full" aria-label="${labels.fullscreen ?? 'Fullscreen'}">⤢</button>
    <span class="pid-vp-zoom" aria-live="polite"></span>`;
  const hint = document.createElement('p');
  hint.className = 'pid-vp-hint asm-no-print';
  hint.textContent = labels.hint ?? 'Drag to pan · pinch or Ctrl + scroll to zoom';
  holder.append(controls, hint);
  const zoomEl = controls.querySelector('.pid-vp-zoom');

  const box = () => holder.getBoundingClientRect();
  const fitScale = () => {
    const r = box();
    return Math.min((r.width - 16) / w, (r.height - 16) / h);
  };
  const clamp = () => {
    const r = box();
    const fit = fitScale();
    view.scale = Math.min(MAX_SCALE, Math.max(fit * MIN_SCALE_FACTOR, view.scale));
    // Any point of the drawing may reach the viewport center (so a tag on the sheet's edge can be
    // centered from the tables), but no further: half the viewport always shows drawing.
    const sw = w * view.scale;
    const sh = h * view.scale;
    view.tx = Math.min(r.width / 2, Math.max(r.width / 2 - sw, view.tx));
    view.ty = Math.min(r.height / 2, Math.max(r.height / 2 - sh, view.ty));
    // A drawing smaller than the viewport on an axis stays centered on that axis.
    if (sw <= r.width) view.tx = (r.width - sw) / 2;
    if (sh <= r.height) view.ty = (r.height - sh) / 2;
  };
  const apply = () => {
    stage.style.transform = `translate(${view.tx}px, ${view.ty}px) scale(${view.scale})`;
    zoomEl.textContent = `${Math.round(view.scale * 100)}%`;
    holder.classList.toggle('is-zoomed', view.scale > fitScale() * 1.05);
  };
  const fit = () => {
    const r = box();
    view.scale = fitScale();
    view.tx = (r.width - w * view.scale) / 2;
    view.ty = (r.height - h * view.scale) / 2;
    view.fitted = true;
    apply();
  };
  const zoomAt = (factor, cx, cy) => {
    const before = view.scale;
    view.scale *= factor;
    clamp();
    const k = view.scale / before;
    view.tx = cx - (cx - view.tx) * k;
    view.ty = cy - (cy - view.ty) * k;
    view.fitted = false;
    clamp();
    apply();
  };
  const centerOn = (tag) => {
    const node = svg.querySelector(`.asm-svg-node[data-tag="${CSS.escape(tag)}"]`);
    if (!node) return;
    const m = /translate\(([-\d.]+),\s*([-\d.]+)\)/.exec(node.getAttribute('transform') || '');
    if (!m) return;
    const r = box();
    // Zoom in to a readable scale if we are looking at the whole plant.
    if (view.scale < 0.9) view.scale = Math.min(1.1, MAX_SCALE);
    view.tx = r.width / 2 - Number(m[1]) * view.scale;
    view.ty = r.height / 2 - Number(m[2]) * view.scale;
    view.fitted = false;
    clamp();
    apply();
  };

  // A new drawing (different size) starts fitted; the same drawing keeps its camera across renders.
  const key = `${w}x${h}`;
  if (view.key !== key || view.fitted) {
    view.key = key;
    fit();
  } else {
    clamp();
    apply();
  }
  if (focusTag) centerOn(focusTag);

  // ---- Pointer: drag-to-pan (one pointer) and pinch-to-zoom (two pointers) ----
  const pointers = new Map();
  let drag = null;
  let pinch = null;
  let suppressClick = false;

  const onDown = (e) => {
    if (e.target.closest('.pid-vp-controls')) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      drag = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty, moved: false, id: e.pointerId };
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y), scale: view.scale };
      drag = null;
    }
  };
  const onMove = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const r = box();
      const cx = (a.x + b.x) / 2 - r.left;
      const cy = (a.y + b.y) / 2 - r.top;
      zoomAt((pinch.scale * (dist / pinch.dist)) / view.scale, cx, cy);
      suppressClick = true;
      return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!drag.moved) {
      drag.moved = true;
      holder.setPointerCapture?.(drag.id);
      holder.classList.add('is-panning');
    }
    view.tx = drag.tx + dx;
    view.ty = drag.ty + dy;
    view.fitted = false;
    clamp();
    apply();
  };
  const onUp = (e) => {
    pointers.delete(e.pointerId);
    if (drag?.moved) suppressClick = true;
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 0) {
      drag = null;
      holder.classList.remove('is-panning');
    }
  };
  // A pan that ends over a node must not select it.
  const onClickCapture = (e) => {
    if (suppressClick) {
      e.stopPropagation();
      e.preventDefault();
      suppressClick = false;
    }
  };
  const onWheel = (e) => {
    const isFull = document.fullscreenElement === holder;
    if (!e.ctrlKey && !e.metaKey && !isFull) return; // let the page scroll
    e.preventDefault();
    const r = box();
    zoomAt(Math.exp(-e.deltaY * 0.0022), e.clientX - r.left, e.clientY - r.top);
  };
  const onControls = (e) => {
    const btn = e.target.closest('[data-vp]');
    if (!btn) return;
    const r = box();
    const action = btn.dataset.vp;
    if (action === 'in') zoomAt(1.3, r.width / 2, r.height / 2);
    else if (action === 'out') zoomAt(1 / 1.3, r.width / 2, r.height / 2);
    else if (action === 'fit') fit();
    else if (action === 'full') {
      if (document.fullscreenElement === holder) document.exitFullscreen?.();
      else holder.requestFullscreen?.().catch(() => holder.classList.toggle('is-pseudo-full'));
      if (!holder.requestFullscreen) holder.classList.toggle('is-pseudo-full');
    }
  };
  const onResize = () => {
    if (view.fitted) fit();
    else {
      clamp();
      apply();
    }
  };

  holder.addEventListener('pointerdown', onDown);
  holder.addEventListener('pointermove', onMove);
  holder.addEventListener('pointerup', onUp);
  holder.addEventListener('pointercancel', onUp);
  holder.addEventListener('click', onClickCapture, true);
  holder.addEventListener('wheel', onWheel, { passive: false });
  controls.addEventListener('click', onControls);
  const ro = new ResizeObserver(onResize);
  ro.observe(holder);
  document.addEventListener('fullscreenchange', onResize);

  return () => {
    ro.disconnect();
    document.removeEventListener('fullscreenchange', onResize);
  };
}
