// Nonlinear Systems Explorer — classroom examples
//
// Copy a block including its trailing comma, then change its id and label.
// Use a unique id for each example. The id 'custom' is reserved.
// Menu numbers follow the order below. Keep at least one example.
//
// Set this to the id of the example to load when the page opens.
export const defaultPresetId = 'shifted';

// x′ = f(x,y), y′ = g(x,y). Write the two expressions as strings.
// Use * for multiplication, ^ for powers and pi for π. Bounds may be
// numbers or expressions like '3*pi'. h sets the field spacing.
// Set piticks to true for multiples of π on the horizontal axis.
// Optional: add description: 'A question for students', below a label.
// duration is the time in each direction, in seconds (1 to 100).

// x0 and y0 prefill the initial condition. Click Add solution to plot it.
// These controls keep the visitor's values when switching examples.
// To override a control for a particular example, include it in that block.
export const defaults = { duration: 20, x0: 1, y0: 1 };

export const presets = [
  {
    id: 'shifted',
    label: 'Shifted Linear',
    f: '-3*x+y+2',
    g: '-4*x+2*y+2',
    xmin: -3,
    xmax: 5,
    ymin: -3,
    ymax: 5,
    h: 0.5,
    piticks: false,
  },

  {
    id: 'saddle-node',
    label: 'Saddle and Node',
    f: 'x-y',
    g: '2*y*(y-1)',
    xmin: -3.5,
    xmax: 4.5,
    ymin: -3.5,
    ymax: 4.5,
    h: 0.5,
    piticks: false,
  },

  {
    id: 'saddle-spiral',
    label: 'Saddle and Spiral',
    f: '1-x-y',
    g: 'x^2-1',
    xmin: -4,
    xmax: 4,
    ymin: -2,
    ymax: 6,
    h: 0.4,
    piticks: false,
  },

  {
    id: 'competition',
    label: 'Competing Species',
    f: 'x*(3-x)-2*x*y',
    g: 'y*(2-y)-x*y',
    xmin: -0.5,
    xmax: 5,
    ymin: -0.5,
    ymax: 4,
    h: 0.25,
    piticks: false,
  },

  {
    id: 'predator-prey',
    label: 'Predator-Prey',
    f: '4*x-2*x*y',
    g: '-3*y+x*y',
    xmin: -0.5,
    xmax: 5,
    ymin: -0.5,
    ymax: 4,
    h: 0.25,
    piticks: false,
  },

  {
    id: 'pendulum',
    label: 'Pendulum',
    f: 'y',
    g: '-4*sin(x)',
    xmin: '-3*pi',
    xmax: '3*pi',
    ymin: -5,
    ymax: 5,
    h: 0.5,
    piticks: true,
  },
];
