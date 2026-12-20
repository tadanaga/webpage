import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultPresetId, presets } from '../tools/spring/presets.mjs';
import { createOscillator } from '../tools/spring/physics.mjs';

test('the preset menu has unique ids and a valid startup example', () => {
  const ids = new Set(['custom']);
  for (const { id, label, description } of presets) {
    assert.ok(id?.trim(), 'Each example needs an id');
    assert.ok(!ids.has(id), `Duplicate or reserved preset id: ${id}`);
    assert.ok(label?.trim(), `Missing menu label for ${id}`);
    assert.ok(description?.trim(), `Missing description for ${id}`);
    ids.add(id);
  }
  assert.ok(presets.some(p => p.id === defaultPresetId), 'Check defaultPresetId in presets.mjs');
});

for (const preset of presets) {
  test(`spring example: ${preset.id}`, () => {
    for (const key of ['m', 'gamma', 'k', 'x0', 'v0', 'A', 'omega', 'duration']) {
      assert.ok(Number.isFinite(preset[key]), `${key} must be a number`);
    }
    assert.ok(preset.duration >= 0.1 && preset.duration <= 120);
    const model = createOscillator(preset);
    for (const t of [0, preset.duration / 2, preset.duration]) {
      const { x, v } = model.at(t);
      assert.ok(Number.isFinite(x) && Number.isFinite(v), `Invalid motion at t = ${t}`);
    }
  });
}
