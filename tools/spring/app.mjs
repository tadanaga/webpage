// Edit the classroom examples in presets.mjs. The ODE solver lives in physics.mjs.
// This file connects the form, position plot, spring drawing, and playback controls.
import * as examples from './presets.mjs';
import { setupPresets } from '../shared/preset-menu.mjs?v=controls-1';
import { createOscillator } from './physics.mjs?v=forcing-1';

const byId = id => document.getElementById(id);
const menu = byId('preset');

// Only applied values drive the animation. The user can edit the form while it plays.
let settings;
let model;
let time = 0;
let running = false;
let frameId = null;
let lastFrame = null;
let lastTextUpdate = -Infinity;

// Preset menu and parameter form --------------------------------------------

// Match each parameter in presets.mjs to its input in index.html.
// Both custom values and presets use the min and max on those inputs.
const fields = [
  { key: 'm', input: byId('mass'), label: 'Mass m' },
  { key: 'gamma', input: byId('gamma'), label: 'Damping γ' },
  { key: 'k', input: byId('stiffness'), label: 'Spring constant k' },
  { key: 'x0', input: byId('position'), label: 'Initial position' },
  { key: 'v0', input: byId('velocity'), label: 'Initial velocity' },
  { key: 'A', input: byId('amplitude'), label: 'Forcing amplitude A' },
  { key: 'omega', input: byId('forcing-frequency'), label: 'Forcing frequency ω' },
  { key: 'duration', input: byId('duration'), label: 'Duration' },
];

function markCustom() {
  menu.value = 'custom';
  byId('preset-description').hidden = false;
  byId('preset-description').textContent =
    'Your own spring parameters, initial conditions, and external force.';
  byId('form-message').textContent = 'Changes ready. Apply to restart.';
  byId('form-message').classList.add('pending');
}

function applyForm() {
  const values = {};
  const error = byId('form-error');
  let firstInvalid = null;

  for (const { key, input, label } of fields) {
    const value = input.valueAsNumber;
    input.removeAttribute('aria-invalid');

    if (!Number.isFinite(value) || value < Number(input.min) || value > Number(input.max)) {
      input.setAttribute('aria-invalid', 'true');
      if (!firstInvalid) {
        firstInvalid = input;
        error.textContent = `${label} must be between ${input.min} and ${input.max}.`;
      }
    }
    values[key] = value;
  }

  error.hidden = !firstInvalid;
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }

  byId('form-message').textContent = 'Parameters are up to date.';
  byId('form-message').classList.remove('pending');

  settings = values;
  model = createOscillator(settings);
  time = 0;
  updateModelInfo();
  prepareViews();
  setRunning(false);
}

byId('parameter-form').addEventListener('submit', event => {
  event.preventDefault();
  applyForm();
});
for (const { input } of fields) {
  input.addEventListener('input', markCustom);
}

// Model information ---------------------------------------------------------

// The physical regime depends on the parameters, even for custom examples.
const regimes = {
  undamped: {
    label: 'Undamped',
    description: 'A constant amplitude, with no damping.',
  },
  underdamped: {
    label: 'Underdamped',
    description: 'Oscillations with a decaying amplitude.',
  },
  critical: {
    label: 'Critically damped',
    description: 'The threshold between oscillatory and nonoscillatory motion.',
  },
  overdamped: {
    label: 'Overdamped',
    description: 'A nonoscillatory return to equilibrium.',
  },
};

function format(value, digits = 3) {
  // Avoid displaying negative zero as the mass passes through equilibrium.
  if (Math.abs(value) < 0.5 * 10 ** -digits) value = 0;
  return value.toFixed(digits);
}

function compact(value) {
  return Number(value.toPrecision(4)).toString();
}

function updateModelInfo() {
  const forced = settings.A > 0;
  const regime = regimes[model.regime];
  let description = regime.description;

  if (forced) {
    const resonant = model.gamma === 0 &&
      Math.abs(settings.omega - model.omega0) < 1e-10 * model.omega0;
    description = resonant
      ? 'Resonance: oscillations grow with time.'
      : 'The piston and mass can be out of phase.';
  }

  byId('regime').textContent = regime.label + (forced ? ' · Forced' : '');
  byId('regime-description').textContent = description;
  byId('critical-value').textContent = `${compact(model.criticalDamping)} N·s/m`;
  byId('ratio-value').textContent = format(model.zeta, 3);
  byId('frequency-value').textContent = `${compact(model.omega0)} rad/s`;
  byId('piston-amplitude').textContent = compact(settings.A / settings.k);
  byId('mass-group').setAttribute('aria-label', `Mass ${compact(settings.m)} kilograms`);
  byId('forcing-visual').toggleAttribute('hidden', !forced);
  byId('force-caption').toggleAttribute('hidden', !forced);
  byId('seek').max = settings.duration;
  byId('duration-label').textContent = `${compact(settings.duration)} s`;

  // The amber film is clear at ζ = 0, 30% opaque at ζ = 1, and approaches 60%.
  const opacity = 0.6 * model.zeta / (1 + model.zeta);
  byId('damping-film').setAttribute('opacity', opacity);
}

