/* Joining a client's project: after accepting an invitation from the bell (js/project-notify.js), the
   project opens on its Overview and ALMA walks you through your part of it, as she sets up a new
   company (js/guided-upload.js): first big over the page, then docked at its side, a step at a time.
     Workers, Machines, Materials, Suppliers — each opens the project's own Add drawer (js/project.js);
     adding something moves on to the next step. The drawer for workers, machines and materials also has
     a Skip, for someone who brings none of them (on the project alone). Documents, when the project asks any of yours: to the
     Company documents tab, where you drop them on her.
   Any step, or all of it, can be skipped; Back goes to the one before. Kept for the tab
   (sessionStorage cm-pj-join: { id, passed, intro, ended }), so a reload comes back to the same step. */
(() => {
  const P = window.CMProjectPage; if (!P) return;
  const KEY = 'cm-pj-join';
  let s = null;
  try { s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (!s || s.id !== P.id || s.ended) return;
  if (!Array.isArray(s.passed)) s.passed = [];
  const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const C = esc(P.client), NAME = esc(P.name);
  const STEPS = [
    { k: 'workers', team: 'workers', l: 'Workers', h: 'Which of your workers are going?', p: `Pick them, then choose which of their documents ${C} can see and download.`, b: 'Add workers' },
    { k: 'equipment', team: 'equipment', l: 'Machines', h: 'And the machines you&rsquo;re taking?', p: `Pick them from your equipment. ${C} sees only the documents you choose for each.`, b: 'Add machines' },
    { k: 'materials', team: 'products', l: 'Materials', h: 'Any materials you&rsquo;re supplying?', p: 'Pick them from your products. Skip this if you only bring people and machines.', b: 'Add materials' },
    { k: 'suppliers', team: 'subs', l: 'Suppliers', h: 'Bringing suppliers of your own?', p: `Each one you add is notified and adds their own team. ${C} sees them too.`, b: 'Add suppliers' },
  ].concat(P.docs() ? [{ k: 'docs', l: 'Documents', h: `Last, what ${C} asks of you for it.`, p: 'The documents for this project: drop them on me in Company documents and I file each one.', b: 'Go to Company documents' }] : []);
  const N = STEPS.length;
  const done = (x) => s.passed.includes(x.k) || (x.team && P.count(x.team) > 0);
  const CHECK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';

  const css = document.createElement('style');
  css.textContent = `
.pjj-intro { z-index: 105; transition: opacity .4s; }
.pjj-intro.is-gone { opacity: 0; }
.pjj-alma { cursor: default; }
.pjj-alma::before { display: none; }
.pjj-steps { list-style: none; display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem 1.25rem; margin: 1.5rem 0 0; padding: 0; font-size: 0.875rem; color: var(--color-ink-muted); }
.pjj-steps li { display: flex; align-items: center; gap: 0.5rem; }
.pjj-steps span { width: 1.5rem; height: 1.5rem; display: grid; place-items: center; border-radius: 0.375rem; background: var(--color-mid-beige); font-size: 0.75rem; font-weight: 600; color: var(--color-ink); }
.pjj-dock { position: fixed; right: 1.5rem; bottom: 1.5rem; z-index: 100; width: min(23rem, calc(100vw - 2rem)); padding: 1rem 1.125rem 1.125rem; border: 1px solid var(--color-line); border-radius: 1rem; background: var(--color-surface); box-shadow: 0 18px 48px -18px rgba(52, 52, 52, .35); animation: pjj-in .45s var(--ease-brand, ease) both; }
@keyframes pjj-in { from { opacity: 0; transform: translateY(12px); } }
.pjj-dock.is-gone { opacity: 0; transform: translateY(12px); transition: opacity .3s, transform .3s; }
.pjj-top { display: flex; align-items: center; gap: 0.75rem; }
.pjj-top .alma-media { position: relative; display: block; flex: none; width: 2.75rem; height: 2.75rem; }
.pjj-top .eyebrow { flex: 1; min-width: 0; white-space: nowrap; }
.pjj-top .link-btn { font-size: 0.8125rem; }
.pjj-bar { list-style: none; display: flex; gap: 0.375rem; margin: 0.875rem 0 0; padding: 0; }
.pjj-bar li { flex: 1; height: 0.25rem; border-radius: 9999px; background: var(--color-mid-beige); }
.pjj-bar li.is-done { background: var(--color-graphite); }
.pjj-bar li.is-on { background: var(--color-coral); }
.pjj-dock h2 { margin: 0.875rem 0 0; font-size: 1.0625rem; font-weight: 600; line-height: 1.3; }
.pjj-dock p { margin: 0.375rem 0 0; font-size: 0.875rem; line-height: 1.45; color: var(--color-ink-muted); }
.pjj-done { display: inline-flex; align-items: center; gap: 0.375rem; margin-top: 0.5rem; font-size: 0.8125rem; color: var(--color-ink); }
.pjj-done svg { width: 0.875rem; height: 0.875rem; }
.pjj-acts { display: flex; align-items: center; gap: 0.75rem; margin-top: 1rem; }
.pjj-acts .pjj-r { margin-left: auto; display: flex; align-items: center; gap: 0.75rem; }
.pjj-acts .link-btn, .pjj-acts .btn { font-size: 0.875rem; white-space: nowrap; }
@media (max-width: 40rem) { .pjj-dock { right: 1rem; bottom: 1rem; } }
@media (prefers-reduced-motion: reduce) { .pjj-dock { animation: none; } }`;
  document.head.appendChild(css);

  // ---- docked: one step at a time ----
  let dock = null, at = 0, waiting = null;
  const firstOpen = () => { const i = STEPS.findIndex((x) => !done(x)); return i < 0 ? N : i; };
  const paint = (focus) => {
    const x = STEPS[at];
    if (!dock) {
      dock = document.createElement('aside'); dock.className = 'pjj-dock'; dock.setAttribute('aria-label', `ALMA: joining ${P.name}`);
      document.body.appendChild(dock);
      dock.addEventListener('click', onClick);
    }
    dock.innerHTML = `<div class="pjj-top"><span class="alma-media" aria-hidden="true">${P.alma}</span><span class="eyebrow">Step ${at + 1} of ${N}</span><button type="button" class="link-btn" data-j-end>End setup</button></div>
      <ol class="pjj-bar" aria-hidden="true">${STEPS.map((y, i) => `<li class="${i === at ? 'is-on' : done(y) ? 'is-done' : ''}"></li>`).join('')}</ol>
      <h2 id="pjj-h" tabindex="-1">${x.h}</h2><p>${x.p}</p>${x.team && P.count(x.team) ? `<span class="pjj-done">${CHECK}${P.count(x.team)} on it already</span>` : ''}
      <div class="pjj-acts">${at > 0 ? '<button type="button" class="link-btn" data-j-back>Back</button>' : ''}<span class="pjj-r"><button type="button" class="link-btn" data-j-next>${at === N - 1 ? 'Skip' : 'Skip this step'}</button><button type="button" class="btn btn-primary btn-sm" data-j-do>${x.b}</button></span></div>`;
    if (focus) dock.querySelector(focus === true ? '[data-j-do]' : focus).focus({ preventScroll: true });
  };
  const finish = (quiet) => {
    s.ended = true; keep(); waiting = null;
    if (dock) { const d = dock; d.classList.add('is-gone'); setTimeout(() => d.remove(), reduced() ? 0 : 300); dock = null; }
    if (!quiet) P.toast(`Your part of ${P.name} is set up. Change it any time from its tabs.`);
  };
  const next = () => {
    if (!s.passed.includes(STEPS[at].k)) s.passed.push(STEPS[at].k); keep();
    const i = STEPS.findIndex((x, j) => j > at && !done(x));
    if (i < 0) { finish(); return; }
    at = i; paint(true);
  };
  function onClick(e) {
    if (e.target.closest('[data-j-end]')) { finish(true); return; }
    if (e.target.closest('[data-j-back]')) { at -= 1; s.passed = s.passed.filter((k) => k !== STEPS[at].k); keep(); paint(true); return; }
    if (e.target.closest('[data-j-next]')) { next(); return; }
    if (e.target.closest('[data-j-do]')) {
      const x = STEPS[at];
      if (!x.team) { s.passed.push(x.k); finish(true); P.toDocs(); return; }
      waiting = { k: x.k, was: P.count(x.team) };
      P.add(x.k);
    }
  }
  // Skip in the step's drawer (workers, machines, materials): none of those, on to the next step
  document.addEventListener('cm-pj-guide-skip', () => {
    if (!waiting || !dock) return;
    waiting = null; setTimeout(next, 340);
  });
  // back from the step's drawer: something added moves on; closed without, the same step again
  document.addEventListener('cm-pj-drawer-closed', () => {
    if (!waiting || !dock) return;
    const x = STEPS[at], w = waiting; waiting = null;
    setTimeout(() => { if (x.k === w.k && P.count(x.team) > w.was) next(); else paint(true); }, 340);
  });

  // ---- first: ALMA big over the project, then she docks ----
  const intro = () => {
    const el = document.createElement('div');
    el.className = 'intake over-page pjj-intro'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'pjj-t');
    el.innerHTML = `<div class="intake-inner"><div class="intake-screen alma-ask">
        <span class="drop pjj-alma" aria-hidden="true"><span class="alma-media">${P.alma}</span></span>
        <p class="says rise d1">ALMA</p>
        <h1 id="pjj-t" class="rise d2" tabindex="-1">You&rsquo;re on ${NAME}. <span class="soft">Let&rsquo;s add your part of it.</span></h1>
        <p class="lead rise d3">${C} sees what you bring to it, and only the documents you choose. I&rsquo;ll go through it with you in ${N} steps. Skip any you don&rsquo;t need.</p>
        <ol class="pjj-steps rise d3">${STEPS.map((x, i) => `<li><span>${i + 1}</span>${x.l}</li>`).join('')}</ol>
        <div class="actions rise d4"><button class="btn btn-primary" type="button" data-in-go>Start with your workers</button>
          <button class="link-btn" type="button" data-in-skip>Skip, show me the project</button></div>
      </div></div>`;
    document.body.appendChild(el);
    document.documentElement.classList.add('intake-open');
    el.querySelector('#pjj-t').focus({ preventScroll: true });
    const leave = () => { document.removeEventListener('keydown', onKey); el.classList.add('is-gone'); document.documentElement.classList.remove('intake-open'); setTimeout(() => el.remove(), reduced() ? 0 : 400); };
    const onKey = (e) => { if (e.key === 'Escape') { leave(); finish(true); } };
    document.addEventListener('keydown', onKey);
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-in-skip]')) { leave(); finish(true); return; }
      if (!e.target.closest('[data-in-go]')) return;
      s.intro = true; keep(); leave(); at = 0; paint(true);
    });
  };
  if (!s.intro) setTimeout(intro, reduced() ? 0 : 500);
  else { at = firstOpen(); if (at >= N) finish(true); else paint(); }
})();
