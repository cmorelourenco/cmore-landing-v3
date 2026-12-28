/* One project (project.html?id=), opened from Projects. Two views, by whose project it is:
   - Yours (you run it): tabs for an overview, the suppliers by status (in order, expiring, missing
     information), every worker, machine and material on it with the
     supplier it comes with and whether its documents are in order, and the exports (coming soon).
     A project started here (new-project.html) has the suppliers you added, each notified, with
     nothing on it yet; the demo's own have a team made up from their ID (and Miguel's own crew and machines on
     the three sites they work on, with their real documents).
   - A client's (you supply them): only what they share with their suppliers (ID, name, client,
     region, who invited you), and your part of it: the suppliers you bring in (each notified), and
     the workers, machines and materials you put on it, each sharing only the documents you choose.
     Kept for the tab (js/projects.js: teamOf, saveTeam); seen by whoever invited you.
   Miguel's company only, as Projects is. */
(() => {
  const PJ = window.CMProjects, DM = window.DOC_MODEL, S = window.CM_SUPPLIERS;
  const head = document.getElementById('pjp-head'), body = document.getElementById('pjp-body');
  if (!head || !body || !PJ) return;
  if (document.documentElement.dataset.persona === 'beatriz') { location.replace('my-company.html?filled#products'); return; }
  // the hidden test users (Walmart, AJ Lee) have no projects
  if (['walmart', 'ajlee', 'ozark'].includes(document.documentElement.dataset.persona)) { location.replace('my-company.html?filled'); return; }
  // a project shared by a link (shared.html; VexCivil, no account): this same page, read-only, with only
  // what CCER shared on it (localStorage cm-share-link). VexCivil anywhere else is sent there
  // (and a project another company shared with you by email, opened from My company's Shared projects: read-only too,
  // on this page, in your own account's frame)
  const SHIN = (window.CMProjects && window.CMProjects.SHARED_IN) || [], LINKPG = /shared\.html$/.test(location.pathname);
  const INBOX = !LINKPG && SHIN.some((x) => x.id === new URLSearchParams(location.search).get('id'));
  const RO = LINKPG || INBOX, PAGE = LINKPG ? 'shared.html' : 'project.html';
  if (document.documentElement.dataset.persona === 'guest' && !RO) { location.replace('shared.html' + location.search + location.hash); return; }

  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const hash = (t) => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); };
  const fold = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const plain = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent; }; // the model's names carry entities
  const pl = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;
  const nb = (t) => String(t).replace(/-/g, '‑'); // Mota‑Engil on one line
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmt = (d) => `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
  const addM = (d, m) => { const x = new Date(d); x.setMonth(x.getMonth() + m); return x; };
  const today = () => fmt(new Date());
  // suppliers invited to your project: { <supplier id>: { st: 'pending' | 'declined' | 'accepted', on } }
  let M_INVS = [];
  const SINV_SEED = { 'FC-2026-031': ['pending', 'declined'], 'FC-2026-018': ['pending'], 'FC-2026-052': ['declined', 'pending'], 'FC-2026-044': ['pending', 'pending'], 'FC-2026-023': ['declined'], 'FC-2026-036': ['pending', 'declined'] };
  const sinvKey = () => 'cm-pj-sinv-' + new URLSearchParams(location.search).get('id');
  const sinv = () => { try { return JSON.parse(sessionStorage.getItem(sinvKey()) || '{}') || {}; } catch (e) { return {}; } };
  const sinvSet = (id, st) => { const a = sinv(); a[id] = { st, on: fmt(new Date()) }; try { sessionStorage.setItem(sinvKey(), JSON.stringify(a)); } catch (e) {} };
  const ME0 = 'CCER Construções'; let ME = ME0; // (on the link's page: the company that shared the project)

  // ---- links by email, per address (localStorage cm-share-link[<project>].rcp: [{ email, sent (ms), files,
  // revoked }]): each works for 30 days from when it's sent (or sent again). The link's page (VexCivil, standing
  // in for anyone it's sent to) shows what the latest address that can still open it may see ----
  const SH_DAYS = 30, DAY = 864e5;
  // before CCER shares anything: São João Hospital, sent to VexCivil 8 days ago, with a few of CCER's company
  // documents, one worker's, Andaimes Gaia's workers and Betões do Douro's company documents
  const DEMO_LINK = { 'FC-2026-031': { rcp: [{ email: 'link@vexcivil.test', sent: (() => { const d = new Date(); d.setDate(d.getDate() - 8); d.setHours(10, 0, 0, 0); return +d; })(), files: { 'company:CO-01': '110', 'company:CO-02': '100', 'company:CO-05': '100', 'workers:0:WK-11': '100', 'workers:0:WK-14': '100', 'sup:andaimes-gaia:workers': '110', 'sup:betoes-do-douro:company': '100' } }] } };
  // and on the link's page only, two projects other companies shared with VexCivil, the clients of two projects
  // CCER supplies: each opens as their own project, with every supplier's company documents and some of their teams
  const ago = (n) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(10, 0, 0, 0); return +d; };
  const DEMO_OTHER = {
    'ME-2026-112': { by: 'Mota‑Engil', rcp: [{ email: 'link@vexcivil.test', sent: ago(3), files: { 'sup:*:company': '100', 'sup:*:workers': '110' } }] },
    'CS-2026-008': { by: 'Casais', rcp: [{ email: 'link@vexcivil.test', sent: ago(15), files: { 'sup:*:company': '100', 'sup:*:workers': '100', 'sup:*:equipment': '110' } }] },
  };
  SHIN.forEach((x) => { DEMO_OTHER[x.id] = { by: x.by, rcp: [{ email: 'miguel@ccerconstrucoes.pt', sent: x.sent, files: x.files }] }; });
  const shAll = () => { try { return JSON.parse(localStorage.getItem('cm-share-link') || '{}') || {}; } catch (e) { return {}; } };
  const shOf = (pid) => shAll()[pid] || DEMO_LINK[pid] || (RO && DEMO_OTHER[pid]) || null;
  // who shared it: CCER, unless it's one of the other companies' (and CCER hasn't shared it itself)
  const shBy = (pid) => (!shAll()[pid] && !DEMO_LINK[pid] && DEMO_OTHER[pid] ? DEMO_OTHER[pid].by : ME0);
  // (a link saved before it was per address: one row per address, with the link's files)
  const shRcps = (pid) => { const x = shOf(pid); if (!x) return []; if (x.rcp) return x.rcp; const t = Date.parse(x.on) || Date.now(); return (x.to || []).map((m) => ({ email: m, sent: t, files: x.files || {} })); };
  const shUntil = (r) => r.sent + SH_DAYS * DAY;
  const shLive = (r) => !r.revoked && Date.now() < shUntil(r);
  const shLatest = (pid) => shRcps(pid).filter(shLive).sort((a, b) => b.sent - a.sent)[0] || null;
  const shPut = (pid, rcp, more) => { const all = shAll(), x = Object.assign(all[pid] || JSON.parse(JSON.stringify(DEMO_LINK[pid] || {})), more || {}, { rcp }); delete x.files; delete x.to; all[pid] = x; try { localStorage.setItem('cm-share-link', JSON.stringify(all)); } catch (e) {} };

  // the link's page: every project shared with them; with more than one and none asked for, the list of them
  const RO_IDS = INBOX ? SHIN.map((x) => x.id) : RO ? PJ.GUEST_IDS.filter((x) => PJ.all().some((y) => y.id === x) && shLatest(x)).sort((a, b) => shLatest(b).sent - shLatest(a).sent) : [];
  const id = new URLSearchParams(location.search).get('id') || (RO && RO_IDS.length === 1 ? RO_IDS[0] : null);
  const p0 = (!RO || RO_IDS.includes(id)) && (INBOX ? SHIN : PJ.all()).find((x) => x.id === id) || null;
  // another company's project: theirs to run (the owner's page, read-only), its client the end client, and all
  // of its suppliers and workers (not only CCER's part of it)
  const OTHER = !!(RO && p0 && shBy(p0.id) !== ME0);
  const p = OTHER ? Object.assign({}, p0, p0.whole, { own: 'owner', client: p0.forClient || p0.client, sector: '' }) : p0;
  if (OTHER) ME = shBy(p0.id);
  // what the link shares: each of CCER's files (key: "101", View/Download/ALMA), each supplier's categories
  // (sup:<id>:<cat>), as the latest address that can open it was given; with CCER's line-up when it was shared
  const LINK = RO && p ? (() => { const l = shLatest(p.id); return l ? { files: l.files, team: (shOf(p.id) || {}).team } : null; })() : null;
  const shCan = (key) => { if (!LINK || !LINK.files) return key.startsWith('sup:') ? { view: false, dl: false, cite: false } : { view: true, dl: true, cite: false }; const v = LINK.files[key] || (key.startsWith('sup:') && LINK.files[`sup:*:${key.split(':')[2]}`]) || ''; return { view: v[0] === '1', dl: v[1] === '1', cite: v[2] === '1' }; };
  const shOn = (key) => { const c = shCan(key); return c.view || c.dl || c.cite; };
  const SH_CATS = ['company', 'workers', 'equipment', 'materials'];
  const shSup = (sid) => SH_CATS.some((c) => shOn(`sup:${sid}:${c}`));
  const sees = !p || INBOX || !(window.CMAccess && window.CMAccess.sees) || window.CMAccess.sees('projects', p.id);

  // ---- styles: the tabs as the ecosystem's switch, the cards as on Projects, the tables as everywhere ----
  const css = document.createElement('style');
  css.textContent = `
.pjp-meta { display: flex; flex-wrap: wrap; gap: 0.5rem 1.25rem; font-size: 0.875rem; color: var(--color-ink-subtle); }
.pjp-meta b { font-weight: 600; color: var(--color-ink); }
.pjp-seg { display: inline-flex; flex-wrap: wrap; gap: 0.25rem; padding: 0.25rem; margin: 0 0 1.5rem; background: var(--color-light-beige); border-radius: 9999px; }
.pjp-seg button { display: inline-flex; align-items: center; gap: 0.375rem; height: 2.25rem; padding: 0 1rem; border: 0; border-radius: 9999px; background: none;
  font: inherit; font-size: 0.875rem; font-weight: 500; color: var(--color-ink-subtle); cursor: pointer; transition: background-color .14s ease, color .14s ease; }