// Position versus time ------------------------------------------------------

// Coordinates are in the 600 × 368 SVG viewBox used by both panels.
const chart = { left: 96, top: 22, width: 484, height: 244 };
let yLimit;

function svg(tag, attributes, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) {
    node.setAttribute(key, value);
  }
  if (text !== undefined) node.textContent = text;
  return node;
}

function plotX(t) {
  return chart.left + chart.width * t / settings.duration;
}

function plotY(x) {
  return chart.top + chart.height * (1 - x / yLimit) / 2;
}

// Round up to a readable tick spacing, e.g. 0.037 becomes 0.05.
function tickStep(raw) {
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].find(step => step >= raw / power) * power;
}

function prepareViews() {
  // Sample once per parameter change. Aim for 40 points per cycle of the
  // faster oscillation, with a cap for long, high-frequency examples.
  const driveFrequency = settings.A > 0 ? settings.omega : 0;
  const frequency = Math.max(model.omega0, driveFrequency);
  const cycles = settings.duration * frequency / (2 * Math.PI);
  const count = Math.max(1200, Math.min(24000, Math.ceil(cycles * 40)));
  const samples = [];
  let maxPosition = 0;

  for (let i = 0; i <= count; i++) {
    const t = i * settings.duration / count;
    const { x } = model.at(t);
    samples.push({ t, x });
    maxPosition = Math.max(maxPosition, Math.abs(x));
  }

  // Leave space above the peaks. Give a stationary mass a nonzero scale.
  const padded = 1.18 * maxPosition;
  const step = maxPosition === 0 ? 0.5 : tickStep(Math.max(1e-6, padded) / 3);
  yLimit = maxPosition === 0 ? 1 : Math.max(step, Math.ceil(padded / step) * step);

  const path = samples.map(({ t, x }, i) => {
    const command = i === 0 ? 'M' : 'L';
    return `${command}${plotX(t).toFixed(2)},${plotY(x).toFixed(2)}`;
  });
  byId('solution-path').setAttribute('d', path.join(' '));
  drawGrid(step);
  drawDisplacementAxis(maxPosition);
}

function drawGrid(positionStep) {
  const grid = byId('chart-grid');
  const axes = byId('chart-axes');
  const labels = byId('chart-labels');
  grid.replaceChildren();
  axes.replaceChildren();
  labels.replaceChildren();

  const { left, top, width, height } = chart;
  const right = left + width;
  const bottom = top + height;
  const ticks = Math.round(yLimit / positionStep);

  for (let i = -ticks; i <= ticks; i++) {
    const value = i * positionStep;
    const y = plotY(value);
    grid.append(svg('line', { x1: left, x2: right, y1: y, y2: y, class: 'grid-line' }));
    labels.append(svg('text', {
      x: left - 10, y: y + 5, 'text-anchor': 'end', class: 'tick-label',
    }, compact(value)));
  }

  const timeStep = tickStep(settings.duration / 5);
  for (let t = 0; t <= settings.duration + timeStep * 0.001; t += timeStep) {
    const x = plotX(t);
    grid.append(svg('line', { x1: x, x2: x, y1: top, y2: bottom, class: 'grid-line' }));
    axes.append(svg('line', { x1: x, x2: x, y1: bottom, y2: bottom + 5, class: 'axis-line' }));
    labels.append(svg('text', {
      x, y: bottom + 32, 'text-anchor': 'middle', class: 'tick-label',
    }, compact(t)));
  }

  axes.append(
    svg('line', { x1: left, x2: right, y1: bottom, y2: bottom, class: 'axis-line' }),
    svg('line', { x1: left, x2: left, y1: top, y2: bottom, class: 'axis-line' }),
    svg('line', { x1: left, x2: right, y1: plotY(0), y2: plotY(0), class: 'zero-line' }),
  );
}

// Spring and piston ---------------------------------------------------------

const diagram = {
  equilibrium: 370,
  travel: 160,
  pistonRest: 112,
  pistonStroke: 28,
  housingEnd: 70,
};
let animationExtent;

