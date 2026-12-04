// Pause control for the rotating hero word (CCL-TASK-38, CCL-DEC-44).
// WCAG 2.2 SC 2.2.2: motion that starts by itself and runs over 5 s needs a
// way to pause it. The rotation only starts here (.is-live), together with
// the button, so it never runs without a way to stop it. CSS hides the button
// under reduced motion, where the word is already still.

const CYCLE_MS = 17500; // matches rotate-word in global.css
const motionBtn = document.querySelector<HTMLButtonElement>('.motion-btn');
const rotator = document.querySelector<HTMLElement>('.rotator');
if (motionBtn && rotator) {
  const words = Array.from(rotator.children) as HTMLElement[];
  const slot = CYCLE_MS / words.length;

  // The word on screen now. A word fades out in the last 20% of its slot, so
  // from that point the next word is the one to show.
  const currentIndex = (): number => {
    const t = Number(words[0]?.getAnimations()[0]?.currentTime ?? 0) % CYCLE_MS;
    return Math.floor((t + slot * 0.2) / slot) % words.length;
  };

  const setPaused = (paused: boolean) => {
    const current = paused ? currentIndex() : -1;
    words.forEach((w, i) => w.classList.toggle('is-current', i === current));
    rotator.classList.toggle('is-paused', paused);
    // A toggle keeps one name and flips aria-pressed; changing the name as
    // well makes screen readers announce a confusing double state.
    motionBtn.setAttribute('aria-pressed', String(paused));
  };

  rotator.classList.add('is-live');
  motionBtn.hidden = false;
  motionBtn.addEventListener('click', () => {
    setPaused(motionBtn.getAttribute('aria-pressed') !== 'true');
  });
}
