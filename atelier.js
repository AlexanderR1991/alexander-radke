(() => {
  const plate = document.querySelector('[data-plate]');
  if (!plate) return;
  const control = plate.querySelector('.switch');
  const buttons = [...control.querySelectorAll('button')];
  const details = {stich: 'Im Querschnitt', geometrie: 'Idealisiertes Modell'};
  function setView(view) {
    for (const [id] of Object.entries(details)) {
      document.getElementById(id).hidden = view !== id;
    }
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.view === view));
    document.getElementById('pl-detail').textContent = details[view];
  }
  control.addEventListener('click', event => {
    const button = event.target.closest('button[data-view]');
    if (button && control.contains(button)) setView(button.dataset.view);
  });
  control.hidden = false;
})();