.pjp-seg button:hover { color: var(--color-ink); }
.pjp-seg button[aria-selected="true"], .pjp-seg button[aria-checked="true"] { background: var(--color-surface); color: var(--color-ink); box-shadow: 0 1px 3px rgba(52, 52, 52, .12); }
.pjp-seg button span { font-size: 0.75rem; color: var(--color-ink-subtle); font-variant-numeric: tabular-nums; }
.pjp-seg button:focus-visible { outline: 2px solid var(--color-graphite); outline-offset: 1px; }
.pjp-seg.is-sm { margin: 0; }
.pjp-seg.is-sm.pjp-sub { margin: 0 0 1.5rem; }
.pjp-seg.is-sm button { height: 2rem; padding: 0 0.75rem; font-size: 0.8125rem; }
.pjp-tools { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 1rem; margin: 0 0 1rem; }
.pjp-tools-l { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
/* filters on two rows: the supplier and the search, then the status tabs */
.pjp-tools.pjp-tools-stack { flex-direction: column; align-items: flex-start; }
.pjp-tools-stack > .pjp-tools-l { width: 100%; }
.pjp-add-r { margin-left: auto; }
.pjp-sel { height: 2.5rem; padding: 0 2.25rem 0 0.875rem; border: 1px solid var(--color-line); border-radius: 0.625rem; font: inherit; font-size: 0.875rem; color: var(--color-ink); appearance: none; -webkit-appearance: none; cursor: pointer;
  background: var(--color-surface) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236e6e6a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 0.75rem center / 0.875rem; }
.pjp-sel:focus-visible { outline: 2px solid var(--color-graphite); outline-offset: 1px; }
.pjp-grid { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 1rem; align-items: start; }
.pjp-col { display: flex; flex-direction: column; gap: 1rem; min-width: 0; }
.pjp-card { padding: 1.25rem 1.5rem; border: 1px solid var(--color-line); border-radius: 1rem; background: var(--color-surface); }
.pjp-card > h3 { margin: 0 0 0.875rem; font-size: 1rem; font-weight: 600; }
.pjp-card > p { margin: 0 0 0.75rem; font-size: 0.875rem; line-height: 1.5; color: var(--color-ink-muted); }
.pjp-card > p:last-child { margin-bottom: 0; }
.pjp-list { margin: 0; padding: 0; list-style: none; }
.pjp-list li { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.75rem 0; border-bottom: 1px solid var(--color-mid-beige); }
.pjp-list li:first-child { padding-top: 0; } .pjp-list li:last-child { border-bottom: 0; padding-bottom: 0; }
.pjp-list .n { display: block; font-size: 0.875rem; font-weight: 500; }
.pjp-list .d { display: block; font-size: 0.8125rem; color: var(--color-ink-subtle); }
.pjp-list .r { display: flex; align-items: center; gap: 0.75rem; flex: none; }
.pjp-note { display: flex; gap: 0.75rem; align-items: flex-start; margin: 0 0 1rem; padding: 0.875rem 1.125rem; border-radius: 0.75rem; background: var(--color-light-beige); font-size: 0.875rem; line-height: 1.5; color: var(--color-ink-muted); }
.pjp-note svg { flex: none; width: 1.25rem; height: 1.25rem; margin-top: 0.0625rem; color: var(--color-ink-subtle); }
.pjp-note b { color: var(--color-ink); font-weight: 600; }
.pjp-note.is-new { background: var(--color-informative-subtle); }
.pjp-note.is-new svg { color: var(--color-informative); }
.pjp-tbl { min-width: 46rem; table-layout: fixed; }
.pjp-tbl tbody tr { cursor: default; }
.pjp-tbl tbody tr:not(:has(.co-tbl-empty)):hover { background: transparent; }
.pjp-tbl tbody tr.is-link { cursor: pointer; }
.pjp-tbl tbody tr.is-link:hover, .pjp-tbl tbody tr.is-link:focus-visible { background: var(--color-light-beige); }
.pjp-tbl .w { font-size: 0.8125rem; color: var(--color-ink-subtle); }
.pjp-tbl td .co-badge + .d { margin-top: 0.25rem; }
.pjp-tbl .pjs-st { display: inline-flex; align-items: center; justify-content: flex-end; gap: 0.5rem; }
.pjp-tbl .pjp-x { text-align: right; white-space: nowrap; }
.pjp-in { width: 100%; height: 2.25rem; padding: 0 0.75rem; border: 1px solid var(--color-line); border-radius: 0.5rem; background: var(--color-surface); font: inherit; font-size: 0.875rem; color: var(--color-ink); }
select.pjp-in { appearance: none; padding-right: 2rem; cursor: pointer;
  background: var(--color-surface) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236e6e6a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 0.625rem center / 0.875rem; }
.pjp-work .pjp-in + .pjp-in { margin-top: 0.375rem; }
.pjp-in:focus { outline: 2px solid var(--color-graphite); outline-offset: 0; border-color: transparent; }
.pjp-none { padding: 2.5rem 1.5rem !important; text-align: center; color: var(--color-ink-subtle); }
.pjp-none b { display: block; margin-bottom: 0.25rem; font-size: 0.9375rem; color: var(--color-ink); }
.pjp-exp { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
.pjp-exp .pjp-card { display: flex; flex-direction: column; gap: 0.5rem; }
.pjp-exp h3 { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; margin: 0; font-size: 0.9375rem; font-weight: 600; }
.pjp-exp p { margin: 0; font-size: 0.8125rem; line-height: 1.5; color: var(--color-ink-subtle); }
.pjp-exp .btn { align-self: flex-start; margin-top: 0.5rem; }
.pjp-exp .btn:disabled { opacity: .5; cursor: not-allowed; }
/* the drawers: pick what to add, choose what to share */
/* the workers you bring to a client's project: their dates, then their consents as the matrices' dots */
.pjp-wk-tbl { min-width: 52rem; table-layout: fixed; }
.pjp-wk-tbl td.c .d { display: block; margin-top: 0.25rem; font-size: 0.75rem; color: var(--color-ink-subtle); }
.pjp-wk-tbl td:nth-child(2), .pjp-wk-tbl td:nth-child(3) { white-space: nowrap; }
.pjp-wk-tbl tbody tr.is-link { cursor: pointer; }
.pjp-wk-tbl tbody tr.is-link:hover, .pjp-wk-tbl tbody tr.is-link:focus-visible { background: var(--color-light-beige); }
/* off site: kept for the history, quieter */
.pjp-wk-tbl tr.is-off td:not(.pjp-x) { color: var(--color-ink-subtle); }
.pjp-wk-tbl tr.is-off .cd-dot { opacity: .45; }
.cdd-share-btn { margin-top: 0.875rem; }
.pjp-cs li.is-cur { background: var(--color-light-beige); }
.cmdd-side .docd-body { display: block; }
.cd-dot.is-none { background: var(--color-sand-400, #c3c0b8); }
.pjs-mx-wrap { overflow-x: auto; }
/* Consents: a card per worker, a row per document, its two switches under their heads */
.pjp-cs { border: 1px solid var(--color-line); border-radius: 0.75rem; background: var(--color-surface); }
.pjp-cs + .pjp-cs { margin-top: 0.75rem; }
.pjp-cs header, .pjp-cs li { display: grid; grid-template-columns: minmax(0, 1fr) auto 4.25rem 4.25rem; align-items: center; gap: 0.75rem; padding: 0.75rem 1rem; }
.pjp-cs header { grid-template-columns: minmax(0, 1fr) 4.25rem 4.25rem; border-bottom: 1px solid var(--color-line); }
.pjp-cs ul { margin: 0; padding: 0; list-style: none; }
.pjp-cs li + li { border-top: 1px solid var(--color-mid-beige); }
.pjp-cs .n { display: block; font-size: 0.875rem; font-weight: 500; }
.pjp-cs header .n { font-weight: 600; }
.pjp-cs .d { display: block; font-size: 0.8125rem; color: var(--color-ink-subtle); }
.pjp-cs-h { display: flex; flex-direction: column; align-items: center; gap: 0.375rem; font-size: 0.75rem; font-weight: 600; color: var(--color-ink-subtle); }
.co-sw.is-mixed { background: color-mix(in oklab, var(--color-ok, #a6d8a0) 50%, var(--color-sand-400)); }
.co-sw.is-mixed i { margin-left: calc(50% - 0.625rem); }
.pjp-cs .co-sw { justify-self: center; }
.pjp-cs .pjp-none { padding: 1.25rem 1rem !important; }
.pjp-tbl td.pjp-dt { white-space: nowrap; }
.pjp-sd { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem 1rem; padding: 0.875rem 1rem 1rem; }
.pjp-cs header:only-child, .pjp-cs header:has(+ .pjp-sd) { grid-template-columns: minmax(0, 1fr); }
/* the type of supplier: a box each, and a pill each under the name once chosen */
.sty { position: relative; display: flex; flex-direction: column; gap: 0.375rem; min-width: 0; }
.sty-l { font-size: 0.8125rem; font-weight: 600; }
.sty-btn { width: 100%; height: 2.75rem; padding: 0 2.25rem 0 0.875rem; border: 1px solid var(--color-line); border-radius: 0.625rem; font: inherit; font-size: 0.9375rem; color: var(--color-ink); text-align: left; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  background: var(--color-off-white) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236e6e6a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 0.75rem center / 1rem; }
.sty-btn:hover { border-color: var(--color-sand-400); }
.sty-btn:focus-visible, .sty-btn[aria-expanded="true"] { outline: none; border-color: var(--color-graphite); background-color: var(--color-surface); }
.sty-btn.is-empty { color: var(--color-ink-subtle); }
.sty-menu { position: absolute; top: calc(100% + 0.25rem); left: 0; z-index: 30; min-width: 100%; padding: 0.375rem; border: 1px solid var(--color-line); border-radius: 0.75rem; background: var(--color-surface); box-shadow: 0 12px 32px -12px rgba(0,0,0,.18); }
.sty-menu[hidden] { display: none; }
.sty-o { display: flex; align-items: center; gap: 0.625rem; padding: 0.5rem 0.625rem; border-radius: 0.5rem; font-size: 0.875rem; cursor: pointer; white-space: nowrap; }
.sty-o:hover { background: var(--color-light-beige); }
.sty-o input { margin: 0; width: 1rem; height: 1rem; accent-color: var(--color-graphite); }
.sty-pills { display: flex; flex-wrap: wrap; gap: 0.375rem; margin-top: 0.5rem; }
.sty-pills:empty { display: none; }
.sty-pill { display: inline-flex; align-items: center; gap: 0.25rem; padding-right: 0.25rem; }
.sty-x { display: grid; place-items: center; width: 1.125rem; height: 1.125rem; padding: 0; border: 0; border-radius: 50%; background: transparent; color: inherit; cursor: pointer; opacity: .65; transition: opacity .14s ease, background-color .14s ease; }
.sty-x svg { width: 0.75rem; height: 0.75rem; }
.sty-x:hover, .sty-x:focus-visible { opacity: 1; background: color-mix(in oklab, currentColor 14%, transparent); outline: none; }
.pjp-sd > .sty { grid-column: 1 / -1; }
.co-sw { flex: none; width: 2.75rem; height: 1.5rem; border-radius: 0.75rem; border: 0; padding: 2px; display: flex; background: var(--color-graphite); cursor: pointer; transition: background-color .2s var(--ease-brand); }
.co-sw i { width: 1.25rem; height: 1.25rem; border-radius: 50%; background: var(--color-surface); margin-left: calc(100% - 1.25rem); transition: margin-left .2s var(--ease-brand); }
.co-sw[aria-checked="false"] { background: var(--color-sand-400); }
.co-sw[aria-checked="false"] i { margin-left: 0; }
.co-sw:disabled { cursor: not-allowed; opacity: .4; }
.pjp-pick { display: flex; flex-direction: column; gap: 0.5rem; margin: 0; padding: 0; list-style: none; }
.pjp-pick label { display: flex; align-items: center; gap: 0.875rem; padding: 0.75rem 1rem; border: 1px solid var(--color-line); border-radius: 0.75rem; background: var(--color-surface); cursor: pointer; transition: border-color .14s ease; }
.pjp-pick label:hover { border-color: var(--color-sand-400); }
.pjp-pick label.is-on { border-color: var(--color-ink-subtle); }
.pjp-pick label.is-dis { cursor: default; opacity: .6; }
.pjp-pick input { flex: none; width: 1.125rem; height: 1.125rem; accent-color: var(--color-graphite); }
.pjp-pick .t { flex: 1; min-width: 0; }
.pjp-pick .n { display: block; font-size: 0.875rem; font-weight: 500; }
.pjp-pick .d { display: block; font-size: 0.8125rem; color: var(--color-ink-subtle); }
.pjp-dq { margin-bottom: 0.875rem; }
/* Share project: cards as Consents (.pjp-cs); the email box inside one, the options as switches */
.shr-cs header { grid-template-columns: minmax(0, 1fr); }
.shr-cs li { grid-template-columns: minmax(0, 1fr) auto; }
.shr-fc header, .shr-fc li, .shr-fc header:only-child { grid-template-columns: minmax(0, 1fr) 4.25rem 4.25rem 4.25rem; }
.shr-fc header:only-child { position: static; border-bottom: 0; }
.shr-fc header { position: sticky; top: -1.5rem; z-index: 1; background: var(--color-surface); border-radius: 0.75rem 0.75rem 0 0; }
.shr-box { padding: 0.875rem 1rem 1rem; }
.shr-hint:empty { display: none; }
.shr-add { display: flex; gap: 0.5rem; }
.ask-in { margin-top: 1rem; text-align: left; }
.ask-box { width: 100%; height: 2.5rem; padding: 0 0.875rem; border: 1px solid var(--color-line); border-radius: 0.75rem; background: var(--color-surface); font: inherit; font-size: 0.875rem; color: var(--color-ink); }
.ask-box:focus { outline: none; border-color: var(--color-ink-subtle); }
.shr-add .shr-in { flex: 1; min-width: 0; height: 2.5rem; padding: 0 0.875rem; border: 1px solid var(--color-line); border-radius: 0.75rem; background: var(--color-surface); }
.shr-add .shr-in:focus { border-color: var(--color-ink-subtle); }
.shr-add .btn { flex: none; height: 2.5rem; }
.shr-list { border-top: 1px solid var(--color-line); }
.shr-list:empty { display: none; }
.shr-list li.is-bad .n { color: var(--color-critical); }
.shr-list li.is-bad .d { color: var(--color-critical); }
.shr-mail { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem; min-height: 2.75rem; padding: 0.375rem 0.5rem; border: 1px solid var(--color-line); border-radius: 0.75rem; background: var(--color-surface); cursor: text; }
.shr-mail:focus-within { border-color: var(--color-ink-subtle); }
.shr-mail .sty-pill.is-bad { background: var(--color-critical-subtle, #fbe9e7); color: var(--color-critical); }
.shr-in { flex: 1 1 12rem; min-width: 8rem; height: 1.875rem; padding: 0 0.375rem; border: 0; background: transparent; font: inherit; font-size: 0.875rem; color: var(--color-ink); outline: none; }
.shr-hint { margin: 0.5rem 0 0; font-size: 0.8125rem; color: var(--color-ink-subtle); }
.shr-hint.is-err { color: var(--color-critical); }
.shr-tag { flex: none; }
.shr-tag + .shr-tag { margin-left: -0.5rem; }
.shr-who { display: flex; flex-wrap: wrap; gap: 0.375rem; }
.docd-t p b { font-weight: 600; color: var(--color-ink); }
/* the drawer's footer line when it can't go on (nothing picked): the error red */
.docd-foot .pjp-err { color: var(--color-critical); font-weight: 500; }
.docd-foot .btn[aria-disabled="true"] { background: var(--color-mid-beige); border-color: transparent; color: var(--color-sand-500); box-shadow: none; cursor: not-allowed; transform: none; }
.pjp-all { display: flex; align-items: center; justify-content: space-between; gap: 1rem; font-size: 0.8125rem; color: var(--color-ink-subtle); }
.pjp-foot-r { display: flex; align-items: center; gap: 0.75rem; }
.pjp-foot-r .pjp-skip { font-size: 0.875rem; white-space: nowrap; }
/* the head as a hero, as on My company: the project's name big, what it is under it, its facts in a row */
#pjp-head.pjh { max-width: none; gap: 0; }
.pjh-id { display: flex; flex-direction: column; gap: 0.625rem; margin-top: 1rem; }
.pjh-id .co-name { margin: 0; font-size: clamp(2.25rem, 3.4vw, 3.25rem); }
.pjh-id .co-subtle { font-size: 0.9375rem; }
/* who has each role on your project (set when it was created) */
.pjh-people { margin-top: 1.5rem; }
.pjh-people[data-sup-ppl] { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1rem; }
.pjh-none { margin: 0; font-size: 0.875rem; color: var(--color-ink-subtle); }
.pje-l { font-size: 0.8125rem; font-weight: 600; }
.pje-people ul { display: flex; flex-direction: column; gap: 0.5rem; margin: 0; padding: 0; list-style: none; }
.pje-people li { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 5rem; align-items: center; gap: 0.75rem; }
.pje-people select.wk-in { appearance: none; padding-right: 2.25rem; cursor: pointer; background: var(--color-off-white) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236e6e6a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 0.75rem center / 1rem; }
.pje-add { align-self: flex-start; margin-top: 0.25rem; }
.pjh-people ul { display: flex; flex-wrap: wrap; gap: 0.625rem; margin: 0; padding: 0; list-style: none; }
.pjh-people li { display: flex; align-items: center; gap: 0.625rem; padding: 0.5rem 0.875rem 0.5rem 0.5rem; border: 1px solid var(--color-line); border-radius: 0.75rem; background: var(--color-surface); }
.pjh-av { display: grid; place-items: center; width: 2rem; height: 2rem; border-radius: 50%; background: var(--color-mid-beige); font-size: 0.75rem; font-weight: 600; color: var(--color-ink); flex: none; }
.pjh-people .t { display: flex; flex-direction: column; line-height: 1.25; }
.pjh-people .d { font-size: 0.75rem; color: var(--color-ink-subtle); }
.pjh-people .n { font-size: 0.875rem; font-weight: 500; }
.pjh-you { color: var(--color-ink-subtle); font-weight: 400; }
.pjh-people .pj-role { height: 1.25rem; margin-left: 0.25rem; padding: 0 0.375rem; font-size: 0.6875rem; vertical-align: 1px; }
.pjh-id-ed { flex-direction: row; align-items: center; justify-content: space-between; gap: 1rem; }
/* the project's name, with Owner or Supplier under it, in the colours of the Projects table (js/projects.js) */
.pjh-name { display: flex; flex-direction: column; align-items: flex-start; gap: 0.625rem; min-width: 0; }
html .pjh-role.is-owner { background: #ebe4f3; color: #5b3f86; }
html .pjh-role.is-supplier { background: #dcefed; color: #1f615b; }
html[data-theme="dark"] .pjh-role.is-owner { background: #66508c; color: #f4efff; }
html[data-theme="dark"] .pjh-role.is-supplier { background: #2e6e68; color: #ebfaf8; }
.wk-edit-b { display: inline-flex; align-items: center; gap: 0.375rem; flex: none; }
.wk-edit-b svg { width: 0.9375rem; height: 0.9375rem; }
/* Share project: as the overview's New project (js/projects.js .pj-add); the flow comes later */
.pjh-acts { display: flex; flex-wrap: wrap; align-items: center; gap: 0.625rem; flex: none; }
.pj-share { display: inline-flex; align-items: center; gap: 0.5rem; height: 2.375rem; padding: 0 1.125rem; border: 0; border-radius: 0.625rem; background: var(--color-graphite); color: var(--color-off-white); font: inherit; font-size: 0.875rem; font-weight: 600; cursor: pointer; transition: background-color .15s, transform .15s; }
.pj-share:hover { background: var(--color-ink); transform: translateY(-1px); }
.pj-share:focus-visible { outline: 2px solid var(--color-graphite); outline-offset: 2px; }
.pj-share svg { width: 1rem; height: 1rem; }
.wk-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem 1.25rem; }
.wk-form .full { grid-column: 1 / -1; }
.pjh-form { margin-top: 1.25rem; max-width: 52rem; }
/* Edit project: its fields as wide as the documents required under them */
.pjh-edit { width: 100%; }
.pjh-edit .pjh-form { max-width: none; }
.wk-f { display: flex; flex-direction: column; gap: 0.375rem; min-width: 0; }
.wk-f label { font-size: 0.8125rem; font-weight: 600; }
.wk-in { width: 100%; height: 2.75rem; padding: 0 0.875rem; border: 1px solid var(--color-line); border-radius: 0.625rem; background: var(--color-off-white); font: inherit; font-size: 0.9375rem; color: var(--color-ink); outline: none; }
.wk-in:hover { border-color: var(--color-sand-400); }
.wk-in:focus { border-color: var(--color-graphite); background: var(--color-surface); }
.wk-in.is-bad { border-color: var(--color-critical); }
.wk-hint { font-size: 0.75rem; color: var(--color-ink-subtle); }
.wk-err { font-size: 0.8125rem; color: var(--color-critical); }
.wk-err:empty { display: none; }
.wk-foot { grid-column: 1 / -1; display: flex; align-items: center; justify-content: flex-end; gap: 1rem; padding-top: 0.5rem; border-top: 1px solid var(--color-mid-beige); }
@media (max-width: 40rem) { .wk-form { grid-template-columns: minmax(0, 1fr); } .pjh-id-ed { flex-direction: column; align-items: flex-start; } }
.pjh-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: 1.25rem 2rem; margin: 1.75rem 0 0; padding: 1.25rem 0 0; border-top: 1px solid var(--color-line); }
.pjh-facts > div { display: flex; flex-direction: column; gap: 0.25rem; min-width: 0; }
.pjh-facts dt { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--color-ink-subtle); }
.pjh-facts dd { margin: 0; font-size: 0.9375rem; font-weight: 600; color: var(--color-ink); }
.pjh-facts dd small { display: block; margin-top: 0.125rem; font-size: 0.8125rem; font-weight: 400; color: var(--color-ink-subtle); }
/* the overview: what needs you, as My company's cards, then the list of it */
.pjo-band { display: flex; flex-direction: column; gap: 1.25rem; margin: 0.5rem 0 2rem; }
.pjo-band .co-h-xl { margin: 0; }
.pjo-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; margin-bottom: 3.5rem; }
.co-k { display: flex; flex-direction: column; gap: 0.5rem; padding: 1.25rem 1.25rem 1.125rem; border: 1px solid var(--color-line); border-radius: 1rem; background: var(--color-surface);
  font: inherit; text-align: left; color: inherit; cursor: pointer; transition: border-color .15s ease, box-shadow .15s ease, transform .15s ease; }
.co-k:hover { border-color: var(--color-sand-400); box-shadow: 0 8px 24px -14px rgba(52, 52, 52, .22); transform: translateY(-1px); }
.co-k:focus-visible { outline: 2px solid var(--color-graphite); outline-offset: 2px; }
.co-k-h { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9375rem; font-weight: 600; }
.co-k-h svg { width: 1.125rem; height: 1.125rem; color: var(--color-ink-subtle); }
.co-k-big { display: flex; align-items: baseline; gap: 0.625rem; margin-top: 0.5rem; }
.co-k-n { font-size: 3.25rem; font-weight: 500; letter-spacing: -0.03em; line-height: 1; color: var(--color-coral); }
.co-k-nl { font-size: 0.9375rem; font-weight: 500; }
.co-k-d { font-size: 0.8125rem; line-height: 1.45; color: var(--color-ink-subtle); }
.co-k-chips { display: flex; flex-wrap: wrap; gap: 0.375rem; margin-top: auto; padding-top: 0.75rem; border-top: 1px solid var(--color-mid-beige); }
.co-k-chip { display: inline-flex; align-items: center; gap: 0.3125rem; height: 1.625rem; padding: 0 0.625rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 500; }
.co-k-chip b { font-weight: 700; }
.co-k.is-zero .co-k-n { color: var(--color-sand-400); }
.pjo-sec .co-sub-head-top { margin-bottom: 1.25rem; }
.pjo-sec + .pjo-sec { margin-top: 3.5rem; }
.co-drop.co-drop-h { height: auto; flex-direction: row; align-items: center; justify-content: flex-start; text-align: left; gap: 1.5rem; padding: 1.25rem 1.75rem; border-radius: 1.25rem; }
.co-drop-h .alma-media { position: relative; left: auto; top: auto; translate: none; flex: none; width: 6.5rem; max-width: none; margin: 0 2.25rem 0 0.5rem; }
.co-drop-h.has-file .alma-media { transform: none; }
.co-drop-w { display: flex; flex-direction: column; gap: 0.25rem; min-width: 0; }
.co-drop-h .co-drop-t { font-size: 1.25rem; }
.co-drop-h .co-drop-acts { flex-direction: row; margin: 0 0 0 auto; }
/* the Company documents tab: ALMA right under the tabs, over the tables she files into */
.pjo-drop { margin: 0 0 2.5rem; }
/* its two tables, the company's documents and your own for this project (both views) */
.pjs-sec + .pjs-sec { margin-top: 3rem; }
.pjs-sec .co-sec-head { margin-bottom: 1.25rem; }
@media (max-width: 72rem) { .pjo-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 40rem) { .pjh-facts { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem 1.25rem; } .pjo-kpis { grid-template-columns: minmax(0, 1fr); } .co-k-n { font-size: 2.5rem; } }
@media (max-width: 60rem) { .pjp-grid { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 40rem) { .pjp-exp { grid-template-columns: minmax(0, 1fr); } .pjp-seg { border-radius: 1rem; } }`;
  document.head.appendChild(css);

  const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const EYE = SVG('<path d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"/><path d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/>');
  const BELL = SVG('<path d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"/>');
  const PLUS = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg>';
  const XI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const ICO = {
    sup: '<path d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"/>',
    wk: '<path d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"/>',
    eq: '<path d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-2.25-2.25l3.276-3.276a4.5 4.5 0 0 0-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085"/>',
    mat: '<path d="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"/>',
  };

  // ---- where something stands ------------------------------------------------------------------
  const ST = { ok: ['In order', 'b-ok'], soon: ['Expiring soon', 'b-pend'], miss: ['Needs attention', 'b-over'] };
  const ORDER = ['miss', 'soon', 'ok'];
  // a search for one table (co-search, as in Documents): kept by name across redraws; the rows that
  // don't match are hidden (the pager leaves them out), and a line says when nothing does
  const TQ = {};
  const QI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  const qBox = (id, ph) => `<label class="co-search pjs-q">${QI}<input type="search" data-tq="${id}" placeholder="${ph}" aria-label="${ph}" value="${esc(TQ[id] || '')}" autocomplete="off"></label>`;
  const qTools = (id, ph) => `<div class="pjs-tools">${qBox(id, ph)}</div>`;
  const applyTQ = (root = document) => root.querySelectorAll('table[data-tq-for]').forEach((t) => {
    const q = fold((TQ[t.dataset.tqFor] || '').trim()), b = t.tBodies[0]; if (!b) return;
    b.querySelectorAll('tr.pjs-nomatch').forEach((r) => r.remove());
    const rows = [...b.rows].filter((r) => !r.querySelector('.co-tbl-empty'));
    rows.forEach((r) => { r.hidden = !!q && !fold(r.textContent).includes(q); });
    const g = t.hasAttribute('data-tq-grp') && t.closest('.pjs-cgrp');
    if (g) { g.hidden = !!q && rows.every((r) => r.hidden); return; }
    if (q && rows.length && rows.every((r) => r.hidden)) b.insertAdjacentHTML('beforeend', `<tr class="pjs-nomatch"><td colspan="${t.tHead ? t.tHead.rows[0].cells.length : 1}" class="pjp-none co-tbl-empty">Nothing matches &ldquo;${esc(TQ[t.dataset.tqFor].trim())}&rdquo;.</td></tr>`);
  });
  const applyGrps = (root = document) => root.querySelectorAll('.pjs-cgrps').forEach((w) => {
    const none = w.querySelector('.pjs-cnone'), q = (TQ[(w.querySelector('table[data-tq-for]') || { dataset: {} }).dataset.tqFor] || '').trim();
    none.hidden = !q || [...w.querySelectorAll('.pjs-cgrp')].some((g) => !g.hidden); none.innerHTML = q ? `Nothing matches &ldquo;${esc(q)}&rdquo;.` : '';
  });
  document.addEventListener('input', (e) => { const i = e.target.closest('[data-tq]'); if (!i) return; TQ[i.dataset.tq] = i.value; applyTQ(); applyGrps(); });
  // sorting, on the same tables: each column's head a button (css/esg.css .cd-sort, as Documents'
  // matrix), a click for one way and another for the other; kept by table across redraws. A cell sorts
  // by what it shows: a status the worst first, a dot by its state, a date, "n of m", a number, or its name
  const SORT = {};
  const RANKS = { 'needs attention': 0, missing: 0, expired: 0, 'expiring soon': 1, expiring: 1, 'in order': 2, valid: 2, 'nothing shared': 3, 'off site': 4 };
  const DOTS = ['is-on', 'is-ok', 'is-notyet', 'is-pend', 'is-offsite', 'is-bad'];
  const MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const keyOfCell = (td) => {
    if (!td) return null;
    // a cell can say what it sorts by (the workers' Share and Download: how many)
    if (td.dataset.sort != null) return td.dataset.sort === '' ? null : +td.dataset.sort;
    const b = td.querySelector('.co-badge'); if (b && fold(b.textContent.trim()) in RANKS) return RANKS[fold(b.textContent.trim())];
    const d = td.querySelector('.cd-dot'); if (d) { const k = DOTS.findIndex((c) => d.classList.contains(c)); return k < 0 ? 9 : k; }
    const n = td.querySelector('.n'), t = (n ? n.textContent : td.textContent).replace(/\s+/g, ' ').trim();
    if (!t || t === '—' || t === '\u2014') return null;
    const dm = /(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})/.exec(t); if (dm && MONS.includes(dm[2])) return new Date(+dm[3], MONS.indexOf(dm[2]), +dm[1]).getTime();
    const of = /^(\d+) of (\d+)$/.exec(t); if (of) return +of[2] ? +of[1] / +of[2] : 0;
    if (/^\d+(\.\d+)?$/.test(t)) return +t;
    return fold(t);
  };
  const applySort = (root = document) => root.querySelectorAll('table[data-tq-for]').forEach((t) => {
    const id = t.dataset.tqFor, st = SORT[id], b = t.tBodies[0], hr = t.tHead && t.tHead.rows[0]; if (!b || !hr) return;
    [...hr.cells].forEach((th, c) => {
      if (!th.textContent.trim() && !th.querySelector('[data-sort-col]')) return; // a column with no head (its actions): nothing to sort by
      if (!th.querySelector('[data-sort-col]')) th.innerHTML = `<button type="button" class="cd-sort" data-sort-col="${c}"><span class="l">${th.innerHTML}</span><span class="a" aria-hidden="true"></span></button>`;
      const on = st && st.c === c, btn = th.querySelector('[data-sort-col]');
      if (on) th.setAttribute('aria-sort', st.dir > 0 ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort');
      btn.querySelector('.a').innerHTML = on ? (st.dir > 0 ? '&uarr;' : '&darr;') : '&varr;';
      btn.title = `Sort by ${btn.querySelector('.l').textContent.trim().toLowerCase()}`;
    });
    const rows = [...b.rows].filter((r) => !r.querySelector('.co-tbl-empty'));
    rows.forEach((r, i) => { if (r.dataset.ord == null) r.dataset.ord = i; });
    const keyed = rows.map((r) => ({ r, k: st ? keyOfCell(r.cells[st.c]) : null, o: +r.dataset.ord }));
    keyed.sort((x, y) => {
      if (!st) return x.o - y.o;
      if (x.k == null || y.k == null) return x.k == null && y.k == null ? x.o - y.o : x.k == null ? 1 : -1; // nothing to sort by: last
      const c = typeof x.k === 'number' && typeof y.k === 'number' ? x.k - y.k : String(x.k).localeCompare(String(y.k));
      return c * st.dir || x.o - y.o;
    });
    const tail = [...b.rows].filter((r) => r.querySelector('.co-tbl-empty'));
    keyed.concat(tail.map((r) => ({ r }))).forEach(({ r }) => b.appendChild(r));
  });
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sort-col]'); if (!btn) return;
    const t = btn.closest('table'), id = t && t.dataset.tqFor; if (!id) return;
    const c = +btn.dataset.sortCol, st = SORT[id];
    SORT[id] = { c, dir: st && st.c === c ? -st.dir : 1 };
    applySort(t.parentElement); btn.focus({ preventScroll: true });
  });
  const badge = (st, why) => `<span class="co-badge ${ST[st][1]}"${why ? ` title="${esc(why)}"` : ''}>${ST[st][0]}</span>`;
  const byWorst = (a, b) => ORDER.indexOf(a.st) - ORDER.indexOf(b.st);
  const tally = (l) => ORDER.reduce((o, k) => (o[k] = l.filter((x) => x.st === k).length, o), {});

  // ---- not here --------------------------------------------------------------------------------
  if (RO && !id && RO_IDS.length > 1) {
    const crumb = document.getElementById('pjp-crumb'); if (crumb) crumb.parentElement.textContent = 'Shared with you';
    const bk = document.querySelector('.eco-crumbs-back'); if (bk) bk.style.display = 'none';
    document.title = 'Shared with you · C-MORE';
    const L = RO_IDS.map((k) => PJ.all().find((y) => y.id === k)), BY = [...new Set(L.map((x) => shBy(x.id)))];
    head.innerHTML = `<span class="eyebrow">Shared with you</span><h1 class="co-h-xl" style="font-weight:300">Projects shared with you</h1><p class="co-muted eco-lead">${pl(L.length, 'project')}, from ${BY.length === 1 ? esc(BY[0]) : pl(BY.length, 'company', 'companies')}. Open one to see what was shared on it.</p>`;
    body.innerHTML = `${qTools('ro-list', 'Search by project, company or client')}<div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl" data-paged="ro-list" data-tq-for="ro-list"><thead><tr><th style="width:22%">Project</th><th style="width:14%">Shared by</th><th style="width:17%">Client</th><th style="width:13%">Region</th><th style="width:11%">Dates</th><th style="width:11%">Shared on</th><th style="width:12%">Available until</th></tr></thead><tbody>
      ${L.map((x) => { const l = shLatest(x.id), by = shBy(x.id); return `<tr class="is-link" tabindex="0" role="link" data-ro-open="${esc(x.id)}" aria-label="Open ${esc(x.name)}"><td><span class="n">${esc(x.name)}</span><span class="d">${esc(x.id)}</span></td><td>${esc(nb(by))}</td><td>${esc(nb(by === ME0 && x.own === 'owner' ? x.client : x.forClient || x.client))}</td><td>${esc(x.region)}</td><td>${esc(x.start || '—')}<span class="d">${x.deadline ? `to ${esc(x.deadline)}` : 'No end date set'}</span></td><td style="white-space:nowrap">${esc(fmt(new Date(l.sent)))}</td><td style="white-space:nowrap">${esc(fmt(new Date(shUntil(l))))}</td></tr>`; }).join('')}</tbody></table></div>`;
    // (the search's own styles come with the project's tabs, below: here as well)
    document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '.pjs-tools { display: flex; margin: 0 0 0.875rem; } .pjs-q { flex: 0 1 20rem; }' }));
    applyTQ(body); applySort(body);
    const go1 = (r) => { location.href = `shared.html?id=${encodeURIComponent(r.dataset.roOpen)}`; };
    body.addEventListener('click', (e) => { const r = e.target.closest('[data-ro-open]'); if (r) go1(r); });
    body.addEventListener('keydown', (e) => { const r = e.target.closest('[data-ro-open]'); if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go1(r); } });
    return;
  }
  if (!p || !sees) {
    head.innerHTML = `<span class="eyebrow">Projects</span><h1 class="co-h-xl" style="font-weight:300">This project isn&rsquo;t here.</h1>
      <p class="co-muted eco-lead">It may belong to another company, or your access doesn&rsquo;t include it. ${RO ? 'Ask whoever shared it to send the link again.' : '<a class="co-link" href="projects.html">Back to Projects</a>'}</p>`;
    return;
  }
  document.getElementById('pjp-crumb').textContent = p.name;
  document.title = `${p.name} · C-MORE`;
  // arrived from the bell, or opened it: its notification is read
  if (window.CMProjectNotes) window.CMProjectNotes.markRead(p.id);

  // the documents a worker, machine or material of yours has on file (js/doc-model.js), each with its status
  const docsOf0 = (kind, i) => (DM ? DM.DOCS.filter((d) => d.kind === kind && d.roster).flatMap((d) => d.roster.filter((r) => r.i === i && (p.all || r.status !== 'notuploaded')).map((r) => ({ code: d.code, name: d.name, status: r.status, exp: r.exp })))
    // a worker's identity document, once a file of it is in Documents (js/doc-upload.js)
    .concat(kind === 'workers' && DM && DM.idOf && DM.idOf(i) && DM.idOf(i).file ? [{ code: 'ID', name: 'Identity document', status: 'valid', exp: DM.idOf(i).valid || '—' }] : [])
    // the reference project (all): every one of them on file and valid, a dated one with 45+ days to run
    // and whatever else it asks of each one, on file too
    .concat(p.all && DM ? reqOf(kind === 'products' ? 'materials' : kind, true).filter((c) => !DM.DOCS.some((d) => d.kind === kind && d.code === c && d.roster && d.roster.some((r) => r.i === i)) && !(c === 'ID' && kind === 'workers' && DM.idOf && DM.idOf(i) && DM.idOf(i).file)).map((c) => ({ code: c, name: docName(c), status: 'valid', exp: '' })) : [])
    .map((d) => (p.all ? Object.assign(d, { status: 'valid', exp: /^\d/.test(plain(d.exp || '')) && Date.parse(plain(d.exp)) > Date.now() + 45 * 864e5 ? d.exp : /^\d/.test(plain(d.exp || '')) || !d.exp ? fmt(new Date(Date.now() + (60 + (hash(`${p.id}:${kind}:${i}:${d.code}`) % 600)) * 864e5)) : d.exp }) : d)) : []);
  // on the link's page: only the valid files CCER shared
  const docsOf = (kind, i) => (RO ? docsOf0(kind, i).filter((d) => d.status === 'valid' && shOn(`${kind}:${i}:${d.code}`)) : docsOf0(kind, i));
  const stOf = (docs) => { const w = DM ? DM.worstOf(docs.map((d) => d.status)) : 'valid'; const r = DM ? DM.RANK[w] : 0; return r >= 2 ? 'miss' : r === 1 ? 'soon' : 'ok'; };
  const whyOf = (docs) => { const st = stOf(docs); if (st === 'ok') return docs.length ? `${pl(docs.length, 'document')}, all valid` : 'Nothing asked for yet'; const d = docs.find((x) => stOf([x]) === st); return d ? `${plain(d.name)}: ${DM.STATUS[d.status][0].toLowerCase()}` : ''; };
  const nameOf = (kind, i) => (DM ? (kind === 'workers' ? DM.WORKERS[i] : kind === 'equipment' ? DM.EQUIPMENT[i] : DM.PRODUCTS[i]) || ['', ''] : ['', '']);

  // ==== your project: its team, by status =========================================================
  const FIRST = ['João', 'Pedro', 'Ricardo', 'André', 'Tiago', 'Nuno', 'Rui', 'Paulo', 'Bruno', 'Hugo', 'Sérgio', 'Luís', 'Filipe', 'Marco', 'Fábio', 'Daniel', 'Vasco', 'Jorge', 'Manuel', 'António', 'Ana', 'Sofia', 'Marta', 'Inês'];
  const LAST = ['Silva', 'Santos', 'Ferreira', 'Pereira', 'Oliveira', 'Costa', 'Rodrigues', 'Martins', 'Sousa', 'Fernandes', 'Gonçalves', 'Gomes', 'Lopes', 'Marques', 'Alves', 'Almeida', 'Ribeiro', 'Pinto', 'Carvalho', 'Teixeira', 'Moreira', 'Correia', 'Mendes', 'Nunes'];
  const ROLES = ['Electrician', 'Plumber', 'Laborer', 'Carpenter', 'Mason', 'Scaffolder', 'Welder', 'Painter', 'HVAC technician', 'Steel fixer', 'Machine operator', 'Foreman'];
  const WORK = ['Electrical installations', 'Plumbing and drainage', 'HVAC', 'Scaffolding', 'Structural steel', 'Waterproofing', 'Painting and finishes', 'Earthworks', 'Concrete and formwork', 'Fire protection'];
  const MACH = ['Telehandler · Manitou MT 1840', 'Mobile elevating work platform · JLG 450AJ', 'Concrete pump · Putzmeister M38', 'Mini excavator · Kubota KX057', 'Scaffolding system · Layher Allround',
    'Generator · Atlas Copco QAS 45', 'Roller compactor · Bomag BW 120', 'Construction hoist · Alimak Scando 650', 'Core drill · Hilti DD 250', 'Forklift · Toyota 8FD25'];
  const MATS = ['Ready-mix concrete C30/37', 'Reinforcing steel A500 NR SD', 'Plasterboard 12.5 mm', 'Mineral wool insulation 50 mm', 'Waterproofing membrane SBS 4 kg', 'Ceramic floor tiles 60×60',
    'Interior emulsion paint', 'PVC drainage pipe Ø110', 'Power cable XV 3G2.5', 'Structural steel HEB 200', 'Fire-rated sealant', 'Aluminium window frames'];
  const WHY = {
    wk: { miss: ['Medical fitness certificate missing', 'Work accident insurance expired', 'Safety training certificate missing', 'Social Security registration missing'], soon: ['Medical fitness expires', 'Safety training expires'] },
    eq: { miss: ['Periodic inspection report missing', 'EU declaration of conformity missing', 'Insurance expired'], soon: ['Next inspection due', 'Insurance expires'] },
    mat: { miss: ['Declaration of performance missing', 'Safety data sheet missing', 'Technical sheet missing'], soon: ['CE certificate expires'] },
    sup: { miss: ['Work accident insurance expired', 'Tax clearance certificate missing', 'Social Security clearance expired', 'Civil liability insurance missing'], soon: ['Civil liability insurance expires', 'Tax clearance expires'] },
  };
  // Miguel's own crew and machines on the three sites they work on (js/doc-model.js SITES)
  const SITE = { 'FC-2026-100': 0, 'FC-2026-031': 0, 'FC-2026-018': 1, 'FC-2025-047': 2 };

  const ownerModel = () => {
    const R = (k) => hash(`${p.id}:${k}`);
    const soonDay = (k) => fmt(new Date(Date.now() + (5 + (R(k) % 25)) * 864e5));
    const why = (area, st, k) => (st === 'miss' ? WHY[area].miss[R(k) % WHY[area].miss.length] : st === 'soon' ? `${WHY[area].soon[R(k) % WHY[area].soon.length]} ${soonDay(k)}` : '');
    // your own workers: the project's team, as on a client's project (Add workers, Consents, Mark as off
    // site); until it's changed, the ones of yours on this site
    const site = SITE[p.id];
    const siteOwn = !p.isNew && site != null && DM ? DM.PERSON.map((x, i) => ({ x, i })).filter(({ x }) => !x.left && x.sites.includes(site)).slice(0, p.workers).map(({ i }) => i) : [];
    if (!team) { try { team = JSON.parse(sessionStorage.getItem('cm-pj-team-' + p.id) || 'null'); } catch (e) {} }
    const siteEq = !p.isNew && site != null && DM ? DM.MACHINE.map((m, i) => ({ m, i })).filter(({ m }) => !m.left && (m.sites || []).includes(site)).map(({ i }) => i) : [];
    if (!team) team = { subs: [], workers: siteOwn.map((i) => ({ i, share: null })), equipment: siteEq.map((i) => ({ i, share: null })), products: p.all && DM ? DM.PRODUCTS.slice(0, 2).map((x, i) => ({ i, share: null })) : [] };
    ['subs', 'workers', 'equipment', 'products'].forEach((k) => { if (!team[k]) team[k] = []; });
    const ownEq = () => team.equipment.filter((t) => DM && DM.EQUIPMENT[t.i]).map((t) => { const d = docsOf('equipment', t.i); return { name: plain(DM.EQUIPMENT[t.i][0]), ref: plain(DM.EQUIPMENT[t.i][1]), sup: `${ME} (you)`, st: stOf(d), why: whyOf(d), own: true, i: t.i, off: t.off }; });
    const ownMat = () => team.products.filter((t) => DM && DM.PRODUCTS[t.i]).map((t) => { const d = docsOf('products', t.i); return { name: plain(DM.PRODUCTS[t.i][0]), ref: plain(DM.PRODUCTS[t.i][1]), sup: `${ME} (you)`, st: stOf(d), why: whyOf(d), own: true, i: t.i, off: t.off }; });
    // the suppliers you add here: notified, nothing from them yet
    const addedSups = (have) => team.subs.filter((x) => !have.some((y) => y.id === x.id)).map((x) => ({ id: x.id, name: x.name, work: PJ.workText(x) || '—', entry: x.entry || p.start || '', exit: x.exit || p.deadline || '', by: null, st: 'miss', why: 'No documents on it yet', fresh: true, on: x.on }));
    // invited, not on it until they accept: awaiting their reply, or declined (Resend invite). On some of
    // the demo projects (never the reference one) one or two were invited before; every supplier you invite
    // here waits for its reply (in the prototype nobody answers). What was resent: cm-pj-sinv-<id>
    const invSt = sinv();
    const split = (l) => {
      const seeded = (SINV_SEED[p.id] || []).length && !p.isNew ? SINV_SEED[p.id] : [];
      const pool2 = S ? S.list().filter((x) => x.status !== 'invited' && !l.some((y) => !y.fresh && y.id === x.id)) : [];
      const seedL = seeded.map((st, k) => { const x = pool2[(p.h + k * 7) % Math.max(1, pool2.length)]; return x && { id: x.id, name: x.name, work: (x.services && x.services[0]) || '—', entry: p.start || '', exit: p.deadline || '', by: null, inv: st, on: fmt(new Date(Date.now() - (3 + k * 4 + (p.h % 5)) * 864e5)) }; }).filter((x, k, a) => x && a.findIndex((y) => y && y.id === x.id) === k);
      const added = l.filter((x) => x.fresh && !seedL.some((y) => y.id === x.id)).map((x) => Object.assign({}, x, { inv: 'pending' }));
      const invs = seedL.concat(added).map((x) => (invSt[x.id] ? Object.assign(x, { inv: invSt[x.id].st, on: invSt[x.id].on }) : x));
      M_INVS = invs.filter((x) => x.inv !== 'accepted');
      return l.filter((x) => !x.fresh || (invSt[x.id] || {}).st === 'accepted');
    };
    const ownWorkers = () => team.workers.filter((t) => DM && DM.PERSON[t.i]).map((t) => { const x = DM.PERSON[t.i], d = docsOf('workers', t.i); return { name: plain(x.name), role: plain(x.role), sup: `${ME} (you)`, st: stOf(d), why: whyOf(d), own: true, i: t.i, off: t.off }; });
    // a project started here: the suppliers you added, each notified, no documents from them yet
    if (p.isNew) {
      const sups = (p.sups || []).map((x) => ({ id: x.id, name: x.name, work: PJ.workText(x) || '—', entry: x.entry, exit: x.exit, by: null, st: 'miss', why: 'No documents on it yet', fresh: true }));
      return { sups: split(sups.concat(addedSups(sups))), workers: ownWorkers(), equipment: ownEq(), materials: ownMat() };
    }
    const end = Date.parse(p.deadline), start = Number.isNaN(end) ? addM(new Date(), -7) : addM(new Date(end), -14);
    const pool = S ? S.list().filter((s) => s.status !== 'invited') : [];
    const n = Math.min(p.suppliers, pool.length), t2 = Math.floor(n / 3), t1 = n - t2;
    const chosen = Array.from({ length: n }, (_, k) => pool[(p.h + k * 5) % pool.length]).filter((s, k, a) => a.indexOf(s) === k);
    const sups = chosen.map((s, k) => {
      const e = addM(start, R(`e${k}`) % 5), x = Number.isNaN(end) ? addM(e, 6 + (R(`x${k}`) % 8)) : new Date(Math.min(end, addM(e, 4 + (R(`x${k}`) % 9))));
      return { id: s.id, name: s.name, work: (s.services && s.services[0]) || WORK[R(`w${k}`) % WORK.length], entry: fmt(e), exit: fmt(x), by: k < t1 ? null : chosen[(k - t1) % Math.max(1, t1)].name, st: 'ok', why: 'Everything asked for is valid' };
    });
    // as many with documents missing or expired as the project has alerts, then the ones expiring
    const order = sups.map((s, k) => k).sort((a, b) => R(`o${a}`) - R(`o${b}`));
    order.slice(0, p.docs.miss).forEach((k) => { sups[k].st = 'miss'; sups[k].why = why('sup', 'miss', `s${k}`); });
    order.slice(p.docs.miss, p.docs.miss + p.docs.look).forEach((k) => { sups[k].st = 'soon'; sups[k].why = why('sup', 'soon', `s${k}`); });
    const active = sups;

    // workers: your own on this site, with their real documents, then the suppliers'
    const workers = ownWorkers();
    // the suppliers' workers: as many as the project has beyond yours on site (adding yours doesn't change theirs)
    const firstOf = {}, nTheirs = Math.max(0, p.workers - siteOwn.length);
    for (let k = 0; k < nTheirs && active.length; k++) {
      const s = active[k % active.length], first = !firstOf[s.name]; firstOf[s.name] = true;
      const st = first && (s.st === 'miss' || s.st === 'soon') ? s.st : 'ok';
      workers.push({ name: `${FIRST[R(`f${k}`) % FIRST.length]} ${LAST[R(`l${k}`) % LAST.length]}`, role: ROLES[R(`r${k}`) % ROLES.length], sup: s.name, st, why: st === 'ok' ? 'Every document valid' : why('wk', st, `w${k}`) });
    }
    // machines: yours on this site, then theirs
    const equipment = ownEq();
    // theirs: as many as before you could add yours
    const nEqTheirs = Math.max(siteEq.length + 2, Math.round(p.workers / 5)) - siteEq.length;
    for (let k = 0; k < nEqTheirs && active.length; k++) {
      const s = active[(k * 2 + 1) % active.length], st = k === 0 && s.st === 'miss' ? 'miss' : k === 1 && s.st === 'soon' ? 'soon' : 'ok';
      equipment.push({ name: MACH[R(`m${k}`) % MACH.length], ref: `Serial ${String(100000 + (R(`n${k}`) % 899999))}`, sup: s.name, st, why: st === 'ok' ? 'Every document valid' : why('eq', st, `q${k}`) });
    }
    // materials: yours, then what the suppliers bring
    const materials = ownMat();
    for (let k = 0; k < 4 + (p.h % 6) && active.length; k++) {
      const s = active[(k * 3) % active.length], st = k === 2 && active.some((a) => a.st === 'miss') ? 'miss' : 'ok';
      materials.push({ name: MATS[(p.h + k * 5) % MATS.length], ref: `Batch ${String(R(`b${k}`) % 90000 + 10000)}`, sup: st === 'miss' ? active.find((a) => a.st === 'miss').name : s.name, st, why: st === 'ok' ? 'Declaration of performance and data sheets on file' : why('mat', st, `t${k}`) });
    }
    return { sups: split(sups.concat(addedSups(sups))), workers, equipment, materials };
  };

  // ==== the page ==================================================================================
  const own = p.own === 'owner';
  const tabFromHash = () => (location.hash || '').slice(1);
  // editing: Edit project is open (the head's fields, and under them the documents required, in place of the tabs)
  let tab = '', M = null, editing = false;
  const f = { st: 'all', sup: '', mst: 'all' };

  const PJ_ME = (() => { try { return (JSON.parse(sessionStorage.getItem('cm-person') || 'null') || {}).name || ''; } catch (e) { return ''; } })();
  const initials = (n) => String(n || '?').split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const pplCards = (people) => people.map((y) => {
    const isMe = !!PJ_ME && y.name === PJ_ME;
    return `<li><span class="pjh-av" aria-hidden="true">${esc(initials(y.name))}</span><span class="t"><span class="d">${esc(y.role)}</span><span class="n">${esc(y.name)}${isMe ? ' <span class="pjh-you">(you)</span>' : ''}${y.invited ? ' <span class="co-badge b-info pj-role">Invited</span>' : ''}</span></span></li>`;
  }).join('');
  // a client's project: your people on it (the project's details are your client's), with a role each
  const supPeople = () => {
    const l = (team && team.people) || [];
    return `<div class="pjh-people" data-sup-ppl aria-label="Your people on this project">${l.length ? `<ul>${pplCards(l)}</ul>` : `<p class="pjh-none">No one from ${esc(ME)} is assigned to it yet.</p>`}
      <button type="button" class="btn co-btn-light btn-sm wk-edit-b" data-pj-ppl><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m13.5 3.5 3 3L7 16H4v-3l9.5-9.5Z"/></svg>${l.length ? 'Edit people' : 'Assign people'}</button></div>`;
  };
  const editSupPeople = () => {
    const box = head.querySelector('[data-sup-ppl]'); if (!box) return;
    pplStart(((team && team.people) || []).filter((y) => y.name));
    box.outerHTML = `<form class="wk-form pjh-form pjh-form-ppl" novalidate>${pplEditor()}
      <div class="wk-foot"><button type="button" class="link-btn" data-pje-cancel>Cancel</button><button type="submit" class="btn btn-primary btn-sm">Save people</button></div></form>`;
    const form = head.querySelector('.pjh-form-ppl'), w = form.querySelector('[data-pp-who]'); if (w) w.focus();
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      head.querySelectorAll('.wk-in').forEach((x) => x.classList.remove('is-bad'));
      const errs = [], people = pplCheck(errs);
      if (errs.length) { errs[0].focus(); return; }
      team.people = people; save(); paintHead();
      toast(`Saved. ${pl(people.length, 'person', 'people')} from ${ME} on ${p.name}.`);
      const b = head.querySelector('[data-pj-ppl]'); if (b) b.focus({ preventScroll: true });
    });
  };
  const paintHead = () => {
    const fact = (t, v, sm) => `<div><dt>${t}</dt><dd>${v}${sm ? `<small>${sm}</small>` : ''}</dd></div>`;
    const dates = () => fact('Dates', p.start ? esc(p.start) : '&mdash;', p.deadline ? `to ${esc(p.deadline)}` : 'No end date set');
    // on hold: only you put it there, and take it off (a finalized project stays as it ended)
    const stNote = () => { const st = PJ.statusOf(p); return st === 'finalized' ? 'Its end date has passed' : `<button type="button" class="link-btn pjh-hold" data-hold="${st === 'hold' ? 'off' : 'on'}">${st === 'hold' ? 'Resume the project' : 'Put on hold'}</button>`; };
    head.classList.add('pjh');
    if (own) {
      const people = OTHER ? [] : PJ.peopleOf(p).filter((y) => y.name); // (another company's people aren't CCER's to show)
      head.innerHTML = `<span class="eyebrow">${RO ? `Shared with you by ${esc(ME)}` : 'Your project'}</span>
        <div class="pjh-id pjh-id-ed"><span class="pjh-name"><h1 class="co-name">${esc(p.name)}</h1><span class="co-badge pjh-role is-owner">Owner</span></span><span class="pjh-acts"><button type="button" class="btn co-btn-light btn-sm wk-edit-b" data-pj-edit><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m13.5 3.5 3 3L7 16H4v-3l9.5-9.5Z"/></svg>Edit project</button><button type="button" class="pj-share" data-pj-share><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 12.5V3m0 0L6.5 6.5M10 3l3.5 3.5M4 11v4.5A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5V11"/></svg>Share project</button></span></div>
        <dl class="pjh-facts">
          ${fact('Project ID', esc(p.id))}
          ${fact('Client', esc(nb(p.client)), esc(p.sector || ''))}
          ${fact('Region', esc(p.region), esc(p.isNew ? p.address : p.city))}
          ${dates()}
          ${fact('Status', PJ.statusHtml(p), stNote())}
          ${fact('Owner', ME, p.isNew ? `Started by ${esc(p.owner || 'you')}${p.on ? ` on ${esc(p.on)}` : ''}` : RO ? 'Runs the site' : 'You run the site')}
        </dl>
        ${people.length ? `<div class="pjh-people" aria-label="People on this project"><ul>${pplCards(people)}</ul></div>` : ''}`;
    } else {
      head.innerHTML = `<span class="eyebrow">${RO ? `Shared with you by ${esc(ME)}` : `You supply ${esc(nb(p.client))}`}</span>
        <div class="pjh-id pjh-id-ed"><span class="pjh-name"><h1 class="co-name">${esc(p.name)}</h1><span class="co-badge pjh-role is-supplier">Supplier</span></span><span class="pjh-acts"><button type="button" class="pj-share" data-pj-share><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 12.5V3m0 0L6.5 6.5M10 3l3.5 3.5M4 11v4.5A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5V11"/></svg>Share project</button></span></div>
        <dl class="pjh-facts">
          ${fact('Project ID', esc(p.id))}
          ${fact('Client', esc(nb(p.forClient)))}
          ${fact('Region', esc(p.region))}
          ${dates()}
          ${fact('Status', PJ.statusHtml(p), PJ.statusOf(p) === 'hold' ? `${esc(nb(p.client))} put it on hold` : '')}
          ${fact('Invited by', esc(nb(p.client)), 'Your client on it')}
        </dl>
        ${supPeople()}`;
    }
  };

  // ---- editing the project (yours): the header turns into its form, as a worker's profile does on
  // Documents; Save keeps it for the tab (CMProjects.saveEdit) and shows the project again ----
  const toIso = (t) => { const v = dayOf(t); if (Number.isNaN(v)) return ''; const d = new Date(v); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const fromIso = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? fmt(new Date(+m[1], +m[2] - 1, +m[3])) : ''; };
  const PROLES = ['Project manager', 'Site manager', 'Factory manager', 'Health and safety officer', 'Quality manager', 'Environmental manager'];
  const A = window.CMAccess, teamOfCo = () => (A ? A.teamOf(A.orgId()) : { members: [], invites: [] });
  // who can be on it: your company's team (Team), and whoever's invited to it; someone already on it stays a choice
  const whoList = (ppl) => {
    const t = teamOfCo(), l = t.members.map((m) => ({ v: m.email, name: m.name, email: m.email, label: m.you ? `${m.name} (you)` : m.name }))
      .concat((t.invites || []).map((v) => ({ v: v.email, name: v.name || v.email, email: v.email, invited: true, label: `${v.name || v.email} (invited)` })));
    ppl.forEach((y) => { if (!l.some((o) => o.v === whoOf(y, l))) l.push({ v: 'name:' + y.name, name: y.name, email: y.email || '', invited: y.invited, label: y.invited ? `${y.name} (invited)` : y.name }); });
    return l;
  };
  const whoOf = (y, l) => { const byMail = y.email && l.find((o) => o.email === y.email); if (byMail) return byMail.v; const byName = l.find((o) => o.name === y.name || (o.label.endsWith('(you)') && y.name === PJ_ME)); return byName ? byName.v : 'name:' + y.name; };
  let eppl = [], eList = [];
  const pplRows = () => {
    const l = eList;
    return eppl.map((y, k) => `<li><select class="wk-in" data-pp-role="${k}" aria-label="Role ${k + 1}">${(y.role && !PROLES.includes(y.role) ? [y.role] : []).concat(PROLES).map((r) => `<option${r === y.role ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>
      <select class="wk-in" data-pp-who="${k}" aria-label="Who is ${esc(y.role || 'it')}">${y.v ? '' : '<option value="" selected>Choose someone</option>'}${l.map((o) => `<option value="${esc(o.v)}"${o.v === y.v ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select>
      ${eppl.length > 1 ? `<button type="button" class="link-btn" data-pp-rm="${k}">Remove</button>` : '<span></span>'}</li>`).join('');
  };
  const pplSync = () => { head.querySelectorAll('[data-pp-role]').forEach((x) => { eppl[+x.dataset.ppRole].role = x.value; }); head.querySelectorAll('[data-pp-who]').forEach((x) => { eppl[+x.dataset.ppWho].v = x.value; }); };
  // the rows' checks (someone for each role, nobody twice in one) and the people they make
  const pplCheck = (errs) => {
    pplSync();
    const pe = head.querySelector('#pje-people-e'), noOne = eppl.findIndex((y) => !y.v), twice = eppl.findIndex((y, k) => eppl.findIndex((z) => z.role === y.role && z.v === y.v) !== k);
    if (noOne >= 0) { pe.textContent = `Choose who is ${eppl[noOne].role.toLowerCase()}.`; const x = head.querySelector(`[data-pp-who="${noOne}"]`); x.classList.add('is-bad'); errs.push(x); }
    else if (twice >= 0) { pe.textContent = 'Someone is in the same role twice. Remove one.'; const x = head.querySelector(`[data-pp-who="${twice}"]`); x.classList.add('is-bad'); errs.push(x); }
    return eppl.map((y) => { const o = eList.find((x) => x.v === y.v) || {}; return Object.assign({ role: y.role, name: o.name || '', email: o.email || '' }, o.invited ? { invited: true } : {}); });
  };
  const youV = () => { const m = teamOfCo().members.find((x) => x.you); return m ? m.email : ''; };
  const pplEditor = () => `<div class="wk-f full pje-people"><span class="pje-l" id="pje-people-l">People on this project</span><ul data-pje-people aria-labelledby="pje-people-l">${pplRows()}</ul>
    <button type="button" class="link-btn pje-add" data-pje-add>Add a person</button><span class="wk-err" id="pje-people-e"></span></div>`;
  const pplStart = (ppl) => { eList = whoList(ppl); eppl = ppl.map((y) => ({ role: y.role, v: whoOf(y, eList) })); if (!eppl.length) eppl = [{ role: 'Project manager', v: youV() }]; };
  const pplPaint = () => { const ul = head.querySelector('[data-pje-people]'); if (ul) ul.innerHTML = pplRows(); const pe = head.querySelector('#pje-people-e'); if (pe) pe.textContent = ''; };
  const stopEdit = () => { const was = editing; editing = false; paintHead(); if (was) paint(); };
  const editHead = () => {
    pplStart(PJ.peopleOf(p).filter((y) => y.name));
    const F = [['name', 'Project name', 'full', p.name], ['client', 'Client', '', p.client], p.isNew ? null : ['sector', 'Sector', '', p.sector || ''],
      p.isNew ? ['address', 'Address', p.isNew ? '' : 'full', p.address || ''] : ['city', 'City', '', p.city || ''], ['district', 'District', '', p.district || ''],
      ['start', 'Start date', '', toIso(p.start), 'date'], ['deadline', 'End date', '', toIso(p.deadline), 'date']].filter(Boolean);
    const field = ([k, l, cls, v, type]) => `<div class="wk-f${cls ? ' ' + cls : ''}"><label for="pje-${k}">${l}</label><input class="wk-in" id="pje-${k}" data-pje="${k}" type="${type || 'text'}" value="${esc(v)}" autocomplete="off">${k === 'deadline' ? '<span class="wk-hint">Leave it empty if there&rsquo;s no end date yet.</span>' : ''}<span class="wk-err" id="pje-${k}-e"></span></div>`;
    head.innerHTML = `<div class="pjh-edit"><span class="eyebrow">Your project &middot; ${esc(p.id)}</span>
      <form class="wk-form pjh-form" novalidate>${F.map(field).join('')}
        ${pplEditor()}
        <div class="wk-foot"><button type="button" class="link-btn" data-pje-cancel>Cancel</button><button type="submit" class="btn btn-primary btn-sm">Save changes</button></div></form></div>`;
    editing = own; paint();
    head.querySelector('#pje-name').focus();
    head.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const nv = {}; head.querySelectorAll('[data-pje]').forEach((x) => { nv[x.dataset.pje] = x.value.trim(); });
      head.querySelectorAll('.wk-in').forEach((x) => x.classList.remove('is-bad')); head.querySelectorAll('.wk-err').forEach((x) => { x.textContent = ''; });
      const bad = (k, t) => { const x = head.querySelector(`#pje-${k}`); x.classList.add('is-bad'); head.querySelector(`#pje-${k}-e`).textContent = t; return x; };
      const errs = [];
      if (!nv.name) errs.push(bad('name', 'Give the project a name.'));
      if (!nv.client) errs.push(bad('client', 'Say who the client is.'));
      if (!nv.start) errs.push(bad('start', 'Choose the day the works start.'));
      if (nv.start && nv.deadline && nv.deadline < nv.start) errs.push(bad('deadline', 'It ends before it starts. Choose a later day.'));
      // the people: someone for each role, and nobody twice in the same role
      const people = pplCheck(errs);
      if (errs.length) { errs[0].focus(); return; }
      const patch = { name: nv.name, client: nv.client, start: fromIso(nv.start), deadline: fromIso(nv.deadline) };
      ['sector', 'city', 'district', 'address'].forEach((k) => { if (k in nv) patch[k] = nv[k]; });
      const changed = Object.keys(patch).filter((k) => String(patch[k] || '') !== String(p[k] || ''));
      if (JSON.stringify(people.map((y) => [y.role, y.name])) !== JSON.stringify(PJ.peopleOf(p).map((y) => [y.role, y.name]))) { patch.people = people; changed.push('people'); }
      // and the documents required, when they changed
      const codes = editing && reqPick ? reqPick.get() : null, reqNew = codes && [...codes].sort().join() !== [...REQ].sort().join();
      if (!changed.length && !reqNew) { stopEdit(); return; }
      if (reqNew) RQ.save(p.id, codes);
      if (changed.length) PJ.saveEdit(p.id, patch);
      try { sessionStorage.setItem('cm-pj-toast', changed.length ? `${nv.name} is saved.` : 'Documents required saved. The project’s statuses follow them now.'); } catch (err) {}
      location.reload();
    });
  };
  head.addEventListener('click', (e) => {
    if (e.target.closest('[data-pj-edit]')) { editHead(); return; }
    if (e.target.closest('[data-pj-share]')) { openShareProject(); return; }
    if (e.target.closest('[data-pj-ppl]')) { editSupPeople(); return; }
    if (e.target.closest('[data-pje-add]')) { pplSync(); const used = new Set(eppl.map((y) => y.role)); eppl.push({ role: PROLES.find((r) => !used.has(r)) || PROLES[0], v: '' }); pplPaint(); const w = head.querySelector(`[data-pp-who="${eppl.length - 1}"]`); if (w) w.focus(); return; }
    const rmP = e.target.closest('[data-pp-rm]'); if (rmP) { pplSync(); eppl.splice(+rmP.dataset.ppRm, 1); pplPaint(); const a = head.querySelector('[data-pje-add]'); if (a) a.focus(); return; }
    if (e.target.closest('[data-pje-cancel]')) { stopEdit(); const b = head.querySelector('[data-pj-edit], [data-pj-ppl]'); if (b) b.focus({ preventScroll: true }); return; }
    const b = e.target.closest('[data-hold]'); if (!b) return;
    const on = b.dataset.hold === 'on'; PJ.setHold(p.id, on); paintHead();
    const again = head.querySelector('[data-hold]'); if (again) again.focus({ preventScroll: true });
    toast(on ? `${p.name} is on hold.` : `${p.name} is back on.`);
  });
  // ---- the tabs ----
  let SPP = null;
  const TABS = () => (RO ? TABS0().filter((t) => t[0] !== 'exports').map((t) => (t[0] === 'company' && !SPP ? [t[0], t[1], compDocs().length] : t)) : TABS0());
  const TABS0 = () => SPP ? SPP.tabs() : own
    ? [['overview', 'Overview'], ['company', 'Company documents', reqOf('company', false).length], ['suppliers', 'Suppliers', M.sups.length + M_INVS.length], ['workers', 'Workers', M.workers.length], ['equipment', 'Equipment', M.equipment.length], ['materials', 'Materials', M.materials.length], ['exports', 'Exports']]
    : [['about', 'Overview'], ['company', 'Company documents', reqOf('company', false).length], ['suppliers', 'Your suppliers', team.subs.length], ['workers', 'Workers', team.workers.length], ['equipment', 'Equipment', team.equipment.length], ['materials', 'Materials', team.products.length]];
  const segOf = () => `<div class="pjp-seg" role="tablist" aria-label="${own ? 'Project' : 'Your part of the project'}">${TABS().map(([k, l, n]) => `<button type="button" role="tab" id="pjp-t-${k}" aria-controls="pjp-panel" aria-selected="${k === tab}" tabindex="${k === tab ? 0 : -1}" data-tab="${k}">${l}${n != null ? ` <span>${n}</span>` : ''}</button>`).join('')}</div>`;

  // a status filter over a list, with each status's count (only the ones there are)
  // (key: which filter it sets, f.st by default; f.mst for your own workers' and machines' matrix)
  const filterOf = (l, label, key = 'st') => {
    const t = tally(l), opts = [['all', 'All', l.length]].concat(ORDER.filter((k) => t[k]).map((k) => [k, ST[k][0], t[k]]));
    return `<div class="pjp-seg is-sm" role="radiogroup" aria-label="${label}">${opts.map(([k, lb, n]) => `<button type="button" role="radio" aria-checked="${f[key] === k}" data-${key}="${k}">${lb} <span>${n}</span></button>`).join('')}</div>`;
  };
  const supSelect = (l) => {
    const names = [...new Set(l.map((x) => x.sup))].sort((a, b) => (a.includes('(you)') ? -1 : b.includes('(you)') ? 1 : a.localeCompare(b)));
    return `<select class="pjp-sel" data-sup aria-label="Supplier"><option value="">Every supplier</option>${names.map((n) => `<option value="${esc(n)}"${f.sup === n ? ' selected' : ''}>${esc(nb(n))}</option>`).join('')}</select>`;
  };
  const keep = (x) => (f.st === 'all' || x.st === f.st) && (!f.sup || x.sup === f.sup);

  // ---- the overview's cards: a card for each part of the project, how many need you, and how the rest stand ----
  const KIND = { suppliers: ['Suppliers', ICO.sup, 'supplier', 'Supplier'], workers: ['Workers', ICO.wk, 'worker', 'Worker'], equipment: ['Equipment', ICO.eq, 'machine', 'Machine'], materials: ['Materials', ICO.mat, 'material', 'Material'] };
  const kCard = ([k, l, label0, none]) => {
    const [label, ico, one] = KIND[k], t = tally(l), n = t.miss + t.soon;
    const chip = (cls, m, w) => (m ? `<span class="co-k-chip ${cls}"><b>${m}</b> ${w}</span>` : '');
    const chips = chip('co-k-exp', t.miss, RO ? 'missing or expired' : 'need attention') + chip('co-k-miss', t.soon, 'expiring soon') + chip('co-k-ok', t.ok, 'in order');
    const d = !l.length ? none : `${pl(l.length, one)} on the project.`;
    // the link page: no "needs your attention" (it's CCER's to act on): how many are shared, and how they stand
    if (RO) return `<button type="button" class="co-k" data-tab="${k}" role="listitem"><span class="co-k-h">${SVG(ico)}<span>${label0 || label}</span></span>
      <span class="co-k-big"><span class="co-k-n">${l.length}</span><span class="co-k-nl">shared with you</span></span>${chips ? `<span class="co-k-chips">${chips}</span>` : ''}</button>`;
    return `<button type="button" class="co-k${n ? '' : ' is-zero'}" data-tab="${k}" role="listitem"><span class="co-k-h">${SVG(ico)}<span>${label0 || label}</span></span>
      <span class="co-k-big"><span class="co-k-n">${n}</span><span class="co-k-nl">${n === 1 ? 'needs' : 'need'} your attention</span></span>
      <span class="co-k-d">${d}</span>${chips ? `<span class="co-k-chips">${chips}</span>` : ''}</button>`;
  };
  const kBand = (need) => RO ? '' : `<div class="pjo-band"><span class="eyebrow">On this project</span>
      <h2 class="co-h-xl" style="font-weight:300">${need ? `${pl(need, 'thing')}<br><span style="font-weight:600">${need === 1 ? 'needs' : 'need'} your attention.</span>` : `Nothing<br><span style="font-weight:600">needs your attention.</span>`}</h2></div>`;

  // ---- the end of the overview: who it's shared with by link, an address a row (latest sent first): when it
  // was sent, until when its link opens, Active / Expired / Revoked, and a ⋮ (Resend, Edit email, Revoke).
  // A row opens Share for that address alone, to change what it can see ----
  const KEBAB = '<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="10" cy="4" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="10" cy="16" r="1.6"/></svg>';
  const shrTable = () => {
    if (RO) return '';
    const l = shRcps(p.id).slice().sort((a, b) => b.sent - a.sent);
    if (!l.length) return '';
    const st = (x) => (x.revoked ? '<span class="co-badge b-neu">Revoked</span>' : shLive(x) ? '<span class="co-badge b-ok">Active</span>' : '<span class="co-badge b-over">Expired</span>');
    return `<section class="pjo-sec" id="pjo-shared"><div class="co-sub-head co-sub-head-top"><h3 class="eyebrow">Shared by link</h3></div>
      <div class="co-sec-head co-sec-head-stack"><h2 class="co-h-l">Who it&rsquo;s shared with</h2><p class="co-muted">${pl(l.length, 'address', 'addresses')}. Each got an email with a link to the project, showing only what you share with it, open for ${SH_DAYS} days from when it&rsquo;s sent. Open one to change what it can see.</p></div>
      <div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl" data-paged="pjo-shared"><thead><tr><th style="width:40%">Email</th><th style="width:18%">Sent</th><th style="width:18%">Available until</th><th style="width:16%">Status</th><th style="width:8%" aria-label="More"></th></tr></thead><tbody>
      ${l.map((x) => `<tr class="is-link" tabindex="0" role="link" data-shr-row="${esc(x.email)}" aria-label="Change what ${esc(x.email)} can see"><td><span class="n">${esc(x.email)}</span></td><td class="pjp-dt">${esc(fmt(new Date(x.sent)))}</td><td class="pjp-dt">${x.revoked ? '—' : esc(fmt(new Date(shUntil(x))))}</td><td>${st(x)}</td><td class="c"><button type="button" class="cd-up cd-kebab is-icon" data-shr-km="${esc(x.email)}" aria-haspopup="menu" aria-expanded="false" title="More" aria-label="More for ${esc(x.email)}">${KEBAB}</button></td></tr>`).join('')}
      </tbody></table></div></section>`;
  };

  // ---- your project's panels ----
  const OWNER = {
    overview: () => {
      const parts = [['suppliers', M.sups, '', 'None on it yet.'], ['workers', M.workers, '', 'Your suppliers add them.'], ['equipment', M.equipment, '', 'Your suppliers add them.'], ['materials', M.materials, '', 'Your suppliers add them.']];
      const issues = parts.flatMap(([k, l]) => l.filter((x) => x.st !== 'ok').map((x) => Object.assign({ k }, x))).sort(byWorst);
      const need = issues.length;
      const sub = (i) => (i.k === 'suppliers' ? i.work : i.k === 'workers' ? i.role : i.ref);
      const its = PJ.itemsOf(p), x = p.docs;
      const stat = (cls, n, label) => `<div class="pjd-stat${cls}"><b>${n}</b><span>${label}</span></div>`;
      return `${kBand(need)}
        <div class="pjo-kpis" role="list">${parts.map(kCard).join('')}</div>
        ${RO ? '' /* the link page: what's holding it up could point at what wasn't shared */ : `<section class="pjo-sec"><div class="co-sub-head co-sub-head-top"><h3 class="eyebrow">Needs attention</h3></div>
          <div class="co-sec-head co-sec-head-stack"><h2 class="co-h-l">What&rsquo;s holding the project up</h2><p class="co-muted">${issues.length ? `${pl(issues.length, 'supplier, worker, machine or material', 'suppliers, workers, machines and materials')} not in order yet, the most urgent first.` : 'Every supplier, worker, machine and material on this project is in order.'}</p></div>
          ${issues.length ? `${qTools('ov-issues', 'Search by name or supplier')}<div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl" data-paged="pjo-attention" data-tq-for="ov-issues"><thead><tr><th style="width:30%">Name</th><th style="width:14%">Type</th><th style="width:22%">Supplier</th><th style="width:34%">Status</th></tr></thead><tbody>
            ${issues.map((i) => `<tr class="is-link" tabindex="0" role="link" ${i.k === 'suppliers' ? `data-sup-id="${esc(i.id)}" aria-label="Open ${esc(i.name)}"` : (() => { const k = M[i.k].findIndex((x) => x.name === i.name && x.sup === i.sup); return k >= 0 && (M[i.k][k].docs || []).length ? `data-pjit="${i.k}:${k}" aria-label="Open ${esc(i.name)}&rsquo;s documents"` : `data-open-tab="${i.k}" data-open-sup="${esc(i.sup)}" aria-label="${esc(i.name)}: see it in ${KIND[i.k][0]}"`; })()}><td><span class="n">${esc(nb(i.name))}</span><span class="d">${esc(sub(i) || '')}</span></td><td>${KIND[i.k][3]}</td><td><span class="n">${esc(nb(i.k === 'suppliers' ? (i.by || 'You') : i.sup))}</span>${i.k === 'suppliers' ? `<span class="d">${i.by ? 'Brought them in' : 'Your supplier'}</span>` : ''}</td><td>${badge(i.st, i.why)}</td></tr>`).join('')}
          </tbody></table></div>` : ''}</section>`}
        ${projMatrix(M.sups.slice().sort(byWorst))}${shrTable()}`;
    },
    // ALMA right under the tabs (she files what is dropped on her against its row below); your own company's
    // documents that it asks for; then your own for this project (the four every works has)
    company: () => RO ? compPanel() : `${almaDrop()}${compPanel()}
      <section class="pjs-sec"><div class="co-sec-head co-sec-head-stack"><h2 class="co-h-l">Your documents for this project</h2><p class="co-muted">What every works has, wherever it is: the contract, the handover of the site, the permit and the safety plan.</p></div>
        <div id="pjo-mine">${mineTable()}</div></section>`,
    suppliers: () => {
      const l = M.sups.filter(keep).sort(byWorst);
      // invited, not on it yet: not opened until they accept; declined, Resend invite
      const invRow = (s) => `<tr class="pjs-inv" data-inv-sup="${esc(s.id)}"><td><span class="n">${esc(nb(s.name))}</span><span class="d">${esc(s.work)}</span></td><td><span class="n">You</span><span class="d">Your supplier</span></td><td class="c"><span class="cd-dash">&mdash;</span></td><td class="c"><span class="cd-dash" title="Not on the project yet">&mdash;</span><span class="sr-only">Not on the project yet</span></td>
        <td class="c">${s.inv === 'declined' ? `<span class="pjs-inv-st"><span class="co-badge b-over" title="Declined on ${esc(s.on)}">Declined</span><button type="button" class="link-btn" data-inv-resend="${esc(s.id)}" aria-label="Resend the invite to ${esc(s.name)}">Resend invite</button></span>` : `<span class="co-badge b-neu" title="Invited on ${esc(s.on)}. They&rsquo;re on the project once they accept.">Awaiting reply</span>`}</td></tr>`;
      return `<div class="pjp-tools"><div class="pjp-tools-l">${qBox('tab-sups', 'Search by name or work')}${filterOf(M.sups.concat(M_INVS), 'Suppliers by status')}</div><button type="button" class="pj-add" data-add="suppliers">${PLUS}Add suppliers</button></div>
        <div class="co-card co-tbl-card pjs-mx-wrap"><table class="co-tbl pjp-tbl pjs-sups" data-tq-for="tab-sups"><thead><tr><th style="width:30%">Supplier</th><th style="width:22%">Brought in by</th><th class="c" style="width:12%">Workers</th><th class="c" style="width:14%">On site</th><th class="c" style="width:22%">Status</th></tr></thead><tbody>
        ${l.length ? l.map((s) => `<tr class="is-link" tabindex="0" role="link" data-sup-id="${esc(s.id)}" aria-label="Open ${esc(s.name)}"><td><span class="n">${esc(nb(s.name))}</span><span class="d">${esc(s.work)}</span></td><td>${s.by ? `<span class="n">${byLink(s.by)}</span><span class="d">Their supplier</span>` : (RO ? `<span class="n">${esc(nb(ME))}</span><span class="d">Direct supplier</span>` : '<span class="n">You</span><span class="d">Your supplier</span>')}</td><td class="c">${M.workers.filter((w) => w.sup === s.name).length}</td><td class="c">${siteDotOf(s)}</td><td class="c">${badge(s.st, s.why)}</td></tr>`).join('')
          : (f.st === 'all' && M_INVS.length ? '' : `<tr><td colspan="5" class="pjp-none co-tbl-empty">${M.sups.length ? 'No supplier with that status.' : '<b>No suppliers on this project yet.</b>'}</td></tr>`)}${f.st === 'all' ? M_INVS.map(invRow).join('') : ''}</tbody></table></div>
        ${SITE_LEGEND}`;
    },
    // yours, as on a client's project (Add workers, Consents, Sharing, Mark as off site); then your suppliers'
    // Overview: yours as Documents has them (the matrix), then your suppliers'; On site: yours on it (dates, consents, off site)
    workers: () => `${subSeg()}${sub() === 'site' ? `<div class="co-sub-head pjs-grp pjs-grp-first"><h3 class="eyebrow">Your workers</h3></div>${teamPanel(TEAM.workers)}
      <div class="co-sub-head pjs-grp"><h3 class="eyebrow">Your suppliers&rsquo; workers</h3></div>${siteList(M.workers.filter((w) => !w.own), 'Worker', (w) => `<span class="n">${esc(w.name)}</span><span class="d">${esc(w.role)}</span>`, 'workers')}` : `<div class="co-sub-head pjs-grp pjs-grp-first"><h3 class="eyebrow">Your workers</h3></div>${mxPanel(TEAM.workers)}
      <div class="co-sub-head pjs-grp"><h3 class="eyebrow">Your suppliers&rsquo; workers</h3></div>${listPanel(M.workers.filter((w) => !w.own), 'Workers', 'Worker', (w) => `<span class="n">${esc(w.name)}</span><span class="d">${esc(w.role)}</span>`, 'workers')}`}`,
    equipment: () => `${subSeg()}${sub() === 'site' ? `<div class="co-sub-head pjs-grp pjs-grp-first"><h3 class="eyebrow">Your equipment</h3></div>${teamPanel(TEAM.equipment)}
      <div class="co-sub-head pjs-grp"><h3 class="eyebrow">Your suppliers&rsquo; equipment</h3></div>${siteList(M.equipment.filter((m) => !m.own), 'Machine', (m) => `<span class="n">${esc(m.name)}</span><span class="d">${esc(m.ref)}</span>`, 'machines')}` : `<div class="co-sub-head pjs-grp pjs-grp-first"><h3 class="eyebrow">Your equipment</h3></div>${mxPanel(TEAM.equipment)}
      <div class="co-sub-head pjs-grp"><h3 class="eyebrow">Your suppliers&rsquo; equipment</h3></div>${listPanel(M.equipment.filter((m) => !m.own), 'Equipment', 'Machine', (m) => `<span class="n">${esc(m.name)}</span><span class="d">${esc(m.ref)}</span>`, 'machines')}`}`,
    materials: () => `${subSeg()}${sub() === 'site' ? `<div class="co-sub-head pjs-grp pjs-grp-first"><h3 class="eyebrow">Your materials</h3></div>${teamPanel(TEAM.materials)}
      <div class="co-sub-head pjs-grp"><h3 class="eyebrow">Your suppliers&rsquo; materials</h3></div>${siteList(M.materials.filter((m) => !m.own), 'Material', (m) => `<span class="n">${esc(m.name)}</span><span class="d">${esc(m.ref)}</span>`, 'materials')}` : `<div class="co-sub-head pjs-grp pjs-grp-first"><h3 class="eyebrow">Your materials</h3></div>${mxPanel(TEAM.materials)}
      <div class="co-sub-head pjs-grp"><h3 class="eyebrow">Your suppliers&rsquo; materials</h3></div>${listPanel(M.materials.filter((m) => !m.own), 'Materials', 'Material', (m) => `<span class="n">${esc(m.name)}</span><span class="d">${esc(m.ref)}</span>`, 'materials')}`}`,
    // what every supplier on it must have, in Edit project (not a tab): changed here, every status on the project follows.
    // Saved with the project's fields, by either Save changes
    required: () => `<div class="co-sec-head co-sec-head-stack"><h2 class="co-h-l">Documents required</h2></div>
      <p class="pjp-note">${EYE}<span>What every supplier on this project must have, for the company, for the workers, equipment, products and materials they bring, and for this project itself. Change it and the matrices and every status on the project follow.</span></p>
      <div id="pjp-req"></div>
      <div class="pjp-req-foot"><span class="co-muted" data-req-said>No changes yet.</span><span class="pjp-req-btns"><button type="button" class="link-btn" data-pje-cancel>Cancel</button><button type="button" class="btn btn-primary btn-sm" data-req-save>Save changes</button></span></div>`,
    exports: () => {
      const EXP = [['Suppliers on this project', 'Every supplier, who brought them in, their work, entry and end dates, and where their documents stand. Excel.'],
        ['Workers and their documents', 'Every worker on site, the supplier they come with, and each document’s status and expiry. Excel.'],
        ['Equipment and its certificates', 'Every machine, whose it is, its inspections, conformity and insurance. Excel.'],
        ['Materials and their declarations', 'Every material, who supplies it, its declaration of performance and safety data sheet. Excel.']];
      return `<p class="pjp-note">${SVG('<path d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"/>')}<span>The project&rsquo;s spreadsheets, ready for the client or an audit. They&rsquo;re on their way.</span></p>
        <div class="pjp-exp">${EXP.map(([t, d]) => `<section class="pjp-card"><h3>${t}<span class="co-badge b-neu">Coming soon</span></h3><p>${d}</p><button type="button" class="btn btn-quiet btn-sm" disabled>Export</button></section>`).join('')}</div>`;
    },
  };
  // your suppliers' workers or machines on site: whose, their days on it and whether they're there today
  // (a supplier and a search, as their Overview list; the status of their documents is in Overview)
  const siteList = (all, col, cell, noun) => {
    const kind = noun === 'workers' ? null : noun === 'machines' ? 'equipment' : 'materials', mat = kind === 'materials', l = all.filter((x) => !f.sup || x.sup === f.sup);
    return `<div class="pjp-tools"><div class="pjp-tools-l">${all.length ? supSelect(all) + qBox(`site-${noun}`, `Search by name or ${noun === 'workers' ? 'role' : noun === 'machines' ? 'serial number' : 'batch'}`) : ''}</div></div>
      <div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl" data-tq-for="site-${noun}"><thead><tr><th style="width:30%">${col}</th><th style="width:26%">Supplier</th><th style="width:14%">Entry date</th><th style="width:14%">End date</th><th class="c" style="width:16%">On site</th></tr></thead><tbody>
      ${l.length ? l.map((x) => { const d = wkSite(x, kind); return `<tr${itemTr(kind || 'workers', M[kind || 'workers'].indexOf(x), x)}><td>${cell(x)}</td><td><span class="n">${esc(nb(x.sup))}</span></td><td>${esc(d.entry || '—')}</td><td>${esc(d.exit || '—')}</td><td class="c">${siteDotOf(d, mat)}</td></tr>`; }).join('')
        : `<tr><td colspan="5" class="pjp-none co-tbl-empty">${all.length ? `No ${noun} match that.` : `<b>No ${noun} on this project yet.</b>Your suppliers add theirs.`}</td></tr>`}</tbody></table></div>${all.length ? legendOf(mat) : ''}`;
  };
  const listPanel = (all, label, col, cell, noun) => {
    const l = all.filter(keep).sort(byWorst), kind = noun === 'workers' ? null : noun === 'machines' ? 'equipment' : 'materials';
    return `<div class="pjp-tools pjp-tools-stack"><div class="pjp-tools-l">${all.length ? supSelect(all) + qBox(`tab-${noun}`, `Search by name or ${noun === 'workers' ? 'role' : noun === 'machines' ? 'serial number' : 'batch'}`) : ''}</div>${filterOf(all, `${label} by status`)}</div>
      <div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl" data-tq-for="tab-${noun}"><thead><tr><th style="width:30%">${col}</th><th style="width:26%">Supplier</th><th class="c" style="width:12%">On site</th><th style="width:32%">Status</th></tr></thead><tbody>
      ${l.length ? l.map((x) => `<tr${itemTr(kind || 'workers', M[kind || 'workers'].indexOf(x), x)}><td>${cell(x)}</td><td><span class="n">${esc(nb(x.sup))}</span></td><td class="c">${siteDotOf(wkSite(x, kind), kind === 'materials')}</td><td>${badge(x.st, x.why)}</td></tr>`).join('')
        : `<tr><td colspan="4" class="pjp-none co-tbl-empty">${all.length ? `No ${noun} match that.` : `<b>No ${noun} on this project yet.</b>Your suppliers add theirs and choose which of their documents you see.`}</td></tr>`}</tbody></table></div>${all.length ? legendOf(kind === 'materials') : ''}`;
  };

  // ==== a client's project: your part of it ======================================================
  let team = RO && LINK && LINK.team ? JSON.parse(JSON.stringify(LINK.team)) : own ? null : PJ.teamOf(p);
  // the link's page, a client's project: only what of yours was shared (and the suppliers shared)
  const roTeam = () => {
    [['workers', 'workers'], ['equipment', 'equipment'], ['products', 'products']].forEach(([k, kind]) => { team[k] = (team[k] || []).filter((x) => !x.off && docsOf(kind, x.i).length); });
    team.subs = (team.subs || []).filter((x) => shSup(x.id));
  };
  if (RO && team && !own) roTeam();
  const save = () => { PJ.saveTeam(p.id, team); if (own) { M = ownerModel(); applyReq(); } };
  const seenBy = own ? `<b>${esc(nb(p.client))}</b>, your client` : `<b>${esc(nb(p.client))}</b>, who invited you`;
  const TEAM = {
    workers: { key: 'workers', kind: 'workers', one: 'worker', many: 'workers', title: 'Workers', list: () => (DM ? DM.WORKERS.map((w, i) => ({ i, name: plain(w[0]), sub: plain(w[1]) })).filter(({ i }) => !DM.PERSON[i].left) : []) },
    equipment: { key: 'equipment', kind: 'equipment', one: 'machine', many: 'machines', title: 'Equipment', list: () => (DM ? DM.EQUIPMENT.map((m, i) => ({ i, name: plain(m[0]), sub: plain(m[1]) })).filter(({ i }) => !(DM.MACHINE[i] || {}).left) : []) },
    materials: { key: 'products', kind: 'products', one: 'material', many: 'materials', title: 'Materials', list: () => (DM ? DM.PRODUCTS.map((m, i) => ({ i, name: plain(m[0]), sub: plain(m[1]) })) : []) },
  };
  // each kind's name here (data-add, the rows) and its area in what the project asks (reqOf)
  Object.entries(TEAM).forEach(([k, T]) => { T.id = k; T.area = k; });
  const sharedOf = (kind, x) => { const all = docsOf(kind, x.i); const on = x.share ? all.filter((d) => x.share.includes(d.code)) : all; return { all, on }; };
  const SUPPLIER = {
    about: () => {
      // each worker, machine and material as what you share of it stands (none shared, or off site: not counted)
      const st = (T) => team[T.key].map((x) => { const { on } = sharedOf(T.kind, x); return { st: x.off || !on.length ? null : stOf(on) }; });
      const parts = [['suppliers', team.subs, 'Your suppliers', 'None on it yet.'], ['workers', st(TEAM.workers), '', RO ? 'None shared with you.' : 'Add the ones you bring.'], ['equipment', st(TEAM.equipment), '', RO ? 'None shared with you.' : 'Add the ones you bring.'], ['materials', st(TEAM.materials), '', RO ? 'None shared with you.' : 'Add what you supply or use.']];
      const need = parts.reduce((n, [, l]) => n + l.filter((x) => x.st === 'miss' || x.st === 'soon').length, 0);
      const empty = !team.subs.length && !team.workers.length && !team.equipment.length && !team.products.length;
      return `${p.isNotified && empty ? `<p class="pjp-note is-new">${BELL}<span><b>${p.invite ? 'You joined this project.' : `${esc(nb(p.client))} added you to this project.`}</b> Add the suppliers, workers, machines and materials you&rsquo;re bringing, and choose the documents they see for each.</span></p>` : ''}
        ${kBand(need)}
        <div class="pjo-kpis" role="list">${parts.map(kCard).join('')}</div>
        <div class="pjp-grid"><div class="pjp-col">
          <section class="pjp-card"><h3>What you see of this project</h3><p>The project&rsquo;s ID and name, the client, the region and who invited you, as above. ${esc(nb(p.client))} shares only this with its suppliers. The rest of the project, its other suppliers and their teams, stay theirs.</p></section>
        </div><div class="pjp-col">
          <section class="pjp-card"><h3>Who sees what you add</h3><p>${seenBy}, and the company that runs the project on C&#8209;MORE, if that&rsquo;s someone else. Nobody else on the project.</p><p>Each worker, machine and material shows only the documents you choose for it. Change them any time.</p></section>
        </div></div>${shrTable()}`;
    },
    // the link's page: the suppliers shared, as a plain list
    suppliers: () => RO ? `<div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl"><thead><tr><th style="width:40%">Supplier</th><th style="width:30%">Their work</th><th style="width:15%">Entry date</th><th style="width:15%">End date</th></tr></thead><tbody>
      ${team.subs.length ? team.subs.map((x) => `<tr><td><span class="n">${esc(nb(x.name))}</span><span class="d">${esc(x.city || '')}</span></td><td>${esc(PJ.workText(x) || '—')}</td><td class="pjp-dt">${esc(x.entry || p.start || '—')}</td><td class="pjp-dt">${esc(x.exit || p.deadline || '—')}</td></tr>`).join('')
        : `<tr><td colspan="4" class="pjp-none co-tbl-empty"><b>None shared with you.</b>${esc(ME)} shares none of its suppliers on this project with you.</td></tr>`}</tbody></table></div>`
      : `<p class="pjp-note">${EYE}<span>Each supplier you add is notified and sees the project&rsquo;s ID and name, the client, the region and that <b>${ME}</b> invited them. What they put on it is seen by you and ${seenBy}.</span></p>
      <div class="pjp-tools"><div class="pjp-tools-l"></div><button type="button" class="pj-add" data-add="suppliers">${PLUS}Add a supplier</button></div>
      <div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl"><thead><tr><th style="width:24%">Supplier</th><th style="width:30%">Their work</th><th style="width:12%">Entry date</th><th style="width:12%">End date</th><th style="width:12%">Status</th><th style="width:10%" aria-label="Remove"></th></tr></thead><tbody>
      ${team.subs.length ? team.subs.map((s, k) => `<tr><td><span class="n">${esc(nb(s.name))}</span><span class="d">${esc(s.city || '')}</span></td><td class="pjp-work"><select class="pjp-in" data-work="${k}" aria-label="${esc(s.name)}: type of work">${s.work ? '' : '<option value="" selected>Choose the type of work</option>'}${PJ.WORK_TYPES.map((t) => `<option${t === s.work ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><input class="pjp-in" data-detail="${k}" value="${esc(s.detail || '')}" placeholder="${s.work === 'Other' ? 'Say what they’ll do' : 'Add details (optional)'}" aria-label="${esc(s.name)}: details of the work" autocomplete="off"></td><td class="pjp-dt">${esc(s.entry || p.start || '—')}</td><td class="pjp-dt">${esc(s.exit || p.deadline || '—')}</td><td><span class="co-badge b-info">Notified</span><span class="d">On ${esc(s.on)}</span></td><td class="pjp-x"><button type="button" class="link-btn" data-rm="subs:${k}">Remove</button></td></tr>`).join('')
        : '<tr><td colspan="6" class="pjp-none co-tbl-empty"><b>None of your suppliers on it yet.</b>Add one and they&rsquo;re notified, with what you need them to do.</td></tr>'}</tbody></table></div>`,
    // Overview: yours on it as Documents has them (the matrix); On site: dates, consents, off site
    workers: () => `${subSeg()}${sub() === 'site' ? teamPanel(TEAM.workers) : mxPanel(TEAM.workers)}`,
    equipment: () => `${subSeg()}${sub() === 'site' ? teamPanel(TEAM.equipment) : mxPanel(TEAM.equipment)}`,
    // ALMA right under the tabs; the company documents it asks for, then your own for this project
    company: () => RO ? compPanel() : `${supDrop()}${compPanel()}${supSection()}`,
    materials: () => `${subSeg()}${sub() === 'site' ? teamPanel(TEAM.materials) : mxPanel(TEAM.materials)}`,
  };
  // a worker's consents, as the matrices: of what the project asks of each worker, how many shared and
  // how many downloadable (all green, some amber, none grey); the old picks (share: null) are all on file
  const consentCell = (T, x, k) => {
    const codes = reqOf(T.area, true), file = new Set(docsOf(T.kind, x.i).map((d) => d.code));
    const set = k === 'share' ? (x.share || [...file]) : (x.dl || []), n = codes.filter((c) => set.includes(c)).length;
    if (!codes.length) return `<td class="c"><span class="cd-dash" title="Nothing asked of each ${T.one}">&mdash;</span></td>`;
    const tone = !n ? 'is-none' : n === codes.length ? 'is-ok' : 'is-pend';
    return `<td class="c" data-sort="${n}"><span class="cd-dot ${tone}" aria-hidden="true"></span><span class="d">${n} of ${codes.length}</span></td>`;
  };
  const CONSENT_LEGEND = '<p class="cd-legend"><span><span class="cd-dot is-ok"></span>All asked for</span><span><span class="cd-dot is-pend"></span>Some</span><span><span class="cd-dot is-none"></span>None</span></p>';
  // ---- Workers and Equipment: two views, Overview and On site (kept per tab while the page is open) ----
  const SUB = {};
  const sub = () => SUB[tab] || 'overview';
  const subSeg = () => `<div class="pjp-seg is-sm pjp-sub" role="radiogroup" aria-label="${({ workers: 'Workers', equipment: 'Equipment', materials: 'Materials' })[tab]}">${[['overview', 'Overview'], ['site', 'On site status']].map(([k, l]) => `<button type="button" role="radio" aria-checked="${sub() === k}" data-sub="${k}">${l}</button>`).join('')}</div>`;
  // yours on the project, as Documents has them (js/doc-matrix.js): a column per kind of document, a dot for
  // how it stands, Overall; a row opens what you share of it, as On site does
  const mxPanel = (T) => {
    const X = window.CMDocMatrix && window.CMDocMatrix.of(T.kind, T.kind === 'workers' ? reqIn('workers') : null), l = team[T.key], One = T.one.charAt(0).toUpperCase() + T.one.slice(1);
    // they're added here, in Overview
    const add = `<button type="button" class="pj-add pjp-add-r" data-add="${T.id}">${PLUS}Add ${T.many}</button>`;
    if (RO) return l.length ? `<div class="pjp-tools"><div class="pjp-tools-l">${qBox(`mx-${T.id}`, `Search by name or ${T.kind === 'workers' ? 'role' : T.kind === 'equipment' ? 'serial number' : 'batch'}`)}</div></div>
      <div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl" data-tq-for="mx-${T.id}"><thead><tr><th style="width:44%">${One}</th><th style="width:36%">Documents shared with you</th><th style="width:20%">Status</th></tr></thead><tbody>
      ${l.map((x, k) => { const [n, sb] = nameOf(T.kind, x.i); return `<tr class="is-link" tabindex="0" role="button" data-tmit="${T.id}:${k}" aria-label="Open ${esc(plain(n))}&rsquo;s documents"><td><span class="n">${n}</span><span class="d">${sb}</span></td><td>${pl(docsOf(T.kind, x.i).length, 'document')}</td><td><span class="co-badge b-ok">Valid</span></td></tr>`; }).join('')}</tbody></table></div>`
      : `<div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl"><tbody><tr><td class="pjp-none co-tbl-empty"><b>None shared with you.</b>${esc(ME)} shares none of its ${T.many} on this project with you.</td></tr></tbody></table></div>`;
    if (!l.length) return `<div class="pjp-tools"><div class="pjp-tools-l"></div>${add}</div><div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl"><tbody><tr><td class="pjp-none co-tbl-empty"><b>No ${T.many} on it yet.</b>Add the ${T.many} you&rsquo;re bringing, and choose what ${esc(nb(p.client))} sees of each.</td></tr></tbody></table></div>`;
    if (!X) return `<div class="pjp-tools"><div class="pjp-tools-l"></div>${add}</div>`;
    const { TONE, STATUS: ST } = window.CMDocMatrix;
    // each one's Overall as the lists' statuses, by its colour (red or needs attention: needs attention; amber:
    // expiring soon; else in order), for the filter
    const all = l.map((x, k) => { const r = X.row(x.i), t = TONE[r.worst]; return { x, k, r, st: t === 'pend' ? 'soon' : t === 'warn' || t === 'bad' ? 'miss' : 'ok' }; });
    const shown = all.filter((o) => f.mst === 'all' || o.st === f.mst);
    const rows = shown.map(({ x, k, r }) => {
      const [n, s] = nameOf(T.kind, x.i);
      return `<tr class="is-link${x.off ? ' is-off' : ''}" tabindex="0" role="button" data-tmit="${T.id}:${k}" aria-label="Open ${esc(plain(n))}&rsquo;s documents"><td><span class="n">${n}</span><span class="d">${x.off ? `Off site since ${esc(x.off)}` : s}</span></td>${r.cells.map((c, j) => (c
        ? `<td class="c"><span class="cd-dot is-${TONE[c.st]}" title="${c.tip}"></span><span class="sr-only">${X.cols[j].name}: ${c.tip}</span></td>`
        : '<td class="c"><span class="cd-dash" title="Not asked of this one">&mdash;</span></td>')).join('')}<td><span class="co-badge ${ST[r.worst][1]}">${ST[r.worst][0]}</span></td></tr>`;
    }).join('') || `<tr><td colspan="${X.cols.length + 2}" class="pjp-none co-tbl-empty">No ${T.many} with that status.</td></tr>`;
    const legend = [['ok', 'Valid'], ['pend', 'Expiring'], ['warn', 'Needs attention'], ['bad', 'Missing or expired']].map(([c, t]) => `<span><span class="cd-dot is-${c}"></span>${t}</span>`).join('');
    return `<div class="pjp-tools pjp-tools-stack"><div class="pjp-tools-l">${qBox(`mx-${T.id}`, `Search by name or ${T.kind === 'workers' ? 'role' : T.kind === 'equipment' ? 'serial number' : 'batch'}`)}${add}</div>${filterOf(all, `Your ${T.many} by status`, 'mst')}</div>
      <div class="co-card co-tbl-card pjs-mx-wrap"><table class="co-tbl cd-tbl cd-matrix${T.kind === 'workers' ? ' cd-matrix-cats' : ''}" data-tq-for="mx-${T.id}"><thead><tr><th>${One}</th>${X.cols.map((c) => `<th class="c">${c.name}</th>`).join('')}<th>Overall</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="cd-legend">${legend}<span><span class="cd-dash">&mdash;</span>Not asked of them</span></p>`;
  };
  const teamPanel = (T) => {
    const l = team[T.key], One = T.one.charAt(0).toUpperCase() + T.one.slice(1);
    return `<p class="pjp-note">${EYE}<span>Seen by ${seenBy}. For each ${T.one}, only the documents you consent to share, and to download.</span></p>
      <div class="co-card co-tbl-card pjs-mx-wrap"><table class="co-tbl pjp-tbl pjp-wk-tbl" data-tq-for="tm-${T.id}"><thead><tr><th style="width:21%">${One}</th><th style="width:11%">Entry date</th><th style="width:11%">End date</th><th class="c" style="width:11%">Share</th><th class="c" style="width:11%">Download</th><th style="width:19%">Status of what you share</th><th style="width:16%" aria-label="On site"></th></tr></thead><tbody>
      ${l.length ? l.map((x, k) => {
        const [n, sub] = nameOf(T.kind, x.i), { on } = sharedOf(T.kind, x), st = on.length ? stOf(on) : null;
        // off site: kept, for the project's history, with the day it left as its exit date
        return `<tr class="is-link${x.off ? ' is-off' : ''}" tabindex="0" role="button" data-tmit="${T.id}:${k}" aria-label="Open ${esc(plain(n))}&rsquo;s documents"><td><span class="n">${n}</span><span class="d">${x.off ? `Off site since ${esc(x.off)}` : sub}</span></td><td>${esc(x.entry || p.start || '—')}</td><td>${esc(x.exit || p.deadline || '—')}</td>${consentCell(T, x, 'share')}${consentCell(T, x, 'dl')}<td>${x.off ? '<span class="co-badge b-neu">Off site</span>' : st ? `${badge(st, whyOf(on))}` : '<span class="co-badge b-neu">Nothing shared</span>'}</td><td class="pjp-x"><button type="button" class="link-btn" data-itoff="${T.id}:${k}">${x.off ? 'Back on site' : 'Mark as off site'}</button></td></tr>`;
      }).join('') : `<tr><td colspan="7" class="pjp-none co-tbl-empty"><b>No ${T.many} on it yet.</b>Add them in Overview and choose what ${esc(nb(p.client))} sees of each.</td></tr>`}</tbody></table></div>${l.length ? CONSENT_LEGEND : ''}`;
  };

  // ==== one supplier on your project (project.html?id=&sup=): what they brought to it ============
  // a matrix of their documents on this project (and of the suppliers they brought in) by area,
  // then the documents themselves. Made up from the project's model, so it agrees with its tabs.
  const supId = new URLSearchParams(location.search).get('sup');
  const AREAS = [['company', 'Company'], ['workers', 'Workers'], ['equipment', 'Equipment'], ['materials', 'Products &amp; Materials'], ['project', 'Project']];
  // ---- what the project asks of its suppliers (js/project-req.js), and what that makes of each one ----
  const RQ = window.CMProjectReq;
  const CAT = Object.fromEntries(((window.DOC_CATALOG || {}).docs || []).concat(RQ ? RQ.EXTRA : []).map((d) => [d.code, d]));
  const docName = (c) => (CAT[c] ? CAT[c].name.en : c);
  const CAT_OF = { company: 'company', workers: 'workers', equipment: 'equipment', materials: 'products', project: 'project' };
  const PER = { workers: 'per_worker', equipment: 'per_equipment', materials: 'per_product' };
  let REQ = RQ ? RQ.reqOf(p) : [];
  // the codes asked for: of the supplier itself (its company's, and those for all its workers), or of each thing it brings
  const reqOf = (area, each) => REQ.filter((c) => CAT[c] && CAT[c].category === CAT_OF[area] && (area === 'company' || area === 'project' ? true : each ? CAT[c].level === PER[area] : CAT[c].level !== PER[area]));
  const reqIn = (area) => REQ.filter((c) => CAT[c] && CAT[c].category === CAT_OF[area]);
  // the document a status's reason names (ownerModel's WHY), when the project asks for it; else one of what it asks
  const NAMED = [[/tax clearance/i, 'CO-06'], [/social security clearance/i, 'CO-07'], [/civil liability/i, 'CO-10'], [/work accident/i, 'CO-08'], [/medical fitness/i, 'WK-11'], [/safety training/i, 'WK-14'], [/social security registration/i, 'WK-02'],
    [/inspection/i, 'EQ-03'], [/conformity/i, 'EQ-01'], [/insurance/i, 'EQ-07'], [/declaration of performance/i, 'PR-01'], [/safety data sheet/i, 'PR-04'], [/technical sheet/i, 'PR-03'], [/ce certificate/i, 'PR-02']];
  const named = (codes, why, key) => { for (const [re, c] of NAMED) if (re.test(why) && codes.includes(c)) return c; return codes[hash(key) % codes.length]; };
  const dateIn = (t) => { const m = /(\d{1,2} [A-Z][a-z]{2} \d{4})$/.exec(t || ''); return m ? m[1] : null; };
  // one thing's documents (the company itself, a worker, a machine, a material): what the project asks
  // of it, valid but for the one its status (as the model made it) is about
  // the project's own papers that don't run out (all but its insurance): no date, and never 'expiring'
  const NO_EXP = ['PJ-01', 'PJ-02', 'PJ-03', 'PJ-04', 'PW-01', 'PW-02'];
  const docsFor = (area, codes, x, key) => {
    const can = x.st === 'soon' ? codes.filter((c) => !NO_EXP.includes(c)) : codes;
    const bad = can.length && (x.st === 'miss' || x.st === 'soon') ? named(can, x.why, key) : null;
    return codes.map((c) => {
      const h = hash(`${p.id}:${key}:${c}`), d = { area, code: c, name: docName(c), of: x.of, ofSub: x.ofSub, status: 'valid', exp: fmt(new Date(Date.now() + (45 + (h % 640)) * 864e5)) };
      if (NO_EXP.includes(c)) d.exp = '';
      if (x.fresh) return Object.assign(d, { status: 'missing', exp: '' });
      if (c === bad && x.st === 'soon') Object.assign(d, { status: 'expiring', exp: dateIn(x.why) || fmt(new Date(Date.now() + (5 + (h % 25)) * 864e5)) });
      if (c === bad && x.st === 'miss') Object.assign(d, /expired/i.test(x.why) && !NO_EXP.includes(c) ? { status: 'expired', exp: fmt(new Date(Date.now() - (3 + (h % 40)) * 864e5)) } : { status: 'missing', exp: '' });
      return d;
    });
  };
  const DOC_W = { valid: 0, expiring: 1, missing: 2, expired: 2 };
  // where a list of documents leaves something: its status, and why, from the worst of them
  const verdict = (docs, none) => {
    if (!docs.length) return { st: 'ok', why: none };
    const w = docs.reduce((a, d) => (DOC_W[d.status] > DOC_W[a.status] ? d : a), docs[0]);
    if (!DOC_W[w.status]) return { st: 'ok', why: docs.length === 1 ? 'Its document is valid' : `All ${docs.length} documents valid` };
    return { st: DOC_W[w.status] === 2 ? 'miss' : 'soon', why: w.status === 'expiring' ? `${w.name} expires ${w.exp}` : `${w.name} ${w.status}` };
  };
  // the project's model, as its documents required say: each worker, machine and material, then each supplier
  const applyReq = () => {
    REQ = RQ ? RQ.reqOf(p) : [];
    const KINDS = [['workers', M.workers, (w) => w.role], ['equipment', M.equipment, (m) => m.ref], ['materials', M.materials, (m) => m.ref]];
    KINDS.forEach(([area, list, sub]) => list.forEach((x, k) => {
      const codes = reqOf(area, true);
      if (x.own) {
        // yours: your own documents on file, the ones the project asks for
        const mineD = docsOf(area === 'materials' ? 'products' : area, x.i).filter((d) => codes.includes(d.code));
        x.docs = mineD.map((d) => ({ area, code: d.code, name: plain(d.name), of: x.name, ofSub: sub(x), status: ({ valid: 'valid', expiring: 'expiring', expired: 'expired' })[d.status] || (DM && DM.RANK[d.status] > 1 ? 'missing' : DM && DM.RANK[d.status] === 1 ? 'expiring' : 'valid'), exp: d.exp || '' }));
      } else x.docs = docsFor(area, codes, { st: x.st, why: x.why, of: x.name, ofSub: sub(x) }, `${area}:${k}:${x.name}`);
      Object.assign(x, verdict(x.docs, codes.length ? 'Nothing on file yet' : 'Nothing asked for'));
    }));
    M.sups.forEach((s) => {
      const own = AREAS.flatMap(([area]) => reqOf(area, false).length ? docsFor(area, reqOf(area, false), { st: s.st, why: s.why, fresh: s.fresh, of: ({ company: 'The company', project: 'This project', workers: 'All their workers', equipment: 'All their equipment', materials: 'All their products and materials' })[area], ofSub: s.work }, `${s.id}:${area}`) : []);
      const items = KINDS.flatMap(([, list]) => list.filter((x) => x.sup === s.name));
      s.docs = own.concat(items.flatMap((x) => x.docs));
      const v = verdict(own, s.fresh ? 'No documents on it yet' : 'Nothing asked of the company');
      if (s.fresh && v.st === 'miss') v.why = `None of the ${pl(own.length, 'document')} asked for on file yet`;
      const badItems = items.filter((x) => x.st !== 'ok').sort((a, b) => ORDER.indexOf(a.st) - ORDER.indexOf(b.st));
      // the worse of its own documents and what it brings
      if (badItems.length && ORDER.indexOf(badItems[0].st) < ORDER.indexOf(v.st)) Object.assign(s, { st: badItems[0].st, why: `${badItems[0].name}: ${badItems[0].why}` });
      else Object.assign(s, v.st === 'ok' && s.docs.length ? { st: 'ok', why: 'Everything asked for is valid' } : v);
    });
  };
  const supDocs = (s) => s.docs || [];
  // the project's own documents (Documents required, Project), a column each: where every supplier stands on them
  const PJ_SHORT = { 'PJ-01': 'Subcontract', 'PJ-02': 'Site declaration', 'PJ-03': 'Safety plan', 'PJ-04': 'RAMS', 'PJ-06': 'Insurance', 'PW-01': 'Induction', 'PW-02': 'Site PPE' };
  const projMatrix = (l) => {
    const codes = reqOf('project', false);
    if (!codes.length || !M.sups.length) return '';
    const cell = (x, c) => {
      const d = supDocs(x).find((y) => y.area === 'project' && y.code === c);
      if (!d) return '<td class="c"><span class="cd-dash">&mdash;</span></td>';
      const say = `${docName(c)}: ${DOC_ST[d.status][0]}${d.exp ? `, expires ${d.exp}` : ''}`;
      return `<td class="c"><span class="cd-dot is-${DOC_TONE[DOC_RANK[d.status]]}" title="${esc(say)}" aria-hidden="true"></span><span class="d">${DOC_ST[d.status][0]}</span><span class="sr-only">${esc(say)}</span></td>`;
    };
    const rows = l.map((x) => `<tr class="is-link" tabindex="0" role="link" data-sup-id="${esc(x.id)}" aria-label="Open ${esc(x.name)}"><td><span class="n">${esc(nb(x.name))}</span><span class="d">${x.by ? `Brought in by ${esc(nb(x.by))}` : esc(x.work)}</span></td>${codes.map((c) => cell(x, c)).join('')}</tr>`).join('');
    const legend = [['ok', 'Valid'], ['pend', 'Expiring'], ['bad', 'Missing or expired']].map(([c, t]) => `<span><span class="cd-dot is-${c}"></span>${t}</span>`).join('');
    return `<section class="pjo-sec pjs-pj"><div class="co-sub-head co-sub-head-top"><h3 class="eyebrow">${RO ? 'Suppliers' : 'Your suppliers'}</h3></div><div class="co-sec-head co-sec-head-stack"><h2 class="co-h-l">Project documents</h2><p class="co-muted">What each supplier has given for ${esc(p.name)} itself: ${pl(codes.length, 'document')} asked for${RO ? '' : ' in <button type="button" class="link-btn" data-tab="required">Documents required</button>'}.</p></div>
      ${qTools('ov-pj', 'Search by supplier')}<div class="co-card co-tbl-card pjs-mx-wrap"><table class="co-tbl pjs-mx" data-tq-for="ov-pj"><thead><tr><th>Supplier</th>${codes.map((c) => `<th class="c" title="${esc(docName(c))}">${PJ_SHORT[c] || esc(docName(c))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
      <p class="cd-legend">${legend}</p></section>`;
  };
  const DOC_RANK = { valid: 0, expiring: 1, missing: 2, expired: 2 };
  const DOC_TONE = ['ok', 'pend', 'bad'];
  const DOC_ST = { valid: ['Valid', 'b-ok'], expiring: ['Expiring', 'b-pend'], missing: ['Missing', 'b-over'], expired: ['Expired', 'b-over'] };
  const AREA_NONE = { company: '', project: '', workers: 'No workers', equipment: 'No equipment', materials: 'No products or materials' };
  // where one supplier's documents in an area stand, as a matrix cell: the worst status's dot
  // and how many need a look under it
  const areaCell = (x, a) => {
    const l = supDocs(x).filter((d) => d.area === a);
    if (!l.length) { const say = reqIn(a).length ? `${AREA_NONE[a] || 'Nothing'} on this project` : 'Not asked for on this project'; return `<td class="c"><span class="cd-dash" title="${say}">&mdash;</span><span class="sr-only">${say}</span></td>`; }
    const w = Math.max(...l.map((d) => DOC_RANK[d.status])), n = l.filter((d) => DOC_RANK[d.status] > 0).length;
    const say = n ? `${n} of ${l.length} need${n === 1 ? 's' : ''} a look` : `All ${l.length} valid`;
    return `<td class="c"><span class="cd-dot is-${DOC_TONE[w]}" aria-hidden="true"></span><span class="d">${say}</span></td>`;
  };
  // on site today: between their entry and end dates
  const dayOf = (t) => { const m = /^(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})$/.exec(String(t || '').trim()); return m && MON.includes(m[2]) ? new Date(+m[3], MON.indexOf(m[2]), +m[1]).getTime() : NaN; };
  // a worker's own days on site: within their supplier's, some starting later or leaving earlier;
  // yours, the project's (the same on the worker's page and in the supplier's list)
  // the same for a machine or a product or material (keyed by its serial or batch as well)
  const wkSite = (w, kind) => {
    const sup = M.sups.find((x) => x.name === w.sup), h = hash(kind ? `${p.id}:${kind}:${w.name}:${w.ref || ''}` : `${p.id}:wk:${w.name}`);
    if (!sup) return { entry: p.start || '', exit: p.deadline || '' };
    const a = dayOf(sup.entry), b = dayOf(sup.exit);
    if (Number.isNaN(a) || Number.isNaN(b)) return { entry: sup.entry, exit: sup.exit };
    const span = Math.max(0, (b - a) / 864e5), late = h % 3 ? 0 : Math.round(span * ((h >> 3) % 40) / 100), early = (h >> 5) % 4 ? 0 : Math.round(span * ((h >> 7) % 30) / 100);
    return { entry: fmt(new Date(a + late * 864e5)), exit: fmt(new Date(b - early * 864e5)) };
  };
  // where someone stands on site today: on it (a light green check), or not, whether not entered yet or gone (a light grey cross)
  const ONSITE = { on: 'On site today', notyet: 'Not entered yet', offsite: 'Left the site' };
  const SITE_ICO = {
    on: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.5l2.5 2.5L12 5.5"/></svg>',
    off: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5.5 5.5l5 5M10.5 5.5l-5 5"/></svg>' };
  const siteIco = (k) => `<span class="cd-dot pjp-site is-${k}" aria-hidden="true">${SITE_ICO[k === 'on' ? 'on' : 'off']}</span>`;
  // no entry date (yours, on a project without a start): on it until its end
  const siteOf = (d, stays) => { if (stays) { const a = dayOf(d.entry); return !Number.isNaN(a) && Date.now() < a ? 'notyet' : 'on'; }
     const a = dayOf(d.entry), b = dayOf(d.exit), now = Date.now(); if (!Number.isNaN(a) && now < a) return 'notyet'; if (Number.isNaN(a)) return Number.isNaN(b) || now < b + 864e5 ? 'on' : 'offsite'; return onSite(d) ? 'on' : 'offsite'; };
  const siteDotOf = (d, stays) => { const k = siteOf(d, stays), say = stays ? (k === 'on' ? `On site${d.entry ? ` since ${d.entry}` : ''}` : `Not entered yet: arrives ${d.entry}`) : `${ONSITE[k]}: ${d.entry ? `${d.entry} to ${d.exit || '—'}` : d.exit ? `until ${d.exit}` : 'for the whole project'}`; return `${siteIco(k).replace(' aria-hidden="true">', ` title="${esc(say)}">`)}<span class="sr-only">${esc(say)}</span>`; };
  const legendOf = (stays) => `<p class="cd-legend"><span>${siteIco('on')}${ONSITE.on}</span><span>${siteIco('notyet')}${stays ? ONSITE.notyet : 'Not on site: not entered yet, or left'}</span></p>`;
  const SITE_LEGEND = legendOf(false);
  const onSite = (s) => { const a = dayOf(s.entry), b = dayOf(s.exit), now = Date.now(); return !Number.isNaN(a) && a <= now && (Number.isNaN(b) || now < b + 864e5); };

  // ---- your own documents for this project (the owner's): the four every works has, wherever it is ----
  // (js/project-req.js ownDocs; ALMA files them, js/doc-upload.js 'pj:<id>')
  const myDocs = () => (RQ && RQ.ownDocs ? RQ.ownDocs(p) : []);
  // what ALMA read on one she filed (its fields, each with a citation in the drawer)
  const readRec = (d, valid) => (d.file ? () => ({ file: d.file, issuer: d.by, fields: [['Holder', 'Text', ME], ['Reference number', 'Text', d.ref], ['Issued by', 'Text', d.by], ['Issue date', 'Date', d.issued], ['Expiry date', 'Date', valid]]
    .filter(([, , v]) => v && v !== '—').map(([name, type, value]) => ({ name, type, value })) }) : null);
  const myDrawer = (d) => ({ name: d.name, code: d.code, own: true, status: d.status, tag: `<span class="co-badge ${DOC_ST[d.status][1]}">${DOC_ST[d.status][0]}</span>`, valid: /^\d/.test(d.exp || '') ? d.exp : '',
    read: readRec(d, d.exp), conf: d.file && d.conf != null ? d.conf : null,
    note: d.status === 'missing' ? 'Not on file yet. Drop it on ALMA, above.' : '', holder: { name: ME, id: 'me' }, bar: `${ME}, on ${p.name}`, section: d.section, desc: d.desc, legal: d.legal,
    factsTitle: 'On this project', facts: [['Project', esc(p.name)], ['Client', esc(nb(p.client))], ['Valid', esc(d.status === 'missing' ? 'Not on file' : d.exp || '—')], ['Where it applies', 'Any country']] });
  const mineTable = () => {
    const l = myDocs(); PJD['pj-mine'] = l.map(myDrawer);
    return `<div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl pjs-tbl" data-tq-for="pj-mine"><thead><tr><th style="width:52%">Document</th><th style="width:24%">Expiration date</th><th style="width:24%">Status</th></tr></thead><tbody>
      ${l.map((d, k) => `<tr${docTr('pj-mine', k, d)}><td><span class="n">${esc(d.name)}</span><span class="d">${esc(d.section)}</span></td><td>${d.status === 'missing' ? '<span class="cd-dash">&mdash;</span>' : esc(d.exp || '—')}</td><td><span class="co-badge ${DOC_ST[d.status][1]}">${DOC_ST[d.status][0]}</span></td></tr>`).join('')}</tbody></table></div>`;
  };

  // ---- your own company's documents that the project asks for (its Company ones, in Documents required) ----
  // as they stand in Documents (js/doc-model.js): valid, expiring, expired, not on file, or not applicable to you
  const C_ST = Object.assign({}, DOC_ST, { na: ['Not applicable', 'b-neu'] });
  const compDocs = () => (RO ? compDocs0().filter((d) => d.status === 'valid' && shOn(`company:${d.code}`)) : compDocs0());
  const compDocs0 = () => {
    const codes = reqOf('company', false), mine = DM ? DM.DOCS.filter((d) => d.area === 'company' && !d.kind && d.code) : [];
    return codes.map((c) => {
      const d = mine.find((x) => x.code === c), s = d ? d.status : 'missing';
      // the reference project (all): everything of yours it asks for is on file and valid
      if (p.all) return { code: c, name: d ? plain(d.name) : docName(c), section: d ? d.section : (CAT[c] ? CAT[c].section.en : ''), status: 'valid', exp: d && s === 'valid' && d.valid !== '—' ? d.valid : (NO_EXP.includes(c) ? '' : fmt(new Date(Date.now() + (60 + (hash(`${p.id}:${c}`) % 600)) * 864e5))) };
      const status = ({ valid: 'valid', expiring: 'expiring', expired: 'expired' })[s] || (DM && DM.RANK[s] === 1 ? 'expiring' : DM && DM.RANK[s] === 0 && s !== 'na' && s !== 'notuploaded' && s !== 'notrequested' ? 'valid' : s === 'na' ? 'na' : 'missing');
      return { code: c, name: d ? plain(d.name) : docName(c), section: d ? d.section : (CAT[c] ? CAT[c].section.en : ''), status, exp: status === 'missing' || status === 'na' ? '' : d && d.valid !== '—' ? d.valid : '' };
    }).sort((a, b) => (DOC_RANK[b.status] ?? -1) - (DOC_RANK[a.status] ?? -1));
  };
  const compDrawer = (d) => ({ _k: `company:${d.code}`, name: d.name, code: d.code, own: true, status: d.status, tag: `<span class="co-badge ${C_ST[d.status][1]}">${C_ST[d.status][0]}</span>`, valid: /^\d/.test(d.exp || '') ? d.exp : '',
    note: d.status === 'missing' ? 'Not on file yet. Add it in Documents, Company.' : d.status === 'na' ? 'Marked as not applicable to your company, in Documents.' : '', holder: { name: ME, id: 'me' }, bar: `${ME}, on ${p.name}`, section: d.section,
    factsTitle: 'On this project', facts: [['Project', esc(p.name)], ['Asked for', own ? 'In Documents required, Company' : `By ${esc(nb(p.client))}`], ['Valid', esc(d.status === 'missing' ? 'Not on file' : d.status === 'na' ? 'Not applicable' : d.exp || '—')]] });
  // by section, as Documents, Company has them (in the catalog's order), each its own table; one search for all
  const compPanel = () => {
    const l = compDocs(); PJD['pj-comp'] = l.map(compDrawer);
    const order = DM && DM.GROUPS_OF ? DM.GROUPS_OF('company') : [], secs = [...new Set(l.map((d) => d.section))].sort((a, b) => (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999));
    const tbl = (sec, g) => `<div class="cd-group pjs-cgrp"><div class="co-sub-head cd-group-k"><h3 class="eyebrow">${esc(sec || 'Other')}</h3><span class="co-muted">${l.filter((d) => d.section === sec).length} document${l.filter((d) => d.section === sec).length === 1 ? '' : 's'}</span></div><div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl pjs-tbl" data-paged="pj-comp-${g}" data-tq-for="pj-comp" data-tq-grp><thead><tr><th style="width:52%">Document</th><th style="width:24%">Expiration date</th><th style="width:24%">Status</th></tr></thead><tbody>
      ${l.map((d, k) => d.section !== sec ? '' : `<tr${docTr('pj-comp', k, d)}><td><span class="n">${esc(d.name)}</span></td><td>${d.exp ? (DM ? DM.expHtml(d.exp) : esc(d.exp)) : '<span class="cd-dash">&mdash;</span>'}</td><td><span class="co-badge ${C_ST[d.status][1]}">${C_ST[d.status][0]}</span></td></tr>`).join('')}</tbody></table></div></div>`;
    return `<section class="pjs-sec"><div class="co-sec-head co-sec-head-stack"><h2 class="co-h-l">Your company&rsquo;s documents</h2><p class="co-muted">${l.length ? 'The company documents required for this project.' : 'This project requires no company documents.'}</p></div>
      ${l.length ? `${qTools('pj-comp', 'Search documents')}<div class="pjs-cgrps">${secs.map(tbl).join('')}<p class="co-card pjp-none co-tbl-empty pjs-cnone" hidden></p></div>` : ''}</section>`;
  };
  // ALMA, under the cards: drop the project's documents on her and she files each against its row
  const ALMA_FIG = '<span class="alma-comp"><span class="alma-sphere" style="left:0.000%;top:28.230%;width:26.240%;height:25.180%;--i:0;--ox:214.83%;--oy:79.97%;--orbit:21.60s"><span class="alma-radial" style="--rx:-53.00%;--ry:-9.64%;--radial:13.00s"><img class="a" src="images/sphere-01.webp" alt="" draggable="false"><img class="b" src="images/sphere-02.webp" alt="" draggable="false"></span></span><span class="alma-sphere" style="left:19.460%;top:13.680%;width:47.050%;height:45.160%;--i:1;--ox:78.45%;--oy:76.81%;--orbit:50.70s"><span class="alma-radial" style="--rx:-18.02%;--ry:-16.98%;--radial:15.90s"><img class="a" src="images/sphere-03.webp" alt="" draggable="false"><img class="b" src="images/sphere-04.webp" alt="" draggable="false"></span></span><span class="alma-sphere" style="left:49.550%;top:0.000%;width:37.780%;height:36.260%;--i:2;--ox:18.06%;--oy:133.39%;--orbit:36.40s"><span class="alma-radial" style="--rx:12.39%;--ry:-32.35%;--radial:18.80s"><img class="a" src="images/sphere-05.webp" alt="" draggable="false"><img class="b" src="images/sphere-06.webp" alt="" draggable="false"></span></span><span class="alma-sphere" style="left:38.350%;top:1.300%;width:52.940%;height:50.810%;--i:3;--ox:34.04%;--oy:92.63%;--orbit:47.70s"><span class="alma-radial" style="--rx:7.33%;--ry:-19.57%;--radial:21.70s"><img class="a" src="images/sphere-07.webp" alt="" draggable="false"><img class="b" src="images/sphere-08.webp" alt="" draggable="false"></span></span><span class="alma-sphere" style="left:66.410%;top:38.550%;width:28.270%;height:27.140%;--i:4;--ox:-35.51%;--oy:36.17%;--orbit:42.50s"><span class="alma-radial" style="--rx:48.43%;--ry:7.83%;--radial:24.60s"><img class="a" src="images/sphere-09.webp" alt="" draggable="false"><img class="b" src="images/sphere-10.webp" alt="" draggable="false"></span></span><span class="alma-sphere" style="left:22.740%;top:36.380%;width:54.290%;height:52.110%;--i:5;--ox:61.95%;--oy:23.00%;--orbit:53.45s"><span class="alma-radial" style="--rx:-8.10%;--ry:18.30%;--radial:27.50s"><img class="a" src="images/sphere-11.webp" alt="" draggable="false"><img class="b" src="images/sphere-12.webp" alt="" draggable="false"></span></span><span class="alma-sphere" style="left:27.150%;top:51.150%;width:38.910%;height:37.340%;--i:6;--ox:75.10%;--oy:-7.45%;--orbit:46.06s"><span class="alma-radial" style="--rx:-13.29%;--ry:30.43%;--radial:30.40s"><img class="a" src="images/sphere-13.webp" alt="" draggable="false"><img class="b" src="images/sphere-14.webp" alt="" draggable="false"></span></span><span class="alma-sphere" style="left:48.650%;top:69.390%;width:31.890%;height:30.610%;--i:7;--ox:24.21%;--oy:-68.68%;--orbit:32.66s"><span class="alma-radial" style="--rx:9.27%;--ry:42.66%;--radial:33.30s"><img class="a" src="images/sphere-15.webp" alt="" draggable="false"><img class="b" src="images/sphere-16.webp" alt="" draggable="false"></span></span><span class="alma-sphere" style="left:70.820%;top:60.160%;width:29.180%;height:28.010%;--i:8;--ox:-49.51%;--oy:-42.10%;--orbit:27.04s"><span class="alma-radial" style="--rx:35.20%;--ry:32.57%;--radial:36.20s"><img class="a" src="images/sphere-17.webp" alt="" draggable="false"><img class="b" src="images/sphere-18.webp" alt="" draggable="false"></span></span></span>';
  const almaDrop = () => (window.CMUpload && window.CMUpload.can(`pj:${p.id}`) ? `<div class="co-drop co-drop-h pjo-drop" id="pjo-drop" role="button" tabindex="0" aria-label="Drop this project&rsquo;s documents on ALMA, or press to browse">
      <span class="alma-media" aria-hidden="true">${ALMA_FIG}</span>
      <span class="co-drop-w"><span class="eyebrow">ALMA</span><span class="co-drop-t">Drop this project&rsquo;s documents on me.</span><span class="co-muted co-drop-s">The contract, the handover record, the permit, the safety plan. I read each one, check it and file it below. <a href="#">Or browse on your device</a></span></span></div>` : '');

  // ---- a client's project: your own papers for it (the Project ones it asks of its suppliers) ---------
  // ALMA reads and files them as any company document (js/doc-upload.js 'pj:<id>': what she read, her
  // confidence, a citation for each value, to accept or put right); kept with the project (js/project-req.js)
  const supMine = () => (RQ && RQ.supDocs ? RQ.supDocs(p) : []);
  const supDrawer = (d) => {
    const has = d.status !== 'missing', st = DOC_ST[d.status] || DOC_ST.missing;
    return { name: d.name, code: d.code, own: true, status: d.status, tag: `<span class="co-badge ${st[1]}">${st[0]}</span>`, valid: has && d.valid !== '\u2014' ? d.valid : '',
      note: has ? '' : 'Not on file yet. Drop it on ALMA, above.', holder: { name: ME, id: 'me' }, bar: `${ME}, for ${nb(p.client)}`, section: d.section, conf: has && d.conf != null ? d.conf : null,
      read: has ? readRec(Object.assign({ file: `${d.name.replace(/[^A-Za-z0-9]+/g, '-')}.pdf` }, d), d.valid) : null,
      factsTitle: 'On this project', facts: [['Project', esc(p.name)], ['Client', esc(nb(p.client))], ['Seen by', `${esc(nb(p.client))}, who invited you`], ['Valid', esc(has ? d.valid : 'Not on file')]] };
  };
  const supMineTable = () => {
    const l = supMine(); PJD['pj-sup'] = l.map(supDrawer);
    return `<div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl pjs-tbl" data-tq-for="pj-sup"><thead><tr><th style="width:52%">Document</th><th style="width:24%">Expiration date</th><th style="width:24%">Status</th></tr></thead><tbody>
      ${l.map((d, k) => `<tr${docTr('pj-sup', k, d)}><td><span class="n">${esc(d.name)}</span><span class="d">${esc(d.section)}${d.code === TPL ? ` &middot; from ${esc(nb(p.client))}: download it, sign it and drop it on ALMA` : ''}</span></td><td>${d.status === 'missing' ? '<span class="cd-dash">&mdash;</span>' : esc(d.valid)}</td><td>${d.code === TPL ? `<span class="pjs-st"><button type="button" class="cd-up pjs-tpl" data-pj-tpl>${DL_I}<span>Download</span></button>` : ''}<span class="co-badge ${(DOC_ST[d.status] || DOC_ST.missing)[1]}">${(DOC_ST[d.status] || DOC_ST.missing)[0]}</span>${d.code === TPL ? '</span>' : ''}</td></tr>`).join('')}</tbody></table></div>`;
  };
  // the safety plan's adherence declaration is the owner's form: the supplier downloads it, signs it, and
  // gives it back on ALMA. Prototype: a one-page PDF of the form, with the project filled in
  const TPL = 'PJ-03';
  const DL_I = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>';
  const tplPdf = () => {
    const tx = (t) => String(t).replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u00a0/g, ' ').split('')
      .map((c) => { const n = c.charCodeAt(0); return n === 40 || n === 41 || n === 92 ? '\\' + c : n >= 32 && n < 127 ? c : n < 256 ? '\\' + n.toString(8).padStart(3, '0') : '?'; }).join('');
    const who = nb(p.client), L = [[18, 'Safety Plan Adherence Declaration'], [11, 'Declaração de adesão ao Plano de Segurança e Saúde'], [11, ''],
      [11, `Project: ${p.name} (${p.id})`], [11, `Issued by: ${who}, who runs the works`], [11, ''],
      [11, 'The company below declares it has received the Health and Safety Plan for this project,'], [11, 'has read it, and will follow it in all the work it does on site.'], [11, ''],
      [11, 'Company: ______________________________________________'], [11, 'Tax number: ___________________________________________'],
      [11, 'Name of who signs: ____________________________________'], [11, 'Role: _________________________________________________'],
      [11, 'Date: ____ / ____ / ________      Signature: ______________________'], [11, ''],
      [9, `Sign it and give it back to ${who} on C-MORE: drop it on ALMA, on the project's page.`]];
    let y = 780; const body = L.map(([sz, t], k) => { y -= k ? (sz > 11 ? 30 : 22) : 0; return `BT /F1 ${sz} Tf 56 ${y} Td (${tx(t)}) Tj ET`; }).join('\n');
    const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
      `<< /Length ${body.length} >>\nstream\n${body}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
    let out = '%PDF-1.4\n'; const at = objs.map((o, k) => { const n = out.length; out += `${k + 1} 0 obj\n${o}\nendobj\n`; return n; });
    const xref = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([out], { type: 'application/pdf' })), download: `Safety-Plan-Adherence-Declaration-${p.id}.pdf` });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const supUp = () => !!(window.CMUpload && window.CMUpload.can(`pj:${p.id}`));
  const supSection = () => {
    const l = supMine(); if (!l.length) return '';
    const on = l.filter((d) => d.status !== 'missing').length;
    return `<section class="pjs-sec"><div class="co-sec-head co-sec-head-stack"><h2 class="co-h-l">Your documents for this project</h2><p class="co-muted">What ${esc(nb(p.client))} asks of you for ${esc(p.name)} itself: ${on} of ${l.length} on file. Only ${esc(nb(p.client))} sees them.</p></div>
      <div id="pjs-mine">${supMineTable()}</div></section>`;
  };
  // ALMA for your documents for this project, under the Company documents tab's tabs (only when it asks for some)
  const supDrop = () => (supUp() && supMine().length ? `<div class="co-drop co-drop-h pjo-drop pjs-drop" id="pjs-drop" role="button" tabindex="0" aria-label="Drop your documents for this project on ALMA, or press to browse">
        <span class="alma-media" aria-hidden="true">${ALMA_FIG}</span>
        <span class="co-drop-w"><span class="eyebrow">ALMA</span><span class="co-drop-t">Drop your documents for this project on me.</span><span class="co-muted co-drop-s">The subcontract, the site activity declaration, the safety plan adherence, the RAMS, the insurance. I read each one, check it and file it below. <a href="#" data-pjs-browse>Or browse on your device</a></span></span></div>` : '');
  // ALMA's drawer, with the files dropped (or none: it asks for them); the table follows what she filed
  const supOpen = (files) => { if (!supUp()) return; window.CMUpload.open(`pj:${p.id}`, { files: files ? [...files] : [], onSaved: () => { paint(); } }); };
  const supCss = () => {
    const st = document.createElement('style');
    st.textContent = `
.pjs-sec + .pjs-sec { margin-top: 3rem; }
.pjs-sec .co-sec-head { margin-bottom: 1.25rem; }
.pjs-mx-wrap { overflow-x: auto; }
.pjs-mx { min-width: 40rem; table-layout: fixed; }
.pjs-mx th.c, .pjs-mx td.c { width: 8.5rem; text-align: center; }
.pjs-mx th.o, .pjs-mx td.o { width: 12rem; text-align: right; }
.pjs-mx tbody tr { cursor: default; }
.pjs-mx tbody tr:hover { background: transparent; }
.pjs-mx tbody tr.is-link { cursor: pointer; }
.pjs-mx tbody tr.is-link:hover, .pjs-mx tbody tr.is-link:focus-visible { background: var(--color-light-beige); }
.pjs-mx td.c .d { display: block; margin-top: 0.25rem; font-size: 0.75rem; color: var(--color-ink-subtle); }
.pjs-mx .is-cur .n::after { content: 'This supplier'; margin-left: 0.5rem; padding: 0.0625rem 0.5rem; border-radius: 9999px; background: var(--color-light-beige); font-size: 0.6875rem; font-weight: 500; color: var(--color-ink-subtle); vertical-align: 0.125rem; }
.pjs-all { margin-top: 0.75rem; font-size: 0.875rem; }
.pjs-grp { margin: 2rem 0 0.75rem; }
.pjs-grp-first { margin-top: 0; }
.pjs-cgrps { display: flex; flex-direction: column; gap: 1.5rem; }
.pjs-cgrp .cd-group-k { align-items: baseline; margin-bottom: 0.5rem; }
.pjs-cgrp .cd-group-k .co-muted { font-size: 0.875rem; }
.pjs-tools { display: flex; margin: 0 0 0.875rem; }
.pjs-q { flex: 0 1 20rem; }
/* sortable heads: css/esg.css .cd-sort */
table[data-tq-for] th.c .cd-sort { justify-content: center; }
.pjs-wk { min-width: 52rem; }
.pjs-tbl { min-width: 44rem; table-layout: fixed; }
.pjp-req-foot { position: sticky; bottom: 0; z-index: 2; display: flex; align-items: center; justify-content: flex-end; gap: 1rem; margin-top: 1rem; padding: 0.875rem 0; background: var(--color-off-white, #fafafa); border-top: 1px solid var(--color-line); font-size: 0.875rem; }
.pjp-req-btns { display: inline-flex; align-items: center; gap: 1rem; }
/* closer to the fields above it (the head's section ends in 2rem of padding) */
.pjp-editing { margin-top: -0.75rem; }
.pjs-sups th.c, .pjs-sups td.c { text-align: center; }
.pjs-inv-st { display: inline-flex; flex-direction: column; align-items: center; gap: 0.25rem; }
.pjs-inv-st .link-btn { font-size: 0.8125rem; }
.pjs-pj .pjs-mx th.c, .pjs-pj .pjs-mx td.c { width: auto; }
.pjs-pj .pjs-mx th:first-child { width: 26%; }
.pjs-pj .co-muted .link-btn { font: inherit; vertical-align: baseline; }
/* on site: a light green check; not on site: a light grey cross */
.cd-dot.pjp-site { display: inline-flex; align-items: center; justify-content: center; width: 1.25rem; height: 1.25rem; }
.cd-dot.pjp-site svg { width: 0.875rem; height: 0.875rem; }
.cd-dot.pjp-site.is-on { background: var(--tag-green-bg); color: var(--tag-green-fg); }
.cd-dot.pjp-site.is-notyet, .cd-dot.pjp-site.is-offsite { background: var(--tag-grey-bg); color: var(--tag-grey-fg); }
.cd-dot.is-on { background: var(--color-ok-deep, #8ccb86); }
.cd-dot.is-offsite { background: var(--color-critical); }
.cd-dot.is-notyet { background: var(--color-graphite); }`;
    document.head.appendChild(st);
  };

  // a document in these tables opens in the drawer (js/doc-drawer.js): the file, what ALMA read with
  // a citation for each value, and what the catalog says; Previous / Next walk the table as it's shown
  const PJD = {};
  // w: the worker, machine or product it's for (kind: 'workers' | 'equipment' | 'materials'); a worker's
  // papers are personal, so a supplier's show no values (js/doc-drawer.js: holder.employer)
  const OPEN_IN = { workers: 'worker', equipment: 'machine', materials: 'product' };
  const drawerDoc = (d, s, w, kind = 'workers') => {
    const S = window.CM_SUPPLIERS, full = s && S && S.byId ? S.byId(s.id) || {} : {};
    const holder = w ? Object.assign({ name: w.name, id: `${p.id}:${kind}:${w.name}` }, kind === 'workers' ? { employer: s ? s.name : ME } : {}) : s ? { name: s.name, id: s.id, nipc: s.nipc || full.nipc, city: s.city || full.city } : { name: ME, id: 'me' };
    return { _k: w && w.own ? `${kind === 'materials' ? 'products' : kind}:${w.i}:${d.code}` : s ? `sup:${s.id}:${({ project: 'company' })[d.area] || d.area || 'company'}` : `company:${d.code}`, name: d.name, code: d.code, own: w ? !!w.own : !s, status: d.status, tag: `<span class="co-badge ${DOC_ST[d.status][1]}">${DOC_ST[d.status][0]}</span>`, valid: d.exp || '', note: d.status === 'missing' ? 'ALMA has asked them for it.' : '',
      holder, bar: s ? `Shared with you by ${nb(s.name)}` : `${ME}, on ${p.name}`, factsTitle: 'On this project',
      facts: [['Project', esc(p.name)], ['For', esc(w ? w.name : d.of || '')], w && s ? [kind === 'workers' ? 'Works for' : 'Supplier', esc(nb(s.name))] : null].filter(Boolean),
      link: w && w.own ? { href: `company-details.html?${OPEN_IN[kind]}=${w.i}`, text: 'Open it in Documents' } : null,
      // a supplier's worker, machine or material: what ALMA read on it, as on your own (made up from
      // its name, its ref and its supplier)
      read: w && !w.own && window.CMRecordVals ? () => readTheirs(kind, w, s, d) : null };
  };
  const readTheirs = (kind, w, s, d) => {
    const RV = window.CMRecordVals, by = s ? s.name : '', hn = hash(`${kind}:${w.name}:${by}`);
    if (kind === 'equipment') {
      const [type, mk = ''] = String(w.name).split(' · '), brand = mk.split(' ')[0], serial = String(w.ref || '').replace(/^Serial /, '');
      return RV.readRec('equipment', { type, brand, model: mk.slice(brand.length + 1), serial, yearBuilt: 2012 + (hash(w.name + serial) % 12), owner: by }, d, `${w.name}:${serial}`);
    }
    if (kind === 'materials') {
      const n = String(w.name).toLowerCase(), family = /cement/.test(n) ? 'Cement' : /concrete/.test(n) ? 'Concrete' : /steel|rebar/.test(n) ? 'Steel' : /wool|insulat|eps|xps/.test(n) ? 'Insulation' : 'Other';
      return RV.readRec('products', { name: w.name, ref: String(w.ref || '').replace(/^Batch /, ''), maker: by, family }, d, `${w.name}:${w.ref}:${by}`);
    }
    const y = 1968 + (hn % 36);
    return RV.readRec('workers', { name: w.name, id: ['Citizen card', String(10000000 + (hn * 97) % 89999999), ''], birth: `${1 + (hn % 27)} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][hn % 12]} ${y}`, nationalityName: 'Portuguese', employer: by }, d, `${w.name}:${by}`);
  };
  // a worker's, machine's or product's row: its documents in the drawer, the worst first (it opens on the
  // first one on file), Previous / Next
  // walking them (none on file: nothing to open)
  const itemTr = (kind, k, x) => ((x.docs || []).length ? ` class="is-link" tabindex="0" role="button" data-pjit="${kind}:${k}" aria-label="Open ${esc(x.name)}&rsquo;s documents"` : '');
  const openItem = (tr) => {
    const [kind, k] = tr.dataset.pjit.split(':'), x = M[kind][+k]; if (!x || !window.CMDocDrawer) return;
    const s = M.sups.find((y) => y.name === x.sup);
    const docs = (x.docs || []).slice().sort((a, b) => DOC_RANK[b.status] - DOC_RANK[a.status]);
    // all of them at once, each with what ALMA read on it; a document's name opens it alone
    const one = { workers: 'Worker', equipment: 'Machine', materials: 'Material' }[kind] || '';
    if (docs.length) window.CMDocDrawer.open(docs.map((d) => drawerDoc(d, s, x, kind)), -1, { nav: (i, n) => `${x.name} · ${i + 1} of ${n}`,
      all: { title: x.name, name: x.name, sub: [esc(one), esc(x.role || x.ref || ''), s ? esc(nb(s.name)) : ''].filter(Boolean).join(' &middot; '), bar: s ? `Shared with you by ${nb(s.name)}` : `${ME}, on ${p.name}` } });
  };
  const docTr = (id, k, d) => ` class="is-link" tabindex="0" role="button" data-pjdoc="${id}:${k}" aria-label="Open ${esc(d.name)}"`;
  const openPjDoc = (tr) => {
    const id = tr.dataset.pjdoc.slice(0, tr.dataset.pjdoc.lastIndexOf(':')), all = PJD[id]; if (!all || !window.CMDocDrawer) return;
    // the rows as they're shown (sorted, searched): the drawer walks those
    const rows = [...tr.closest('tbody').querySelectorAll('tr[data-pjdoc]')].filter((r) => !r.hidden);
    const list = rows.map((r) => all[+r.dataset.pjdoc.split(':').pop()]);
    window.CMDocDrawer.open(list, Math.max(0, rows.indexOf(tr)), { nav: (i, n) => `${i + 1} of ${n}` });
  };
  const paintSupplier = (s) => {
    const subs = M.sups.filter((x) => x.by === s.name);
    const docs = supDocs(s);
    document.title = `${s.name} · ${p.name} · C-MORE`;
    // the crumbs: back to the project's suppliers
    // whoever brought them in, and whoever brought those in: a step each in the crumbs, so the project stays in view
    const chain = []; for (let x = s; x.by && chain.length < 5;) { const up = M.sups.find((y) => y.name === x.by); if (!up || chain.includes(up)) break; chain.unshift(up); x = up; }
    const SEP = '<span aria-hidden="true">/</span>';
    const trail = document.getElementById('pjp-crumb'); if (trail && trail.parentElement) trail.parentElement.innerHTML = `${CRUMB0}${SEP}<a href="${PAGE}?id=${encodeURIComponent(p.id)}#suppliers">${esc(p.name)}</a>${chain.map((x) => `${SEP}<a href="${supHref(x.id)}">${esc(nb(x.name))}</a>`).join('')}${SEP}<span aria-current="page">${esc(nb(s.name))}</span>`;
    const up = chain[chain.length - 1];
    const back = document.querySelector('.eco-crumbs-back'); if (back) { back.href = up ? supHref(up.id) : `${PAGE}?id=${encodeURIComponent(p.id)}#suppliers`; back.setAttribute('aria-label', `Back to ${up ? up.name : p.name}`); }
    const fact = (t, v, sm) => `<div><dt>${t}</dt><dd>${v}${sm ? `<small>${sm}</small>` : ''}</dd></div>`;
    const nW = M.workers.filter((w) => w.sup === s.name).length;
    head.classList.add('pjh');
    head.innerHTML = `<span class="eyebrow">Supplier on ${esc(p.name)}</span>
      <div class="pjh-id"><h1 class="co-name">${esc(nb(s.name))}</h1><p class="co-subtle">${esc(s.work)}${RO ? '' : ' &middot; '}<a class="co-link" href="suppliers.html?id=${encodeURIComponent(s.id)}">See everything they share with you</a></p></div>
      <dl class="pjh-facts">
        ${fact('Status', badge(s.st), esc(s.why))}
        ${fact('On site', esc(s.entry || '—'), `to ${esc(s.exit || '—')}`)}
        ${fact('Brought in by', up ? `<a class="co-link" href="${supHref(up.id)}">${esc(nb(up.name))}</a>` : s.by ? esc(nb(s.by)) : RO ? esc(nb(ME)) : 'You', s.by ? 'Their supplier' : RO ? 'Direct supplier' : 'Your supplier')}
        ${fact('Workers', String(nW), nW ? 'On this project' : 'None on it yet')}
      </dl>`;

    // the tabs, as the project's own: Overview (where they stand, by area), Company documents, the suppliers
    // they brought in, and their workers, equipment and materials, each with Overview and On site
    const cell = (x, a) => areaCell(x, a);
    const rows = [s].concat(subs).map((x) => `<tr${x === s ? ' class="is-cur"' : ` class="is-link" tabindex="0" role="link" data-sup-id="${esc(x.id)}" aria-label="Open ${esc(x.name)}"`}><td><span class="n">${esc(nb(x.name))}</span><span class="d">${x === s ? esc(x.work) : `Their supplier &middot; ${esc(x.work)}`}</span></td>${AREAS.map(([a]) => cell(x, a)).join('')}<td class="o">${badge(x.st)}</td></tr>`).join('');
    const legend = [['ok', 'All valid'], ['pend', 'Expiring'], ['bad', 'Missing or expired']].map(([c, l]) => `<span><span class="cd-dot is-${c}"></span>${l}</span>`).join('');
    const matrix = () => `<section class="pjs-sec"><div class="co-sec-head co-sec-head-stack"><h2 class="co-h-l">Their documents on this project</h2><p class="co-muted">${subs.length ? `What ${esc(nb(s.name))} and the ${pl(subs.length, 'supplier', 'suppliers')} they brought in provided for ${esc(p.name)}, by area.` : `What ${esc(nb(s.name))} provided for ${esc(p.name)}, by area.`}</p></div>
      <div class="co-card co-tbl-card pjs-mx-wrap"><table class="co-tbl pjs-mx" data-unpaged><thead><tr><th>Supplier</th>${AREAS.map(([, l]) => `<th class="c">${l}</th>`).join('')}<th class="o">Overall</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="cd-legend">${legend}<span><span class="cd-dash">&mdash;</span>Not asked for, or none on this project</span></p></section>`;

    const docRows = (l0, of, id) => { const l = l0.slice().sort((a, b) => DOC_RANK[b.status] - DOC_RANK[a.status]); PJD[id] = l.map((d) => drawerDoc(d, s)); return `${qTools(id, 'Search documents')}<div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl pjs-tbl" data-tq-for="${id}"><thead><tr><th style="width:${of ? 34 : 52}%">Document</th>${of ? '<th style="width:30%">For</th>' : ''}<th style="width:${of ? 18 : 24}%">Expiration date</th><th style="width:${of ? 18 : 24}%">Status</th></tr></thead><tbody>
      ${l.map((d, k) => `<tr${docTr(id, k, d)}><td><span class="n">${esc(d.name)}</span><span class="d">${esc(d.code)}</span></td>${of ? `<td><span class="n">${esc(d.of)}</span><span class="d">${esc(d.ofSub || '')}</span></td>` : ''}<td>${d.exp ? (DM ? DM.expHtml(d.exp) : esc(d.exp)) : '<span class="cd-dash">&mdash;</span>'}</td><td><span class="co-badge ${DOC_ST[d.status][1]}">${DOC_ST[d.status][0]}</span></td></tr>`).join('')}</tbody></table></div>`; };
    const sec = (h, lead, inner) => `<section class="pjs-sec"><div class="co-sec-head co-sec-head-stack"><h2 class="co-h-l">${h}</h2><p class="co-muted">${lead}</p></div>${inner}</section>`;
    const none = (t) => `<div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl pjs-tbl"><tbody><tr><td class="pjp-none co-tbl-empty">${t}</td></tr></tbody></table></div>`;
    const valid = (x) => { const l = x.docs || []; return l.length ? `${l.filter((d) => !DOC_RANK[d.status]).length} of ${l.length}` : '&mdash;'; };
    const ofArea = (a) => docs.filter((d) => d.area === a);
    const secOfCode = (c) => (CAT[c] && CAT[c].section ? CAT[c].section.en : '');

    // Company documents: theirs by section, as Documents has them (and ours above); then theirs for this project
    const compTab = () => {
      const l = ofArea('company').slice().sort((a, b) => DOC_RANK[b.status] - DOC_RANK[a.status]).map((d) => Object.assign({ section: secOfCode(d.code) }, d));
      PJD['sp-comp'] = l.map((d) => drawerDoc(d, s));
      const order = DM && DM.GROUPS_OF ? DM.GROUPS_OF('company') : [], secs = [...new Set(l.map((d) => d.section))].sort((a, b) => (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999));
      const grp = (sc, g) => { const n = l.filter((d) => d.section === sc).length; return `<div class="cd-group pjs-cgrp"><div class="co-sub-head cd-group-k"><h3 class="eyebrow">${esc(sc || 'Other')}</h3><span class="co-muted">${n} document${n === 1 ? '' : 's'}</span></div><div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl pjs-tbl" data-paged="sp-comp-${g}" data-tq-for="sp-comp" data-tq-grp><thead><tr><th style="width:52%">Document</th><th style="width:24%">Expiration date</th><th style="width:24%">Status</th></tr></thead><tbody>
        ${l.map((d, k) => d.section !== sc ? '' : `<tr${docTr('sp-comp', k, d)}><td><span class="n">${esc(d.name)}</span><span class="d">${esc(d.code)}</span></td><td>${d.exp ? (DM ? DM.expHtml(d.exp) : esc(d.exp)) : '<span class="cd-dash">&mdash;</span>'}</td><td><span class="co-badge ${DOC_ST[d.status][1]}">${DOC_ST[d.status][0]}</span></td></tr>`).join('')}</tbody></table></div></div>`; };
      const comp = `<section class="pjs-sec"><div class="co-sec-head co-sec-head-stack"><h2 class="co-h-l">Their company&rsquo;s documents</h2><p class="co-muted">${reqIn('company').length ? (l.length ? `The company documents ${esc(p.name)} asks of them, the ones to chase first.` : 'Nothing on file yet.') : 'This project asks for no company documents.'}</p></div>
        ${l.length ? `${qTools('sp-comp', 'Search documents')}<div class="pjs-cgrps">${secs.map(grp).join('')}<p class="co-card pjp-none co-tbl-empty pjs-cnone" hidden></p></div>` : ''}</section>`;
      const pj = ofArea('project');
      return comp + (reqIn('project').length ? sec('Their documents for this project', pj.length ? `What ${esc(p.name)} asks of them for the works itself, the ones to chase first.` : 'Nothing on file yet.', pj.length ? docRows(pj, false, 'sp-project') : none('Nothing on file yet.')) : '');
    };

    // the suppliers they brought in to this project: each to its own page on it
    const supsTab = () => `<section class="pjs-sec"><div class="co-sec-head co-sec-head-stack"><h2 class="co-h-l">Suppliers they brought in</h2><p class="co-muted">${subs.length ? `${pl(subs.length, 'supplier')} ${esc(nb(s.name))} brought in to ${esc(p.name)}.` : `${esc(nb(s.name))} hasn&rsquo;t brought in any suppliers to this project.`}</p></div>
      ${subs.length ? `${qTools('sp-subs', 'Search by name or work')}<div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl pjs-sups" data-tq-for="sp-subs"><thead><tr><th style="width:32%">Supplier</th><th class="c" style="width:12%">On site</th><th class="c" style="width:16%">Entry date</th><th class="c" style="width:16%">End date</th><th class="c" style="width:24%">Status</th></tr></thead><tbody>
      ${subs.slice().sort(byWorst).map((x) => `<tr class="is-link" tabindex="0" role="link" data-sup-id="${esc(x.id)}" aria-label="Open ${esc(x.name)}"><td><span class="n">${esc(nb(x.name))}</span><span class="d">${esc(x.work)}</span></td><td class="c">${siteDotOf(x)}</td><td class="c">${esc(x.entry || '—')}</td><td class="c">${esc(x.exit || '—')}</td><td class="c">${badge(x.st, x.why)}</td></tr>`).join('')}</tbody></table></div>
      ${SITE_LEGEND}` : ''}</section>`;

    // Workers, Equipment, Materials: theirs, then those of the suppliers they brought in (and theirs, all the way down)
    const below = []; for (let q = subs.slice(); q.length;) { const x = q.shift(); if (below.includes(x) || x === s) continue; below.push(x); q.push(...M.sups.filter((y) => y.by === x.name)); }
    const belowNames = below.map((x) => x.name);
    const ITEMS = {
      workers: { area: 'workers', mx: 'workers', all: M.workers, col: 'Worker', sub: (w) => w.role, one: 'worker', many: 'workers', noun: 'workers', plural: 'Workers' },
      equipment: { area: 'equipment', mx: 'equipment', all: M.equipment, col: 'Machine', sub: (m) => m.ref, one: 'machine', many: 'machines', noun: 'machines', plural: 'Equipment' },
      materials: { area: 'materials', mx: 'products', all: M.materials, col: 'Material', sub: (m) => m.ref, one: 'material', many: 'materials', noun: 'materials', plural: 'Materials' },
    };
    const theirs = (I) => I.all.map((x, k) => ({ x, k })).filter(({ x }) => x.sup === s.name);
    const cellOf = (I, x) => (x2) => `<span class="n">${esc(x2.name)}</span><span class="d">${esc(I.sub(x2) || '')}</span>`;
    // Overview: theirs as a matrix, a column per kind of document (as Documents has them), a dot for the worst of it
    const itemMx = (I) => {
      const l = theirs(I);
      if (!l.length) return none(`${esc(nb(s.name))} has no ${I.many} on this project.`);
      const codes = reqOf(I.area, true), X = window.CMDocMatrix && window.CMDocMatrix.group ? window.CMDocMatrix.group(I.mx, codes.map((c) => ({ code: c, name: docName(c), section: secOfCode(c) }))) : [];
      const all = l.map((o) => Object.assign({ st: o.x.st }, o)), shown = all.filter((o) => f.mst === 'all' || o.st === f.mst);
      const dot = (x, c) => {
        const ds = (x.docs || []).filter((d) => c.codes.includes(d.code));
        if (!ds.length) return '<td class="c"><span class="cd-dash" title="Not asked of this one">&mdash;</span></td>';
        const w = Math.max(...ds.map((d) => DOC_RANK[d.status])), tip = ds.map((d) => `${esc(d.name)}: ${DOC_ST[d.status][0]}`).join(' &middot; ');
        return `<td class="c"><span class="cd-dot is-${DOC_TONE[w]}" title="${tip}"></span><span class="sr-only">${c.name}: ${tip}</span></td>`;
      };
      const rowsH = shown.map(({ x, k }) => `<tr${itemTr(I.area, k, x)}><td><span class="n">${esc(x.name)}</span><span class="d">${esc(I.sub(x) || '')}</span></td>${X.map((c) => dot(x, c)).join('')}<td>${badge(x.st, x.why)}</td></tr>`).join('')
        || `<tr><td colspan="${X.length + 2}" class="pjp-none co-tbl-empty">No ${I.many} with that status.</td></tr>`;
      const lg = [['ok', 'Valid'], ['pend', 'Expiring'], ['bad', 'Missing or expired']].map(([c, t]) => `<span><span class="cd-dot is-${c}"></span>${t}</span>`).join('');
      return `<div class="pjp-tools pjp-tools-stack"><div class="pjp-tools-l">${qBox(`sp-mx-${I.area}`, `Search by name or ${I.area === 'workers' ? 'role' : I.area === 'equipment' ? 'serial number' : 'batch'}`)}</div>${filterOf(all, `Their ${I.many} by status`, 'mst')}</div>
        <div class="co-card co-tbl-card pjs-mx-wrap"><table class="co-tbl cd-tbl cd-matrix${I.area === 'workers' ? ' cd-matrix-cats' : ''}" data-tq-for="sp-mx-${I.area}"><thead><tr><th>${I.col}</th>${X.map((c) => `<th class="c">${c.name}</th>`).join('')}<th>Overall</th></tr></thead><tbody>${rowsH}</tbody></table></div>
        <p class="cd-legend">${lg}<span><span class="cd-dash">&mdash;</span>Not asked of them</span></p>`;
    };
    // On site: theirs, their days on it and whether they're there today, and how their documents stand
    const itemSite = (I) => {
      const l = theirs(I).sort((u, v) => byWorst(u.x, v.x)), kind = I.area === 'workers' ? null : I.area, stays = I.area === 'materials';
      if (!l.length) return none(`${esc(nb(s.name))} has no ${I.many} on this project.`);
      const site = (x) => { const d = wkSite(x, kind); return `<td class="c">${siteDotOf(d, stays)}</td><td>${esc(d.entry || '—')}</td>${stays ? '' : `<td>${esc(d.exit || '—')}</td>`}`; };
      const head = stays ? `<th style="width:30%">${I.col}</th><th class="c" style="width:12%">On site</th><th style="width:16%">Entry date</th><th style="width:14%">Documents valid</th><th style="width:28%">Status</th>`
        : `<th style="width:24%">${I.col}</th><th class="c" style="width:10%">On site</th><th style="width:13%">Entry date</th><th style="width:13%">End date</th><th style="width:12%">Documents valid</th><th style="width:28%">Status</th>`;
      return `${qTools(`sp-${I.area}`, `Search by name or ${I.area === 'workers' ? 'role' : I.area === 'equipment' ? 'serial number' : 'batch'}`)}<div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl pjs-tbl pjs-wk" data-tq-for="sp-${I.area}"><thead><tr>${head}</tr></thead><tbody>
        ${l.map(({ x, k }) => `<tr${itemTr(I.area, k, x)}><td><span class="n">${esc(x.name)}</span><span class="d">${esc(I.sub(x) || '')}</span></td>${site(x)}<td>${valid(x)}</td><td>${badge(x.st, x.why)}</td></tr>`).join('')}</tbody></table></div>${legendOf(stays)}`;
    };
    const itemTab = (key) => {
      const I = ITEMS[key], theirSubs = I.all.filter((x) => belowNames.includes(x.sup)), Their = `Their ${I.many === 'machines' ? 'equipment' : I.many}`;
      const forAll = ofArea(I.area).filter((d) => /^All their /.test(d.of));
      const subsHead = `<div class="co-sub-head pjs-grp"><h3 class="eyebrow">Their suppliers&rsquo; ${I.many === 'machines' ? 'equipment' : I.many}</h3></div>`;
      if (!reqIn(I.area).length) return none(`${esc(p.name)} asks nothing of ${I.many}.`);
      return `${subSeg()}${sub() === 'site'
        ? `<div class="co-sub-head pjs-grp pjs-grp-first"><h3 class="eyebrow">${Their}</h3></div>${itemSite(I)}${below.length ? subsHead + siteList(theirSubs, I.col, cellOf(I), I.noun) : ''}`
        : `<div class="co-sub-head pjs-grp pjs-grp-first"><h3 class="eyebrow">${Their}</h3></div>${itemMx(I)}${forAll.length ? `<div class="co-sub-head pjs-grp"><h3 class="eyebrow">For all their ${I.area === 'materials' ? 'products and materials' : I.area}</h3></div>${docRows(forAll, false, `sp-${I.area}-all`)}` : ''}${below.length ? subsHead + listPanel(theirSubs, I.plural, I.col, cellOf(I), I.noun) : ''}`}`;
    };
    SPP = {
      tabs: () => [['overview', 'Overview'], ['company', 'Company documents', ofArea('company').length], ['suppliers', 'Suppliers', subs.length], ['workers', 'Workers', theirs(ITEMS.workers).length], ['equipment', 'Equipment', theirs(ITEMS.equipment).length], ['materials', 'Materials', theirs(ITEMS.materials).length]],
      overview: matrix, company: compTab, suppliers: supsTab, workers: () => itemTab('workers'), equipment: () => itemTab('equipment'), materials: () => itemTab('materials'),
    };
    go(tabFromHash());
  };

  // ==== one worker on your project (project.html?id=&wk=): who they are, and their documents on it ====
  // the crumbs as the supplier page's, with the supplier they work for (and whoever brought it in) a step each
  const wkId = new URLSearchParams(location.search).get('wk');
  const paintWorker = (w) => {
    const sup = M.sups.find((x) => x.name === w.sup);
    const chain = []; for (let x = sup; x && chain.length < 6;) { if (chain.includes(x)) break; chain.unshift(x); x = x.by ? M.sups.find((y) => y.name === x.by) : null; }
    document.title = `${w.name} · ${p.name} · C-MORE`;
    const SEP = '<span aria-hidden="true">/</span>';
    const trail = document.getElementById('pjp-crumb'); if (trail && trail.parentElement) trail.parentElement.innerHTML = `${CRUMB0}${SEP}<a href="${PAGE}?id=${encodeURIComponent(p.id)}#workers">${esc(p.name)}</a>${chain.map((x) => `${SEP}<a href="${supHref(x.id)}">${esc(nb(x.name))}</a>`).join('')}${SEP}<span aria-current="page">${esc(w.name)}</span>`;
    const back = document.querySelector('.eco-crumbs-back'); if (back) { back.href = sup ? supHref(sup.id) : `${PAGE}?id=${encodeURIComponent(p.id)}#workers`; back.setAttribute('aria-label', `Back to ${sup ? sup.name : p.name}`); }
    const docs = (w.docs || []).slice().sort((a, b) => DOC_RANK[b.status] - DOC_RANK[a.status]);
    PJD['wk-docs'] = docs.map((d) => drawerDoc(d, sup, w));
    const nOk = docs.filter((d) => !DOC_RANK[d.status]).length;
    const fact = (t, v, sm) => `<div><dt>${t}</dt><dd>${v}${sm ? `<small>${sm}</small>` : ''}</dd></div>`;
    head.classList.add('pjh');
    head.innerHTML = `<span class="eyebrow">Worker on ${esc(p.name)}</span>
      <div class="pjh-id"><h1 class="co-name">${esc(w.name)}</h1><p class="co-subtle">${esc(w.role)}${w.own ? ` &middot; <a class="co-link" href="company-details.html?area=workers&amp;worker=${w.i}">See their full profile</a>` : ''}</p></div>
      <dl class="pjh-facts">
        ${fact('Status', badge(w.st), esc(w.why))}
        ${fact('Works for', sup ? `<a class="co-link" href="${supHref(sup.id)}">${esc(nb(sup.name))}</a>` : RO ? esc(nb(ME)) : 'You', sup ? (sup.by ? `Brought in by ${esc(nb(sup.by))}` : RO ? 'Direct supplier' : 'Your supplier') : RO ? '' : esc(ME))}
        ${(() => { const d = wkSite(w); return sup ? fact('On site', esc(d.entry || '—'), `to ${esc(d.exit || '—')}`) : fact('On site', p.deadline ? `Until ${esc(p.deadline)}` : '—', 'The whole project'); })()}
        ${fact('Documents', docs.length ? `${nOk} of ${docs.length}` : '—', docs.length ? 'Valid' : 'None asked for')}
      </dl>`;
    body.innerHTML = `<section class="pjs-sec"><div class="co-sec-head co-sec-head-stack"><h2 class="co-h-l">Their documents on this project</h2><p class="co-muted">${docs.length ? `What ${esc(p.name)} asks of each worker, the ones to chase first.` : `${esc(p.name)} asks nothing of each worker. Change that in <a class="co-link" href="project.html?id=${encodeURIComponent(p.id)}#required">Documents required</a>.`}</p></div>
      ${docs.length ? `${qTools('wk-docs', 'Search documents')}<div class="co-card co-tbl-card"><table class="co-tbl pjp-tbl pjs-tbl" data-tq-for="wk-docs"><thead><tr><th style="width:52%">Document</th><th style="width:24%">Expiration date</th><th style="width:24%">Status</th></tr></thead><tbody>
      ${docs.map((d, k) => `<tr${docTr('wk-docs', k, d)}><td><span class="n">${esc(d.name)}</span><span class="d">${esc(d.code)}</span></td><td>${d.exp ? (DM ? DM.expHtml(d.exp) : esc(d.exp)) : '<span class="cd-dash">&mdash;</span>'}</td><td><span class="co-badge ${DOC_ST[d.status][1]}">${DOC_ST[d.status][0]}</span></td></tr>`).join('')}</tbody></table></div>` : ''}</section>`;
    applySort(body); applyTQ(body); applyGrps(body);
  };

  // ---- painting ----
  const panel = () => (SPP || (own ? OWNER : SUPPLIER))[tab]();
  let reqPick = null;
  const paint = (focus) => {
    // editing the project: only its documents required, with their own tabs (an area each), in place of the project's
    reqPick = null;
    body.innerHTML = editing ? `<div id="pjp-panel" class="pjp-editing">${OWNER.required()}</div>` : `${segOf()}<div id="pjp-panel" role="tabpanel" aria-labelledby="pjp-t-${tab}">${panel()}</div>`;
    if (editing && RQ) {
      const was = [...REQ].sort().join();
      reqPick = RQ.picker(body.querySelector('#pjp-req'), { country: p.country || 'Portugal', selected: REQ.slice(), id: p.id, onChange: (c) => {
        const t = body.querySelector('[data-req-said]'); if (!t) return;
        const changed = [...c].sort().join() !== was; t.textContent = changed ? `${pl(c.length, 'document')} asked for, from ${REQ.length}. Save to apply it to the project.` : 'No changes yet.';
      } });
    }
    applySort(body); applyTQ(body); applyGrps(body);
    if (focus) { const b = body.querySelector(focus); if (b) b.focus({ preventScroll: true }); }
  };
  const go = (k, focus) => {
    const keys = TABS().map((t) => t[0]); if (!keys.includes(k)) k = keys[0];
    if (k !== tab) { f.st = 'all'; f.sup = ''; f.mst = 'all'; }
    tab = k; history.replaceState(null, '', `${location.pathname}${location.search}${k === keys[0] ? '' : '#' + k}`);
    paint(focus);
  };

  // a row of the overview's list: its tab, showing that supplier's
  const openTab = (tr) => { go(tr.dataset.openTab); f.sup = tr.dataset.openSup || ''; paint(`[data-tab="${tab}"][role="tab"]`); scrollTo({ top: 0, behavior: 'smooth' }); };

  // ---- the drawers: what to add, what to share ----
  let dw = null, dwKind = null, back = null;
  const toast = (t) => { const el = Object.assign(document.createElement('div'), { className: 'pj-toast', textContent: t }); el.setAttribute('role', 'status'); document.body.appendChild(el); setTimeout(() => el.remove(), 4200); };
  const drawer = (title, sub, inner, foot) => {
    if (!dw) {
      dw = document.createElement('div'); dw.className = 'docd'; dw.hidden = true;
      document.body.appendChild(dw);
      dw.addEventListener('click', (e) => { if (e.target.closest('[data-dx]')) close(); });
      addEventListener('keydown', (e) => { if (e.key === 'Escape' && dw && !dw.hidden) close(); });
    }
    back = document.activeElement;
    dw.innerHTML = `<div class="docd-scrim" data-dx></div><aside class="docd-panel" role="dialog" aria-modal="true" aria-labelledby="pjp-dw-t" tabindex="-1">
      <header class="docd-head"><span class="docd-ico" aria-hidden="true">${SVG(ICO.sup)}</span><div class="docd-t"><h3 id="pjp-dw-t">${title}</h3><p>${sub}</p></div><button type="button" class="dlg-x" data-dx aria-label="Close">${XI}</button></header>
      <div class="docd-body">${inner}</div><footer class="docd-foot">${foot}</footer></aside>`;
    dw.hidden = false; void dw.offsetWidth; dw.classList.add('is-open'); document.documentElement.style.overflow = 'hidden';
    setTimeout(() => { const q = dw.querySelector('.pjp-q') || dw.querySelector('.docd-panel'); q.focus({ preventScroll: true }); }, 40);
  };
  // opened from ALMA's guide (js/project-join.js) for workers, machines or materials: a Skip as well, for
  // someone who brings none (on the project alone, say), so the guide goes on to its next step
  let guideSkip = false;
  const SKIP_B = () => (guideSkip ? '<button type="button" class="link-btn pjp-skip" data-dw-skip>Skip</button>' : '');
  const close = () => {
    if (!dw || dw.hidden) return;
    guideSkip = false;
    dw.classList.remove('is-open'); document.documentElement.style.overflow = '';
    setTimeout(() => { if (!dw.classList.contains('is-open')) dw.hidden = true; }, 320);
    if (back && back.isConnected) back.focus({ preventScroll: true });
    document.dispatchEvent(new CustomEvent('cm-pj-drawer-closed'));
  };
  const pickRow = (key, x, on, dis, sub) => `<li><label class="${on ? 'is-on' : ''}${dis ? ' is-dis' : ''}" data-text="${esc(fold(x.name + ' ' + (x.sub || '')))}"><input type="checkbox" data-pick="${esc(key)}"${on ? ' checked' : ''}${dis ? ' disabled' : ''}><span class="t"><span class="n">${esc(nb(x.name))}</span><span class="d">${esc(sub)}</span></span>${x.badge || ''}</label></li>`;
  const openPick = (what, pre) => {
    dwKind = what; if (dw) delete dw.dataset.tried;
    let rows, title, sub;
    if (what === 'suppliers') {
      const on = new Set(team.subs.map((s) => s.id).concat(own && M ? M.sups.concat(M_INVS).map((s) => s.id) : []));
      rows = (S ? S.list() : []).filter((s) => s.status !== 'invited').map((s) => pickRow(s.id, { name: s.name, sub: (s.services || []).join(' ') }, on.has(s.id), on.has(s.id), on.has(s.id) ? 'On this project already' : [(s.services || [])[0], s.city].filter(Boolean).join(' · '))).join('');
      title = 'Add your suppliers'; sub = `They&rsquo;re notified, and see this project&rsquo;s ID, name, client and region.`;
    } else {
      const T = TEAM[what], on = new Set(team[T.key].map((x) => x.i));
      rows = T.list().map((x) => { const d = docsOf(T.kind, x.i); return pickRow(String(x.i), Object.assign({ badge: d.length ? badge(stOf(d)) : '' }, x), on.has(x.i), on.has(x.i), on.has(x.i) ? 'On this project already' : x.sub); }).join('');
      title = `Add ${T.many}`; sub = `Pick them, then choose what ${esc(nb(p.client))} can see and download of each.`;
    }
    // the search as every other one (.co-search): the icon, and what it looks through
    const ph = what === 'suppliers' ? 'Search by name or work' : `Search by name or ${what === 'workers' ? 'role' : what === 'equipment' ? 'serial number' : 'reference'}`;
    drawer(title, sub, `${rows ? `<label class="co-search pjp-dq">${QI}<input type="search" class="pjp-q" placeholder="${ph}" aria-label="${ph}" autocomplete="off"></label><ul class="pjp-pick">${rows}</ul><p class="pjp-none" data-pick-none hidden>Nothing matches that.</p>` : '<p class="pjp-none">Nothing to add yet.</p>'}`,
      `<span data-pick-n>None selected</span><span class="pjp-foot-r">${SKIP_B()}<button type="button" class="btn btn-quiet btn-sm" data-dx>Cancel</button><button type="button" class="btn btn-primary btn-sm" data-do-next disabled>Next</button></span>`);
    // back from Consents: the ones picked, still picked
    if (pre) pre.forEach((k) => { const c = dw.querySelector(`[data-pick="${CSS.escape(k)}"]`); if (c) c.checked = true; });
    count();
  };
  // ---- Share project: 1. who (by email), 2. on, what they can do ----
  // your ecosystem: your suppliers on C-MORE (each once). Clients aren't offered: a project is shared with suppliers
  const shrEco = () => {
    const by = new Map();
    (S ? S.list() : []).filter((s) => s.status !== 'invited').forEach((s) => by.set(fold(s.name), { id: `sup:${s.id}`, name: s.name, sub: [(s.services || [])[0], s.city].filter(Boolean).join(' · '), find: [(s.services || []).join(' '), s.city].join(' '), sup: true, cli: false, supId: s.id }));
    return [...by.values()].sort((a, b) => a.name.localeCompare(b.name));
  };
  let shrPicked = new Set(), shrStep = 1;
  const EMAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/;
  let shrMails = [];
  // each address entered: a row in the list under the box (a wrong one in red), Remove to take it off
  const shrPill = (m) => { const ok = EMAIL_RE.test(m); return `<li${ok ? '' : ' class="is-bad"'}><span class="t"><span class="n">${esc(m)}</span>${ok ? '' : '<span class="d">Not an email address</span>'}</span><button type="button" class="link-btn" data-shr-x="${esc(m)}" aria-label="Remove ${esc(m)}">Remove</button></li>`; };
  const shrCount = () => {
    if (!dw) return;
    dw.querySelectorAll('[data-shr-pick]').forEach((c) => { c.closest('label').classList.toggle('is-on', c.checked); if (c.checked) shrPicked.add(c.dataset.shrPick); else shrPicked.delete(c.dataset.shrPick); });
    const cos = shrPicked.size, ok = shrMails.filter((m) => EMAIL_RE.test(m)).length, bad = shrMails.length - ok;
    const n = dw.querySelector('[data-shr-n]'), go = dw.querySelector('[data-shr-next]'), hint = dw.querySelector('[data-shr-hint]');
    if (n) n.textContent = cos || ok ? [cos && pl(cos, 'company', 'companies'), ok && pl(ok, 'address', 'addresses')].filter(Boolean).join(' and ') : 'No addresses yet';
    // nothing yet (or a wrong address): Next looks off (aria-disabled, so a click still reaches us and says why)
    if (go) go.setAttribute('aria-disabled', String(!(cos || ok) || !!bad));
    if (n) n.classList.remove('pjp-err');
    if (hint) { hint.classList.toggle('is-err', !!bad); hint.textContent = bad ? `${bad === 1 ? 'One isn’t an email address' : `${bad} aren’t email addresses`}. Fix or remove ${bad === 1 ? 'it' : 'them'} to share.` : 'Press Enter or Add after each one. You can paste several at once.'; }
  };
  const shrPaint = () => { const b = dw && dw.querySelector('[data-shr-chips]'); if (b) b.innerHTML = shrMails.map(shrPill).join(''); shrCount(); };
  // what's typed, as addresses: split on commas, semicolons and spaces; each once
  const shrTake = (inp) => {
    const add = inp.value.split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
    if (!add.length) return;
    add.forEach((m) => { if (!shrMails.includes(m)) shrMails.push(m); });
    inp.value = ''; shrPaint(); inp.focus();
  };
  // what a link lets them do, file by file: view it, download it, see what ALMA read on it with her
  // citations; each on its own. Kept for the link (localStorage cm-share-link, by project, files by key):
  // VexCivil's page (shared.html) follows it. A file's key: company:<code>, or <kind>:<i>:<code>
  // ---- a word first, in the dialog of js/project-req.js: { t, p, ok, red, input: { v, label }, go(value) }.
  // go returns an error to show under the box (and stays), or nothing (and it closes) ----
  let askDlg = null, askBack = null, askO = null;
  const askShut = () => { askDlg.hidden = true; document.documentElement.classList.remove('dlg-open'); askO = null; if (askBack && askBack.isConnected) askBack.focus(); };
  const ask = (o) => {
    if (!askDlg) {
      askDlg = document.createElement('div');
      askDlg.className = 'dlg'; askDlg.hidden = true; askDlg.style.zIndex = '115'; // over the Share drawer (.docd, 110)
      askDlg.innerHTML = `<div class="dlg-scrim" data-ask-x></div><div class="dlg-card" role="alertdialog" aria-modal="true" aria-labelledby="ask-dlg-t" aria-describedby="ask-dlg-p">
        <button type="button" class="dlg-x" data-ask-x aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        <div class="dlg-head"><h2 id="ask-dlg-t"></h2><p id="ask-dlg-p"></p><div class="ask-in" hidden><input type="text" inputmode="email" autocomplete="off" class="ask-box" data-ask-in><p class="shr-hint is-err" data-ask-err></p></div></div>
        <div class="dlg-foot is-center"><span class="dlg-btns"><button type="button" class="btn btn-quiet" data-ask-x>Cancel</button><button type="button" class="btn btn-primary" data-ask-go></button></span></div></div>`;
      document.body.appendChild(askDlg);
      const go = () => { const o = askO; if (!o) return; const inp = askDlg.querySelector('[data-ask-in]'); const err = o.go(o.input ? inp.value.trim() : undefined); if (err) { askDlg.querySelector('[data-ask-err]').textContent = err; inp.focus(); return; } askShut(); };
      askDlg.addEventListener('click', (e) => { if (e.target.closest('[data-ask-go]')) { go(); return; } if (e.target.closest('[data-ask-x]')) askShut(); });
      askDlg.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); askShut(); } else if (e.key === 'Enter' && e.target.matches('[data-ask-in]')) { e.preventDefault(); go(); } });
    }
    askO = o; askBack = document.activeElement;
    askDlg.querySelector('#ask-dlg-t').textContent = o.t; askDlg.querySelector('#ask-dlg-p').textContent = o.p;
    const b = askDlg.querySelector('[data-ask-go]'); b.textContent = o.ok; b.classList.toggle('is-danger', !!o.red);
    b.style.cssText = o.red ? 'background:var(--color-critical);border-color:var(--color-critical);color:#fff' : '';
    const box = askDlg.querySelector('.ask-in'), inp = askDlg.querySelector('[data-ask-in]'); box.hidden = !o.input; askDlg.querySelector('[data-ask-err]').textContent = '';
    if (o.input) { inp.value = o.input.v || ''; inp.setAttribute('aria-label', o.input.label); }
    askDlg.hidden = false; document.documentElement.classList.add('dlg-open');
    setTimeout(() => { if (o.input) { inp.focus(); inp.select(); } else askDlg.querySelector('.btn[data-ask-x]').focus(); }, 30);
  };
  // prototype only: the last step's "Reset to demo" puts the links back as they start (São João Hospital,
  // sent to VexCivil with the demo's files; nothing else shared)
  const askReset = () => ask({ t: 'Reset what’s shared by link?', p: 'Prototype only. Every project shared by email goes back to the demo’s: VexCivil sees São João Hospital, east wing only, with its demo documents. This can’t be undone.', ok: 'Reset', red: true,
    go: () => { try { localStorage.removeItem('cm-share-link'); localStorage.removeItem('cm-share-last'); } catch (er) {} close(); paint(); toast('Shared links are back to the demo’s: São João Hospital only.'); } });
  const SHR_KEY = 'cm-share-link', SHR_K = [['view', 'View'], ['dl', 'Download'], ['cite', 'ALMA']];
  // sharing again starts from what's shared already (São João: the demo's share), so what you turn on adds to it
  // editing one address (a row of Who it's shared with): its own; else the latest sent (São João: the demo's)
  let shrEdit = null;
  const shrSaved = () => (shrEdit ? shRcps(p.id).find((x) => x.email === shrEdit) : shLatest(p.id) || shRcps(p.id).slice().sort((a, b) => b.sent - a.sent)[0]) || null;
  let shrFile = new Map();
  // your valid files on the project, as the link shows them: the company's the project asks for, then each
  // worker's, machine's and material's of yours on it (not off site)
  // your suppliers on the project and their valid documents, by category: on your own project the ones on
  // it (not those invited), with the workers, machines and materials each brings; on a client's project
  // the ones you added, with what their consents let you see (js/suppliers.js). Each document: what the
  // link keeps of it for the page that shows it (shared.html)
  const SHR_CATS = [['company', 'Company documents'], ['workers', 'Workers', 'worker'], ['equipment', 'Equipment', 'machine'], ['materials', 'Materials', 'material']];
  const shrSupList = () => {
    const ok = (d) => d.status === 'valid', sec = (c) => (CAT[c] && CAT[c].section ? CAT[c].section.en : '');
    const doc = (d, item) => ({ code: d.code, name: plain(d.name || docName(d.code)), section: plain(d.section || sec(d.code)), exp: /^\d/.test(d.exp || '') ? d.exp : '', item: item || '' });
    if (own && M) return M.sups.slice().sort((a, b) => a.name.localeCompare(b.name)).map((x) => ({ id: x.id, name: x.name, sub: x.by ? `Brought in by ${nb(x.by)}` : x.work,
      cats: SHR_CATS.map(([k, l, one]) => {
        if (k === 'company') return { k, l, docs: supDocs(x).filter((d) => (d.area === 'company' || d.area === 'project') && ok(d)).map((d) => doc(d)) };
        const its = M[k].filter((y) => y.sup === x.name);
        return { k, l, what: its.length ? pl(its.length, one) : '', docs: its.flatMap((y) => (y.docs || []).filter(ok).map((d) => doc(d, y.name))) };
      }) }));
    if (own || !S || !team) return [];
    const CATOF = { 'Workers on site': 'workers', 'Equipment on site': 'equipment' };
    return team.subs.map((t) => S.byId(t.id)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)).map((x) => {
      const seen = [...new Map(x.consents.filter((c) => c.state === 'given' && (!c.project || c.project === p.name)).flatMap((c) => c.docs).filter((d) => ok(d) && !(Date.parse(d.valid) < Date.now())).map((d) => [d.code, d])).values()];
      const t = team.subs.find((y) => y.id === x.id) || {};
      return { id: x.id, name: x.name, sub: PJ.workText(t) || (x.services || [])[0] || '', cats: SHR_CATS.map(([k, l]) => ({ k, l, docs: seen.filter((d) => (CATOF[d.cat] || 'company') === k).map((d) => doc({ code: d.code, name: d.name, section: d.section, exp: d.valid })) })) };
    });
  };
  const shrFiles = () => {
    const until = (e) => { const x = plain(e || ''); return x && x !== '—' ? (/^\d/.test(x) ? `Valid until ${x}` : x) : 'No expiry'; };
    const comp = compDocs().filter((d) => d.status === 'valid').map((d) => ({ key: `company:${d.code}`, n: plain(d.name), d: until(d.exp) }));
    const out = [{ id: 'company', title: 'Company documents', noun: 'company', cards: comp.length ? [{ id: 'company', title: nb(ME), sub: 'Your company', files: comp }] : [] }];
    [[TEAM.workers, 'Worker documents', 'workers’'], [TEAM.equipment, 'Equipment documents', 'machines’'], [TEAM.materials, 'Material documents', 'materials’']].forEach(([T, title, noun]) => {
      const on = ((team && team[T.key]) || []).filter((x) => !x.off);
      out.push({ id: T.kind, title, noun, one: T.one, many: T.many, cards: on.map((x) => { const [n, sub] = nameOf(T.kind, x.i); return { id: `${T.kind}-${x.i}`, title: plain(n), sub: plain(sub || ''), files: docsOf(T.kind, x.i).filter((d) => d.status === 'valid').map((d) => ({ key: `${T.kind}:${x.i}:${d.code}`, n: plain(d.name), d: until(d.exp) })) }; }).filter((c) => c.files.length) });
    });
    // your suppliers on it: which of them they see, and of each, its company documents and the workers,
    // machines and materials it brings, a switch set each (all its workers at once, not one by one)
    const SL = shrSupList();
    if (SL.length) out.push({ id: 'sups', title: 'Supplier documents', noun: 'suppliers’', one: 'supplier', many: 'suppliers', cards: SL.map((x) => {
      const fl = x.cats.filter((c) => c.docs.length);
      return { id: `sup-${x.id}`, title: nb(x.name), sub: x.sub, total: fl.reduce((n, c) => n + c.docs.length, 0), files: fl.map((c) => ({ key: `sup:${x.id}:${c.k}`, n: c.l, d: [c.what, pl(c.docs.length, 'document')].filter(Boolean).join(' · ') })) };
    }).filter((c) => c.files.length) });
    return out.filter((a) => a.cards.length);
  };
  const shrDefault = (key) => { const v = shrSaved(); if (v && v.files) { const f = v.files[key] || ''; return { view: f[0] === '1', dl: f[1] === '1', cite: f[2] === '1' }; } return { view: false, dl: false, cite: false }; };
  const shrOf = (key) => { if (!shrFile.has(key)) shrFile.set(key, shrDefault(key)); return shrFile.get(key); };
  const shrIn = (g, k) => [...dw.querySelectorAll(`${g === 'area' ? '.docd-body' : `[data-shr-g="${g}"]`} [data-shr-f][data-shr-k="${k}"]`)];
  const shrCanPaint = () => {
    if (!dw) return;
    dw.querySelectorAll('[data-shr-f]').forEach((b) => b.setAttribute('aria-checked', String(!!shrOf(b.dataset.shrF)[b.dataset.shrK])));
    dw.querySelectorAll('[data-shr-all]').forEach((b) => {
      const l = shrIn(b.dataset.shrAll, b.dataset.shrK), n = l.filter((x) => x.getAttribute('aria-checked') === 'true').length;
      b.setAttribute('aria-checked', n === l.length && n ? 'true' : n ? 'mixed' : 'false'); b.classList.toggle('is-mixed', !!n && n < l.length);
    });
    const h = dw.querySelector('[data-shr-can-hint]'); if (h) { h.textContent = ''; h.classList.remove('is-err'); }
  };
  // step 1: who, by email only (a project is shared by link; no companies to pick)
  const shrWho = () => {
    shrStep = 1;
    dw.querySelector('#pjp-dw-t').innerHTML = `Share ${esc(p.name)}`;
    dw.querySelector('.docd-t p').innerHTML = 'Who gets a link to it, by email. Then choose what they can see.';
    dw.querySelector('.docd-body').innerHTML = `<section class="pjp-cs shr-cs"><header><span class="t"><span class="n">Email addresses</span><span class="d">No account needed. Each gets an email with a link to the project, showing only what you share.</span></span></header>
        <div class="shr-box"><div class="shr-add"><input id="shr-in" class="shr-in" type="text" inputmode="email" autocomplete="off" placeholder="name@company.com" aria-label="Email address" aria-describedby="shr-hint" data-shr-in><button type="button" class="btn btn-quiet btn-sm" data-shr-add>Add</button></div>
        <p class="shr-hint" id="shr-hint" data-shr-hint></p></div><ul class="shr-list" data-shr-chips aria-label="Addresses added"></ul></section>`;
    dw.querySelector('.docd-foot').innerHTML = `<span data-shr-n>No addresses yet</span><span class="pjp-foot-r"><button type="button" class="btn btn-quiet btn-sm" data-dx>Cancel</button><button type="button" class="btn btn-primary btn-sm" data-shr-next aria-disabled="true">Next</button></span>`;
    shrPaint();
    dw.querySelector('.docd-body').scrollTop = 0;
  };
  // step 2: what they can do (everyone picked, the same)
  // steps 2 on: what they can do, an area a step (company, workers, equipment, materials: those with
  // valid documents of yours on it), a card each, its file switches and its own all-switches
  let shrAreas = [], shrAt = 0;
  const shrWhat = (at) => {
    shrStep = 2; shrAt = at;
    const eco = shrEco().filter((x) => shrPicked.has(x.id)), mails = shrMails.filter((m) => EMAIL_RE.test(m));
    // each one picked, with a × to take them off (the last one gone: back to step 1)
    const X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7m0-7l-7 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    const chip = (label, attr, v) => shrEdit ? `<span class="co-badge b-neu sty-pill">${esc(label)}</span>` : `<span class="co-badge b-neu sty-pill">${esc(label)}<button type="button" class="sty-x" ${attr}="${esc(v)}" aria-label="Stop sharing with ${esc(label)}">${X}</button></span>`;
    const who = eco.map((x) => chip(nb(x.name), 'data-shr-rm', x.id)).concat(mails.map((m) => chip(m, 'data-shr-rm-mail', m))).join('');
    const whoN = [eco.length && pl(eco.length, 'company', 'companies'), mails.length && pl(mails.length, 'address', 'addresses')].filter(Boolean).join(' and ');
    const A = shrAreas[at], N = 1 + Math.max(1, shrAreas.length), last = at >= shrAreas.length - 1;
    const sw = (key, k, label) => `<button type="button" class="co-sw" role="switch" aria-checked="false" data-shr-f="${esc(key)}" data-shr-k="${k}" aria-label="${esc(label)}"><i></i></button>`;
    const heads = (g, what) => SHR_K.map(([k, l]) => `<span class="pjp-cs-h"><span>${l}</span><button type="button" class="co-sw" role="switch" aria-checked="false" data-shr-all="${g}" data-shr-k="${k}" aria-label="${l}: ${esc(what)}"><i></i></button></span>`).join('');
    const card = (c) => `<section class="pjp-cs shr-fc" data-shr-g="${c.id}" aria-label="${esc(c.title)}"><header><span class="t"><span class="n">${esc(c.title)}</span><span class="d">${esc([c.sub, pl(c.total != null ? c.total : c.files.length, 'document')].filter(Boolean).join(' · '))}</span></span>${heads(c.id, `all of ${c.title}’s documents`)}</header>
      <ul>${c.files.map((f) => `<li><span class="t"><span class="n">${esc(f.n)}</span><span class="d">${esc(f.d)}</span></span>${sw(f.key, 'view', `View ${f.n}, ${c.title}`)}${sw(f.key, 'dl', `Download ${f.n}, ${c.title}`)}${sw(f.key, 'cite', `See what ALMA read on ${f.n}, ${c.title}`)}</li>`).join('')}</ul></section>`;
    // more than one card: one row over them all, for every one at once
    const every = A && A.cards.length > 1 ? `<section class="pjp-cs shr-fc"><header><span class="t"><span class="n">Every ${A.one}</span><span class="d">${pl(A.cards.length, A.one)} · ${pl(A.cards.reduce((n, c) => n + (c.total != null ? c.total : c.files.length), 0), 'document')}</span></span>${heads('area', `every ${A.one}’s documents`)}</header></section>` : '';
    dw.querySelector('#pjp-dw-t').textContent = A ? A.title : 'What they can do';
    dw.querySelector('.docd-t p').innerHTML = shrEdit ? `Step ${at + 1} of ${Math.max(1, shrAreas.length)}. ${A ? `What ${esc(shrEdit)} can do with your ${A.noun} documents on this project: view, download, see what ALMA read.` : 'What they can do with your documents.'}`
      : `Step ${at + 2} of ${N}. ${A ? `What they can do with your ${A.noun} documents on this project: view, download, see what ALMA read.` : 'What they can do with your documents.'} The same for everyone you picked.`;
    dw.querySelector('.docd-body').innerHTML = `<section class="pjp-cs shr-cs"><header><span class="t"><span class="n">${shrEdit ? 'Shared with' : `Sharing with ${esc(whoN)}`}</span><span class="sty-pills">${who}</span></span></header></section>
      ${A ? every + A.cards.map(card).join('') : '<p class="pjp-none">You have no valid documents on this project to share yet. They see the project only.</p>'}
      <p class="shr-hint" data-shr-can-hint></p>`;
    dw.querySelector('.docd-foot').innerHTML = `<span data-shr-n2>${esc(whoN)}</span><span class="pjp-foot-r">${last && !shrEdit ? '<button type="button" class="btn btn-quiet btn-sm" data-shr-reset title="Prototype only">Reset to demo</button>' : ''}${shrEdit && !at ? '<button type="button" class="btn btn-quiet btn-sm" data-dx>Cancel</button>' : '<button type="button" class="btn btn-quiet btn-sm" data-shr-back>Back</button>'}${last ? `<button type="button" class="btn btn-primary btn-sm" data-shr-go>${shrEdit ? 'Save' : 'Share'}</button>` : '<button type="button" class="btn btn-primary btn-sm" data-shr-on>Next</button>'}</span>`;
    shrCanPaint();
    dw.querySelector('.docd-panel').focus({ preventScroll: true });
    dw.querySelector('.docd-body').scrollTop = 0;
  };
  const openShareProject = () => {
    dwKind = 'share'; shrEdit = null; shrMails = []; shrPicked = new Set(); shrFile = new Map();
    drawer(`Share ${esc(p.name)}`, '', '', '');
    shrWho();
  };
  // a row of Who it's shared with: the same steps, for that address alone, from what it has; Save keeps them
  const shrEditOpen = (email) => {
    dwKind = 'share'; shrEdit = email; shrMails = [email]; shrPicked = new Set(); shrFile = new Map();
    drawer(`Share ${esc(p.name)}`, '', '', '');
    shrAreas = shrFiles(); shrWhat(0);
  };
  // ---- a row's ⋮, as Documents' (js/doc-upload.js): Resend (its link sent again, open for another 30 days),
  // Edit email (sent to the new address in its place), Revoke (after a word: the link stops opening) ----
  const shrSet = (email, f) => shPut(p.id, shRcps(p.id).map((x) => (x.email === email ? Object.assign({}, x, f(x)) : x)));
  const shrAct = (k, email) => {
    const until = () => fmt(new Date(Date.now() + SH_DAYS * DAY));
    if (k === 'resend') { shrSet(email, () => ({ sent: Date.now(), revoked: false })); try { localStorage.setItem('cm-share-last', p.id); } catch (e) {} paint(); toast(`The link is sent again to ${email}. It opens until ${until()}.`); return; }
    if (k === 'revoke') { ask({ t: `Revoke ${email}’s link?`, p: `They can’t open ${p.name} with it any more. You can send it again with Resend.`, ok: 'Revoke', red: true, go: () => { shrSet(email, () => ({ revoked: true })); paint(); toast(`${email} can’t open the link any more.`); } }); return; }
    if (k === 'edit') ask({ t: 'Edit the email address', p: `The link is sent to the new address in place of ${email}, with what it can see, open for ${SH_DAYS} days.`, ok: 'Save and send', input: { v: email, label: 'Email address' },
      go: (v) => { v = (v || '').toLowerCase(); if (!EMAIL_RE.test(v)) return 'That isn’t an email address.'; if (v === email) return 'That’s the address it has. Change it, or Cancel.'; if (shRcps(p.id).some((x) => x.email === v)) return `${v} is already on the list.`;
        shrSet(email, () => ({ email: v, sent: Date.now(), revoked: false })); paint(); toast(`The link is sent to ${v} in place of ${email}. It opens until ${until()}.`); } });
  };
  const shrMenu = (() => {
    let m = null, btn = null, cur = null;
    const shut = (back) => { if (!m || m.hidden) return; m.hidden = true; if (btn) { btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('is-on'); if (back && btn.isConnected) btn.focus({ preventScroll: true }); } btn = null; };
    const build = () => {
      m = document.createElement('div'); m.className = 'cd-kmenu'; m.setAttribute('role', 'menu'); m.hidden = true; document.body.appendChild(m);
      m.addEventListener('click', (e) => { const it = e.target.closest('[data-k]'); if (!it) return; const email = cur; shut(); shrAct(it.dataset.k, email); });
      m.addEventListener('keydown', (e) => {
        const its = [...m.querySelectorAll('.cd-km-i')], i = its.indexOf(document.activeElement);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); its[(i + (e.key === 'ArrowDown' ? 1 : its.length - 1)) % its.length].focus(); }
        else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); shut(true); }
      });
      document.addEventListener('click', (e) => { if (!m.hidden && !m.contains(e.target) && !e.target.closest('[data-shr-km]')) shut(); });
      addEventListener('scroll', () => shut(), { passive: true, capture: true });
      addEventListener('resize', () => shut());
    };
    return (b, email) => {
      if (!m) build();
      if (btn === b && !m.hidden) { shut(true); return; }
      shut(); btn = b; cur = email;
      const x = shRcps(p.id).find((y) => y.email === email) || {};
      m.innerHTML = '<button type="button" class="cd-km-i" role="menuitem" data-k="resend">Resend</button><button type="button" class="cd-km-i" role="menuitem" data-k="edit">Edit email</button>'
        + (x.revoked ? '' : '<button type="button" class="cd-km-i" role="menuitem" data-k="revoke">Revoke</button>');
      m.setAttribute('aria-label', b.getAttribute('aria-label')); m.hidden = false;
      b.setAttribute('aria-expanded', 'true'); b.classList.add('is-on');
      const r = b.getBoundingClientRect(), h = m.offsetHeight, up = r.bottom + 6 + h > innerHeight - 8 && r.top - 6 - h > 8;
      m.style.top = `${up ? r.top - 6 - h : r.bottom + 6}px`; m.style.left = `${Math.max(8, r.right - m.offsetWidth)}px`;
      m.querySelector('.cd-km-i').focus({ preventScroll: true });
    };
  })();
  body.addEventListener('click', (e) => {
    const k = e.target.closest('[data-shr-km]'); if (k) { e.stopPropagation(); shrMenu(k, k.dataset.shrKm); return; }
    const r = e.target.closest('[data-shr-row]'); if (r) shrEditOpen(r.dataset.shrRow);
  });
  body.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-shr-row]')) { e.preventDefault(); shrEditOpen(e.target.dataset.shrRow); } });
  document.addEventListener('change', (e) => {
    if (!dw || dwKind !== 'share' || !dw.contains(e.target)) return;
    if (e.target.matches('[data-shr-pick]')) shrCount();
  });
  document.addEventListener('keydown', (e) => {
    if (!dw || !e.target.matches('[data-shr-in]')) return;
    if (e.key === 'Enter' || e.key === ',' || e.key === ';' || (e.key === ' ' && e.target.value.trim())) { e.preventDefault(); shrTake(e.target); return; }
  });
  document.addEventListener('paste', (e) => { if (!dw || !e.target.matches('[data-shr-in]')) return; const t = (e.clipboardData || window.clipboardData).getData('text'); if (!/[\s,;]/.test(t.trim())) return; e.preventDefault(); e.target.value += t; shrTake(e.target); });
  document.addEventListener('focusout', (e) => { if (dw && e.target.matches('[data-shr-in]') && e.target.value.trim() && !(e.relatedTarget && e.relatedTarget.matches('[data-dx], [data-shr-add]'))) shrTake(e.target); });
  document.addEventListener('click', (e) => {
    if (!dw || dwKind !== 'share' || !dw.contains(e.target)) return;
    if (e.target.closest('[data-shr-add]')) { const inp = dw.querySelector('[data-shr-in]'); if (inp.value.trim()) shrTake(inp); else inp.focus(); return; }
    const x = e.target.closest('[data-shr-x]'); if (x) { e.preventDefault(); shrMails = shrMails.filter((m) => m !== x.dataset.shrX); shrPaint(); dw.querySelector('[data-shr-in]').focus(); return; }
    const sw = e.target.closest('[data-shr-f]'); if (sw) { const f = shrOf(sw.dataset.shrF); f[sw.dataset.shrK] = !f[sw.dataset.shrK]; shrCanPaint(); return; }
    // a card's own switch: every file in it on, unless they all are already
    const sa = e.target.closest('[data-shr-all]'); if (sa) { const on = sa.getAttribute('aria-checked') !== 'true'; shrIn(sa.dataset.shrAll, sa.dataset.shrK).forEach((b) => { shrOf(b.dataset.shrF)[sa.dataset.shrK] = on; }); shrCanPaint(); return; }
    if (e.target.closest('[data-shr-back]')) { if (shrStep === 2 && shrAt > 0) shrWhat(shrAt - 1); else shrWho(); return; }
    if (e.target.closest('[data-shr-on]')) { shrWhat(shrAt + 1); return; }
    // step 2 on: a chip's ×, that one off the list; nobody left, back to who
    const rm = e.target.closest('[data-shr-rm], [data-shr-rm-mail]');
    if (rm) {
      if (rm.dataset.shrRm) shrPicked.delete(rm.dataset.shrRm); else shrMails = shrMails.filter((m) => m !== rm.dataset.shrRmMail);
      if (!shrPicked.size && !shrMails.some((m) => EMAIL_RE.test(m))) { shrWho(); return; }
      const top = dw.querySelector('.docd-body').scrollTop; shrWhat(shrAt); dw.querySelector('.docd-body').scrollTop = top;
      const next = dw.querySelector('.shr-cs .sty-x'); if (next) next.focus({ preventScroll: true }); return;
    }
    if (e.target.closest('[data-shr-next]')) {
      const inp = dw.querySelector('[data-shr-in]'); if (inp.value.trim()) shrTake(inp);
      if (dw.querySelector('[data-shr-next]').getAttribute('aria-disabled') === 'true') {
        const n = dw.querySelector('[data-shr-n]'), bad = shrMails.some((m) => !EMAIL_RE.test(m));
        n.textContent = bad ? 'Fix or remove the addresses in red first' : 'Add an email address first'; n.classList.add('pjp-err'); return;
      }
      shrAreas = shrFiles(); shrWhat(0); return;
    }
    if (e.target.closest('[data-shr-reset]')) { askReset(); return; }
    if (e.target.closest('[data-shr-go]')) {
      const keys = shrAreas.flatMap((a) => a.cards.flatMap((c) => c.files.map((f) => f.key))), got = keys.map((k) => [k, shrOf(k)]);
      if (keys.length && !got.some(([, f]) => f.view || f.dl || f.cite)) { const h = dw.querySelector('[data-shr-can-hint]'); h.textContent = 'Nothing is turned on in any step. Turn on at least one, or nothing is shared but the project.'; h.classList.add('is-err'); return; }
      const names = shrEco().filter((c) => shrPicked.has(c.id)).map((c) => nb(c.name)), mails = shrMails.filter((m) => EMAIL_RE.test(m));
      const supsOn = new Set(got.filter(([k, f]) => k.startsWith('sup:') && (f.view || f.dl || f.cite)).map(([k]) => k.split(':')[1])).size;
      const files = Object.fromEntries(got.map(([k, f]) => [k, `${+!!f.view}${+!!f.dl}${+!!f.cite}`]));
      // editing one address: its switches, nothing sent
      if (shrEdit) { shPut(p.id, shRcps(p.id).map((x) => (x.email === shrEdit ? Object.assign({}, x, { files }) : x))); const m = shrEdit; close(); paint(); toast(`What ${m} can see on ${p.name} is saved.`); return; }
      // each address: its own link, sent now, for ${SH_DAYS} days (one already on it: its link with these, sent again)
      if (mails.length) { const now = Date.now(); shPut(p.id, shRcps(p.id).filter((x) => !mails.includes(x.email)).concat(mails.map((m) => ({ email: m, sent: now, files }))), { team: team ? JSON.parse(JSON.stringify(team)) : null }); try { localStorage.setItem('cm-share-last', p.id); } catch (err) {} }
      close(); paint();
      const who = [names.length && (names.length === 1 ? names[0] : pl(names.length, 'company', 'companies')), mails.length && (mails.length === 1 ? mails[0] : pl(mails.length, 'email'))].filter(Boolean).join(' and ');
      toast(`${p.name} is shared with ${who}${supsOn ? `, with ${pl(supsOn, 'of your suppliers', 'of your suppliers').replace(/^1 of your suppliers$/, 'one of your suppliers')}` : ''}.${names.length ? ` ${names.length === 1 ? `${names[0]} sees it in its Projects.` : `The ${names.length} companies see it in their Projects.`}` : ''}${mails.length ? ` ${mails.length === 1 ? `${mails[0]} gets` : `The ${mails.length} addresses each get`} an email with a link to it, open for ${SH_DAYS} days.` : ''}`);
    }
  });
  // step 2, Consents: for each worker picked, the documents this project asks of each worker (set when
  // it was created), and two switches each: share it with the client, let them download it. All off to
  // start with; downloading needs sharing (Download on turns Share on, Share off turns Download off)
  let consentOf = null, consentWas = {}, consentT = null;
  // ---- one of your workers on a client's project: the documents it asks of each worker, in the drawer,
  // each with what the client may see and download of it; Manage sharing opens the panel beside ----
  const DM_ST = (st) => ({ valid: 'valid', expiring: 'expiring', expired: 'expired' })[st] || (DM && DM.RANK[st] > 1 ? 'missing' : DM && DM.RANK[st] === 1 ? 'expiring' : 'valid');
  const onFile = (T, x) => docsOf(T.kind, x.i).map((d) => d.code);
  const consentOn = (T, x) => ({ share: x.share || onFile(T, x), dl: x.dl || [] });
  const openTeamItem = (T, k, at) => {
    const x = team[T.key][k]; if (!x || !window.CMDocDrawer) return;
    const n = plain(nameOf(T.kind, x.i)[0]), file = Object.fromEntries(docsOf(T.kind, x.i).map((d) => [d.code, d]));
    const codes = RO ? Object.keys(file) : reqOf(T.area, true).length ? reqOf(T.area, true) : Object.keys(file);
    if (!codes.length) { toast(`${nb(p.client)} asks nothing of each ${T.one} on this project.`); return; }
    const cl = nb(p.client);
    const list = codes.map((c) => {
      const d = file[c], status = d ? DM_ST(d.status) : 'missing';
      return { _k: `${T.kind}:${x.i}:${c}`, name: plain(d ? d.name : docName(c)), code: c, own: true, status, tag: `<span class="co-badge ${DOC_ST[status][1]}">${DOC_ST[status][0]}</span>`, valid: d && d.exp && d.exp !== '—' ? plain(d.exp) : '',
        note: d ? '' : 'It isn’t in Documents yet. What you allow under Sharing applies as soon as you upload it there.', holder: { name: n, id: `me:${T.id}:${x.i}` }, bar: `Your ${T.one}, on ${p.name}`,
        factsTitle: 'On this project', facts: [['Project', esc(p.name)], ['Client', esc(cl)], ['On site', `${esc(x.entry || p.start || '—')} to ${esc(x.exit || p.deadline || '—')}${x.off ? ' (off site)' : ''}`]],
        link: { href: `company-details.html?${OPEN_IN[T.area]}=${x.i}`, text: 'Open it in Documents' },
        // what ALMA read on it, as Documents shows it
        read: d && window.CMRecordVals ? () => window.CMRecordVals.read(T.kind, x.i, { code: c, name: d.name, exp: d.exp }) : null,
        sharing: () => {
          const on = consentOn(T, team[T.key][k]), yes = (v) => (v ? '<span class="co-badge b-ok">Yes</span>' : '<span class="co-badge b-neu">No</span>');
          return { title: `Sharing with ${cl}`, rows: [['They can see it', yes(on.share.includes(c))], ['They can download it', yes(on.dl.includes(c))]].concat(d ? [] : [['On file', 'Not yet, so nothing to see until you upload it']]), btn: 'Manage sharing', open: () => openSharing(T, k, c) };
        } };
    });
    // opened from the row: all of them at once, each with what ALMA read on it (a document's name opens it alone)
    const sub = plain(nameOf(T.kind, x.i)[1] || '');
    window.CMDocDrawer.open(list, at ? codes.indexOf(at) : -1, { nav: (i, m) => `${n} · ${i + 1} of ${m}`,
      all: { title: n, name: n, sub: [esc(T.one.charAt(0).toUpperCase() + T.one.slice(1)), esc(sub)].filter(Boolean).join(' &middot; '), bar: `Your ${T.one}, on ${p.name}`, drop: teamDrop(T, k, n) } });
  };
  // ALMA above a worker's (machine's, material's) documents in the drawer: files for them alone
  // (js/doc-upload.js 'who:<kind>:<i>'); once saved, the drawer and the tables show them
  const teamDrop = (T, k, n) => {
    // what the project asks of each one goes to ALMA too: the ones Documents doesn't give them yet become theirs once filed
    const x = team[T.key][k], spec = `who:${T.kind}:${x.i}:${reqOf(T.area, true).join(',')}`;
    if (!window.CMUpload || !window.CMUpload.can(spec)) return null;
    const NOUN = { workers: 'Their ID, fitness certificate, training records, insurance.', equipment: 'Its EU declaration, inspection reports, insurance, the operator&rsquo;s licence.', products: 'Its technical sheet, declaration of performance, safety data sheet.' };
    return { aria: `Drop ${n}’s documents on ALMA, or press to browse`,
      html: `<span class="alma-media" aria-hidden="true">${ALMA_FIG}</span><span class="co-drop-w"><span class="eyebrow">ALMA</span><span class="co-drop-t">Drop ${esc(n)}&rsquo;s documents on me.</span><span class="co-muted co-drop-s">${NOUN[T.kind] || ''} I read each one, check it&rsquo;s ${T.kind === 'workers' ? 'theirs' : 'for it'} and file it in Documents. <a href="#">Or browse on your device</a></span></span>`,
      go: (files) => window.CMUpload.open(spec, { files, only: true, onSaved: () => { paint(); openTeamItem(T, k); } }) };
  };
  const openSharing = (T, k, cur) => {
    const x = team[T.key][k], n = plain(nameOf(T.kind, x.i)[0]);
    window.CMDocDrawer.side({
      title: 'Sharing', sub: `${esc(n)} &middot; with ${esc(nb(p.client))}`, bar: `What they can see and download of this ${T.one}&rsquo;s documents`,
      body: csBlock(T, x.i, consentOn(T, x), cur),
      foot: '<span data-cs-n></span><span class="pjp-foot-r"><button type="button" class="btn btn-quiet btn-sm" data-sd-x>Cancel</button><button type="button" class="btn btn-primary btn-sm" data-sd-save>Save</button></span>',
      wire: (el) => {
        csCount(el);
        el.addEventListener('click', (e) => {
          if (csClick(el, e)) return;
          if (!e.target.closest('[data-sd-save]')) return;
          x.share = csGot(el, 'share', x.i); x.dl = csGot(el, 'dl', x.i); save(); paint();
          window.CMDocDrawer.sideClose(); window.CMDocDrawer.redraw();
          toast(`Saved. ${nb(p.client)} can see ${x.share.length} and download ${x.dl.length} of ${n}’s documents.`);
        });
      },
    });
  };
  // a worker's consents card (Consents, and the Sharing panel beside a document): of what the project
  // asks of each worker, a Share and a Download switch each, and the card's own all-switches. on: { share: [codes], dl: [codes] }
  const csBlock = (T, i, on = { share: [], dl: [] }, cur) => {
    const codes = reqOf(T.area, true);
    const sw = (kind, c, name, dis) => `<button type="button" class="co-sw" role="switch" aria-checked="${!dis && on[kind].includes(c)}" data-cs="${kind}" data-cs-w="${i}" data-cs-c="${esc(c)}" aria-label="${kind === 'share' ? 'Share' : 'Allow downloading'} ${esc(name)}"${dis ? ' disabled' : ''}><i></i></button>`;
    {
      const [n, sub] = nameOf(T.kind, +i), file = Object.fromEntries(docsOf(T.kind, +i).map((d) => [d.code, d]));
      const rows = codes.map((c) => {
        const d = file[c], name = plain(d ? d.name : docName(c));
        const st = d ? `<span class="co-badge ${DM.STATUS[d.status][1]}">${DM.STATUS[d.status][0]}</span>` : '<span class="co-badge b-neu">Not on file</span>';
        return `<li${c === cur ? ' class="is-cur"' : ''}><span class="t"><span class="n">${esc(name)}</span><span class="d">${d && d.exp && d.exp !== '—' ? (/^\d/.test(plain(d.exp)) ? `Valid until ${plain(d.exp)}` : plain(d.exp)) : d ? 'No expiry' : 'Applies once it&rsquo;s uploaded in Documents'}</span></span>${st}${sw('share', c, name)}${sw('dl', c, name)}</li>`;
      }).join('');
      // the card's own switches: every document asked for at once, on file or not (it applies once uploaded)
      const none = !codes.length;
      const all = (kind) => `<span class="pjp-cs-h"><span>${kind === 'share' ? 'Share' : 'Download'}</span><button type="button" class="co-sw" role="switch" aria-checked="false" data-cs-all="${kind}" data-cs-w="${i}" aria-label="${kind === 'share' ? 'Share all' : 'Allow downloading all'} of ${esc(plain(n))}&rsquo;s documents"${none ? ' disabled' : ''}><i></i></button></span>`;
      return `<section class="pjp-cs"><header><span class="t"><span class="n">${n}</span><span class="d">${sub}</span></span>${all('share')}${all('dl')}</header>${codes.length ? `<ul>${rows}</ul>` : `<p class="pjp-none">This project asks nothing of each ${T.one}.</p>`}</section>`;
    }
  };
  // what's switched on in a card, for a worker
  const csGot = (root, k, i) => [...root.querySelectorAll(`[data-cs="${k}"][data-cs-w="${i}"][aria-checked="true"]`)].map((b) => b.dataset.csC);
  // a switch pressed in root (Consents, or the Sharing panel): true when it was one of ours
  const csClick = (root, e) => {
    const ca = e.target.closest('[data-cs-all]');
    if (ca && !ca.disabled) {
      // all on unless they're all on already; Download all on shares them all, Share all off stops downloads too
      const k = ca.dataset.csAll, w = ca.dataset.csW, to = ca.getAttribute('aria-checked') !== 'true';
      const set = (kind, v) => root.querySelectorAll(`[data-cs="${kind}"][data-cs-w="${w}"]:not(:disabled)`).forEach((b) => b.setAttribute('aria-checked', String(v)));
      set(k, to);
      if (k === 'dl' && to) set('share', true);
      if (k === 'share' && !to) set('dl', false);
      csCount(root); return true;
    }
    const cs = e.target.closest('[data-cs]');
    if (cs && !cs.disabled) {
      const on = cs.getAttribute('aria-checked') !== 'true', pair = (k) => root.querySelector(`[data-cs="${k}"][data-cs-w="${cs.dataset.csW}"][data-cs-c="${CSS.escape(cs.dataset.csC)}"]`);
      cs.setAttribute('aria-checked', String(on));
      if (cs.dataset.cs === 'dl' && on) pair('share').setAttribute('aria-checked', 'true');
      if (cs.dataset.cs === 'share' && !on) pair('dl').setAttribute('aria-checked', 'false');
      csCount(root); return true;
    }
    return false;
  };
  // step 2 for suppliers: their entry and end dates, within the project's (as on New project); the
  // matrices' On site follows them
  let supPicked = null, supWas = {};
  // and the type of supplier each one is: what they bring to it (as many as apply)
  const STYPES = ['Workers', 'Products and materials', 'Equipment'];
  const styPills = (l) => (l || []).map((t) => `<span class="co-badge b-neu sty-pill">${esc(t)}<button type="button" class="sty-x" data-sty-x="${esc(t)}" aria-label="Remove ${esc(t)}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7m0-7l-7 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></span>`).join('');
  const stySum = (l) => (l && l.length ? `${l.length} of ${STYPES.length} chosen` : 'Choose the types');
  const styOf = (id) => [...dw.querySelectorAll(`[data-sd-type="${CSS.escape(id)}"]:checked`)].map((c) => c.value);
  // the type of supplier's menu: opens under its field, shuts on a click outside or Escape
  const styShut = (except) => document.querySelectorAll('.sty-menu:not([hidden])').forEach((m) => { if (m === except) return; m.hidden = true; m.previousElementSibling.setAttribute('aria-expanded', 'false'); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sty-btn]');
    if (b) { const m = b.nextElementSibling, open = m.hidden; styShut(m); m.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (open) { const c = m.querySelector('input'); if (c) c.focus(); } return; }
    // a pill's ×: that type off, as if unticked in the menu
    const x = e.target.closest('[data-sty-x]');
    if (x) { const card = x.closest('.np-sup, .pjp-cs'), c = card && [...card.querySelectorAll('.sty-menu input')].find((i) => i.value === x.dataset.styX); styShut(); if (c) { c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); const b = card.querySelector('.sty-x') || card.querySelector('[data-sty-btn]'); if (b) b.focus({ preventScroll: true }); } return; }
    if (!e.target.closest('.sty-menu')) styShut();
  });
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; const m = e.target.closest && e.target.closest('.sty-menu'); if (m) { e.stopPropagation(); styShut(); m.previousElementSibling.focus(); } }, true);
  const stySync = (btn, l) => { btn.textContent = stySum(l); btn.classList.toggle('is-empty', !l.length); };
  const supKeep = () => { if (!dw) return; dw.querySelectorAll('[data-sd-in]').forEach((x) => { const [id, k] = x.dataset.sdIn.split('|'); supWas[id] = Object.assign(supWas[id] || {}, { [k]: x.value }); }); (supPicked || []).forEach((id) => { supWas[id] = Object.assign(supWas[id] || {}, { types: styOf(id) }); }); };
  const openSupDates = (picked) => {
    supPicked = picked; dwKind = 'supdates';
    const lo = toIso(p.start), hi = toIso(p.deadline);
    const card = (id) => {
      const s0 = S && S.byId(id), was = supWas[id] || {}, en = was.entry != null ? was.entry : lo, ex = was.exit != null ? was.exit : hi;
      const f = (k, l, v) => `<div class="wk-f"><label for="sd-${esc(id)}-${k}">${l}</label><input class="wk-in" type="date" id="sd-${esc(id)}-${k}" data-sd-in="${esc(id)}|${k}" value="${esc(v)}"${lo ? ` min="${lo}"` : ''}${hi ? ` max="${hi}"` : ''}><span class="wk-err" data-sd-err="${esc(id)}|${k}"></span></div>`;
      const ty = was.types || [], nm = nb(s0 ? s0.name : id);
      const sty = `<div class="sty"><span class="sty-l" id="sd-${esc(id)}-ty">Type of supplier</span><button type="button" class="sty-btn${ty.length ? '' : ' is-empty'}" data-sty-btn aria-haspopup="true" aria-expanded="false" aria-labelledby="sd-${esc(id)}-ty sd-${esc(id)}-ty-b" id="sd-${esc(id)}-ty-b">${stySum(ty)}</button><div class="sty-menu" role="group" aria-labelledby="sd-${esc(id)}-ty" hidden>${STYPES.map((t) => `<label class="sty-o"><input type="checkbox" data-sd-type="${esc(id)}" value="${esc(t)}"${ty.includes(t) ? ' checked' : ''}>${esc(t)}</label>`).join('')}</div></div>`;
      return `<section class="pjp-cs" aria-label="${esc(nm)}"><header><span class="t"><span class="n">${esc(nm)}</span><span class="d">${esc(s0 ? [(s0.services || [])[0], s0.city].filter(Boolean).join(' · ') : '')}</span><span class="sty-pills" data-sd-pills="${esc(id)}">${styPills(ty)}</span></span></header><div class="pjp-sd">${sty}${f('entry', 'Entry date', en)}${f('exit', 'End date', ex)}</div></section>`;
    };
    dw.querySelector('#pjp-dw-t').textContent = 'Type and dates';
    dw.querySelector('.docd-t p').innerHTML = `What each one brings, and when it&rsquo;s on site, within the project&rsquo;s dates: ${esc(p.start || '—')} to ${esc(p.deadline || 'no end date yet')}.`;
    dw.querySelector('.docd-body').innerHTML = picked.map(card).join('');
    dw.querySelector('.docd-foot').innerHTML = `<span></span><span class="pjp-foot-r"><button type="button" class="btn btn-quiet btn-sm" data-sd-back>Back</button><button type="button" class="btn btn-primary btn-sm" data-do-supadd>Add ${pl(picked.length, 'supplier')}</button></span>`;
    dw.querySelector('.docd-panel').focus({ preventScroll: true });
    dw.querySelector('.docd-body').scrollTop = 0;
  };
  const supAdd = () => {
    const lo = toIso(p.start), hi = toIso(p.deadline), errs = [];
    dw.querySelectorAll('[data-sd-err]').forEach((x) => { x.textContent = ''; }); dw.querySelectorAll('[data-sd-in]').forEach((x) => x.classList.remove('is-bad'));
    const v = (id, k) => dw.querySelector(`[data-sd-in="${CSS.escape(id)}|${k}"]`);
    const bad = (id, k, t) => { const x = v(id, k); x.classList.add('is-bad'); dw.querySelector(`[data-sd-err="${CSS.escape(id)}|${k}"]`).innerHTML = t; errs.push(x); };
    supPicked.forEach((id) => {
      const en = v(id, 'entry').value, ex = v(id, 'exit').value;
      if (!en) bad(id, 'entry', 'Choose the entry date.'); else if ((lo && en < lo) || (hi && en > hi)) bad(id, 'entry', 'Within the project&rsquo;s dates.');
      if (!ex) { if (hi) bad(id, 'exit', 'Choose the end date.'); } else if ((lo && ex < lo) || (hi && ex > hi)) bad(id, 'exit', 'Within the project&rsquo;s dates.'); else if (en && ex < en) bad(id, 'exit', 'Before the entry date.');
    });
    if (errs.length) { errs[0].focus(); return; }
    supPicked.forEach((id) => { const s0 = S.byId(id); if (s0) team.subs.push({ id: s0.id, name: s0.name, city: s0.city || '', work: '', types: styOf(id), on: today(), entry: fromIso(v(id, 'entry').value), exit: fromIso(v(id, 'exit').value) }); });
    const n = supPicked.length;
    if (own) toast(n === 1 ? `${nb(S.byId(supPicked[0]).name)} is invited. They’re on the project once they accept.` : `${n} suppliers invited. Each is on the project once they accept.`);
    else toast(n === 1 ? `${nb(S.byId(supPicked[0]).name)} is added and notified.` : `${n} suppliers added. Each one is notified.`);
    supPicked = null; supWas = {}; save(); close(); paint();
  };
  const openConsents = (picked) => {
    consentOf = picked; consentT = TEAM[dwKind];
    const T = consentT;
    dwKind = 'consents';
    dw.querySelector('#pjp-dw-t').textContent = 'Consents';
    dw.querySelector('.docd-t p').innerHTML = `What ${esc(nb(p.client))} can see and download of the documents this project asks of each ${T.one}. All off to start with.`;
    dw.querySelector('.docd-body').innerHTML = picked.map((i) => csBlock(T, i, consentWas[i])).join('');
    dw.querySelector('.docd-foot').innerHTML = `<span data-cs-n></span><span class="pjp-foot-r">${SKIP_B()}<button type="button" class="btn btn-quiet btn-sm" data-cs-back>Back</button><button type="button" class="btn btn-primary btn-sm" data-do-consent>Add ${pl(picked.length, T.one)}</button></span>`;
    csCount(dw);
    dw.querySelector('.docd-panel').focus({ preventScroll: true });
    dw.querySelector('.docd-body').scrollTop = 0;
  };
  const csCount = (root) => {
    // each card's all-switches: on, off, or in between
    root.querySelectorAll('[data-cs-all]').forEach((a) => {
      const l = [...root.querySelectorAll(`[data-cs="${a.dataset.csAll}"][data-cs-w="${a.dataset.csW}"]:not(:disabled)`)], k = l.filter((b) => b.getAttribute('aria-checked') === 'true').length;
      a.setAttribute('aria-checked', !k ? 'false' : k === l.length ? 'true' : 'mixed'); a.classList.toggle('is-mixed', !!k && k < l.length);
    });
    const on = (k) => root.querySelectorAll(`[data-cs="${k}"][aria-checked="true"]`).length, n = root.querySelector('[data-cs-n]');
    if (n) n.textContent = `Sharing ${on('share')}, downloadable ${on('dl')}`;
  };
  const openShare = (key, k) => {
    const T = Object.values(TEAM).find((t) => t.key === key), x = team[key][k], { all, on } = sharedOf(T.kind, x), set = new Set(on.map((d) => d.code));
    dwKind = `share:${key}:${k}`;
    const [n, s] = nameOf(T.kind, x.i);
    const rows = all.map((d) => pickRow(d.code, { name: plain(d.name), badge: `<span class="co-badge ${DM.STATUS[d.status][1]}">${DM.STATUS[d.status][0]}</span>` }, set.has(d.code), false, d.exp && d.exp !== '—' ? `Valid until ${plain(d.exp)}` : 'No expiry')).join('');
    drawer(`What ${esc(nb(p.client))} sees`, `${n} &middot; ${s}`, all.length ? `<div class="pjp-all"><span>${pl(all.length, 'document')} on file for this ${T.one}</span><button type="button" class="link-btn" data-all>Select all</button></div><ul class="pjp-pick">${rows}</ul>` : `<p class="pjp-none">Nothing on file for this ${T.one} yet. Upload it in Documents and it can be shared here.</p>`,
      `<span data-pick-n></span><span class="pjp-foot-r"><button type="button" class="btn btn-quiet btn-sm" data-dx>Cancel</button><button type="button" class="btn btn-primary btn-sm" data-do-share>Save</button></span>`);
    count();
  };
  const count = () => {
    if (!dw) return;
    const n = dw.querySelectorAll('[data-pick]:checked:not(:disabled)').length, el = dw.querySelector('[data-pick-n]'), add = dw.querySelector('[data-do-add], [data-do-next]');
    if (add) {
      // nothing picked: Next / Add look off (aria-disabled, so a click still reaches us); pressed anyway,
      // it says why, in the error red
      const one = dwKind === 'suppliers' ? 'supplier' : TEAM[dwKind].one, many = dwKind === 'suppliers' ? 'suppliers' : TEAM[dwKind].many;
      const left = dw.querySelectorAll('[data-pick]:not(:disabled)').length, tried = !n && dw.dataset.tried === '1';
      add.disabled = false; add.setAttribute('aria-disabled', String(!n));
      el.classList.toggle('pjp-err', tried);
      el.textContent = n ? `${n} selected` : !dw.querySelector('[data-pick]') ? `No ${many} to add yet` : !left ? `Every one of your ${many} is on this project already` : tried ? `No ${one} selected` : '';
    }
    else if (el) { const all = dw.querySelectorAll('[data-pick]').length; el.textContent = `Sharing ${n} of ${all}`; }
    dw.querySelectorAll('.pjp-pick label').forEach((l) => l.classList.toggle('is-on', l.querySelector('input').checked));
  };

  // the supplier who brought one in, a link to their page on this project
  const byLink = (name) => { const x = M && M.sups.find((y) => y.name === name); return x ? `<a class="co-link" href="${supHref(x.id)}">${esc(nb(name))}</a>` : esc(nb(name)); };
  // a supplier's row: its page on this project
  const CRUMB0 = INBOX ? '<a href="my-company.html?filled">My company</a><span aria-hidden="true">/</span><a href="my-company.html?filled#pj-shared">Shared projects</a>' : RO ? (RO_IDS.length > 1 ? '<a href="shared.html">Shared with you</a>' : 'Shared with you') : '<a href="my-company.html?filled">My company</a><span aria-hidden="true">/</span><a href="projects.html">Projects</a>';
  const supHref = (sid) => `${PAGE}?id=${encodeURIComponent(p.id)}&sup=${encodeURIComponent(sid)}`;
  // ---- wiring ----
  // ALMA's drop on a client's project: your documents for it, in her drawer
  body.addEventListener('dragover', (e) => { const d = e.target.closest('#pjs-drop'); if (!d) return; e.preventDefault(); d.classList.add('is-over'); });
  body.addEventListener('dragleave', (e) => { const d = e.target.closest('#pjs-drop'); if (d && !d.contains(e.relatedTarget)) d.classList.remove('is-over'); });
  body.addEventListener('drop', (e) => { const d = e.target.closest('#pjs-drop'); if (!d) return; e.preventDefault(); d.classList.remove('is-over'); if (e.dataTransfer.files.length) supOpen(e.dataTransfer.files); });
  body.addEventListener('click', (e) => { if (e.target.closest('#pjs-drop')) { e.preventDefault(); supOpen(); } });
  body.addEventListener('click', (e) => { if (e.target.closest('[data-pj-tpl]')) { e.preventDefault(); tplPdf(); } });
  body.addEventListener('keydown', (e) => { if (e.target.id === 'pjs-drop' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); supOpen(); } });
  // ALMA's drop on the overview (yours): the same drawer, with its four documents
  body.addEventListener('dragover', (e) => { const d = e.target.closest('#pjo-drop'); if (!d) return; e.preventDefault(); d.classList.add('is-over'); });
  body.addEventListener('dragleave', (e) => { const d = e.target.closest('#pjo-drop'); if (d && !d.contains(e.relatedTarget)) d.classList.remove('is-over'); });
  body.addEventListener('drop', (e) => { const d = e.target.closest('#pjo-drop'); if (!d) return; e.preventDefault(); d.classList.remove('is-over'); if (e.dataTransfer.files.length) supOpen(e.dataTransfer.files); });
  body.addEventListener('click', (e) => {
    if (e.target.closest('#pjo-drop')) { e.preventDefault(); supOpen(); return; }
    // editing: both buttons are the head form's (its fields and the documents required are saved together)
    if (e.target.closest('[data-req-save]')) { const fm = head.querySelector('.pjh-form'); if (fm) fm.requestSubmit(); return; }
    if (e.target.closest('[data-pje-cancel]')) { stopEdit(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
    // Documents required isn't a tab any more: it's in Edit project
    if (e.target.closest('[data-tab="required"]')) { editHead(); const r = body.querySelector('#pjp-panel'); if (r) r.scrollIntoView({ behavior: 'smooth' }); return; }
    const t = e.target.closest('[data-tab]'); if (t) { go(t.dataset.tab, `[data-tab="${t.dataset.tab}"][role="tab"]`); if (t.closest('#pjp-panel')) scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const sb = e.target.closest('[data-sub]'); if (sb) { SUB[tab] = sb.dataset.sub; paint(`[data-sub="${sb.dataset.sub}"]`); return; }
    const ms = e.target.closest('[data-mst]'); if (ms) { f.mst = ms.dataset.mst; paint(`[data-mst="${f.mst}"]`); return; }
    const s = e.target.closest('[data-st]'); if (s) { f.st = s.dataset.st; paint(`[data-st="${f.st}"]`); return; }
    const rs = e.target.closest('[data-inv-resend]');
    if (rs) { const x = M_INVS.find((y) => y.id === rs.dataset.invResend); sinvSet(rs.dataset.invResend, 'pending'); M = ownerModel(); applyReq(); paint(); toast(`Invite sent again to ${nb(x ? x.name : '')}. They’re on the project once they accept.`); const r = document.querySelector(`[data-inv-sup="${CSS.escape(rs.dataset.invResend)}"] .co-badge`); if (r) { r.tabIndex = -1; r.focus({ preventScroll: true }); } return; }
    const a = e.target.closest('[data-add]'); if (a) { consentWas = {}; supWas = {}; openPick(a.dataset.add); return; }
    const sh = e.target.closest('[data-share]'); if (sh) { const [key, k] = sh.dataset.share.split(':'); openShare(key, +k); return; }
    const rm = e.target.closest('[data-rm]');
    if (rm) {
      const [key, k] = rm.dataset.rm.split(':'), x = team[key][+k];
      const name = key === 'subs' ? x.name : plain(nameOf(Object.values(TEAM).find((T) => T.key === key).kind, x.i)[0]);
      team[key].splice(+k, 1); save(); paint('.pj-add'); toast(`${nb(name)} is off this project.`); return;
    }
    const wo = e.target.closest('[data-itoff]');
    if (wo) {
      const [id, k] = wo.dataset.itoff.split(':'), T = TEAM[id], x = team[T.key][+k], n = plain(nameOf(T.kind, x.i)[0]);
      if (x.off) { x.exit = x.exitWas || ''; delete x.exitWas; delete x.off; toast(`${n} is back on site.`); }
      else { x.off = today(); x.exitWas = x.exit || p.deadline || ''; x.exit = x.off; toast(`${n} is off site from today. It stays on the project, for its history.`); }
      save(); paint(`[data-itoff="${wo.dataset.itoff}"]`); return;
    }
    const tw = e.target.closest('tr[data-tmit]'); if (tw && !e.target.closest('a, button, input')) { const [id, k] = tw.dataset.tmit.split(':'); openTeamItem(TEAM[id], +k); return; }
    const pd = e.target.closest('tr[data-pjdoc]'); if (pd && !e.target.closest('a, button, input')) { openPjDoc(pd); return; }
    const it = e.target.closest('tr[data-pjit]'); if (it && !e.target.closest('a, button, input')) { openItem(it); return; }
    const ot = e.target.closest('tr[data-open-tab]'); if (ot) { openTab(ot); return; }
    const row = e.target.closest('tr[data-sup-id]'); if (row && !e.target.closest('a, button, input')) location.href = supHref(row.dataset.supId);
  });
  body.addEventListener('keydown', (e) => {
    if (e.target.id === 'pjo-drop' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); supOpen(); return; }
    const tabBtn = e.target.closest('[role="tab"]');
    if (tabBtn && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const keys = TABS().map((x) => x[0]), i = keys.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1);
      e.preventDefault(); const k = keys[(i + keys.length) % keys.length]; go(k, `[data-tab="${k}"][role="tab"]`); return;
    }
    const pd = e.target.closest('tr[data-pjdoc]'); if (pd && (e.key === 'Enter' || e.key === ' ') && e.target === pd) { e.preventDefault(); openPjDoc(pd); return; }
    const ot = e.target.closest('tr[data-open-tab]'); if (ot && (e.key === 'Enter' || e.key === ' ') && e.target === ot) { e.preventDefault(); openTab(ot); return; }
    const it = e.target.closest('tr[data-pjit]'); if (it && (e.key === 'Enter' || e.key === ' ') && e.target === it) { e.preventDefault(); openItem(it); return; }
    const tw = e.target.closest('tr[data-tmit]'); if (tw && (e.key === 'Enter' || e.key === ' ') && e.target === tw) { e.preventDefault(); const [id, k] = tw.dataset.tmit.split(':'); openTeamItem(TEAM[id], +k); return; }
    const row = e.target.closest('tr[data-sup-id]'); if (row && (e.key === 'Enter' || e.key === ' ') && e.target === row) { e.preventDefault(); location.href = supHref(row.dataset.supId); }
  });
  body.addEventListener('change', (e) => {
    if (e.target.matches('[data-sup]')) { f.sup = e.target.value; paint('[data-sup]'); return; }
    if (e.target.matches('[data-work]')) { const x = team.subs[+e.target.dataset.work]; x.work = e.target.value; save(); const d = e.target.nextElementSibling; if (d) d.placeholder = x.work === 'Other' ? 'Say what they’ll do' : 'Add details (optional)'; return; }
    if (e.target.matches('[data-detail]')) { team.subs[+e.target.dataset.detail].detail = e.target.value.trim(); save(); }
  });
  document.addEventListener('change', (e) => { if (dw && dw.contains(e.target) && e.target.matches('[data-pick]')) count(); });
  // a type ticked or unticked: its pills under the supplier's name follow
  document.addEventListener('change', (e) => { if (!dw || !dw.contains(e.target) || !e.target.matches('[data-sd-type]')) return; const id = e.target.dataset.sdType, b = dw.querySelector(`[data-sd-pills="${CSS.escape(id)}"]`); if (b) b.innerHTML = styPills(styOf(id)); stySync(e.target.closest('.sty').querySelector('[data-sty-btn]'), styOf(id)); });
  document.addEventListener('input', (e) => {
    if (!dw || !e.target.matches('.pjp-q')) return;
    const q = fold(e.target.value.trim());
    const lis = [...dw.querySelectorAll('.pjp-pick li')];
    lis.forEach((li) => { li.hidden = !!q && !li.firstElementChild.dataset.text.includes(q); });
    const none = dw.querySelector('[data-pick-none]'); if (none) none.hidden = lis.some((li) => !li.hidden);
  });
  document.addEventListener('click', (e) => {
    if (!dw || !dw.contains(e.target)) return;
    if (e.target.closest('[data-dw-skip]')) { document.dispatchEvent(new CustomEvent('cm-pj-guide-skip')); close(); return; }
    if (e.target.closest('[data-all]')) { dw.querySelectorAll('[data-pick]').forEach((c) => { c.checked = true; }); count(); return; }
    const off = e.target.closest('[data-do-next][aria-disabled="true"], [data-do-add][aria-disabled="true"]');
    if (off) { dw.dataset.tried = '1'; count(); return; }
    if (e.target.closest('[data-do-next]')) { const picked = [...dw.querySelectorAll('[data-pick]:checked:not(:disabled)')].map((c) => c.dataset.pick); if (picked.length) { if (dwKind === 'suppliers') openSupDates(picked); else openConsents(picked); } return; }
    if (e.target.closest('[data-sd-back]')) { const pre = supPicked; supKeep(); openPick('suppliers', pre); return; }
    if (e.target.closest('[data-do-supadd]')) { supAdd(); return; }
    // Back: what was switched on is kept, for when they come forward again
    if (e.target.closest('[data-cs-back]')) { const pre = consentOf; pre.forEach((i) => { consentWas[i] = { share: csGot(dw, 'share', i), dl: csGot(dw, 'dl', i) }; }); openPick(consentT.id, pre); return; }
    if (csClick(dw, e)) return;
    if (e.target.closest('[data-do-consent]')) {
      const got = (k, i) => csGot(dw, k, i);
      const T = consentT;
      consentOf.forEach((i) => team[T.key].push({ i: +i, share: got('share', i), dl: got('dl', i), entry: p.start || '', exit: p.deadline || '' }));
      const n = consentOf.length, shared = consentOf.reduce((a, i) => a + got('share', i).length, 0);
      toast(`${pl(n, T.one)} added. ${shared ? `${nb(p.client)} can see ${shared === 1 ? '1 of their documents' : `${shared} of their documents`}.` : 'None of their documents are shared yet.'}`);
      consentOf = null; save(); close(); paint(); return;
    }
    if (e.target.closest('[data-do-add]')) {
      const picked = [...dw.querySelectorAll('[data-pick]:checked:not(:disabled)')].map((c) => c.dataset.pick);
      if (dwKind === 'suppliers') {
        picked.forEach((sid) => { const s = S.byId(sid); if (s) team.subs.push({ id: s.id, name: s.name, city: s.city || '', work: '', on: today() }); });
        toast(picked.length === 1 ? `${nb(S.byId(picked[0]).name)} is added and notified.` : `${picked.length} suppliers added. Each one is notified.`);
      } else {
        const T = TEAM[dwKind]; picked.forEach((i) => team[T.key].push({ i: +i, share: null }));
        toast(`${pl(picked.length, T.one)} added. ${nb(p.client)} can see ${picked.length === 1 ? 'it' : 'them'} now.`);
      }
      save(); close(); paint(); return;
    }
    if (e.target.closest('[data-do-share]')) {
      const [, key, k] = dwKind.split(':'), x = team[key][+k], all = [...dw.querySelectorAll('[data-pick]')];
      const on = all.filter((c) => c.checked).map((c) => c.dataset.pick);
      x.share = on.length === all.length ? null : on;
      save(); close(); paint(); toast(`Sharing ${on.length} of ${all.length} documents for this one.`);
    }
  });
  addEventListener('hashchange', () => { if (!curWk && tabFromHash() !== tab) go(tabFromHash()); });

  // a client's project you've just joined: ALMA walks you through your part of it (js/project-join.js)
  if (!own && !RO) window.CMProjectPage = { id: p.id, name: p.name, client: nb(p.client), alma: ALMA_FIG, toast,
    add: (what) => { consentWas = {}; supWas = {}; guideSkip = what !== 'suppliers'; openPick(what); }, count: (k) => (team[k] || []).length,
    docs: () => !!(supUp() && supMine().length), toDocs: () => { go('company'); scrollTo({ top: 0, behavior: 'smooth' }); } };
  // ---- the link's page: read-only. Nothing that changes the project shows or answers; a document opens with
  // what was allowed for it (its file, a copy to download, what ALMA read) and nothing to manage ----
  if (RO) {
    const LOCK = '[data-pj-edit], [data-pj-share], [data-pj-ppl], [data-hold], [data-add], [data-rm], [data-inv-resend], [data-itoff], [data-share], [data-pj-tpl], [data-tab="required"], .pjo-drop, #pjs-drop, #pjo-drop';
    document.documentElement.classList.add('pj-ro');
    // the project itself: back to the list of shared projects, when there's more than one
    if (INBOX && !supId && wkId == null) { const bk = document.querySelector('.eco-crumbs-back'); if (bk) { bk.href = 'my-company.html?filled#pj-shared'; bk.setAttribute('aria-label', 'Back to Shared projects'); }
      const tr = document.getElementById('pjp-crumb'); if (tr && tr.parentElement) tr.parentElement.innerHTML = `${CRUMB0}<span aria-hidden="true">/</span><span aria-current="page" id="pjp-crumb">${esc(p.name)}</span>`; }
    else if (!supId && wkId == null) { const bk = document.querySelector('.eco-crumbs-back'); if (bk) { if (RO_IDS.length > 1) { bk.href = 'shared.html'; bk.setAttribute('aria-label', 'Back to Projects shared with you'); } else bk.style.display = 'none'; }
      const tr = document.getElementById('pjp-crumb'); if (RO_IDS.length > 1 && tr && tr.parentElement && tr.parentElement.firstChild.nodeType === 3) tr.parentElement.firstChild.replaceWith(Object.assign(document.createElement('a'), { href: 'shared.html', textContent: 'Shared with you' })); }
    const ro = document.createElement('style');
    ro.textContent = `html.pj-ro :is(${LOCK}), html.pj-ro .pjh-role, html.pj-ro #pjp-head a[href^="suppliers.html"], html.pj-ro #pjp-head a[href^="company-details.html"] { display: none !important; }`;
    document.head.appendChild(ro);
    document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest(LOCK)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    const lockIn = () => body.querySelectorAll('select[data-work], input[data-detail]').forEach((x) => { x.disabled = true; });
    new MutationObserver(lockIn).observe(body, { childList: true, subtree: true });
    // a copy to download: one page saying what the document is (the demo's documents have no files)
    const pdf = (d) => {
      const tx = (t) => String(t).replace(/[‐-―−]/g, '-').replace(/[‘’]/g, "'").replace(/ /g, ' ').split('')
        .map((c) => { const n = c.charCodeAt(0); return n === 40 || n === 41 || n === 92 ? '\\' + c : n >= 32 && n < 127 ? c : n < 256 ? '\\' + n.toString(8).padStart(3, '0') : '?'; }).join('');
      const L = [[18, d.name], [11, d.code], [11, `For: ${(d.holder && d.holder.name) || ME}`], [11, `Valid until: ${d.valid || 'No expiry'}`], [11, `Project: ${p.name} (${p.id})`], [9, `Shared by ${ME} on C-MORE. C-MORE prototype: a stand-in for the file on record.`]];
      let y = 780; const txt = L.map(([sz, t], k) => { y -= k ? (sz > 11 ? 30 : 22) : 0; return `BT /F1 ${sz} Tf 56 ${y} Td (${tx(t)}) Tj ET`; }).join('\n');
      const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
        `<< /Length ${txt.length} >>\nstream\n${txt}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
      let out = '%PDF-1.4\n'; const at = objs.map((o, k) => { const n = out.length; out += `${k + 1} 0 obj\n${o}\nendobj\n`; return n; });
      const xref = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([out], { type: 'application/pdf' })), download: `${String(d.name).replace(/[^A-Za-z0-9]+/g, '-')}.pdf` });
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    };
    const theirs = (t) => String(t || '').replace(/^Your /, `${ME}’s `);
    const DD = window.CMDocDrawer;
    if (DD) {
      const open0 = DD.open;
      DD.open = (list, i, o) => open0(list.map((d) => { const c = d._k ? shCan(d._k) : { view: true, dl: false, cite: false };
        return Object.assign({}, d, { sharing: null, link: null, note: '', noFile: !c.view, noRead: !c.cite, read: c.cite ? d.read : null, download: c.dl ? () => pdf(d) : null, bar: theirs(d.bar) }); }), i,
      o && o.all ? Object.assign({}, o, { all: Object.assign({}, o.all, { drop: null, bar: theirs(o.all.bar) }) }) : o);
    }
  }
  if (own) { M = ownerModel(); applyReq(); supCss(); }
  // the link's page, your own project: the suppliers shared, each with the categories shared; of yours,
  // the ones with a file shared (their documents already only those)
  if (RO && own) {
    if (team) roTeam();
    M_INVS = [];
    const idOf = Object.fromEntries(M.sups.map((x) => [x.name, x.id])), CAT_OF = { company: 'company', project: 'company', workers: 'workers', equipment: 'equipment', materials: 'materials' };
    ['workers', 'equipment', 'materials'].forEach((k) => { M[k] = M[k].filter((x) => (x.own ? (x.docs || []).length : shOn(`sup:${idOf[x.sup]}:${k}`))); });
    M.sups = M.sups.filter((x) => shSup(x.id));
    M.sups.forEach((x) => { x.docs = (x.docs || []).filter((d) => shOn(`sup:${x.id}:${CAT_OF[d.area] || 'company'}`)); });
  }
  // one of your suppliers on it: their page on this project
  const curSup = own && supId ? M.sups.find((x) => x.id === supId) : null;
  if (curSup) { paintSupplier(curSup); return; }
  // one of the workers on it: their page on this project
  const curWk = own && wkId != null && /^\d+$/.test(wkId) ? M.workers[+wkId] : null;
  if (curWk) { paintWorker(curWk); return; }
  paintHead();
  // an old link to the Documents required tab (#required): Edit project, where they are now
  if (own && tabFromHash() === 'required') { go(''); editHead(); } else go(tabFromHash());
  // back from new-project.html: what was started
  try { const t = sessionStorage.getItem('cm-pj-toast'); if (t) { sessionStorage.removeItem('cm-pj-toast'); toast(t); } } catch (e) {}
})();
