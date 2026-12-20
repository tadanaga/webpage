// Linear Systems Explorer — classroom examples
//
// Copy a block including its trailing comma, then change its id and label.
// Use a unique id for each example. The id 'custom' is reserved.
// Menu numbers follow the order below. Keep at least one example.
//
// Set this to the id of the example to load when the page opens.
export const defaultPresetId = 'node';

// Each matrix is written by rows: x′ = a*x + b*y and y′ = c*x + d*y.
// The explorer computes the classification and eigenvalues from these entries.
// Optional: add description: 'A question for students', below a label.
// L sets the window [-L, L] on both axes. h sets the grid spacing.

// x0 and y0 prefill the initial condition. Click Add solution to plot it.
// These controls keep the visitor's values when switching examples.
// To override a control for a particular example, include it in that block.
export const defaults = { L: 5, h: 1, x0: 1, y0: 1 };

export const presets = [
  {
    id: 'node',
    label: 'Node',
    a: 2, b: 0,
    c: 0, d: 1,
  },

  {
    id: 'saddle',
    label: 'Saddle',
    a: 2, b: 0,
    c: 0, d: -3,
  },

  {
    id: 'line',
    label: 'Line of equilibria',
    a: 2, b: 1,
    c: 4, d: 2,
  },

  {
    id: 'center',
    label: 'Center',
    a: 0, b: -1,
    c: 1, d: 0,
  },

  {
    id: 'spiral',
    label: 'Spiral',
    a: 1, b: 3,
    c: -3, d: 1,
  },

  {
    id: 'star',
    label: 'Star',
    a: 6, b: 0,
    c: 0, d: 6,
  },

  {
    id: 'degenerate',
    label: 'Degenerate node',
    a: 2, b: -1,
    c: 0, d: 2,
  },
];
