// Shared by every page: theme switch, store links, forms, year.

const root = document.documentElement;

for (const el of document.querySelectorAll('[data-year]')) el.textContent = new Date().getFullYear();

const toggle = document.querySelector('.theme-toggle');
if (toggle) {
  const label = () => toggle.setAttribute('aria-label', root.dataset.theme === 'light' ? 'Switch to dark' : 'Switch to light');
  label();
  toggle.addEventListener('click', () => {
    if (root.dataset.theme === 'light') delete root.dataset.theme; else root.dataset.theme = 'light';
    try { localStorage.setItem('ashes-theme', root.dataset.theme || 'dark'); } catch { /* not remembered */ }
    label();
    document.dispatchEvent(new Event('ashes:theme'));
  });
}

// Point install buttons at the right store for this browser.
const STORES = {
  chrome: 'https://chromewebstore.google.com/detail/ldjabgmogbniabagofffdgkohdeemiim',
  edge: 'https://microsoftedge.microsoft.com/addons/detail/ashes-new-tab/jaaaiofhkekngalfikbpidbgolncncao',
  firefox: 'https://addons.mozilla.org/firefox/addon/ashes-new-tab',
};
async function browser() {
  const ua = navigator.userAgent;
  if (await navigator.brave?.isBrave?.().catch(() => false)) return ['Brave', STORES.chrome];
  if (/Edg\//.test(ua)) return ['Edge', STORES.edge];
  if (/OPR\//.test(ua)) return ['Opera', STORES.chrome];
  if (/Vivaldi/.test(ua)) return ['Vivaldi', STORES.chrome];
  if (/Firefox\//.test(ua)) return ['Firefox', STORES.firefox];
  return ['Chrome', STORES.chrome];
}
const installs = document.querySelectorAll('[data-install]');
if (root.classList.contains('handheld')) installs.forEach(sendToComputer);
else if (installs.length) {
  browser().then(([name, url]) => installs.forEach((a) => {
    a.href = url;
    a.textContent = `Add to ${name}`;
  }));
}

/** On a phone there is nothing to install, so offer the link instead. */
function sendToComputer(link) {
  const url = 'https://ashes.aroice.in/';
  const button = Object.assign(document.createElement('button'), { type: 'button', className: link.className, textContent: 'Send it to my computer' });
  const says = Object.assign(document.createElement('p'), { className: 'for-computers', textContent: 'Ashes is for Chrome, Edge, Brave and Firefox on a computer.' });
  says.setAttribute('role', 'status');
  button.addEventListener('click', async () => {
    try {
      if (navigator.share) { await navigator.share({ title: 'Ashes', url }); return; }
      await navigator.clipboard.writeText(url);
      says.textContent = 'Link copied. Send it to yourself and open it on your computer.';
    } catch (e) {
      if (e.name !== 'AbortError') says.textContent = 'On your computer, open ashes.aroice.in';
    }
  });
  link.replaceWith(button);
  (button.closest('.actions') || button).after(says);
}

// Feedback and farewell forms. Sent to Formspree, and only when someone
// presses the button.
for (const form of document.querySelectorAll('form[data-send]')) {
  const status = form.querySelector('[role="status"]');
  const button = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;
    status.textContent = 'Sending…';
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (!res.ok) throw new Error(String(res.status));
      const done = document.getElementById(form.dataset.send);
      form.hidden = true;
      done.hidden = false;
      done.focus();
    } catch {
      status.textContent = 'That didn’t send. Check your connection and try again. Your text is still here.';
      button.disabled = false;
    }
  });
}
