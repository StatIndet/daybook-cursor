const surface = document.getElementById('cursor-surface');
const cursor = DaybookCursor.installCursor(surface);
const cursorOption = document.getElementById('cursor-enabled');
const clockOption = document.getElementById('clock-enabled');
const liquidButton = document.getElementById('liquid-toggle');

function syncOptions() {
  cursor.setEnabled(cursorOption.checked);
  clockOption.disabled = !cursorOption.checked;
  cursor.setClockEnabled(cursorOption.checked && clockOption.checked);
}

function togglePressed(button) {
  const pressed = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(pressed));
  return pressed;
}

cursorOption.addEventListener('change', syncOptions);
clockOption.addEventListener('change', syncOptions);
syncOptions();

liquidButton.addEventListener('click', () => {
  const playing = togglePressed(liquidButton);
  liquidButton.textContent = playing ? '停止 Liquid Loop' : '播放 Liquid Loop';
  surface.classList.toggle('is-busy', playing);
  cursor.setLoading(playing);
});

for (const id of ['hover-target', 'zoom-example']) {
  const button = document.getElementById(id);
  button.addEventListener('click', () => togglePressed(button));
}