function drawDisplacementAxis(maxPosition) {
  // Use a single scale for the mass and piston. In free motion, the undamped
  // amplitude bounds the displacement even when the initial velocity is large.
  const amplitude = settings.A > 0
    ? maxPosition
    : Math.hypot(settings.x0, settings.v0 / model.omega0);
  const pistonAmplitude = settings.A / settings.k;
  animationExtent = Math.max(
    1,
    1.25 * amplitude,
    diagram.travel * pistonAmplitude / diagram.pistonStroke,
  );

  const axis = byId('displacement-axis');
  axis.replaceChildren(svg('line', {
    x1: diagram.equilibrium - diagram.travel,
    x2: diagram.equilibrium + diagram.travel,
    y1: 254, y2: 254, class: 'axis-line',
  }));

  for (const sign of [-1, 0, 1]) {
    const x = diagram.equilibrium + sign * diagram.travel;
    axis.append(
      svg('line', { x1: x, x2: x, y1: 249, y2: 259, class: 'axis-line' }),
      svg('text', { x, y: 291, 'text-anchor': 'middle', class: 'tick-label' },
        compact(sign * animationExtent)),
    );
  }
}

function springPath(anchor, end, y) {
  const start = anchor + 14;
  const finish = end - 14;
  const turns = 12;
  const pitch = (finish - start) / turns;
  const radiusX = pitch / (2 * Math.PI) + 3.5;
  const radiusY = 13;
  const kappa = 4 * (Math.SQRT2 - 1) / 3;
  const quadrants = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 0]];
  let path = `M${anchor} ${y}H${start}`;

  // Each Bézier curve traces a quarter ellipse and advances a quarter turn.
  for (let quarter = 0; quarter < turns * 4; quarter++) {
    const [cosA, sinA] = quadrants[quarter % 4];
    const [cosB, sinB] = quadrants[quarter % 4 + 1];
    const ax = start + pitch * quarter / 4 + radiusX * (cosA - 1);
    const ay = y + radiusY * sinA;
    const bx = start + pitch * (quarter + 1) / 4 + radiusX * (cosB - 1);
    const by = y + radiusY * sinB;
    const coordinates = [
      ax + pitch / 12 - kappa * radiusX * sinA,
      ay + kappa * radiusY * cosA,
      bx - pitch / 12 + kappa * radiusX * sinB,
      by - kappa * radiusY * cosB,
      bx, by,
    ];
    path += `C${coordinates.map(value => value.toFixed(2)).join(' ')}`;
  }
  return `${path}H${end.toFixed(2)}`;
}

function drawSpring(position, pistonPosition) {
  const scale = diagram.travel / animationExtent;
  const center = diagram.equilibrium + scale * position;
  const stroke = scale * pistonPosition;
  const face = diagram.pistonRest + stroke;

  // The piston face and mass have half-widths of 5 and 38 SVG units.
  byId('mass-group').setAttribute('transform', `translate(${center} 0)`);
  byId('piston-face').setAttribute('transform', `translate(${face} 0)`);
  byId('piston-rod').setAttribute('width', face - 5 - diagram.housingEnd);
  byId('spring-coil').setAttribute('d', springPath(face + 5, center - 38, 153));

  if (settings.A > 0) {
    byId('force-arrow').setAttribute('x1', diagram.pistonRest);
    byId('force-arrow').setAttribute('x2', face);
    byId('force-arrow').setAttribute('visibility', Math.abs(stroke) < 0.15 ? 'hidden' : 'visible');
    byId('force-connector').setAttribute('x1', face);
    byId('force-connector').setAttribute('x2', face);
    byId('force-symbol').setAttribute('x', diagram.pistonRest + stroke / 2);
  }
}

// Animation and playback ---------------------------------------------------

// Evaluate the solution at the same instant for both panels and the readouts.
function render(forceText = false) {
  const { x, v } = model.at(time);
  const force = model.force(time);
  const pistonPosition = force / settings.k;
  const dotX = plotX(time);
  const visibleWidth = byId('reveal').checked ? Math.max(0, dotX - chart.left) : chart.width;

  byId('tracking-dot').setAttribute('cx', dotX);
  byId('tracking-dot').setAttribute('cy', plotY(x));
  byId('time-guide').setAttribute('x1', dotX);
  byId('time-guide').setAttribute('x2', dotX);
  byId('reveal-rect').setAttribute('width', visibleWidth);
  byId('seek').value = time;
  drawSpring(x, pistonPosition);

  // Refresh numeric values less often during playback, immediately when paused.
  const now = performance.now();
  if (forceText || now - lastTextUpdate > 75) {
    byId('time-value').textContent = format(time, 2);
    byId('position-readout').textContent = format(x);
    byId('velocity-readout').textContent = format(v);
    byId('force-readout').textContent = format(force);
    byId('piston-readout').textContent = format(pistonPosition);
    byId('seek').setAttribute('aria-valuetext', `${format(time, 2)} seconds`);
    lastTextUpdate = now;
  }
}

