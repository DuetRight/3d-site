// Joins the 3D room to the page around it: the still picture leaves when the room is painted, and links in the text open a view or a part of the room.
(() => {
  const box = document.querySelector('.room3d'), canvas = document.querySelector('#model'); if (!box || !canvas) return;
  const stage = canvas.parentElement, ready = () => { if (!canvas.classList.contains('wc-ready')) return false; stage.classList.add('ready'); setTimeout(() => stage.classList.add('gone'), 1000); return true; };
  if (!ready()) { const mo = new MutationObserver(() => ready() && mo.disconnect()); mo.observe(canvas, { attributes: true, attributeFilter: ['class'] }); }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const open = (to) => { const [kind, id] = to.split(':'), room = window.__dr; if (!room || !room.go) return false; if (kind === 'part') room.go.step(0, id); else { const b = box.querySelector(`[data-view="${id}"]`); if (b) b.click(); else room.setView(id); } return true; };
  const go = (to) => { box.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); setTimeout(() => open(to), calm ? 0 : 650); };
  document.querySelectorAll('[data-room]').forEach((a) => a.addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); go(a.dataset.room); }));
  // on a slow connection the button says that the tour is on its way, so nobody presses a button that does nothing
  const btn = box.querySelector('[data-tour]');
  if (btn && !window.DRTour) {
    const label = btn.firstChild, says = label.textContent, t0 = Date.now(); label.textContent = 'Loading the tour\u2026'; btn.disabled = true;
    const wait = () => { if (window.DRTour && (canvas.classList.contains('wc-ready') || Date.now() - t0 > 15000)) { label.textContent = says; btn.disabled = false; } else if (Date.now() - t0 < 180000) setTimeout(wait, 150); else label.textContent = 'The tour did not load. Reload the page'; }; wait();
  }
  // links to the old player that people may have saved or shared: ?view=... opens the same thing in the new room
  const old = JSON.parse(box.dataset.links || '{}')[new URLSearchParams(location.search).get('view')];
  if (old) { let n = 0; const wait = () => { if (window.__dr && window.__dr.go && canvas.classList.contains('wc-ready')) go(old); else if (n++ < 100) setTimeout(wait, 200); }; wait(); }
})();
