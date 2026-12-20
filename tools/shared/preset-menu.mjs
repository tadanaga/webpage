// Shared by the scalar, linear, nonlinear and pendulum tools.
// Each tool owns its examples in presets.mjs and its redraw logic in app.js.
export function setupPresets({ presets, defaultPresetId, defaults }, loadPreset) {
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
    fillControls(fields);
    loadPreset(preset);
  }

  menu.onchange = () => {
    const preset = presets.find(example => example.id === menu.value);
    if (preset) select(preset);
  };

  // Apply global controls only once so switching examples preserves user edits.
  fillControls(defaults);
  const initial = presets.find(example => example.id === defaultPresetId) ?? presets[0];
  if (initial) select(initial);
  else document.getElementById('error').textContent = 'Add an example in presets.mjs.';
}

// Each parameter name matches the id of its input in index.html.
function fillControls(values) {
  for (const [id, value] of Object.entries(values)) {
    const input = document.getElementById(id);
    if (input.type === 'checkbox') input.checked = value;
    else input.value = value;
  }
}
