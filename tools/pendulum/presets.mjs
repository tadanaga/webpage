// Pendulum Simulator — classroom examples
//
// Copy a block including its trailing comma, then change its id and label.
// Use a unique id for each example. The id 'custom' is reserved.
// Menu numbers follow the order below. Keep at least one example.
//
// Set this to the id of the example to load when the page opens.
export const defaultPresetId = 'small';

// θ″ + gamma θ′ + omega² sin(θ) = 0
//   omega      natural frequency (rad/s), 0.1 to 20
//   gamma      damping (1/s), 0 to 100. The linearization is critical at 2*omega.
//   theta0     initial angle (rad), -30 to 30. Use Math.PI for π.
//   thetaDot0  initial angular velocity (rad/s), -30 to 30
//   duration   simulation time (s), 1 to 60
//   h          phase-plane grid spacing, 0.2 to 5
// Update the description when changing the numbers shown to students.

// These controls keep the visitor's values when switching examples.
// To override a control for a particular example, include it in that block.
export const defaults = { h: 1 };

export const presets = [
  {
    id: 'small',
    label: 'Undamped — Small Swings',
    description: 'ω = 2, γ = 0; θ(0) = π/4, θ′(0) = 0.',
    omega: 2,
    gamma: 0,
    theta0: Math.PI / 4,
    thetaDot0: 0,
    duration: 10,
  },

  {
    id: 'separatrix',
    label: 'Undamped — Separatrix',
    description: 'ω = 2, γ = 0; θ(0) = 0, θ′(0) = 4 (separatrix energy).',
    omega: 2,
    gamma: 0,
    theta0: 0,
    thetaDot0: 4,
    duration: 10,
  },

  {
    id: 'rotation',
    label: 'Undamped — Over-the-Top',
    description: 'ω = 2, γ = 0; θ(0) = π, θ′(0) = 2 (full rotations).',
    omega: 2,
    gamma: 0,
    theta0: Math.PI,
    thetaDot0: 2,
    duration: 10,
  },

  {
    id: 'underdamped',
    label: 'Underdamped',
    description: 'ω = 2, γ = 2 < 2ω; θ(0) = π/4, θ′(0) = 0.',
    omega: 2,
    gamma: 2,
    theta0: Math.PI / 4,
    thetaDot0: 0,
    duration: 10,
  },

  {
    id: 'critical',
    label: 'Critically Damped',
    description: 'ω = 2, γ = 4 = 2ω; θ(0) = π/4, θ′(0) = 0.',
    omega: 2,
    gamma: 4,
    theta0: Math.PI / 4,
    thetaDot0: 0,
    duration: 10,
  },

  {
    id: 'overdamped',
    label: 'Overdamped',
    description: 'ω = 2, γ = 8 > 2ω; θ(0) = π/4, θ′(0) = 0.',
    omega: 2,
    gamma: 8,
    theta0: Math.PI / 4,
    thetaDot0: 0,
    duration: 10,
  },
];
