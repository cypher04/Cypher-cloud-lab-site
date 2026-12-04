// Pause control for the rotating hero word (CCL-TASK-38, CCL-DEC-44).
// WCAG 2.2 SC 2.2.2: motion that starts by itself and runs over 5 s needs a
// way to pause it. The button ships `hidden` and only appears once this runs,
// so nothing is shown that can't work. CSS hides it under reduced motion,
// where the word is already still.

const motionBtn = document.querySelector<HTMLButtonElement>('.motion-btn');
const rotator = document.querySelector<HTMLElement>('.rotator');
if (motionBtn && rotator) {
  const setPaused = (paused: boolean) => {
    rotator.classList.toggle('is-paused', paused);
    // A toggle keeps one name and flips aria-pressed; changing the name as
    // well makes screen readers announce a confusing double state.
    motionBtn.setAttribute('aria-pressed', String(paused));
  };
  motionBtn.hidden = false;
  motionBtn.addEventListener('click', () => {
    setPaused(motionBtn.getAttribute('aria-pressed') !== 'true');
  });
}
