// "Copy address" on the Contact page (CCL-TASK-33, CCL-DEC-45). The button
// ships `hidden` and only appears when this runs and the Clipboard API is
// there, so nothing is shown that can't work. The status text is announced
// politely by screen readers; the visible label reads "Copied" for 2 s.

const copyBtn = document.querySelector<HTMLButtonElement>('.copy-btn');
const label = copyBtn?.querySelector<HTMLElement>('.copy-label');
const status = document.querySelector<HTMLElement>('.copy-status');
if (copyBtn && label && status && navigator.clipboard) {
  const text = copyBtn.dataset.copy ?? '';
  let timer: number | undefined;
  copyBtn.hidden = false;
  const reset = () => {
    label.textContent = 'Copy address';
    copyBtn.classList.remove('is-copied');
  };
  copyBtn.addEventListener('click', async () => {
    window.clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(text);
      label.textContent = 'Copied';
      copyBtn.classList.add('is-copied');
      status.textContent = 'Email address copied';
    } catch {
      // A failed retry must not keep the earlier "Copied" label.
      reset();
      status.textContent = 'Copy failed. The address is shown above.';
      return;
    }
    timer = window.setTimeout(() => {
      reset();
      status.textContent = '';
    }, 2000);
  });
}
