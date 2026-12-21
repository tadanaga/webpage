'use strict';

// Edit the classroom examples in presets.mjs. The parser and integrator
// are in core.js. This file handles the form, plot and initial conditions.
const byId = id => document.getElementById(id);
const canvas = byId('canvas');
const ctx = canvas.getContext('2d');
const ids = ['f', 'tmin', 'tmax', 'xmin', 'xmax', 'h'];

let state;       // Last equation and window accepted by apply()
let view;        // Scale and offsets for converting clicks to (t, x)
let scene;       // Plot geometry shared with the TikZ exporter
let seeds = [];  // Initial conditions, each stored as [t0, x0]

// Examples and form validation ---------------------------------------------

function loadPreset(preset) {
  byId('kind').textContent = preset.label;
  apply();
}

// Accept constants such as pi/2, but reject bounds depending on t or x.
function readConstant(id) {
  return expression(byId(id).value)(NaN, NaN);
}

function apply() {
  try {
    const f = expression(byId('f').value);
    const bounds = ['tmin', 'tmax', 'xmin', 'xmax'].map(readConstant);
    const [tmin, tmax, xmin, xmax] = bounds;
    const tSpan = tmax - tmin;
    const xSpan = xmax - xmin;
    const h = Number(byId('h').value);

    if (!bounds.every(Number.isFinite) || Math.max(...bounds.map(Math.abs)) > 1e5 ||
        Math.min(tSpan, xSpan) < 1e-6) {
      throw Error('Enter finite, increasing bounds between −100000 and 100000, with spans of at least 0.000001.');
    }
    if (!Number.isFinite(h) || h <= 0 || Math.ceil(tSpan / h + 1) * Math.ceil(xSpan / h + 1) > 12000) {
      throw Error('Choose positive field spacing with at most 12000 samples.');
    }

    state = { f, bounds, h, inputs: ids.map(id => byId(id).value.trim()) };
    seeds = [];
    byId('error').textContent = '';
    draw();
  } catch (error) {
    byId('error').textContent = error.message;
  }
}

function addSeed(seed) {
  if (!state || !ids.every((id, i) => byId(id).value.trim() === state.inputs[i])) {
    byId('error').textContent = 'Press Update plot to apply the edited equation and bounds first.';
    return;
  }
  const [tmin, tmax, xmin, xmax] = state.bounds;
  const [t, x] = seed;
  if (!seed.every(Number.isFinite) || t < tmin || t > tmax || x < xmin || x > xmax) {
    byId('error').textContent = 'Choose an initial condition inside the displayed window.';
    return;
  }
  if (seeds.length >= 30) {
    byId('error').textContent = 'Clear solutions before adding more than 30 initial conditions.';
    return;
  }
  seeds.push(seed);
  byId('error').textContent = '';
  draw();
}

// Plot coordinates and drawing primitives ---------------------------------

function pixel([t, x]) {
  const { left, top, scale } = view;
  const [tmin, , , xmax] = state.bounds;
  return [left + (t - tmin) * scale, top + (xmax - x) * scale];
}

