(() => {
  const panel = document.querySelector('[data-stunt-total]');
  if (!panel) return;
  const inputs = [...panel.querySelectorAll('input')];
  const result = panel.querySelector('output');
  function count() {
    const valid = inputs.every(input => input.validity.valid);
    result.textContent = valid
      ? String(Math.max(0, 300 - inputs.reduce((n, input) => n + Number(input.value), 0)))
      : panel.dataset.error;
  }
  panel.addEventListener('input', count);
  window.addEventListener('pageshow', count);
  count();
})();
