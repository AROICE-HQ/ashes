// The film. Nothing of it is fetched until someone presses play. The home page
// holds a still that links to /film/, and a press puts the player in its place.
const upright = matchMedia('(max-width: 620px) and (orientation: portrait)');
const file = () => (upright.matches ? '/assets/film/ashes-film-tall.mp4' : '/assets/film/ashes-film.mp4');

const still = document.querySelector('a.film-still');
still?.addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  const video = Object.assign(document.createElement('video'), { controls: true, playsInline: true, src: file() });
  video.setAttribute('aria-label', 'The Ashes film');
  video.append(Object.assign(document.createElement('track'), { kind: 'captions', srclang: 'en', label: 'English', src: '/assets/film/ashes-film.vtt' }));
  video.addEventListener('ended', () => {
    if (document.fullscreenElement === video) document.exitFullscreen();
    const here = document.activeElement === video;
    video.replaceWith(still);
    if (here) still.focus({ preventScroll: true });
  });
  still.replaceWith(video);
  video.focus({ preventScroll: true });
  video.play().catch(() => { /* the controls are there to press */ });
});

// On its own page the player is in the HTML. A phone held upright gets the tall cut.
const player = document.querySelector('.film video[poster]');
if (player && upright.matches) Object.assign(player, { poster: '/assets/film/still-tall.webp', src: file() });
