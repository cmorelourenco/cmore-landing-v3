/* ALMA, the assistant in the bottom-right corner, in its "Pearl pill" look.
   Closed, it is a white pill: ALMA's nine-sphere composition in a pearl circle, and "Ask ALMA".
   Open, the pill folds into a round chevron button and the panel sits above it: a header with
   ALMA and "Your compliance assistant", the greeting, three suggestion chips while the
   conversation is still empty, and the input row.
   ALMA answers anything about the experience: what needs the person (documents, consent requests,
   suppliers behind), a document or project they name, and how and where to do things. Every answer
   comes with links straight to what it is about. No model yet: questions are matched (see
   "answering" below), and live data is read where the page has it loaded.
   The spheres and their motion are the ones from the ALMA supplier-questionnaire prototype
   (supplier_chain/js/alma.js + css/alma.css).
   Class names are alm-* so they never meet the alma-comp / alma-sphere rules in css/esg.css. */
(() => {
  if (document.getElementById('alm-root')) return;

  /* Every string ALMA shows. The prototype's copy is English only (js/lang.js switches the
     language control, not the text), so this is the one place to translate when that changes. */
  const T = {
    ask: 'Ask ALMA',
    open: 'Open ALMA assistant',
    closeLauncher: 'Close ALMA assistant',
    dialog: 'ALMA assistant',
    title: 'ALMA',
    sub: 'Your compliance assistant',
    close: 'Close ALMA',
    reset: 'Start over',
    hi: (n) => `Hi ${n},`,
    ask2: 'how can I help you?',
    chips: ['What’s missing in my documents?', 'Who is waiting for my consent?', 'Which suppliers are behind?'],
    chipsOZ: 'How does Walmart rate my risk?',
    chipsAC: 'What are my actions?',
    chipsTPL: 'I don’t have a document. Can you give me a template?',
    chipsLabel: 'Suggested questions',
    placeholder: 'Ask ALMA anything…',
    message: 'Message ALMA',
    send: 'Send',
  };

  const first = (() => {
    try { return ((JSON.parse(sessionStorage.getItem('cm-person') || 'null') || {}).name || 'Miguel').trim().split(/\s+/)[0]; }
    catch (e) { return 'Miguel'; }
  })();

  // the composition: nine stippled spheres, each with two grain passes cross-faded
  const LAYERS = [
    [0.0000, 0.2823, 0.2624, 0.2518], [0.1946, 0.1368, 0.4705, 0.4516], [0.4955, 0.0000, 0.3778, 0.3626],
    [0.3835, 0.0130, 0.5294, 0.5081], [0.6641, 0.3855, 0.2827, 0.2714], [0.2274, 0.3638, 0.5429, 0.5211],
    [0.2715, 0.5115, 0.3891, 0.3734], [0.4865, 0.6939, 0.3189, 0.3061], [0.7082, 0.6016, 0.2918, 0.2801]
  ];
  const pc = (v) => (v * 100).toFixed(3) + '%';
  const comp = LAYERS.map(([x, y, w, h], i) => `<span class="alm-sphere" style="left:${pc(x)};top:${pc(y)};width:${pc(w)};height:${pc(h)};--i:${i}">`
    + `<img class="a" src="images/alma/esfera-${i + 1}-a.webp" alt="" draggable="false">`
    + `<img class="b" src="images/alma/esfera-${i + 1}-b.webp" alt="" draggable="false"></span>`).join('');

  const style = document.createElement('style');
  style.id = 'alm-css';
  style.textContent = `
#alm-root { --alm-pearl: #f7f5f0; --alm-edge: #d6d3ca; }
html[data-theme="dark"] #alm-root { --alm-pearl: var(--color-surface-sunken, #1c1c1c); --alm-edge: var(--color-dark-beige, #464646); }

/* ---- the launcher: a labelled pill, a round chevron button while the panel is open ---- */
.alm-launcher { position: fixed; right: 22px; bottom: 22px; z-index: 95; display: flex; align-items: center; gap: 12px;
  width: auto; height: 60px; padding: 6px 22px 6px 6px; font: inherit;
  background: var(--color-surface, #fff); border: 1px solid var(--color-line, #e0ded7); border-radius: 999px;
  box-shadow: 0 10px 26px -8px rgba(4,22,44,.28), 0 2px 6px -2px rgba(4,22,44,.14);
  cursor: pointer; -webkit-tap-highlight-color: transparent;
  transition: transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .22s ease; }
.alm-launcher:hover { transform: translateY(-2px) scale(1.04); box-shadow: 0 16px 34px -8px rgba(4,22,44,.34), 0 3px 8px -2px rgba(4,22,44,.16); }
.alm-launcher:active { transform: translateY(0) scale(.98); }
.alm-launcher:focus-visible { outline: none; box-shadow: 0 10px 26px -8px rgba(4,22,44,.28), 0 0 0 3px var(--color-ink, #343434); }
.alm-launcher .alm-label { font-size: 16px; font-weight: 600; line-height: 1; color: var(--color-ink, #343434); white-space: nowrap; }
.alm-launcher .alm-chev { display: none; color: var(--color-ink, #343434); }
.alm-launcher[aria-expanded="true"] { width: 60px; padding: 0; justify-content: center; }
.alm-launcher[aria-expanded="true"] :is(.alm-orb, .alm-label) { display: none; }
.alm-launcher[aria-expanded="true"] .alm-chev { display: grid; place-items: center; width: 100%; height: 100%; }
.alm-launcher .alm-chev svg { display: block; } /* no text baseline under it, so it sits dead centre */
@media (max-width: 420px) {
  .alm-launcher { width: 60px; padding: 0; justify-content: center; }
  .alm-launcher .alm-label { display: none; }
}

/* the pearl circle ALMA sits in, on the pill and in the panel header */
.alm-launcher .alm-orb, #alm-panel .alm-orb { flex: 0 0 auto; border-radius: 50%; background: var(--alm-pearl); display: flex; align-items: center; justify-content: center; }
.alm-launcher .alm-orb { width: 48px; height: 48px; }
#alm-panel .alm-orb { width: 44px; height: 44px; }

/* ---- the composition (positions, images and motion unchanged) ---- */
.alm-launcher .alm-comp, #alm-panel .alm-comp { position: relative; display: block; flex: none; --motion: 2;
  animation: alm-squash 12.5s ease-in-out infinite; transform-origin: 50% 55%; }
.alm-launcher .alm-comp { width: 38px; height: 39px; }
#alm-panel .alm-comp.mini { width: 34px; height: 35px; }
.alm-sphere { position: absolute; display: block; transform-origin: 50% 50%; will-change: transform, opacity;
  animation: alm-live calc(11s + var(--i) * 1.37s) ease-in-out calc(var(--i) * -2.3s) infinite alternate,
             alm-breathe calc(4.8s + var(--i) * .53s) ease-in-out calc(var(--i) * -1.1s) infinite alternate; }
.alm-sphere img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; object-fit: contain; user-select: none; pointer-events: none; }
.alm-sphere .a { animation: alm-grain-a calc(5.6s + var(--i) * .61s) ease-in-out calc(var(--i) * -1.9s) infinite alternate; }
.alm-sphere .b { animation: alm-grain-b calc(5.6s + var(--i) * .61s) ease-in-out calc(var(--i) * -1.9s) infinite alternate; }
@keyframes alm-breathe { from { opacity: 1; } to { opacity: .72; } }
@keyframes alm-grain-a { from { opacity: 1; } to { opacity: .35; } }
@keyframes alm-grain-b { from { opacity: 0; } to { opacity: .75; } }
@keyframes alm-live {
  0% { transform: translate(0%, 0%) scale(1) rotate(0deg); }
  33% { transform: translate(calc(1.6% * var(--motion)), calc(-1.2% * var(--motion))) scale(calc(1 + .035 * var(--motion))) rotate(calc(1.6deg * var(--motion))); }
  66% { transform: translate(calc(-1.1% * var(--motion)), calc(1.5% * var(--motion))) scale(calc(1 - .025 * var(--motion))) rotate(calc(-1.2deg * var(--motion))); }
  100% { transform: translate(calc(.8% * var(--motion)), calc(.9% * var(--motion))) scale(calc(1 + .02 * var(--motion))) rotate(calc(.9deg * var(--motion))); } }
@keyframes alm-squash { 0%,100% { transform: scale(1, 1) rotate(0deg); } 22% { transform: scale(1.045, .962) rotate(-1.1deg); }
  45% { transform: scale(.968, 1.048) rotate(.7deg); } 68% { transform: scale(1.032, .978) rotate(1.3deg); } 86% { transform: scale(.982, 1.022) rotate(-.5deg); } }

/* ---- the panel: a drawer like the app's others (css/esg.css .docd-panel) ----
   Full height, flush to the right edge, 40rem wide, sliding in over a scrim that closes it.
   The launcher steps aside while it's open. */
#alm-scrim { position: fixed; inset: 0; z-index: 109; background: rgba(52,52,52,.45); backdrop-filter: blur(2px);
  opacity: 0; visibility: hidden; transition: opacity .3s ease, visibility 0s linear .3s; }
#alm-scrim.open { opacity: 1; visibility: visible; transition: opacity .3s ease; }
#alm-panel { position: fixed; top: 0; right: 0; bottom: 0; z-index: 110; width: min(40rem, 100vw);
  background: radial-gradient(120% 60% at 100% 0%, var(--alm-pearl) 0%, transparent 60%), var(--color-surface, #fff); border-left: 1px solid var(--color-line, #e0ded7); outline: none;
  box-shadow: -24px 0 64px -24px rgba(52,52,52,.45);
  display: flex; flex-direction: column; color: var(--color-ink, #343434);
  transform: translateX(100%); visibility: hidden;
  transition: transform .32s var(--ease-brand, cubic-bezier(.2,.8,.2,1)), visibility 0s linear .32s; }
#alm-panel.open { transform: none; visibility: visible; transition: transform .32s var(--ease-brand, cubic-bezier(.2,.8,.2,1)); }
/* open, the launcher stays where it was clicked, as a round chevron over the drawer's bottom-right corner that closes it */
.alm-launcher[aria-expanded="true"] { z-index: 111; }
#alm-panel .alm-head { display: flex; align-items: center; gap: 12px; padding: 18px 16px 14px 24px; flex-shrink: 0; position: relative; }
#alm-panel .alm-who { min-width: 0; flex: 1 1 auto; display: flex; flex-direction: column; gap: 2px; }
#alm-panel .alm-who h4 { margin: 0; font-size: 17px; line-height: 1.3; font-weight: 600; color: var(--color-ink, #343434); }
#alm-panel .alm-who span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 13px; line-height: 1.3; color: var(--color-ink-subtle, #6e6e6a); }
#alm-panel .alm-reset { margin-right: -8px; }
#alm-panel :is(.alm-close, .alm-reset) { width: 44px; height: 44px; flex: none; display: grid; place-items: center; padding: 0;
  border: 0; border-radius: 50%; background: transparent; color: var(--color-ink, #343434); cursor: pointer; }
#alm-panel :is(.alm-close, .alm-reset):hover { background: var(--color-light-beige, #f2f1ed); }
#alm-panel :is(.alm-close, .alm-reset):focus-visible { outline: 2px solid var(--color-ink, #343434); outline-offset: -2px; }

#alm-panel .alm-msgs { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 14px; padding: 12px 24px 28px;
  -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 16px); mask-image: linear-gradient(to bottom, transparent 0, #000 16px); }
#alm-panel .alm-msgs > * { animation: alm-in .32s cubic-bezier(.2,.8,.2,1) both; }
@keyframes alm-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
#alm-panel .alm-msg { max-width: 78%; align-self: flex-start; padding: 12px 16px; background: var(--alm-pearl); box-shadow: inset 0 0 0 1px var(--alm-edge); color: var(--color-ink, #343434);
  border-radius: 18px 18px 18px 6px; font-size: 16px; line-height: 1.45; }
#alm-panel .alm-msg.me { align-self: flex-end; background: var(--color-ink, #343434); color: var(--color-surface, #fff); border-radius: 18px 18px 6px 18px; }
#alm-panel .alm-msg p { margin: 0; }
#alm-panel .alm-msg p + p { margin-top: 6px; }
/* an answer with links sits on the panel itself, not in a grey bubble: the link cards are the content */
#alm-panel .alm-msg:has(.alm-links) { max-width: 100%; width: 100%; box-sizing: border-box; background: none; box-shadow: none; padding: 2px 0 0; border-radius: 0; }
#alm-panel .alm-links { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
#alm-panel .alm-link { display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 8px 12px; box-sizing: border-box;
  background: var(--color-surface, #fff); border: 1px solid var(--alm-edge); border-radius: 12px; color: var(--color-ink, #343434); text-decoration: none;
  transition: border-color .15s ease, background-color .15s ease; }
#alm-panel .alm-link { transition: border-color .15s ease, box-shadow .2s ease, transform .2s ease; }
#alm-panel .alm-link:hover { border-color: var(--color-line-strong, #909db6); box-shadow: 0 8px 20px -12px rgba(4,22,44,.3); transform: translateY(-1px); }
#alm-panel .alm-link:hover svg { color: var(--color-ink, #343434); }
#alm-panel .alm-link:focus-visible { outline: 2px solid var(--color-ink, #343434); outline-offset: 2px; }
#alm-panel .alm-link-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
#alm-panel .alm-link b { font-size: 14px; font-weight: 600; line-height: 1.3; }
#alm-panel .alm-link small { font-size: 12.5px; line-height: 1.35; color: var(--color-ink-subtle, #6e6e6a); }
#alm-panel .alm-link svg { flex: none; color: var(--color-ink-subtle, #6e6e6a); }
#alm-panel .alm-link.is-more { min-height: 36px; background: transparent; border-style: dashed; }
#alm-panel .alm-link.is-more b { font-size: 13px; font-weight: 500; }
#alm-panel .alm-typing { align-self: flex-start; display: flex; gap: 4px; padding: 14px 16px; background: var(--alm-pearl); box-shadow: inset 0 0 0 1px var(--alm-edge); border-radius: 18px 18px 18px 6px; }
#alm-panel .alm-typing span { width: 6px; height: 6px; border-radius: 50%; background: var(--color-ink-subtle, #6e6e6a); animation: alm-dot 1.2s infinite ease-in-out; }
#alm-panel .alm-typing span:nth-child(2) { animation-delay: .15s; }
#alm-panel .alm-typing span:nth-child(3) { animation-delay: .3s; }
@keyframes alm-dot { 0%,60%,100% { transform: translateY(0); opacity: .5; } 30% { transform: translateY(-4px); opacity: 1; } }
#alm-panel .alm-hi { display: flex; flex-direction: column; align-items: flex-start; gap: 18px; padding: 28px 0 6px; }
#alm-panel .alm-hi .alm-orb { width: 84px; height: 84px; box-shadow: inset 0 0 0 1px var(--alm-edge), 0 14px 30px -16px rgba(4,22,44,.35); }
#alm-panel .alm-hi .alm-comp { width: 66px; height: 68px; }
#alm-panel .alm-hi h3 { margin: 0; font-size: 30px; line-height: 1.15; font-weight: 400; letter-spacing: -.01em; color: var(--color-ink, #343434); }
#alm-panel .alm-hi h3 b { display: block; font-weight: 600; }
#alm-panel .alm-chips { display: flex; flex-direction: column; align-items: stretch; gap: 8px; align-self: stretch; }
#alm-panel .alm-chip { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 0 16px; background: var(--color-surface, #fff); border: 1px solid var(--alm-edge); border-radius: 14px;
  font: inherit; font-size: 15px; font-weight: 500; color: var(--color-ink, #343434); text-align: left; cursor: pointer;
  transition: border-color .15s ease, box-shadow .2s ease, transform .2s ease; }
#alm-panel .alm-chip span { flex: 1; }
#alm-panel .alm-chip svg { flex: none; color: var(--color-ink-subtle, #6e6e6a); transition: transform .2s ease, color .15s ease; }
#alm-panel .alm-chip:hover { border-color: var(--color-line-strong, #909db6); box-shadow: 0 8px 20px -12px rgba(4,22,44,.3); transform: translateY(-1px); }
#alm-panel .alm-chip:hover svg { color: var(--color-ink, #343434); transform: translateX(2px); }
#alm-panel .alm-chip:focus-visible { outline: 2px solid var(--color-ink, #343434); outline-offset: 2px; }

#alm-panel .alm-input { display: flex; align-items: center; gap: 8px; margin: 4px 94px 22px 24px; padding: 7px 7px 7px 4px; flex-shrink: 0;
  background: var(--color-surface, #fff); border: 1px solid var(--alm-edge); border-radius: 999px;
  box-shadow: 0 12px 28px -18px rgba(4,22,44,.35); transition: border-color .15s ease, box-shadow .15s ease; }
#alm-panel .alm-input:focus-within { border-color: var(--color-ink, #343434); box-shadow: 0 12px 28px -18px rgba(4,22,44,.35), 0 0 0 3px rgba(52,52,52,.08); }
#alm-panel .alm-input input { flex: 1; min-width: 0; height: 44px; padding: 0 16px; border: 0; border-radius: 999px; outline: none;
  background: transparent; color: var(--color-ink, #343434); font: inherit; font-size: 15px; }
#alm-panel .alm-input input::placeholder { color: var(--color-ink-subtle, #6e6e6a); }
#alm-panel .alm-input input:disabled { cursor: default; }
#alm-panel .alm-send { width: 44px; height: 44px; flex: none; display: grid; place-items: center; padding: 0; border: 0; border-radius: 50%;
  background: var(--color-ink, #343434); color: var(--color-surface, #fff); cursor: pointer; }
#alm-panel .alm-send { transition: opacity .15s ease, transform .15s ease; }
#alm-panel .alm-send:hover { transform: scale(1.05); }
#alm-panel .alm-send:disabled { opacity: .35; cursor: default; }
#alm-panel .alm-send:focus-visible { outline: 2px solid var(--color-ink, #343434); outline-offset: 2px; }

/* the ESG toast sits in the same corner: keep it above the launcher */
.alma-toast { bottom: calc(22px + 60px + 14px) !important; }
@media (prefers-reduced-motion: reduce) {
  .alm-launcher, .alm-launcher *, #alm-panel, #alm-panel *, #alm-scrim { transition: none !important; animation: none !important; }
  .alm-sphere .b { opacity: 0; } }
@media print { .alm-launcher, #alm-panel, #alm-scrim { display: none !important; } }`;
  document.head.appendChild(style);

  const svg = (d, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const root = document.createElement('div');
  root.id = 'alm-root';
  root.innerHTML = `<button type="button" class="alm-launcher" aria-label="${T.open}" aria-expanded="false" aria-controls="alm-panel">
      <span class="alm-orb"><span class="alm-comp" aria-hidden="true">${comp}</span></span>
      <span class="alm-label" aria-hidden="true">${T.ask}</span>
      <span class="alm-chev">${svg('M6 9l6 6 6-6', 26).replace('stroke-width="2"', 'stroke-width="2.25"')}</span></button>
    <div id="alm-scrim" aria-hidden="true"></div>
    <div id="alm-panel" role="dialog" aria-modal="true" aria-label="${T.dialog}" tabindex="-1">
      <div class="alm-head"><span class="alm-orb"><span class="alm-comp mini" aria-hidden="true">${comp}</span></span>
        <div class="alm-who"><h4>${T.title}</h4><span>${T.sub}</span></div>
        <button type="button" class="alm-reset" aria-label="${T.reset}" title="${T.reset}">${svg('M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5', 18)}</button>
        <button type="button" class="alm-close" aria-label="${T.close}">${svg('M6 6l12 12M18 6L6 18', 18)}</button></div>
      <div class="alm-msgs" aria-live="polite"></div>
      <div class="alm-input"><input type="text" placeholder="${T.placeholder}" aria-label="${T.message}" autocomplete="off">
        <button type="button" class="alm-send" aria-label="${T.send}">${svg('M12 19V5M5 12l7-7 7 7', 18)}</button></div>
    </div>`;
  document.body.appendChild(root);

  const btn = root.querySelector('.alm-launcher'), panel = root.querySelector('#alm-panel'), msgs = root.querySelector('.alm-msgs');
  const input = root.querySelector('.alm-input input'), send = root.querySelector('.alm-send');
  const scroll = () => { msgs.scrollTop = msgs.scrollHeight; };
  const say = (text, me) => { const m = document.createElement('div'); m.className = 'alm-msg' + (me ? ' me' : ''); m.textContent = text; msgs.appendChild(m); scroll(); return m; };

  /* ======================= answering =======================
     No model behind ALMA yet: a question is matched to what the prototype knows, and every answer
     comes with a link straight to the thing it is about (the document, the request, the supplier,
     the page section). Where the page has the live data loaded (the document model, the consent
     requests, the suppliers) the answer is read from it, so it changes as the person works; where it
     doesn't, it falls back to each persona's demo state. */
  const persona = document.documentElement.dataset.persona || 'miguel';
  const GUEST = persona === 'guest' || /(^|\/)shared\.html$/.test(location.pathname) && !sessionStorage.getItem('cm-company');
  const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[‘’']/g, '').replace(/&/g, ' and ');
  // what people call things, mapped to the documents' own names
  const ALIAS = [[/\bh ?and ?s\b|\bhst\b|\bsst\b/g, 'health safety'], [/\balvara\b/g, 'licence'], [/\bseguros?\b/g, 'insurance'], [/\bseguranca social\b|\bss\b/g, 'social security'],
    [/\bcoi\b/g, 'certificate insurance'], [/\bfinancas\b|\bat\b(?= clearance)/g, 'tax'], [/\bcarbon footprint\b|\bscope 3\b/g, 'ghg emissions']];
  const expand = (t) => ALIAS.reduce((x, [r, w]) => x.replace(r, w), t);
  const decode = (h) => { const t = document.createElement('textarea'); t.innerHTML = String(h || ''); return t.value; };
  const STOP = new Set('a an and are about any can could did do does for from get have how i im in is it its me my of on or our please show tell the there this to was we what whats when where which who why will with you your yours need needs missing expired expiring document documents doc docs papers paper file files status certificate valid report reports proof statement declaration mark applicable upload add drop replace renew'.split(' '));
  const words = (t) => expand(norm(t)).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w));
  // the same word, give or take an ending: licence / license, supplier / suppliers, but not permit / permissions
  const same = (a, b) => a === b || (a.slice(0, 5) === b.slice(0, 5) && Math.abs(a.length - b.length) <= 2);
  // the same states said as a sentence: "<name> has expired"
  const SAYS = { expired: 'has expired', missing: 'is missing', expiring: 'is expiring soon', attention: 'needs checking', rejected: 'was rejected', processing: 'is being read by ALMA',
    filemissing: 'is missing its file', valid: 'is valid', na: 'is marked not applicable', notuploaded: 'isn’t uploaded (it’s optional)', notrequested: 'isn’t asked for yet' };
  const URG = ['expired', 'rejected', 'missing', 'attention', 'filemissing', 'expiring', 'processing', 'valid', 'na', 'notuploaded'];
  const urg = (d) => { const i = URG.indexOf(d.status); return i < 0 ? 99 : i; };
  const docHref = (code) => `company-details.html?open=${encodeURIComponent(code)}`;
  const STATE = { expired: 'expired', missing: 'missing', expiring: 'expiring soon', attention: 'needs checking', rejected: 'rejected', processing: 'being read by ALMA',
    filemissing: 'missing its file', valid: 'valid', na: 'marked not applicable', notuploaded: 'not uploaded (optional)', notrequested: 'not asked for yet' };

  // each persona's demo state, for pages that don't load the live data
  const FALLBACK = {
    miguel: { docs: [['Construction Licence', 'CO-03', 'expired', 'It ran out on 15 August.'], ['Health and Safety Services Organisation', 'CO-12', 'attention', 'I couldn’t read the service model.'],
      ['Social Security Clearance Certificate', 'CO-07', 'expiring', 'It expires tomorrow.'], ['Signed Client Code of Conduct', 'CO-20', 'missing', 'ULS São João asked for it on 8 Oct.'],
      ['Annual Financial Statements', 'UN-15', 'missing', 'Infraestruturas de Portugal asked for it on 9 Oct.']],
      sups: [['Madeiras do Norte', 'madeiras-do-norte', '3 papers missing'], ['Proteção Incêndio Norte', 'protecao-incendio-norte', '1 expired']] },
    beatriz: { docs: [['Certificate of Insurance (COI)', 'UN-05', 'expiring', 'The earliest policy ends in 6 days.'], ['GHG Emissions Report', 'UN-19', 'attention', 'I couldn’t read your Scope 3 total.']],
      sups: [['Asankragwa Cocoa Farmers', 'asankragwa-cocoa-farmers', 'geolocation missing for 3 plots']] },
    walmart: { docs: [['Cyber Insurance', 'UN-27', 'expired', 'It ran out on 1 November.'], ['Certificate of Insurance (COI)', 'UN-05', 'expiring', 'The general liability policy ends on 1 December.'],
      ['GHG Emissions Report', 'UN-19', 'attention', 'I couldn’t read your Scope 3 total.'], ['Powered Industrial Truck Operator Certification', 'UN-34', 'expired', 'Anthony Scott’s, Distribution Center #6094.']],
      sups: [['Ozark Valley Dairy', 'ozark-valley-dairy', 'certificate of insurance expired']] },
    ajlee: { docs: [['Human Rights and Forced Labour Statement', 'UN-22', 'expiring', 'It expires on 6 December. Walmart sees it.']], sups: [] },
    ozark: { docs: [['Certificate of Insurance (COI)', 'UN-05', 'expired', 'It ran out on 31 October. Walmart sees it.'], ['FDA Food Facility Registration', 'UN-44', 'missing', 'It wasn’t renewed: Walmart sees it as missing on all 6 products.']], sups: [] },
  }[persona] || { docs: [], sups: [] };
  // Miguel's projects, for a question that names one
  const PROJECTS = persona === 'miguel' ? [['FC-2026-031', 'São João Hospital, east wing'], ['FC-2026-018', 'EN13 resurfacing, Vila do Conde'], ['FC-2025-047', 'Garcia de Orta secondary school renovation'],
    ['FC-2026-052', 'Quinta da Boavista apartments'], ['ME-2026-112', 'Data centre shell, Building B'], ['FC-2026-044', 'NorteShopping parking deck'], ['FC-2026-009', 'Riverside office fit-out'],
    ['FC-2025-061', 'Maia fire station no. 2'], ['FC-2026-023', 'Almeida Garrett library expansion'], ['FC-2026-036', 'Campanhã station canopy'], ['FC-2026-061', 'Póvoa seafront boardwalk repairs']] : [];

  // ---- the live data, when the page has it ----
  const M = window.DOC_MODEL;
  const docsAll = () => (M ? M.DOCS.filter((d) => d.code && d.status !== 'notrequested').map((d) => ({ name: decode(d.name), code: d.code, status: d.status, note: decode(d.note || '').replace(/<[^>]+>/g, '') }))
    : FALLBACK.docs.map(([name, code, status, note]) => ({ name, code, status, note })));
  const docsNeeding = () => (M ? M.needing().filter((d) => d.code).map((d) => ({ name: decode(d.name), code: d.code, status: d.status, note: decode(d.note || '').replace(/<[^>]+>/g, '') }))
    : docsAll());
  const consents = () => (window.CMConsents ? window.CMConsents.pending().map((c) => ({ who: c.short || c.name, what: c.what, when: c.when, href: window.CMConsents.hrefOf(c) })) : null);
  // the suppliers behind: the same ones My company's "My suppliers" card names (that card is the
  // persona's demo state, so ALMA says what the person sees there)
  const suppliersBehind = () => FALLBACK.sups.map(([name, id, why]) => ({ name, href: `suppliers.html?id=${id}`, why }));

  // ---- one answer: a line or two, and the links ----
  const ans = (text, links, more) => ({ text: [].concat(text), links: links || [], more });
  const L = (label, href, meta) => ({ label, href, meta });
  const docLink = (d, bare) => L(d.name, docHref(d.code), `${STATE[d.status] || d.status}${d.note && !bare ? ' · ' + d.note : ''}`);
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  const answerDocs = () => {
    const need = docsNeeding();
    // without the live documents on this page, no count: it could differ from what My company shows
    if (!M) return ans('These documents need you first:', need.slice(0, 3).map(docLink), L('See everything that needs you in Documents', 'company-details.html'));
    if (!need.length) return ans('Nothing in your documents needs you right now: everything asked for is on file and valid.', [L('Open Documents', 'company-details.html')]);
    const miss = need.filter((d) => d.status === 'missing').length, exp = need.filter((d) => d.status === 'expired').length;
    const parts = [miss && count(miss, 'missing', 'missing'), exp && count(exp, 'expired', 'expired')].filter(Boolean);
    return ans(`${count(need.length, 'document needs', 'documents need')} your attention${parts.length ? ` (${parts.join(', ')})` : ''}. The most urgent:`,
      need.slice(0, 3).map(docLink), need.length > 3 ? L(`See all ${need.length} in Documents`, 'company-details.html') : null);
  };
  const answerDoc = (found, up) => {
    if (found.length === 1) {
      const d = found[0];
      const tail = d.status === 'valid' ? 'Nothing to do there.' : ['expired', 'missing', 'expiring', 'rejected', 'filemissing'].includes(d.status) ? 'Open it to upload a new one, or drop the file on me on My company.'
        : d.status === 'attention' ? 'Open it to check the highlighted field.' : '';
      return ans([`${d.name} ${SAYS[d.status] || 'is ' + d.status}.${d.note ? ' ' + d.note : ''}`, /\bdrop\b/i.test(d.note) ? '' : tail].filter(Boolean), [docLink(d, true)]);
    }
    return ans(up ? 'Which one? Open it and use Upload, or drop the file on me on My company:' : 'I found a few documents that match:', found.slice(0, 4).map(docLink), L('Open Documents', 'company-details.html'));
  };
  const answerConsents = () => {
    const c = consents();
    if (c === null) return ans('Requests to see your documents are on My company, under Who asked for your consents.', [L('Who asked for your consents', 'my-company.html?filled#consents')]);
    if (!c.length) return ans('Nobody is waiting for your consent right now.', [L('See every consent you’ve given', 'my-company.html?filled#consents')]);
    return ans(`${count(c.length, 'company is', 'companies are')} waiting for your answer:`, c.slice(0, 4).map((x) => L(`${x.who}`, x.href, `${x.what} · ${x.when}`)),
      c.length > 4 ? L('See them all', 'my-company.html?filled#consents') : null);
  };
  // Ozark Valley Dairy (Megan Collins) is a supplier only: no suppliers of its own, one client
  const NO_SUPS = () => ans('Ozark Valley Dairy works as a supplier, so you have no suppliers of your own here. Your client is Walmart, which sees what you share with it.', [L('My clients', 'clients.html')]);
  // and Walmart rates it: where it stands on Walmart's supplier risk (js/sup-risk-view.js, on its company
  // page), and what Walmart's corrective action plan asks of it (js/cap.js)
  const RISK_OZ = () => {
    const V = window.CM_SUP_RISK_VIEW && window.CM_SUP_RISK_VIEW.read(), C = window.CM_CAP, due = C ? C.due() : [], out = [];
    out.push(V ? `Walmart places Ozark Valley Dairy on ${V.level.label} in its ${V.risk.name.toLowerCase()} (${V.risk.levels.map((l) => l.label).join(', ')}).` : 'Walmart places Ozark Valley Dairy on its supplier risk from what it sees of you. Your company page shows where you stand, and why.');
    if (V && V.why && V.why.some((c) => c.doc === 'R19') && !V.has.R19) out.push('It has neither your code of conduct nor your health and safety statistics. It asked to see your health and safety papers: accept, and that takes you off this level.');
    if (due.length) { const late = C.parse(due[0].due) < new Date(new Date().toDateString()); out.push(`Its corrective action plan asks you for ${due.length === 1 ? 'a document' : `${due.length} documents`}; the first ${late ? `has been overdue since ${due[0].due}` : `is due by ${due[0].due}`}.`); }
    return ans(out, [L('Where you stand', 'my-company.html?filled'), due.length && L('The documents Walmart asks for', 'actions.html'), L('What Walmart sees', 'clients.html?id=walmart-inc')].filter(Boolean));
  };
  // Walmart's suppliers (AJ Lee, Megan Collins): My actions (actions.html, js/actions.js), and a guided
  // walk through uploading for them: which action, what each document must have, what's still missing
  const ACTIONS = () => {
    const A = window.CM_ACTIONS;
    if (!A) return ans(['Your actions are what Walmart asked you to do, each with its due date: the documents its corrective action plan asks for.', 'Open My actions, then open an action: I’ll walk you through what to upload.'], [L('My actions', 'actions.html')]);
    const all = A.list(), open = all.filter((a) => a.status !== 'pending' && a.status !== 'na'), wait = all.filter((a) => a.status === 'pending');
    if (!open.length) return ans(wait.length ? `Nothing left to do: ${count(wait.length, 'action is', 'actions are')} pending Walmart’s approval.` : 'You have no actions right now. When a client asks you for something, it lands in My actions.', [L('My actions', 'actions.html')]);
    const late = open.filter((a) => a.due < new Date(new Date().toDateString())).length;
    const miss = (a) => a.docs.filter((d) => ['missing', 'notuploaded', 'expired', 'rejected', 'expiring'].includes(d.status)).map((d) => `${d.name} (${d.status === 'expiring' ? 'expiring' : d.status === 'expired' || d.status === 'rejected' ? d.status : 'not on file'})`);
    return ans([
      `You have ${count(open.length, 'action', 'actions')} to do${late ? ` (${late} overdue)` : ''}${wait.length ? `, and ${count(wait.length, 'is', 'are')} pending Walmart’s approval` : ''}. Step by step:`,
      '1. Open an action below. Its documents are in the drawer, each with what’s on file now.',
      '2. Drop the files on me at the top of the drawer, as many as you like. One file can answer more than one action.',
      '3. I read each one: which document it is, whose name is on it, who issued it and until when. If something’s missing on it (a section Walmart asks for, a signature, a date), I say so before anything is filed.',
      '4. Check what I found and save. Each action I settled moves to Pending approval, and Walmart takes it from there.',
      'Don’t have one of them yet? Ask me for a template: I draft the documents you write yourself, made out to your company.',
    ], open.slice(0, 4).map((a) => L(a.title, `actions.html?open=${encodeURIComponent(a.id)}`, a.how === 'share' ? 'Accept Walmart’s request to share them' : [miss(a).join(', '), a.sections.length ? `must include ${a.sections.join(', ')}` : '', A.dueText(a)].filter(Boolean).join(' · '))),
      open.length > 4 ? L('See them all', 'actions.html') : null);
  };
  // a document Walmart asks for that they don't have: ALMA's template for the ones they write themselves
  // (js/doc-templates.js, loaded on My actions), and who to ask for the ones someone else issues
  const TEMPLATES = () => {
    const A = window.CM_ACTIONS, T = window.CM_TEMPLATES;
    if (!A || !T) return ans(['For a document you write yourself, like a code of conduct or a human rights statement, I can give you a template made out to your company. Fill it in, sign it and drop it back on me.', 'Open My actions, then the action: the template is right there, next to where you drop the file.'], [L('My actions', 'actions.html')]);
    const NEED = ['missing', 'notuploaded', 'expired', 'rejected', 'expiring'], seen = {}, links = [], ask = [];
    const who = (x) => { x = String(x || '').replace(/\s*\(.*?\)/g, ''); return !x ? 'whoever issued it' : /^[A-Z][a-z]/.test(x) ? 'your ' + x[0].toLowerCase() + x.slice(1) : 'the ' + x; };
    A.list().filter((a) => a.how === 'upload' && a.status !== 'pending' && a.status !== 'na').forEach((a) => a.docs.forEach((d) => {
      if (!NEED.includes(d.status) || seen[d.code]) return; seen[d.code] = 1;
      if (T.has(d.code)) links.push(L(`Template: ${d.name}`, `#tpl:${d.code}:${a.id}`, `For “${a.title}” · a Word document, made out to your company`));
      else if (T.canAsk && T.canAsk(d.code)) { ask.push(`Your ${A.lower ? A.lower(d.name) : d.name} comes from ${T.who(d.code)}, so there’s no template, but I’ve drafted the request to send them.`); links.push(L(`Request: ${d.name}`, `#req:${d.code}:${a.id}`, `For “${a.title}” · a Word document to send ${T.who(d.code)}`)); }
    }));
    if (!links.length && !ask.length) return ans('Every document your actions ask for is already on file: nothing to draft.', [L('My actions', 'actions.html')]);
    const nt = links.filter((l) => /^#tpl:/.test(l.href)).length;
    return ans([nt ? `Here ${nt === 1 ? 'is a template' : `are ${nt} templates`} for what you write yourself. Fill ${nt === 1 ? 'it' : 'each'} in, delete the grey notes, sign it and drop it back on me.` : 'None of what’s left is something you write yourself, so I have no template for it.'].concat(ask), links.length ? links : [L('My actions', 'actions.html')]);
  };
  const answerSuppliers = () => {
    if (persona === 'ozark') return NO_SUPS();
    const s = suppliersBehind();
    if (!s.length) return ans('None of your suppliers is behind: every document they share with you is on file.', [L('Open My suppliers', 'suppliers.html')]);
    return ans(`${count(s.length, 'supplier is', 'suppliers are')} behind on their papers:`, s.slice(0, 4).map((x) => L(x.name, x.href, x.why)), L('Open My suppliers', 'suppliers.html'));
  };
  const answerCount = (n) => {
    const num = (v, one, many, rest) => (typeof v === 'number' ? `You have ${count(v, one, many)}${rest || ''}.` : null);
    const S = window.CM_SUPPLIERS, PJ = window.CMProjects, A = window.CMAccess, CL = window.CM_CLIENTS;
    if (/\bsupplier|subcontract|vendor/.test(n)) {
      if (persona === 'ozark') return NO_SUPS();
      const v = S ? S.list().length : null, b = suppliersBehind().length;
      return ans(num(v, 'supplier', 'suppliers', b ? `, and ${count(b, 'is', 'are')} behind on their papers` : '')
        || ['Every supplier you work with is in My suppliers.', b ? `${count(b, 'supplier is', 'suppliers are')} behind on their papers.` : ''].filter(Boolean),
        [L('My suppliers', 'suppliers.html')].concat(b ? [L('Who’s behind', 'my-company.html?filled')] : []));
    }
    if (/\bproject/.test(n)) {
      const v = PJ ? PJ.all().length : null;
      return ans(num(v, 'project', 'projects') || 'All your projects are in Projects.', [L('Projects', 'projects.html'), L('Projects needing attention', 'my-company.html?filled')]);
    }
    if (/\b(worker|employee|staff)/.test(n)) {
      const v = M ? M.WORKERS.length : null;
      return ans(num(v, 'worker', 'workers', ' on record') || 'Your workers and their documents are in Documents, under Workers.', [L('Workers’ documents', 'company-details.html?area=workers')]);
    }
    if (/\b(equipment|machine|vehicle)/.test(n)) {
      const v = M ? M.EQUIPMENT.length : null;
      return ans(num(v, 'machine', 'machines', ' on record') || 'Your equipment and its documents are in Documents, under Equipment.', [L('Equipment documents', 'company-details.html?area=equipment')]);
    }
    if (/\bclient/.test(n)) {
      const v = CL ? CL.list().length : null;
      return ans(num(v, 'client', 'clients') || 'The companies you work for are in My clients.', [L('My clients', 'clients.html')]);
    }
    if (/\b(team|colleague|user|people|member|person)/.test(n)) {
      let v = null; try { v = A ? A.teamOf(A.orgId()).members.length : null; } catch (e) { v = null; }
      return ans(typeof v === 'number' ? `${count(v, 'person is', 'people are')} on your team.` : 'Everyone on your team is in Team management.', [L('Team management', 'team.html#team')]);
    }
    if (/\b(doc|papers?|file)/.test(n)) {
      if (!M) return ans('Every document asked of you is in Documents.', [L('Documents', 'company-details.html')]);
      const need = docsNeeding().length;
      return ans(`${count(need, 'document needs', 'documents need')} your attention right now.`, [L('Documents', 'company-details.html')]);
    }
    return null;
  };
  const answerProject = (p) => ans(`${p[1]} (${p[0]}). Its documents, suppliers and workers are all on the project page.`, [L(p[1], `project.html?id=${p[0]}`)]);

  /* What ALMA can explain, each with where it is. Matched on words; the first word list must hit,
     the optional second one adds weight (so "invite a supplier" beats "invite a colleague"). */
  const P = persona;
  const HOW = [
    { k: [/\b(upload|add|drop|replace|renew)\b/], w: [/\b(doc|file|certificat|licen|insur|pdf|scan|paper)/],
      a: () => ans('Drop the file on me on My company and I’ll read it and file it, or open the document in Documents and use Upload.', [L('Drop a file on ALMA', 'my-company.html?filled'), L('Open Documents', 'company-details.html')]) },
    { na: true, k: [/not applicable|\bn\/?a\b|doesnt apply|dont need/],
      a: () => ans('Open the document in Documents and choose Mark not applicable, with the reason. You can undo it later.', [L('Open Documents', 'company-details.html')]) },
    { k: [/\bworker/], a: () => ans('Each worker’s documents are in Documents, under Workers.', [L('Workers’ documents', 'company-details.html?area=workers')]) },
    { k: [/\b(equipment|machine|vehicle|crane|forklift|truck)/], a: () => ans('Equipment documents are in Documents, under Equipment.', [L('Equipment documents', 'company-details.html?area=equipment')]) },
    { k: [/\bproduct/], a: () => (P === 'miguel' ? ans('Your products are on My company, under Products.', [L('Products', 'my-company.html?filled#products')])
      : ans('Product documents are in Documents, under Products.', [L('Products’ documents', 'company-details.html?area=products')])) },
    { k: [/\b(invite|add|new|bring)\b/], w: [/\bsupplier|subcontract|vendor/],
      a: () => ans('In My suppliers, use Add supplier: search for them by tax number, and if they aren’t on C‑MORE yet I’ll send them an invitation.', [L('Add a supplier', 'suppliers.html?add')]) },
    { k: [/\b(import|bulk|spreadsheet|excel|csv|at once)\b/], a: () => ans('You can invite many suppliers at once from a spreadsheet, in My suppliers.', [L('Invite suppliers from a file', 'suppliers.html?invite=open')]) },
    { k: [/\b(invite|add)\b/], w: [/\b(colleague|team|user|people|person|member|coworker|employee)/],
      a: () => ans('In Team management, use Invite to add a colleague and choose their role and groups.', [L('Team management', 'team.html#team')]) },
    { k: [/\b(group)/], a: () => ans('Groups decide which pages and sections people can open. They’re in Team management.', [L('Groups', 'team.html#groups')]) },
    { k: [/\b(roles?|permissions?|access|admins?|owners?|managers?)\b/], a: () => ans('Roles and what each one can do are in Team management, under Roles and permissions.', [L('Roles and permissions', 'team.html#permissions')]) },
    { k: [/\b(share|sharing)\b/], w: [/\bproject/], a: () => ans('Open the project and use Share: add the email addresses and choose what they can see. Each link is open for 30 days.', [L('Open Projects', 'projects.html')]) },
    { k: [/\bshared with me|shared projects?\b|someone shared/], a: () => ans('Projects other companies shared with you are on My company, under Shared projects.', [L('Shared projects', 'my-company.html?filled#pj-shared')]) },
    { k: [/\b(new|create|start|open)\b/], w: [/\bproject/], a: () => ans('Use New project: name it, set the client and dates, and choose the documents to ask of your suppliers.', [L('New project', 'new-project.html')]) },
    { k: [/\bproject/], a: () => ans('Your projects are all in Projects. Those with documents missing, expired or expiring are on My company, under Projects needing attention.', [L('Projects', 'projects.html'), L('Projects needing attention', 'my-company.html?filled')]) },
    { k: [/\b(esg|questionnaire|sustainab)/], w: [/\b(score|result|dashboard)/],
      a: () => ans('Your ESG score and how each section did are on the ESG dashboard.', [L('ESG dashboard', 'esg-results.html')]) },
    { k: [/\b(esg|questionnaire|sustainab|survey)/], a: () => ans('Your questionnaires are in Questionnaires. I can fill in the ESG one for you from your documents; you check and send it.', [L('ESG questionnaire', 'esg-questionnaire.html'), L('All questionnaires', 'questionnaires.html')]) },
    { k: [/\b(score|rating)\b/], a: () => ans('Your company score comes from the ESG questionnaire. Fill it in to get yours.', [L('ESG dashboard', 'esg-results.html')]) },
    { k: [/\b(corrective|action plan|cap)\b/], a: () => ans('A corrective action plan is made from a finding: what went wrong, the actions, who and by when.', [L('New corrective action plan', 'new-cap.html')]) },
    { k: [/\brisk/], a: () => ans('Risks are assessed one at a time: what could happen, how likely, and what you do about it.', [L('New risk', 'new-risk.html')]) },
    { k: [/\b(notification|alert|bell)/], w: [/\b(email|setting|turn off|stop|mute)/],
      a: () => ans('Choose which notifications and emails you get in your profile, under Notifications.', [L('Notification settings', 'settings.html#notifications')]) },
    { k: [/\b(notification|alert|bell|news|updates?)\b/], a: () => ans('Every notification is on the Notifications page, and the latest ones are under the bell at the top.', [L('Notifications', 'notifications.html')]) },
    { k: [/\b(password|security|two.?factor|2fa|sign.?in|log.?in)/], a: () => ans('Change your password and sign-in security in your profile, under Password and security.', [L('Password and security', 'settings.html#security')]) },
    { k: [/\b(language|portugu|english|idioma|translate)/], a: () => ans('Choose your language in your profile, under Language and region, or with the language button at the top of the page.', [L('Language and region', 'settings.html#language')]) },
    { k: [/\b(delete|close|cancel)\b.*\baccount|\baccount\b.*\b(delete|close)/], a: () => ans('Closing your account is in your profile, under Account.', [L('Account', 'settings.html#account')]) },
    { k: [/\b(privacy|gdpr|my data|personal data)/], a: () => ans('What you’ve agreed to about your own data is in your profile, under Consents and privacy.', [L('Consents and privacy', 'settings.html#consents')]) },
    { k: [/\b(my (name|photo|email|phone)|profile|personal details)/], a: () => ans('Your name, photo and contact details are in your profile.', [L('Personal details', 'settings.html#profile')]) },
    { k: [/\b(address|location|headquarter)/], a: () => ans('Your company’s address is in Company settings, under Location.', [L('Location', 'company-profile.html#location')]) },
    { k: [/\b(sector|activity|cae|naics|subsector|services)\b/], a: () => ans('Your sectors and what you do are in Company settings, under Activity.', [L('Activity', 'company-profile.html#activity')]) },
    { k: [/\b(subsidiar|parent company|group structure|corporate structure)/], a: () => ans('Parent and subsidiary companies are in Company settings, under Corporate structure.', [L('Corporate structure', 'company-profile.html#structure')]) },
    { k: [/\b(company (details|settings|profile|name|information)|tax number|nipc|vat|ein|logo)/], a: () => ans('Your company’s details are in Company settings.', [L('Identification', 'company-profile.html#identification')]) },
    { k: [/\b(contact)/], a: () => ans('Your company’s contacts are in Company settings, under Contacts.', [L('Contacts', 'company-profile.html#contacts')]) },
    { k: [/\b(ecosystem|find (a )?compan|search (for )?compan|connect)/], a: () => ans('Search every company on C‑MORE in the ecosystem, and connect with them from their page.', [L('C‑MORE ecosystem', 'ecosystem.html')]) },
    { k: [/\bclient/], a: () => ans('The companies you work for, and what each one sees of yours, are in My clients.', [L('My clients', 'clients.html')]) },
    { k: [/\bsupplier/], a: () => ans('Your suppliers, their documents and what they’ve shared with you are in My suppliers.', [L('My suppliers', 'suppliers.html')]) },
    { k: [/\b(plan|billing|invoice|pay|payment|subscription|price|pricing)/], a: () => ans('Plans and payment are on the plans page.', [L('Plans', 'payment.html')]) },
    { help: true, k: [/\b(bug|broken|not working|feedback|report|support|contact (you|c.?more)|talk to)/], a: () => ans('Tell our team in Help & feedback: ask a question, report a bug or share feedback.', [L('Help & feedback', '#help')]) },
    { k: [/\b(home|overview|dashboard|start)\b/], a: () => ans('My company is your overview: what needs your attention, your projects and your documents.', [L('My company', 'my-company.html?filled')]) },
  ];
  const SMALL = [
    { k: /^(hi|hello|hey|ola|bom dia|boa tarde|good (morning|afternoon|evening))\b/, a: () => ans(`Hi ${first}! Ask me about your documents, consents, suppliers, projects or anything in C‑MORE.`) },
    { k: /\b(thanks|thank you|obrigad|cheers)\b/, a: () => ans('You’re welcome. I’m here if you need anything else.') },
    { k: /\b(who are you|what (are|can) you|what do you do|help me)\b/, a: () => ans('I’m ALMA, your compliance assistant. I read and file your documents, and I can tell you what needs your attention and where to find anything in C‑MORE.', [L('What needs your attention', 'my-company.html?filled')]) },
  ];

  const answer = (q) => {
    const n = expand(norm(q));
    if (GUEST) return ans('You’re looking at what was shared with you, read-only. Everything shared with you is on this page.', [L('What was shared with you', 'shared.html')]);
    for (const s of SMALL) if (s.k.test(n) && n.split(/\s+/).length <= 6) return s.a();

    // "how many …": counted from the page's live data where it has it, else pointed to the list
    if (/\b(how many|number of|count|total)\b/.test(n)) { const c = answerCount(n); if (c) return c; }

    // Walmart's suppliers: their actions, and help uploading for them
    if ((persona === 'ajlee' || persona === 'ozark') && /\btemplates?\b|\b(sample|example|model)\b|don.?t have|do not have|haven.?t got/.test(n)) return TEMPLATES();
    if ((persona === 'ajlee' || persona === 'ozark') && (/\b(my )?actions?\b|corrective|step by step|guide me|walk me|what do i (need to )?upload|help me upload/.test(n) || (/\bupload/.test(n) && /actions\.html$/.test(location.pathname)))) return ACTIONS();

    // the three questions everyone asks first
    if (/\b(consent|asked (to see|for)|waiting for (me|my)|access request|request(s|ed)? to see)/.test(n) && !/\b(permission|role)/.test(n)) return answerConsents();
    if (/\bsupplier|subcontract|vendor/.test(n) && /\b(behind|late|missing|expired|attention|problem|issue|overdue|which|who)\b/.test(n) && !/\b(invite|add|import)\b/.test(n)) return answerSuppliers();

    // a few things said in so many words, before any document name can catch a stray word in them
    if (/not applicable|doesnt apply|does not apply|\bn\/a\b/.test(n)) return HOW.find((h) => h.na).a();
    if (/\b(bug|broken|not working|feedback|support)\b/.test(n)) return HOW.find((h) => h.help).a();

    // a project named in the question
    const pw = words(q).filter((w) => !['project', 'projects', 'works', 'building'].includes(w));
    const proj = PROJECTS.find((p) => n.includes(p[0].toLowerCase()) || words(p[1]).filter((w) => w.length > 3 && pw.includes(w)).length >= 1 && /\b(project|hospital|school|station|library|shopping|centre|center|apartments|boardwalk)\b/.test(n) && words(p[1]).some((w) => w.length > 4 && pw.includes(w)));
    if (proj) return answerProject(proj);

    // a document named in the question
    const qw = words(q);
    if (qw.length) {
      const scored = docsAll().map((d) => { const dw = words(d.name); const hit = dw.filter((w) => qw.some((x) => same(x, w))).length; return { d, hit, share: dw.length ? hit / dw.length : 0 }; })
        .filter((x) => x.hit > 0).sort((a, b) => b.hit - a.hit || urg(a.d) - urg(b.d) || b.share - a.share);
      // not when the question is clearly a how-to about something else ("add a supplier" is not the
      // Supplier Code of Conduct); uploading one is still about that document
      const strong = HOW.find((h) => h.w && h.k.some((r) => r.test(n)) && h.w.some((r) => r.test(n)));
      const up = /\b(upload|drop|add|replace|renew)\b/.test(n);
      if (scored.length && (!strong || strong === HOW[0]) && (scored[0].hit >= 2 || scored[0].share >= 0.5 || /\b(doc|certificat|licen|insur|statement|report|clearance|policy)/.test(n))) {
        let top = scored.filter((x) => x.hit === scored[0].hit);
        // several equally good: if just one of them needs the person, that's the one they mean
        const hot = top.filter((x) => urg(x.d) <= 5);
        if (top.length > 1 && hot.length === 1) top = hot;
        return answerDoc(top.map((x) => x.d), up);
      }
    }
    // documents in general
    if (/\b(doc|papers?|certificat|licen|insur|expir|missing|overdue|renew)/.test(n) && !/\b(upload|drop|add|replace|not applicable)\b/.test(n)) return answerDocs();
    if (/\b(what|anything).*(need|attention|to do|todo|urgent|pending)|\bto.?do\b|\bwhat should i do\b/.test(n)) {
      const d = docsNeeding(), c = consents() || [], s = suppliersBehind();
      const links = [d.length && L(M ? `${count(d.length, 'document', 'documents')} to sort out` : 'Documents to sort out', M && d.length === 1 ? docHref(d[0].code) : 'company-details.html', d[0] ? `Most urgent: ${d[0].name}` : ''),
        c.length && L(`${count(c.length, 'consent request', 'consent requests')} waiting`, 'my-company.html?filled#consents', c.map((x) => x.who).join(', ')),
        s.length && L(`${count(s.length, 'supplier', 'suppliers')} behind`, 'suppliers.html', s.map((x) => x.name).join(', '))].filter(Boolean);
      return links.length ? ans('Here’s what needs you:', links) : ans('Nothing needs you right now.', [L('My company', 'my-company.html?filled')]);
    }

    // how-to and where-is (Megan's company only supplies: no suppliers to add, no projects to start)
    if (persona === 'ozark' && /\brisk|\brat(e|ed|ing)\b/.test(n)) return RISK_OZ();
    if (persona === 'ozark' && /\bsupplier|subcontract|vendor/.test(n)) return NO_SUPS();
    if (persona === 'ozark' && /\bprojects?\b/.test(n)) return ans('Ozark Valley Dairy has no projects here: Walmart sees your documents through the consents you gave it.', [L('My clients', 'clients.html')]);
    let best = null, bestScore = 0;
    HOW.forEach((h, i) => {
      if (!h.k.some((r) => r.test(n))) return;
      const sc = 1 + (h.w ? (h.w.some((r) => r.test(n)) ? 2 : -0.5) : 0) - i / 1000;
      if (sc > bestScore) { best = h; bestScore = sc; }
    });
    if (best && bestScore > 0.6) return best.a();
    return ans(['I don’t know that one yet.', 'Ask me about your documents, consents, suppliers, projects, team or settings, or send your question to our team.'],
      [L('Help & feedback', '#help'), L('What needs your attention', 'my-company.html?filled')]);
  };

  // ---- the conversation ----
  const ARROW = svg('M5 12h14M13 6l6 6-6 6', 16);
  /* The conversation is kept for the tab (per person), so it is still there after closing ALMA, and
     after following one of her links to another page. Each entry: { hi } the greeting with the
     suggestions, { me } a question, { a } an answer. */
  const KEY = 'cm-alma-chat-' + persona + '-' + norm((JSON.parse(sessionStorage.getItem('cm-person') || 'null') || {}).email || '');
  let log = []; try { log = JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) { log = []; }
  const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(log.slice(-80))); } catch (e) {} };

  const reply = (a) => {
    const m = document.createElement('div'); m.className = 'alm-msg';
    a.text.forEach((t) => { const p = document.createElement('p'); p.textContent = t; m.appendChild(p); });
    const links = a.links.concat(a.more ? [a.more] : []);
    if (links.length) {
      const ul = document.createElement('ul'); ul.className = 'alm-links';
      links.forEach((l, i) => {
        const li = document.createElement('li'), el = document.createElement('a');
        el.className = 'alm-link' + (a.more && i === links.length - 1 ? ' is-more' : ''); el.href = l.href;
        el.innerHTML = `<span class="alm-link-t"><b></b>${l.meta ? '<small></small>' : ''}</span>${ARROW}`;
        el.querySelector('b').textContent = l.label; if (l.meta) el.querySelector('small').textContent = l.meta;
        el.addEventListener('click', (e) => {
          // Help & feedback is a drawer on this page: open it from the side menu's own entry
          if (l.href === '#help') { e.preventDefault(); close(); const h = document.querySelector('.sn-item[href="#help"]'); if (h) h.click(); else location.hash = 'help'; return; }
          // ALMA's template for a document (js/doc-templates.js): downloads it, made out to the company
          if (/^#(tpl|req):/.test(l.href)) {
            e.preventDefault();
            const [kind, code, id] = l.href.split(':'), A = window.CM_ACTIONS, act = A && id ? A.byId(id) : null, T = window.CM_TEMPLATES, o = { sections: act ? act.sections : [], client: 'Walmart Inc.' };
            if (T) { if (kind === '#tpl') T.download(code, o); else T.request(code, o); }
            return;
          }
          // a section of the page you're already on: close so it can be seen
          const u = new URL(l.href, location.href);
          if (u.pathname === location.pathname && u.search === location.search) close();
        });
        li.appendChild(el); ul.appendChild(li);
      });
      m.appendChild(ul);
    }
    msgs.appendChild(m); scroll();
  };
  // the greeting, and under it the suggestions (only the latest set is ever shown)
  const hello = () => {
    const hi = document.createElement('div'); hi.className = 'alm-hi';
    hi.innerHTML = `<span class="alm-orb"><span class="alm-comp" aria-hidden="true">${comp}</span></span><h3><span></span><b></b></h3>`;
    hi.querySelector('h3 span').textContent = T.hi(first); hi.querySelector('h3 b').textContent = T.ask2;
    msgs.appendChild(hi); scroll();
    // (not for a guest on a shared link: they have no documents, consents or suppliers here)
    if (GUEST) return;
    const row = document.createElement('div');
    row.className = 'alm-chips'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', T.chipsLabel);
    // Walmart's suppliers: their actions first. Risk is only brought up unasked on My actions, next to ALMA's templates
    const onAC = /actions\.html$/.test(location.pathname);
    (persona === 'ozark' ? (onAC ? [T.chipsAC, T.chipsTPL, T.chipsOZ] : [T.chipsAC, T.chips[0], T.chips[1]])
      : persona === 'ajlee' ? (onAC ? [T.chipsAC, T.chipsTPL, T.chips[0]] : [T.chipsAC, T.chips[0], T.chips[1]]) : T.chips).forEach((q) => {
      const c = document.createElement('button');
      c.type = 'button'; c.className = 'alm-chip'; c.innerHTML = `<span></span>${ARROW}`; c.firstChild.textContent = q;
      c.addEventListener('click', (e) => { ask(q); if (!e.detail) input.focus(); });
      row.appendChild(c);
    });
    msgs.appendChild(row); scroll();
  };
  const draw = (e) => (e.hi ? hello() : e.me ? say(e.me, true) : e.a ? reply(e.a) : null);
  const greet = () => { log.push({ hi: 1 }); keep(); hello(); };

  let busy = false;
  const ask = (q) => {
    q = String(q || '').trim();
    if (!q || busy) return;
    const chips = msgs.querySelector('.alm-chips'); if (chips) chips.remove();
    say(q, true); log.push({ me: q }); keep();
    busy = true;
    const dots = document.createElement('div'); dots.className = 'alm-typing'; dots.setAttribute('aria-label', 'ALMA is typing'); dots.innerHTML = '<span></span><span></span><span></span>';
    msgs.appendChild(dots); scroll();
    setTimeout(() => {
      dots.remove(); busy = false;
      let a; try { a = answer(q); } catch (e) { a = ans('Something went wrong on my side. Try asking again.', [L('Help & feedback', '#help')]); }
      reply(a); log.push({ a }); keep();
    }, 650);
  };
  const submit = () => { const v = input.value; if (!v.trim() || busy) return; input.value = ''; ask(v); input.focus(); };
  send.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(); } });

  // Start over, always there: the greeting and the suggestions again, under the conversation so far
  // (scroll up to see it). If they're already the last thing shown, it just takes you to them.
  const reset = root.querySelector('.alm-reset');
  reset.addEventListener('click', (e) => {
    if (busy) return;
    const last = msgs.lastElementChild;
    if (!(last && last.classList.contains('alm-chips'))) greet();
    input.value = '';
    // moving focus is for keyboard users only: a mouse click leaves nothing outlined
    if (!e.detail) { const c = msgs.querySelector('.alm-chips .alm-chip'); if (c) c.focus(); else input.focus(); }
  });

  // the expand toggle is gone: ALMA always opens as a drawer; clear what it used to remember
  try { sessionStorage.removeItem('cm-alma-wide'); } catch (e) {}
  const scrim = root.querySelector('#alm-scrim');

  let drawn = false;
  const open = (byKey) => {
    panel.classList.add('open'); scrim.classList.add('open');
    btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-label', T.closeLauncher);
    if (!drawn) { drawn = true; if (log.length) log.forEach(draw); else greet(); }
    scroll();
    // opened from the keyboard: straight into the message field; by mouse, focus goes to the drawer itself (no outline)
    setTimeout(() => { if (byKey && !input.disabled) input.focus({ preventScroll: true }); else panel.focus({ preventScroll: true }); }, 60);
  };
  const close = () => {
    panel.classList.remove('open'); scrim.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', T.open);
  };
  scrim.addEventListener('click', () => { close(); btn.focus(); });
  btn.addEventListener('click', (e) => (panel.classList.contains('open') ? close() : open(!e.detail)));
  root.querySelector('.alm-close').addEventListener('click', () => { close(); btn.focus(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('open')) { close(); btn.focus(); } });
})();
