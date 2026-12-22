// Runs before first paint. Ashes is dark unless someone chose otherwise.
try {
  if (localStorage.getItem('ashes-theme') === 'light') document.documentElement.dataset.theme = 'light';
} catch { /* storage blocked: stay dark */ }
