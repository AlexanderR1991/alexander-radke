/* Each original link also works independently of this enhancement. */
(() => {
  'use strict';
  function init() {
    if (!window.HTMLDialogElement ||
        typeof window.HTMLDialogElement.prototype.showModal !== 'function' ||
        document.querySelector('dialog.viewer')) return;

    const selector = 'a[data-lightbox][href]';
    const dialog = document.createElement('dialog');
    dialog.className = 'viewer';
    dialog.setAttribute('aria-label', 'Vergrößerte Bildansicht');
    dialog.innerHTML = `
      <div class="viewer__surface">
        <div class="viewer__top">
          <span class="viewer__label">Bildansicht</span>
          <button type="button" class="viewer__close" data-action="close" autofocus>
            <span>Schließen</span><span class="viewer__cross" aria-hidden="true"></span>
          </button>
        </div>
        <div class="viewer__stage"><img class="viewer__image" alt=""></div>
        <div class="viewer__foot">
          <div class="viewer__legend" aria-live="polite" aria-atomic="true">
            <span class="viewer__count"></span>
            <span class="viewer__caption"></span>
          </div>
          <div class="viewer__nav" role="group" aria-label="Bilder wechseln">
            <button type="button" data-action="prev" aria-label="Vorheriges Bild" title="Vorheriges Bild"><span aria-hidden="true">‹</span></button>
            <button type="button" data-action="next" aria-label="Nächstes Bild" title="Nächstes Bild"><span aria-hidden="true">›</span></button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(dialog);

    const image = dialog.querySelector('.viewer__image');
    const stage = dialog.querySelector('.viewer__stage');
    const caption = dialog.querySelector('.viewer__caption');
    const count = dialog.querySelector('.viewer__count');
    const nav = dialog.querySelector('.viewer__nav');
    let items = [];
    let index = 0;
    let opener = null;
    let touch = null;

    function display(target) {
      if (!items.length) return;
      index = (target + items.length) % items.length;
      const link = items[index];
      const title = link.dataset.caption || '';
      const alt = link.dataset.alt || link.querySelector('img')?.alt || title || 'Werkansicht';
      image.alt = alt;
      image.src = link.href;
      caption.textContent = title;
      count.textContent = 'Bild ' + (index + 1) + ' von ' + items.length;
      nav.hidden = items.length < 2;
    }

    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
          event.metaKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
      const link = event.target.closest(selector);
      if (!link || link.hasAttribute('download') || dialog.open) return;
      const group = link.dataset.group;
      const related = group ? Array.from(document.querySelectorAll(selector))
        .filter(item => item.dataset.group === group) : [link];
      const seen = new Set();
      items = related.filter(item => !seen.has(item.href) && seen.add(item.href));
      opener = link;
      display(items.findIndex(item => item.href === link.href));
      try {
        dialog.showModal();
      } catch {
        opener = null;
        return;
      }
      event.preventDefault();
      document.documentElement.classList.add('viewer-open');
    });

    dialog.addEventListener('click', event => {
      if (!(event.target instanceof Element)) return;
      const action = event.target.closest('button[data-action]')?.dataset.action;
      if (action === 'close' || event.target === dialog) dialog.close();
      else if (action === 'prev') display(index - 1);
      else if (action === 'next') display(index + 1);
    });
    dialog.addEventListener('keydown', event => {
      if (items.length < 2 || event.ctrlKey || event.altKey || event.metaKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        display(index + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    });
    // The browser handles Escape, inert background content and the modal focus trap.
    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('viewer-open');
      if (opener?.isConnected) opener.focus({preventScroll: true});
      opener = null;
      items = [];
      touch = null;
      image.removeAttribute('src');
    });

    stage.addEventListener('touchstart', event => {
      const first = event.touches[0];
      touch = event.touches.length === 1 ? {x:first.clientX, y:first.clientY} : null;
    }, {passive:true});
    stage.addEventListener('touchcancel', () => { touch = null; }, {passive:true});
    stage.addEventListener('touchend', event => {
      const first = event.changedTouches[0];
      if (touch && first && !event.touches.length && items.length > 1 &&
          (!window.visualViewport || window.visualViewport.scale <= 1.01)) {
        const dx = first.clientX - touch.x;
        const dy = first.clientY - touch.y;
        if (Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy) * 1.6) {
          display(index + (dx < 0 ? 1 : -1));
        }
      }
      touch = null;
    }, {passive:true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
