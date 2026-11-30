import { windingColor } from './winding-colors.js?v=20261130-solver01';

/**
 * Synthetic local-coordinate lesson. This is an analytic teaching model, not
 * the Python winding solver, a CT reconstruction, or a measured ancient scroll.
 * Geometry: y = f(x) + layer.  Coherent W = y - f(x).
 */
export function initFieldLab() {
  const root = document.getElementById('field-lab');
  if (!root || root.dataset.initialized === 'true') return;
  root.dataset.initialized = 'true';
  const source = 'https://github.com/LimeGS/winding-field/blob/793c2891ba11cb73a58124cc8fc2864018381dae';
  root.innerHTML = `
    <style>
      #field-lab{container:field-lab / inline-size;min-width:0;font-size:1rem}
      #field-lab .field-toolbar{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;margin-bottom:1.25rem}
      #field-lab .field-mode-group{display:flex;gap:.375rem;flex-wrap:wrap;max-width:100%;padding:.25rem}
      #field-lab .field-mode-group button{min-height:3rem;min-width:0;padding:.625rem 1rem;border:1px solid #35423b;border-radius:.5rem;background:#172019;color:#b5c2b9;cursor:pointer;font:inherit;font-size:1rem;line-height:1.4}
      #field-lab .field-mode-group button[aria-pressed="true"]{background:#d4efb4;border-color:#d4efb4;color:#18231a}
      #field-lab button:focus-visible,#field-lab input:focus-visible,#field-lab summary:focus-visible{outline:2px solid #d4efb4;outline-offset:4px}
      #field-lab .field-canvas-wrap{position:relative;overflow:hidden;border:1px solid #303a34;border-radius:.625rem;background:#101713}
      #field-lab .field-chart-heading,#field-lab .field-chart-axes{display:flex;justify-content:space-between;gap:.5rem 1.5rem;flex-wrap:wrap;padding:.875rem 1.25rem;font-size:.875rem;line-height:1.6;color:#a6baaa}
      #field-lab .field-chart-heading{border-bottom:1px solid #27362b;text-transform:uppercase;letter-spacing:.04em}
      #field-lab .field-chart-heading [data-field-chart-mode]{color:#c9dfaf}
      #field-lab .field-chart-axes{border-top:1px solid #27362b}
      #field-lab canvas{display:block;width:100%;cursor:crosshair}
      #field-lab .field-legend{display:flex;align-items:center;gap:.75rem 1rem;flex-wrap:wrap;font-size:.875rem;line-height:1.6;color:#a7b5ab;margin-top:.875rem;margin-bottom:1.5rem}
      #field-lab .field-legend span{display:inline-flex;align-items:center;gap:.5rem}
      #field-lab .field-dot{width:.5rem;height:.5rem;flex-shrink:0;border-radius:50%;display:inline-block;background:#d4efb4}
      #field-lab .field-surface{background:#f6edb0}
      #field-lab .field-wrong{background:#ff8a5c}
      #field-lab .field-target{background:transparent;border:1px dashed #cfe0c8}
      #field-lab .field-range-single{grid-template-columns:1fr}
      #field-lab .field-legend .field-legend-hint{margin-left:auto;color:#a0b0a4}
      #field-lab .field-range-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.75rem;margin-bottom:1.5rem}
      #field-lab .field-range-grid .range-control{min-width:0;margin:0}
      #field-lab .field-range-grid label{display:flex;justify-content:space-between;gap:.75rem;font-size:1rem;line-height:1.5;color:#c5d1c8;margin-bottom:.5rem}
      #field-lab .field-range-grid output{color:#d4efb4;font-variant-numeric:tabular-nums;white-space:nowrap}
      #field-lab .field-range-grid input{width:100%;accent-color:#d4efb4;cursor:pointer;min-height:3rem;margin:0}
      #field-lab .field-metric-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem;margin:0 0 1.25rem}
      #field-lab .field-metric-grid .lab-stat{min-width:0;padding:1.25rem 1rem;border:1px solid #303a34;border-radius:.5rem;background:#131c16}
      #field-lab .field-metric-grid .stat-label{display:block;font-size:.875rem;line-height:1.5;color:#a7b8ab;letter-spacing:.035em;overflow-wrap:anywhere}
      #field-lab .field-metric-grid .stat-value{display:block;font-size:2rem;line-height:1.3;margin:.5rem 0 .375rem;color:#e7efdf;font-variant-numeric:tabular-nums}
      #field-lab .field-metric-grid small{display:block;font-size:.875rem;line-height:1.6;color:#9bafa0;overflow-wrap:anywhere}
      #field-lab .field-feedback{min-height:4rem;padding:1rem 1.125rem;background:#1b281e;border-left:2px solid #bad899;border-radius:0 .375rem .375rem 0;font-size:1rem;line-height:1.7;color:#c3d2c5;margin:0 0 1rem}
      #field-lab .field-feedback strong{color:#e3eecd}
      #field-lab .field-deep-dive{border-top:1px solid #303a34;padding-top:1rem;font-size:1rem;line-height:1.8;color:#b6c5bb}
      #field-lab .field-deep-dive summary{cursor:pointer;color:#d0dfc8;font-size:1rem;line-height:1.6;min-height:3rem;padding:.75rem 0}
      #field-lab .field-deep-dive p{margin:1rem 0}
      #field-lab .field-equation{display:block;white-space:normal;overflow-wrap:anywhere;padding:1rem;background:#101713;border-radius:.375rem;font-size:.9375rem;line-height:1.9;color:#d1e7ba}
      #field-lab .field-deep-dive a{display:inline-flex;align-items:center;min-height:3rem;padding:.5rem 0;color:#d4efb4;text-underline-offset:.2rem}
      @container field-lab (max-width:38rem){#field-lab .field-range-grid{grid-template-columns:1fr;gap:1rem}#field-lab .field-metric-grid{grid-template-columns:1fr;gap:.75rem}#field-lab .field-metric-grid .lab-stat{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.25rem 1rem;padding:1rem}#field-lab .field-metric-grid .stat-label{grid-column:1;grid-row:1}#field-lab .field-metric-grid small{grid-column:1;grid-row:2}#field-lab .field-metric-grid .stat-value{grid-column:2;grid-row:1/3;align-self:center;margin:0}#field-lab .field-legend .field-legend-hint{width:100%;margin-left:0}}
      @container field-lab (max-width:28rem){#field-lab .field-mode-group{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}#field-lab .field-mode-group button:first-child{grid-column:1/-1}#field-lab .field-range-grid label{flex-wrap:wrap}}
    </style>
    <div class="field-toolbar">
      <div class="segment-control field-mode-group" role="group" aria-label="Candidate winding field">
        <button class="button button-small" type="button" data-field-mode="coherent" aria-pressed="true">Good field</button>
        <button class="button button-small" type="button" data-field-mode="drift" aria-pressed="false">Drift</button>
        <button class="button button-small" type="button" data-field-mode="collapsed" aria-pressed="false">Collapsed</button>
      </div>
    </div>
    <div class="field-canvas-wrap">
      <div class="field-chart-heading mono"><span>Scroll seen edge-on</span><span data-field-chart-mode>Good field</span></div>
      <canvas aria-label="Synthetic papyrus layers seen edge-on, coloured by the field W. A bright line shows the surface extracted at the chosen W; parts that sit on the wrong layer are drawn in orange." role="img"></canvas>
      <div class="field-chart-axes mono"><span>Grey lines: the real layers</span><span>Colour: the value of W</span></div>
    </div>
    <div class="field-legend">
      <span><i class="field-dot field-surface" aria-hidden="true"></i>extracted surface</span>
      <span><i class="field-dot field-wrong" aria-hidden="true"></i>on the wrong layer</span>
      <span><i class="field-dot field-target" aria-hidden="true"></i>the layer you asked for</span>
      <span class="field-legend-hint">Point at the chart to read W</span>
    </div>
    <div class="lab-controls field-range-grid field-range-single">
      <div class="range-control">
        <label for="field-target">Extract the surface at <output id="field-target-value" for="field-target">W = 3</output></label>
        <input id="field-target" type="range" min="1" max="5" step="1" value="3">
      </div>
    </div>
    <div class="lab-stats field-metric-grid">
      <div class="lab-stat"><span class="stat-label">ON THE RIGHT LAYER</span><span class="stat-value mono" data-metric="right">100%</span><small data-metric-note="right">The surface is one papyrus layer.</small></div>
      <div class="lab-stat"><span class="stat-label">CHANGE ALONG ONE LAYER</span><span class="stat-value mono" data-metric="drift">0.00</span><small>Ideal 0: one layer keeps one value</small></div>
      <div class="lab-stat"><span class="stat-label">STEP TO THE NEXT LAYER</span><span class="stat-value mono" data-metric="separation">1.00</span><small>Ideal 1: each layer counts one more</small></div>
    </div>
    <p class="experiment-note field-feedback" aria-live="polite"></p>
    <details class="deep-dive field-deep-dive">
      <summary>Under the hood: how this toy works</summary>
      <p>Here, the toy geometry is y = f(x) + layer, and the coherent field is W = y − f(x). Increasing the layer index raises W; moving the other way lowers it. The controls select known synthetic layers, while the analytic field is continuous between them. The bright line is the level set W = chosen value, which is what mesh extraction returns. Drift adds a smooth error that depends only on x, so every layer still steps by one but each layer’s value wanders. Collapse replaces every value with zero. A full scroll can require cuts and linked local coordinate charts; these local contours do not establish which physical turn a layer belongs to. The production objective is in the solver chapter’s math notebook.</p>
      <p><a href="${source}/src/field_solver.py" target="_blank" rel="noopener noreferrer">Inspect the real solver →</a> · <a href="${source}/benchmarks/winding/README.md" target="_blank" rel="noopener noreferrer">Read the evaluation contract →</a></p>
    </details>`;

  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const targetControl = root.querySelector('#field-target');
  const feedback = root.querySelector('.field-feedback');
  const state = { mode: 'coherent', target: 3, hover: null, width: 720, height: 380, rem: 16 };
  const monoFont = size => `${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  const LAYERS = 7;
  const wave = x => 0.34 * Math.sin(x * Math.PI * 2 - 0.5) + 0.12 * Math.sin(x * Math.PI * 4 + 0.6);
  // Drift: an error that grows along x, so the chosen level slides off its layer.
  const error = x => 1.35 * Math.sin(x * Math.PI * 1.7);
  // u is the true layer coordinate (layer k sits at u = k); W is the candidate field.
  const field = (x, u) => state.mode === 'collapsed' ? 0 : u + (state.mode === 'drift' ? error(x) : 0);
  const surfaceU = x => state.mode === 'collapsed' ? null : state.target - (state.mode === 'drift' ? error(x) : 0);
  const progress = () => window.dispatchEvent(new CustomEvent('lab-progress', { detail: 'field' }));
  const color = windingColor;
  const geometry = () => {
    const compact = state.width < 36 * state.rem;
    const left = Math.min((compact ? 1.25 : 2.25) * state.rem, state.width * .15);
    const right = state.width - Math.min((compact ? 2 : 3) * state.rem, state.width * .2);
    const top = Math.min(2 * state.rem, state.height * .12), bottom = state.height - Math.min(2.5 * state.rem, state.height * .15);
    const unit = (bottom - top) / 7.2;
    return { left, right, top, bottom, unit, px: x => left + x * (right - left), py: (x, u) => top + (u + 0.60 + wave(x)) * unit };
  };
  function roundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function label(text, x, y, fill, placement = 'above') {
    const rem = state.rem;
    ctx.font = monoFont(.875 * rem);
    const width = ctx.measureText(text).width + rem;
    const height = 1.75 * rem;
    const lx = Math.max(.25 * rem, Math.min(state.width - width - .25 * rem, x - width / 2));
    const ly = placement === 'below' ? y + rem : y - rem - height;
    roundedRect(lx, ly, width, height, .25 * rem);
    ctx.fillStyle = '#121b15'; ctx.fill();
    ctx.strokeStyle = '#465144'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = fill; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, lx + .5 * rem, ly + height / 2);
    ctx.textBaseline = 'alphabetic';
    return { x: lx, y: ly, w: width, h: height };
  }
  const overlaps = (a, b) => a && b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  // Where a label would go, without drawing it.
  function labelBox(text, x, y, placement) {
    const rem = state.rem;
    ctx.font = monoFont(.875 * rem);
    const width = ctx.measureText(text).width + rem, height = 1.75 * rem;
    return { x: Math.max(.25 * rem, Math.min(state.width - width - .25 * rem, x - width / 2)), y: placement === 'below' ? y + rem : y - rem - height, w: width, h: height };
  }
  const STEPS = 160;
  function measure() {
    let right = 0, total = 0, lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= STEPS; i++) {
      const x = i / STEPS, u = surfaceU(x), w = field(x, state.target);
      lo = Math.min(lo, w); hi = Math.max(hi, w);
      if (u === null) continue;
      total++; if (Math.abs(u - state.target) < .5) right++;
    }
    return { right: total ? right / total : null, drift: hi - lo, separation: field(.5, state.target + 1) - field(.5, state.target) };
  }
  function render() {
    if (!ctx) return;
    const { width: w, height: h, rem } = state;
    const scale = rem / 16;
    const { left, right, top, bottom, unit, px, py } = geometry();
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#101713'; ctx.fillRect(0, 0, w, h);
    // The field as colour: one column strip per step, coloured by W at each height.
    const cols = 96, rows = 60;
    for (let i = 0; i < cols; i++) {
      const x0 = i / cols, x1 = (i + 1) / cols, xm = (x0 + x1) / 2;
      for (let j = 0; j < rows; j++) {
        const u0 = -0.5 + j * LAYERS / rows, u1 = -0.5 + (j + 1) * LAYERS / rows;
        const wv = field(xm, (u0 + u1) / 2);
        ctx.fillStyle = color(Math.max(0, Math.min(6, wv)), state.mode === 'collapsed' ? .16 : .22);
        ctx.fillRect(px(x0), py(xm, u0), px(x1) - px(x0) + .6, py(xm, u1) - py(xm, u0) + .6);
      }
    }
    // The real layers.
    for (let layer = 0; layer < LAYERS; layer++) {
      const target = layer === state.target;
      ctx.beginPath();
      for (let i = 0; i <= 88; i++) { const x = i / 88; i ? ctx.lineTo(px(x), py(x, layer)) : ctx.moveTo(px(x), py(x, layer)); }
      if (target) ctx.setLineDash([6 * scale, 5 * scale]);
      ctx.strokeStyle = target ? 'rgba(220,234,214,.85)' : 'rgba(168,184,170,.55)';
      ctx.lineWidth = (target ? 1.6 : 1.1) * scale; ctx.stroke(); ctx.setLineDash([]);
      ctx.font = monoFont(.8125 * rem); ctx.textAlign = 'left';
      ctx.fillStyle = target ? '#dfeacb' : '#8fa393';
      ctx.fillText(String(layer), right + .5 * rem, py(1, layer) + .3 * rem);
    }
    // The extracted surface: where W equals the chosen value.
    let worst = null;
    if (state.mode !== 'collapsed') {
      for (let i = 0; i < STEPS; i++) {
        const a = i / STEPS, b = (i + 1) / STEPS, ua = surfaceU(a), ub = surfaceU(b);
        const off = Math.abs((ua + ub) / 2 - state.target) >= .5;
        ctx.beginPath(); ctx.moveTo(px(a), py(a, ua)); ctx.lineTo(px(b), py(b, ub));
        ctx.strokeStyle = off ? '#ff8a5c' : '#f6edb0'; ctx.lineWidth = 4 * scale; ctx.lineCap = 'round'; ctx.stroke();
        const d = Math.abs(ua - state.target);
        if (off && (!worst || d > worst.d)) worst = { d, x: a, u: ua };
      }
      ctx.lineCap = 'butt';
      const wBox = label(`W = ${state.target}`, px(.06), py(.06, surfaceU(.06)), '#f6edb0', surfaceU(.06) < 1.2 ? 'below' : 'above');
      if (worst) {
        const text = `on layer ${Math.round(worst.u)}`, x = px(worst.x), y = py(worst.x, worst.u);
        let placement = worst.u > state.target ? 'below' : 'above';
        if (overlaps(labelBox(text, x, y, placement), wBox)) placement = placement === 'below' ? 'above' : 'below';
        if (!overlaps(labelBox(text, x, y, placement), wBox)) label(text, x, y, '#ff8a5c', placement);
      }
    } else {
      ctx.font = monoFont(rem); ctx.textAlign = 'center'; ctx.fillStyle = '#ffb38f';
      roundedRect(w / 2 - 11 * rem, top + (bottom - top) / 2 - 1.5 * rem, 22 * rem, 3 * rem, .375 * rem);
      ctx.fillStyle = 'rgba(18,27,21,.92)'; ctx.fill(); ctx.strokeStyle = '#7a4a36'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#ffb38f'; ctx.textBaseline = 'middle';
      ctx.fillText('No point has this W: nothing to extract', w / 2, top + (bottom - top) / 2);
      ctx.textBaseline = 'alphabetic';
    }
    if (state.hover) {
      const { x, u } = state.hover;
      const hx = px(x), hy = py(x, u);
      ctx.beginPath(); ctx.arc(hx, hy, .4 * rem, 0, Math.PI * 2); ctx.strokeStyle = '#eee9de'; ctx.lineWidth = 1.5 * scale; ctx.stroke();
      label(`W ${field(x, u).toFixed(2)}`, hx, hy, '#eee9de', u < 1 ? 'below' : 'above');
    }
  }
  const NOTES = {
    coherent: 'The surface is one papyrus layer.',
    drift: 'The rest jumped to a neighbouring layer: a sheet switch.',
    collapsed: 'No point has the value you asked for.'
  };
  const FEEDBACK = {
    coherent: '<strong>W counts layers.</strong> Each layer keeps one value and the next layer has one more, so the surface you ask for is exactly one layer. That is what extraction and flattening need.',
    drift: '<strong>The surface slides onto other layers.</strong> W changes along each layer, so the line where W has your value leaves its layer and continues on a neighbour: a sheet switch. Text read from it would jump between turns of the scroll. Every layer still counts one more than the one above, so checking that step alone would not catch it.',
    collapsed: '<strong>Nothing to extract.</strong> Every point has the same W, so no surface stands for one layer. Along a layer W never changes, a perfect score, which is why one check is never enough: neighbouring layers must also differ by one.'
  };
  const MODE_NAMES = { coherent: 'Good field', drift: 'Drift', collapsed: 'Collapsed' };
  function update(showFeedback = false) {
    const m = measure();
    root.querySelector('[data-metric="right"]').textContent = m.right === null ? '—' : `${Math.round(m.right * 100)}%`;
    root.querySelector('[data-metric-note="right"]').textContent = NOTES[state.mode];
    root.querySelector('[data-metric="drift"]').textContent = m.drift.toFixed(2);
    root.querySelector('[data-metric="separation"]').textContent = m.separation.toFixed(2);
    const bad = '#ffb38f', good = '#d4efb4';
    root.querySelector('[data-metric="right"]').style.color = m.right !== null && m.right > .99 ? good : bad;
    root.querySelector('[data-metric="drift"]').style.color = m.drift > .1 ? bad : good;
    root.querySelector('[data-metric="separation"]').style.color = Math.abs(m.separation - 1) > .1 ? bad : good;
    root.querySelector('#field-target-value').textContent = `W = ${state.target}`;
    root.querySelector('[data-field-chart-mode]').textContent = MODE_NAMES[state.mode];
    root.querySelector('[data-field-chart-mode]').style.color = state.mode === 'coherent' ? '#c9dfaf' : bad;
    targetControl.value = String(state.target);
    if (showFeedback) feedback.innerHTML = FEEDBACK[state.mode];
    render();
  }
  root.querySelectorAll('[data-field-mode]').forEach(button => {
    button.addEventListener('click', () => {
      if (state.mode === button.dataset.fieldMode) return;
      state.mode = button.dataset.fieldMode;
      root.querySelectorAll('[data-field-mode]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      update(true); progress();
    });
  });
  targetControl.addEventListener('input', () => { state.target = Number(targetControl.value); update(); progress(); });
  function pointAt(event) {
    const rect = canvas.getBoundingClientRect();
    const localX = (event.clientX - rect.left) * state.width / rect.width;
    const localY = (event.clientY - rect.top) * state.height / rect.height;
    const { left, right, top, unit } = geometry();
    if (localX < left || localX > right) return null;
    const x = (localX - left) / (right - left);
    const u = (localY - top) / unit - .60 - wave(x);
    return u < -.5 || u > LAYERS - .5 ? null : { x, u };
  }
  canvas.addEventListener('pointermove', event => { state.hover = pointAt(event); render(); });
  canvas.addEventListener('pointerleave', () => { state.hover = null; render(); });
  canvas.addEventListener('click', event => { state.hover = pointAt(event); render(); progress(); });
  function resize() {
    const width = canvas.getBoundingClientRect().width;
    if (!Number.isFinite(width) || width <= 0) return;
    const rem = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
    state.width = width; state.rem = rem;
    // Fill the space left by the chart's own heading and axis rows, measured
    // rather than guessed, so the axis label is never pushed out of the frame.
    const wrap = canvas.parentElement, wrapStyle = window.getComputedStyle(wrap);
    const chrome = [...wrap.children].filter(el => el !== canvas && window.getComputedStyle(el).position !== 'absolute')
      .reduce((sum, el) => sum + el.getBoundingClientRect().height, 0);
    const inner = wrap.clientHeight - parseFloat(wrapStyle.paddingTop || 0) - parseFloat(wrapStyle.paddingBottom || 0);
    state.height = Math.max(32, Math.floor(inner - chrome));
    const deviceRatio = window.devicePixelRatio || 1;
    const dpr = Number.isFinite(deviceRatio) && deviceRatio > 0 ? deviceRatio : 1;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(state.height * dpr));
    canvas.style.height = `${state.height}px`;
    // Correct for margins and gaps the measurement above cannot see.
    const overflow = wrap.scrollHeight - wrap.clientHeight;
    if (overflow > 0 && state.height - overflow >= 32) {
      state.height -= overflow;
      canvas.height = Math.max(1, Math.round(state.height * dpr));
      canvas.style.height = `${state.height}px`;
    }
    if (ctx) ctx.setTransform(canvas.width / width, 0, 0, canvas.height / state.height, 0, 0);
    render();
  }
  let densityQuery;
  function watchDensity() {
    if (densityQuery) {
      if (densityQuery.removeEventListener) densityQuery.removeEventListener('change', densityChanged);
      else if (densityQuery.removeListener) densityQuery.removeListener(densityChanged);
    }
    if (!window.matchMedia) return;
    densityQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    if (densityQuery.addEventListener) densityQuery.addEventListener('change', densityChanged);
    else if (densityQuery.addListener) densityQuery.addListener(densityChanged);
  }
  function densityChanged() {
    watchDensity();
    resize();
  }
  update(true);
  resize();
  watchDensity();
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(resize);
    observer.observe(canvas.parentElement);
    // The heading and axis rows can change height (fonts, layout moves).
    [...canvas.parentElement.children].filter(el => el !== canvas).forEach(el => observer.observe(el));
  }
  if (document.fonts) document.fonts.ready.then(resize);
  window.addEventListener('resize', resize, { passive: true });
}