function line(start, end, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(...pixel(start));
  ctx.lineTo(...pixel(end));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function arrow(start, end, color, width = 1) {
  line(start, end, color, width);
  const [x1, y1] = pixel(start);
  const [x2, y2] = pixel(end);
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const size = Math.min(4, Math.hypot(x2 - x1, y2 - y1) * 0.35);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  for (const offset of [-0.5, 0.5]) {
    ctx.lineTo(x2 - size * Math.cos(angle + offset), y2 - size * Math.sin(angle + offset));
  }
  ctx.fill();
}

function tickStep(span) {
  const target = span / 8;
  const power = 10 ** Math.floor(Math.log10(target));
  return [1, 2, 5, 10].find(step => step * power >= target) * power;
}

function drawAxes() {
  const [a, b, c, d] = state.bounds;
  const { left, top, scale } = view;
  const dt = tickStep(b - a);
  const dx = tickStep(d - c);
  const bottom = top + (d - c) * scale;
  const labels = plotLabels(ctx);

  for (let i = Math.ceil(a / dt); i <= Math.floor(b / dt + 1e-9); i++) {
    const t = i * dt;
    if (ToolUI.grid()) line([t, c], [t, d], figureStyle.gridColor, figureStyle.gridLineWidth);
    labels.x(Number(t.toPrecision(4)), pixel([t, c])[0], bottom);
  }
  for (let i = Math.ceil(c / dx); i <= Math.floor(d / dx + 1e-9); i++) {
    const x = i * dx;
    if (ToolUI.grid()) line([a, x], [b, x], figureStyle.gridColor, figureStyle.gridLineWidth);
    labels.y(Number(x.toPrecision(4)), left, pixel([a, x])[1]);
  }
  if (a <= 0 && b >= 0) line([0, c], [0, d], figureStyle.axisLineColor, figureStyle.axisLineWidth);
  if (c <= 0 && d >= 0) line([a, 0], [b, 0], figureStyle.axisLineColor, figureStyle.axisLineWidth);
  labels.title('t', left + (b - a) * scale + 14, bottom);
  labels.title('x', left, top / 2);
}

// Direction field and solution curves -------------------------------------

function drawField() {
  const { f, bounds: [a, b, c, d], h } = state;
  const samples = [];
  let omitted = 0;
  let maxSlope = 0;

  // Find the color scale before drawing any arrows.
  for (let i = 0; i <= Math.floor((b - a) / h + 1e-9); i++) {
    for (let j = 0; j <= Math.floor((d - c) / h + 1e-9); j++) {
      const t = a + i * h;
      const x = c + j * h;
      const slope = f(x, t);
      if (!Number.isFinite(slope)) {
        omitted++;
        continue;
      }
      samples.push([t, x, slope]);
      maxSlope = Math.max(maxSlope, Math.abs(slope));
    }
  }
  ToolUI.legend(0, maxSlope);
  if (!ToolUI.field()) return omitted;

  // Center the normalized vector (1, f) at each sample.
  for (const [t, x, slope] of samples) {
    const norm = Math.hypot(1, slope);
    const u = 0.65 * h / norm;
    const v = 0.65 * h * (slope / norm);
    const start = [t - u / 2, x - v / 2];
    const end = [t + u / 2, x + v / 2];
    scene.field.push([start, end]);
    arrow(start, end, ToolUI.color(Math.abs(slope), 0, maxSlope));
  }
  return omitted;
}

function drawSolutions() {
  const color = '#397fab';
  let limited = 0;
  for (const seed of seeds) {
    for (const sign of [-1, 1]) {
      const curve = integrateScalar(state.f, seed, state.bounds, sign);
      scene.curves.push(curve);
      if (curve.reason !== 'boundary') limited++;

      ctx.beginPath();
      ctx.moveTo(...pixel(seed));
      for (const point of curve.points.slice(1)) ctx.lineTo(...pixel(point));
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Even on the branch integrated backward, arrows point forward in time.
      if (curve.points.length > 5) {
        const [t, x] = curve.points[Math.floor(curve.points.length * 0.55)];
        const slope = state.f(x, t);
        const norm = Math.hypot(1, slope);
        const length = 9 / view.scale;
        if (Number.isFinite(norm)) {
          const dt = length / norm / 2;
          const dx = length * slope / norm / 2;
          arrow([t - dt, x - dx], [t + dt, x + dx], color, 2);
        }
      }
    }
    ctx.beginPath();
    ctx.arc(...pixel(seed), 3.5, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
  return limited;
}

function draw() {
  if (!state) return;
  const [a, b, c, d] = state.bounds;
  const { width, height } = canvas.getBoundingClientRect();
  const ratio = devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  // Equal scales keep the visible slopes consistent with x′ = f(x,t).
  const { left, top, scale } = plotFrame(width, height, [a, b, c, d]);
  view = { scale, left, top };
  scene = {
    filename: 'scalar-ode',
    labels: ['t', 'x'],
    bounds: state.bounds,
    expressions: [state.inputs[0]],
    field: [], curves: [], nullclines: [],
    seeds: seeds.map(seed => seed.slice()),
    pi: false,
  };

  drawAxes();
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, (b - a) * scale, (d - c) * scale);
  ctx.clip();
  const omitted = drawField();
  const limited = drawSolutions();
  ctx.restore();

  let status = seeds.length + ' initial condition' + (seeds.length === 1 ? '.' : 's.');
  if (omitted) status += ' Undefined slopes omitted at ' + omitted + ' samples.';
  if (limited) status += ' Some branches stopped at an undefined value or solver limit.';
  byId('status').textContent = status;
}

// Form and plot events -----------------------------------------------------

byId('controls').onsubmit = event => {
  event.preventDefault();
  apply();
};

for (const id of ids) {
  byId(id).oninput = () => {
    byId('preset').value = 'custom';
    byId('kind').textContent = 'Custom equation';
    byId('preset-description').hidden = false;
    byId('preset-description').textContent =
      'Press Update plot after editing. Then click the field to compare solutions from different initial conditions.';
  };
}

byId('clear').onclick = () => {
  seeds = [];
  draw();
};

byId('add').onclick = () => {
  try {
    addSeed([readConstant('t0'), readConstant('x0')]);
  } catch (error) {
    byId('error').textContent = error.message;
  }
};

canvas.onclick = event => {
  if (!view) return;
  const rect = canvas.getBoundingClientRect();
  const { left, top, scale } = view;
  const [tmin, , , xmax] = state.bounds;
  const t = tmin + (event.clientX - rect.left - left) / scale;
  const x = xmax - (event.clientY - rect.top - top) / scale;
  addSeed([t, x]);
};

byId('show-grid').onchange = draw;
byId('show-field').onchange = draw;
new ResizeObserver(draw).observe(canvas);
