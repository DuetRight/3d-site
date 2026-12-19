// js/ui-transformations.js: Native before/after gallery & neighborhood filters (r/20261213-1).
// Classic script, zero innerHTML, zero third-party dependencies.
(() => {
  const root = document.querySelector('[data-tf-gallery]');
  if (!root) return;

  const cards = [...root.querySelectorAll('[data-tf-card]')];
  const filterBtns = [...root.querySelectorAll('[data-tf-filter]')];
  const countEl = root.querySelector('[data-tf-count]');

  // ---------- before / after sliders ----------
  const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));

  cards.forEach((card) => {
    const compare = card.querySelector('.tf-compare');
    const knob = card.querySelector('.tf-knob');
    if (!compare || !knob) return;

    const setPos = (val, { playWipe = false } = {}) => {
      const prev = Number(knob.getAttribute('aria-valuenow') || 50);
      const next = clamp(val);
      compare.style.setProperty('--p', `${next}%`);
      knob.setAttribute('aria-valuenow', String(next));
      const beforePct = next;
      const afterPct = 100 - next;
      knob.setAttribute('aria-valuetext', `${beforePct}% before, ${afterPct}% after`);
      if (playWipe && ((prev < 50 && next >= 50) || (prev > 50 && next <= 50))) {
        window.DRSound?.play?.('wipe');
      }
    };

    const pctFromClientX = (clientX) => {
      const rect = compare.getBoundingClientRect();
      if (!rect.width) return 50;
      return ((clientX - rect.left) / rect.width) * 100;
    };

    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let activePointerId = null;

    const onDown = (e) => {
      if (e.target.closest('[data-tf-set]')) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      moved = e.pointerType === 'mouse';
      dragging = true;
      if (moved) {
        compare.setPointerCapture?.(e.pointerId);
        setPos(pctFromClientX(e.clientX), { playWipe: true });
      }
    };

    const onMove = (e) => {
      if (!dragging || e.pointerId !== activePointerId) return;
      if (!moved) {
        const dx = Math.abs(e.clientX - startX);
        const dy = Math.abs(e.clientY - startY);
        if (dx < 6 && dy < 6) return;
        if (dy > dx) {
          dragging = false;
          activePointerId = null;
          return;
        }
        moved = true;
        compare.setPointerCapture?.(e.pointerId);
      }
      setPos(pctFromClientX(e.clientX), { playWipe: true });
    };

    const onUp = (e) => {
      if (e.pointerId !== activePointerId) return;
      dragging = false;
      moved = false;
      activePointerId = null;
    };

    compare.addEventListener('pointerdown', onDown);
    compare.addEventListener('pointermove', onMove);
    compare.addEventListener('pointerup', onUp);
    compare.addEventListener('pointercancel', onUp);

    knob.addEventListener('keydown', (e) => {
      const cur = Number(knob.getAttribute('aria-valuenow') || 50);
      const step = e.shiftKey ? 10 : 5;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPos(cur - step, { playWipe: true });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPos(cur + step, { playWipe: true });
      } else if (e.key === 'Home') {
        e.preventDefault();
        setPos(0, { playWipe: true });
      } else if (e.key === 'End') {
        e.preventDefault();
        setPos(100, { playWipe: true });
      }
    });

    card.querySelectorAll('[data-tf-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setPos(Number(btn.getAttribute('data-tf-set')), { playWipe: true });
      });
    });

    setPos(Number(knob.getAttribute('aria-valuenow') || 50));
  });

  // ---------- neighborhood filter chips ----------
  const applyFilter = (area) => {
    let shown = 0;
    cards.forEach((card) => {
      const match = area === 'all' || card.getAttribute('data-area') === area;
      card.hidden = !match;
      if (match) shown += 1;
    });
    filterBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-tf-filter') === area));
    });
    if (countEl) {
      const label = area === 'all'
        ? `Showing ${shown} of ${cards.length} Seattle transformations`
        : `Showing ${shown} of ${cards.length} transformations in ${filterBtns.find((b) => b.getAttribute('data-tf-filter') === area)?.getAttribute('data-area-label') || area}`;
      countEl.textContent = label;
    }
  };

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyFilter(btn.getAttribute('data-tf-filter') || 'all');
    });
  });

  applyFilter('all');
})();
