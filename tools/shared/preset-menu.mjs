// All five tools use the same menu numbering and startup behavior.
// Each tool owns its examples in presets.mjs and redraws after selection.
export function setupPresets({ presets, defaultPresetId, defaults = {} }, loadPreset, inputs = {}) {
  const menu = document.getElementById('preset');
  const custom = menu.querySelector('option[value="custom"]');
  const help = document.getElementById('preset-description');

  // Keep the id stable when examples are moved or renamed.
  presets.forEach(({ id, label }, index) => {
    menu.insertBefore(new Option(`${index + 1}. ${label}`, id), custom);
  });

  function select(preset) {
    const { id, label, description, ...fields } = preset;
    menu.value = id;
    help.textContent = description ?? '';
    help.hidden = !description;
    fillControls(fields, inputs);
    loadPreset(preset);
  }

  menu.onchange = () => {
    const preset = presets.find(example => example.id === menu.value);
    if (preset) select(preset);
  };

  // Apply global controls only once so switching examples preserves user edits.
  fillControls(defaults, inputs);
  const initial = presets.find(example => example.id === defaultPresetId) ?? presets[0];
  if (initial) select(initial);
  else {
    const error = document.getElementById('error') ?? document.getElementById('form-error');
    error.textContent = 'Add an example in presets.mjs.';
    error.hidden = false;
  }
}

// Most keys match an input id. The spring tool maps symbols like m to
// descriptive ids like mass so the example file can use the ODE notation.
function fillControls(values, inputs) {
  for (const [id, value] of Object.entries(values)) {
    const input = inputs[id] ?? document.getElementById(id);
    if (input.type === 'checkbox') input.checked = value;
    else input.value = value;
  }
}
