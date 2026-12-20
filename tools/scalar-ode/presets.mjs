// Scalar ODE Explorer — classroom examples
//
// Copy a block including its trailing comma, then change its id and label.
// Use a unique id for each example. The id 'custom' is reserved.
// Menu numbers follow the order below. Keep at least one example.
//
// Set this to the id of the example to load when the page opens.
export const defaultPresetId = 'logistic';

// x′ = f(x,t). Enter f as a string, using * for multiplication and ^ for powers.
// tmin, tmax and xmin, xmax set the plot window. Use numbers or strings
// like '-2*pi'. The field spacing h is measured along each axis.
// The description appears under the form.

// t0 and x0 prefill the initial condition. Click Add solution to plot it.
// These controls keep the visitor's values when switching examples.
// To override a control for a particular example, include it in that block.
export const defaults = { t0: 0, x0: 0.5 };

export const presets = [
  {
    id: 'logistic',
    label: 'Logistic growth',
    description: 'An autonomous equation: slopes depend only on x. The horizontal solutions x = 0 and x = 1 are equilibria.',
    f: 'x*(1-x)',
    tmin: -2,
    tmax: 6,
    xmin: -1,
    xmax: 3,
    h: 0.4,
  },

  {
    id: 'decay',
    label: 'Exponential decay',
    description: 'Solutions approach x = 0 as time increases. Try initial conditions above and below zero.',
    f: '-x',
    tmin: -2,
    tmax: 6,
    xmin: -3,
    xmax: 3,
    h: 0.4,
  },

  {
    id: 'periodic',
    label: 'Periodic forcing',
    description: 'Time-dependent forcing changes the slopes along each horizontal line. Compare solutions from several initial conditions.',
    f: 'sin(t)-x',
    tmin: 0,
    tmax: 12,
    xmin: -3,
    xmax: 3,
    h: 0.5,
  },

  {
    id: 'blow-up',
    label: 'Finite-time blow-up',
    description: 'For x(0) > 0, the exact solution x(t) = x(0)/(1 − t x(0)) blows up in finite forward time. The displayed curve stops at the window edge.',
    f: 'x^2',
    tmin: -2,
    tmax: 3,
    xmin: -3,
    xmax: 4,
    h: 0.3,
  },

  {
    id: 'time-dependent',
    label: 'Time-dependent slope',
    description: 'The zero-slope curves satisfy x² = t. They are not equilibrium solutions: a solution need not stay on a zero-slope curve.',
    f: 'x^2-t',
    tmin: -2,
    tmax: 6,
    xmin: -3,
    xmax: 4,
    h: 0.4,
  },
];
