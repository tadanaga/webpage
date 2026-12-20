// Run with node --test tests/*.test.mjs after editing the classroom examples.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const tools = {
  'scalar-ode': ['f', 'tmin', 'tmax', 'xmin', 'xmax', 'h'],
  'linear-systems': ['a', 'b', 'c', 'd'],
  'nonlinear-systems': ['f', 'g', 'xmin', 'xmax', 'ymin', 'ymax', 'h', 'piticks'],
  pendulum: ['omega', 'gamma', 'theta0', 'thetaDot0', 'duration'],
};

// Use the actual expression parser so a typo in an equation fails the test.
function getParser(folder, name) {
  const file = name === 'scalar-ode' ? 'core.js' : 'app.js';
  const source = readFileSync(new URL(file, folder), 'utf8');
  // The nonlinear app also registers browser events when loaded.
  const context = {
    document: { getElementById: () => ({ getContext: () => ({}) }) },
    ResizeObserver: class { observe() {} },
  };
  vm.runInNewContext(source, context);
  return context.expression;
}

for (const [name, required] of Object.entries(tools)) {
  const folder = new URL('../tools/' + name + '/', import.meta.url);
  const { presets, defaultPresetId, defaults } = await import(new URL('presets.mjs', folder));
  const html = readFileSync(new URL('index.html', folder), 'utf8');
  const parse = required.includes('f') ? getParser(folder, name) : null;

  test(name + ' menu', () => {
    assert.ok(presets.some(p => p.id === defaultPresetId), 'Check defaultPresetId');
    const ids = new Set(['custom']);
    for (const { id, label } of presets) {
      assert.ok(id?.trim() && !ids.has(id), 'Missing, duplicate or reserved id: ' + id);
      assert.ok(label?.trim(), 'Missing label for ' + id);
      ids.add(id);
    }
  });

  for (const preset of presets) {
    test(name + ' example: ' + preset.id, () => {
      const { id, label, description, ...values } = { ...defaults, ...preset };
      for (const key of required) assert.ok(key in values, 'Missing ' + key);
      for (const [key, value] of Object.entries(values)) {
        const tag = html.match(/<input\b[^>]*>/g).find(input => input.includes('id="' + key + '"'));
        assert.ok(tag, 'No input for ' + key);
        if (key === 'f' || key === 'g') {
          assert.equal(typeof parse(value), 'function');
        } else if (tag.includes('type="checkbox"')) {
          assert.equal(typeof value, 'boolean');
        } else {
          const number = parse && typeof value === 'string' ? parse(value)(NaN, NaN) : value;
          assert.ok(Number.isFinite(number), 'Invalid ' + key);
          const min = Number(tag.match(/min="([^"]+)"/)?.[1] ?? -Infinity);
          const max = Number(tag.match(/max="([^"]+)"/)?.[1] ?? Infinity);
          assert.ok(number >= min && number <= max, key + ' is outside the input range');
          values[key] = number;
        }
      }
      for (const axis of ['t', 'x', 'y']) {
        if (axis + 'min' in values) {
          assert.ok(values[axis + 'min'] < values[axis + 'max'], 'Check ' + axis + ' bounds');
        }
      }
    });
  }
}