function playbackState() {
  if (running) return 'Playing';
  if (time >= settings.duration) return 'Complete';
  return time === 0 ? 'Ready' : 'Paused';
}

function setRunning(value) {
  running = value;
  lastFrame = null;
  const label = running ? 'Pause' : 'Play';
  const icon = running ? 'M4 3H7V13H4ZM10 3H13V13H10Z' : 'M5 3 13 8 5 13Z';
  byId('play-label').textContent = label;
  byId('play-icon').setAttribute('d', icon);
  byId('play').setAttribute('aria-label', label);
  byId('playback-state').textContent = playbackState();

  if (frameId !== null) cancelAnimationFrame(frameId);
  frameId = running ? requestAnimationFrame(advance) : null;
  if (!running) render(true);
}

function advance(timestamp) {
  if (!running) return;
  if (lastFrame !== null) {
    const seconds = (timestamp - lastFrame) / 1000;
    time += seconds * Number(byId('speed').value);
  }
  lastFrame = timestamp;

  if (time >= settings.duration) {
    if (!byId('loop').checked) {
      time = settings.duration;
      setRunning(false);
      return;
    }
    time %= settings.duration;
  }

  render();
  frameId = requestAnimationFrame(advance);
}

byId('play').addEventListener('click', () => {
  if (!running && time >= settings.duration) {
    time = 0;
    render(true);
  }
  setRunning(!running);
});

byId('restart').addEventListener('click', () => {
  time = 0;
  setRunning(false);
});

byId('seek').addEventListener('input', () => {
  time = Number(byId('seek').value);
  setRunning(false);
});

byId('reveal').addEventListener('change', () => render(true));
byId('show-grid').addEventListener('change', () => {
  byId('solution').classList.toggle('hide-grid', !byId('show-grid').checked);
});

// Reset the clock so a hidden tab or a speed change cannot cause a time jump.
byId('speed').addEventListener('change', () => { lastFrame = null; });
document.addEventListener('visibilitychange', () => { lastFrame = null; });

document.addEventListener('keydown', event => {
  if (event.code !== 'Space' || event.altKey || event.ctrlKey || event.metaKey) return;
  if (/^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(event.target.tagName)) return;
  event.preventDefault();
  byId('play').click();
});

// Click or drag on the plot to inspect the solution at a particular time.
const plot = byId('plot-wrap');
let scrubbing = false;

function scrubAt(event) {
  const rect = byId('solution').getBoundingClientRect();
  const svgX = (event.clientX - rect.left) / rect.width * 600;
  const fraction = (svgX - chart.left) / chart.width;
  time = Math.max(0, Math.min(1, fraction)) * settings.duration;
  setRunning(false);
}

plot.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  scrubbing = true;
  plot.setPointerCapture(event.pointerId);
  scrubAt(event);
});
plot.addEventListener('pointermove', event => {
  if (scrubbing) scrubAt(event);
});
plot.addEventListener('pointerup', () => { scrubbing = false; });
plot.addEventListener('pointercancel', () => { scrubbing = false; });

// Startup ------------------------------------------------------------------

// Keep labels readable when the two panels shrink or stack on small screens.
const figureSizer = new ResizeObserver(entries => {
  for (const entry of entries) {
    const width = entry.contentRect.width;
    if (width <= 0) continue;
    const style = entry.target.style;
    // Convert screen pixels to viewBox units, leaving room on narrow phones.
    const units = Math.min(2, 600 / width);
    const f = figureStyle;
    style.setProperty('--tick-font', f.tickFontSize * units + 'px ' + f.tickFontFamily);
    style.setProperty('--axis-font', f.axisFontStyle + ' ' + f.axisFontSize * units + 'px ' + f.axisFontFamily);
    style.setProperty('--tick-color', f.tickColor);
    style.setProperty('--axis-color', f.axisColor);
    style.setProperty('--grid-color', f.gridColor);
    style.setProperty('--grid-width', f.gridLineWidth * units);
    style.setProperty('--axis-line-color', f.axisLineColor);
    style.setProperty('--axis-width', f.axisLineWidth * units);

    // The apparatus annotations are separate from the coordinate axes.
    style.setProperty('--svg-label-size', `${Math.max(16, 13 * 600 / width)}px`);
    style.setProperty('--svg-axis-size', `${Math.max(18, 14 * 600 / width)}px`);
  }
});
figureSizer.observe(byId('solution'));
figureSizer.observe(byId('spring'));

const inputs = Object.fromEntries(fields.map(({ key, input }) => [key, input]));
setupPresets(examples, applyForm, inputs);
