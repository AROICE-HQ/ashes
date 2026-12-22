// Runs before first paint. Ashes is dark unless someone chose otherwise.
try {
  if (localStorage.getItem('ashes-theme') === 'light') document.documentElement.dataset.theme = 'light';
} catch { /* storage blocked: stay dark */ }

// The Chrome Web Store still has 2.9.0. Edge and Firefox have version 3, so
// they don't need the note about waiting. Remove this, .chrome-wait and the
// notes once Chrome has it.
if (/Edg\/|Firefox\//.test(navigator.userAgent)) document.documentElement.classList.add('has-v3');

// Phones and tablets can't run the extension, so they get different buttons.
if (/Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) document.documentElement.classList.add('handheld');
