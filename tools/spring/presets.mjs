// Spring simulator examples
//
// The menu follows the order below. To add an example, copy a whole block
// (including the trailing comma), give it a unique id, and edit its values.
// Move or delete a block to reorder or remove it. Leave at least one example.
// The id "custom" is reserved for visitors who edit the form.
//
// Set this to the id of the example students should see when the page opens.
export const defaultPresetId = 'undamped';

// Equation: m x″ + gamma x′ + k x = A cos(omega t)
//   m        mass (kg)                    0.1 to 100
//   gamma    damping (N·s/m)              0 to 100   (critical = 2 * Math.sqrt(m * k))
//   k        spring constant (N/m)        0.1 to 100
//   x0       initial position (m)        -10 to 10
//   v0       initial velocity (m/s)      -20 to 20
//   A        force amplitude (N)          0 to 100   (0 turns off the drive)
//   omega    drive frequency (rad/s)      0 to 50
//   duration length of the plot (s)       0.1 to 120
//
// Each example is independent. Changing one will not affect the others.
export const presets = [
  // Free motion: vary damping while keeping the same initial conditions.
  {
    id: 'undamped',
    label: 'Undamped',
    description: 'A steady oscillation with no loss of amplitude.',
    m: 1,
    gamma: 0,
    k: 4,
    x0: 1,
    v0: 0,
    A: 0,
    omega: 2,
    duration: 15,
  },

  {
    id: 'underdamped',
    label: 'Underdamped',
    description: 'Oscillations gradually settle back to equilibrium.',
    m: 1,
    gamma: 0.6,
    k: 4,
    x0: 1,
    v0: 0,
    A: 0,
    omega: 2,
    duration: 15,
  },

  {
    id: 'critical',
    label: 'Critically damped',
    description: 'Returns to equilibrium without repeated oscillations at the critical damping threshold.',
    m: 1,
    gamma: 4,
    k: 4,
    x0: 1,
    v0: 0,
    A: 0,
    omega: 2,
    duration: 15,
  },

  {
    id: 'overdamped',
    label: 'Overdamped',
    description: 'Stronger damping gives a slower return to equilibrium.',
    m: 1,
    gamma: 7,
    k: 4,
    x0: 1,
    v0: 0,
    A: 0,
    omega: 2,
    duration: 15,
  },

  // Forced motion: compare the drive frequency with sqrt(k / m).
  {
    id: 'forced',
    label: 'Forced oscillation',
    description: 'A moving piston drives the spring. Watch the piston and the mass fall out of step.',
    m: 1,
    gamma: 0.6,
    k: 4,
    x0: 0,
    v0: 0,
    A: 1,
    omega: 1.5,
    duration: 20,
  },

  {
    id: 'resonance',
    label: 'Undamped resonance',
    description: 'With no damping and ω = ω₀, resonance produces growing oscillations.',
    m: 1,
    gamma: 0,
    k: 4,
    x0: 0,
    v0: 0,
    A: 1,
    omega: 2,
    duration: 20,
  },

  {
    id: 'beats',
    label: 'Beats',
    description: 'Nearby forcing and natural frequencies produce alternating large and small oscillations.',
    m: 1,
    gamma: 0,
    k: 4,
    x0: 0,
    v0: 0,
    A: 1,
    omega: 1.8,
    duration: 40,
  },
];
