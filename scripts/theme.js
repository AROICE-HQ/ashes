// Runs before first paint. Ashes is dark unless someone chose otherwise.
try {
  if (localStorage.getItem('ashes-theme') === 'light') document.documentElement.dataset.theme = 'light';
} catch { /* storage blocked: stay dark */ }

// Phones and tablets can't run the extension, so they get different buttons.
if (/Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) document.documentElement.classList.add('handheld');
