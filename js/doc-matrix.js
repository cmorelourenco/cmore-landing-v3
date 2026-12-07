/* The Workers, Equipment and Products matrices of Documents (js/company-details.js, matrix()), for other pages:
   one row per worker or machine, one column per category of their documents, a dot for the worst
   status of what is asked of them in it (a dash where nothing is), and Overall. Worked out as Documents
   works them out (js/doc-model.js), so a project's matrix (js/project.js) agrees with Documents.
   window.CMDocMatrix.of('workers' | 'equipment' | 'products', asked?) -> { cols: [{ cat, name }], row(i) -> { cells: [{ st, tip } | null], worst } } | null
   asked (a project's matrix, js/project.js; workers only): the codes the project asks for. Then a column
   is only what it asks of each worker in it: a dash where it asks nothing, and missing (red) where it asks
   something the worker has nothing on file for.
   TONE: a status's dot (is-ok, is-pend, …). */
(() => {
  const M = window.DOC_MODEL; if (!M) return;
  const { DOCS, PERSON, STATUS, worstOf, esc } = M;
  const NO_FILE = ['missing', 'na', 'notrequested', 'notuploaded', 'filemissing'];
  const TONE = { notuploaded: 'neu', valid: 'ok', na: 'neu', processing: 'neu', expiring: 'pend', filemissing: 'warn', attention: 'warn', missing: 'bad', expired: 'bad', rejected: 'bad' };
  // a worker's categories (Other, the optional criminal record, isn't a column), and how each document falls in one
  const WK_CATS = [['identity', 'Identity'], ['right', 'Right to work'], ['coverage', 'Coverage'], ['health', 'Health'], ['training', 'Training'], ['ppe', 'PPE'], ['driving', 'Driving'], ['other', 'Other']];
  const WK_CAT = { ID: 'identity', DRV: 'driving', CRM: 'other', 'WD-13': 'coverage', 'WK-16': 'right', 'WK-17': 'right', 'WK-11': 'health', 'WK-12': 'training', 'WK-13': 'training', 'WK-14': 'training', 'WK-15': 'ppe' };
  const SEC_CAT = { 'Identity': 'identity', 'Right to work': 'right', 'Health': 'health', 'Training and qualifications': 'training', 'Personal protective equipment': 'ppe', 'Driving': 'driving', 'Other': 'other' };
  const secOf = (d) => d.section || (d.cat && d.cat.section && d.cat.section.en) || ((DOCS.find((x) => x.code === d.code) || {}).section);
  const catOf = (d) => WK_CAT[d.code] || SEC_CAT[secOf(d)] || (/driv/i.test(d.name || '') ? 'driving' : 'other');
  const LEAD = ['ID', 'DRV'];
  // a machine's
  const EQ_CATS = [['conformity', 'Conformity'], ['documentation', 'Documentation'], ['inspections', 'Inspections'], ['maintenance', 'Maintenance'], ['calibration', 'Calibration'], ['specific', 'Specific equipment'], ['insurance', 'Insurance']];
  const EQ_SEC = Object.fromEntries(EQ_CATS.map(([k, l]) => [l, k]));
  const eqCatOf = (d) => EQ_SEC[secOf(d)] || 'specific';
  // a product's or material's (only the categories it has documents in)
  const PR_CATS = [['technical', 'Technical'], ['compliance', 'Compliance'], ['food', 'Food'], ['traceability', 'Traceability'], ['environment', 'Environment']];
  const PR_SEC = Object.fromEntries(PR_CATS.map(([k, l]) => [l, k]));
  const prCatOf = (d) => PR_SEC[secOf(d)] || 'compliance';

  // a worker's ID document and their optional ones (as Documents has them: on file or not)
  const idSt = (i) => {
    const p = PERSON[i], f = M.idOf ? M.idOf(i) : null, has = !!(f && f.file), t = Date.parse((has && f.valid) || p.id[2]);
    return !has ? 'notuploaded' : !Number.isNaN(t) && t < Date.now() ? 'expired' : !Number.isNaN(t) && t - Date.now() < 60 * 864e5 ? 'expiring' : 'valid';
  };
  const EXTRA = { DRV: ['Driving Licence', 'Licence'], CRM: ['Individual Criminal Record Certificate', 'Criminal record'] };
  const extraSt = (code, i) => {
    const f = M.extraOf ? M.extraOf(code, i) : null, has = !!(f && f.file), t = has ? Date.parse(f.valid) : NaN;
    return !has ? 'notuploaded' : !Number.isNaN(t) && t < Date.now() ? 'expired' : !Number.isNaN(t) && t - Date.now() < 30 * 864e5 ? 'expiring' : 'valid';
  };
  // a worker's coverage: the company's coverage documents that name them (or their admission notice, this month)
  const COVER_CODES = ['WK-01', 'WK-02', 'WD-12'], NAMES_THEM = ['WK-01', 'WK-02'];
  const COVER_DOCS = () => DOCS.filter((d) => COVER_CODES.includes(d.code) && !d.kind && !['na', 'notrequested', 'archived'].includes(d.status));
  const coverOf = (i) => {
    const docs = COVER_DOCS(); if (!docs.length) return null;
    const adm = M.admissionOf ? M.admissionOf(i) : null, t = adm ? Date.parse(adm) : NaN, now = new Date();
    if (!Number.isNaN(t) && new Date(t).getMonth() === now.getMonth() && new Date(t).getFullYear() === now.getFullYear()) return { st: 'valid', tip: `Admission notice: started ${esc(adm)}` };
    const parts = docs.map((d) => {
      const st = NO_FILE.includes(d.status) ? (d.status === 'filemissing' ? 'filemissing' : 'missing') : d.status === 'processing' ? 'valid' : d.status;
      const off = !NO_FILE.includes(d.status) && NAMES_THEM.includes(d.code) && M.listedOn && !M.listedOn(d.code, i);
      return [d, off ? 'attention' : st, off];
    });
    return { st: worstOf(parts.map(([, x]) => x)), tip: parts.map(([d, x, off]) => `${esc(M.en ? M.en(d.name) : d.name)}: ${off ? 'not on it' : STATUS[x][0]}`).join(' &middot; ') };
  };

  const of = (key, ask) => {
    let cols = DOCS.filter((d) => d.area === key && d.kind === key && d.roster && d.roster.length);
    if (cols.length < 2) return null;
    const people = key === 'workers';
    // what a project asks of each worker, by column: their own papers, and the coverage that names them
    let need = null;
    if (people && ask) {
      const CATD = (window.DOC_CATALOG && window.DOC_CATALOG.docs) || [];
      need = {};
      ask.forEach((code) => {
        const c = CATD.find((d) => d.code === code), own = code === 'ID' || code === 'DRV' || code === 'CRM' || (c && c.level === 'per_worker' && c.category === 'workers');
        const k = COVER_CODES.includes(code) || code === 'WD-13' ? 'coverage' : !own ? null : code === 'ID' ? 'identity'
          : catOf(DOCS.find((d) => d.code === code && d.kind === 'workers') || { code, name: c ? c.name.en : '', section: c ? c.section.en : '' });
        if (k) (need[k] = need[k] || []).push({ code, name: code === 'ID' ? 'ID' : EXTRA[code] ? EXTRA[code][1] : c ? c.name.en : code });
      });
    }
    if (people) {
      const all = [{ code: 'ID', name: 'Identity document', isId: true }, ...cols, ...(M.saveExtra ? Object.keys(EXTRA).map((code) => ({ code, name: EXTRA[code][0], isX: true })) : [])];
      cols = WK_CATS.filter(([k]) => k !== 'other' && (k !== 'coverage' || COVER_DOCS().length || (need && need.coverage)))
        .map(([k, l]) => ({ cat: k, name: l, docs: all.filter((d) => catOf(d) === k).sort((x, y) => (LEAD.includes(y.code) ? 1 : 0) - (LEAD.includes(x.code) ? 1 : 0)) }));
    } else if (key === 'products') cols = PR_CATS.map(([k, l]) => ({ cat: k, name: l, docs: cols.filter((d) => prCatOf(d) === k) })).filter((c) => c.docs.length);
    else cols = EQ_CATS.map(([k, l]) => ({ cat: k, name: l, docs: cols.filter((d) => eqCatOf(d) === k) }));
    const docSt = (d, i) => { if (d.isId) return idSt(i); if (d.isX) return extraSt(d.code, i); const r = d.roster.find((x) => x.i === i); return r ? r.status : null; };
    const cell = (c, i) => {
      if (need) {
        const codes = need[c.cat]; if (!codes) return null;
        if (c.cat === 'coverage') return coverOf(i) || { st: 'missing', tip: 'Coverage: Missing' };
        // (one the rules give only to some workers, a residence permit, an operator's certificate: not theirs if they aren't one)
        const got = codes.map(({ code, name }) => {
          const d = c.docs.find((x) => x.code === code) || DOCS.find((x) => x.code === code && x.kind === 'workers' && x.roster);
          if (d && d.roster && !d.roster.some((r) => r.i === i)) return null;
          const st = d ? docSt(d, i) : EXTRA[code] ? extraSt(code, i) : null;
          return [name, !st || st === 'notuploaded' ? 'missing' : st];
        }).filter(Boolean);
        if (!got.length) return null;
        return { st: worstOf(got.map(([, x]) => x)), tip: got.map(([n, x]) => `${esc(String(n).replace(/<[^>]+>/g, ''))}: ${STATUS[x][0]}`).join(' &middot; ') };
      }
      if (people && c.cat === 'coverage') return coverOf(i);
      const asked = c.docs.map((d) => [d, docSt(d, i)]).filter(([, st]) => st);
      if (!asked.length) return null;
      const real = asked.filter(([, st]) => st !== 'notuploaded');
      return { st: real.length ? worstOf(real.map(([, x]) => x)) : 'notuploaded', tip: asked.map(([d, x]) => `${d.isId ? 'ID' : d.isX ? EXTRA[d.code][1] : esc(String(d.name).replace(/<[^>]+>/g, ''))}: ${STATUS[x][0]}`).join(' &middot; ') };
    };
    const row = (i) => { const cells = cols.map((c) => cell(c, i)); return { cells, worst: worstOf(cells.filter(Boolean).map((x) => x.st)) }; };
    return { cols: cols.map(({ cat, name }) => ({ cat, name })), row };
  };

  // any documents ({ code, name, section }) under the same columns, the ones with something in them (a
  // supplier's workers, machines or materials on a project: js/project.js)
  const CATS = { workers: WK_CATS.filter(([k]) => k !== 'other'), equipment: EQ_CATS, products: PR_CATS };
  const catKey = (key, d) => (key === 'workers' ? catOf(d) : key === 'products' ? prCatOf(d) : eqCatOf(d));
  const group = (key, docs) => (CATS[key] || []).map(([k, l]) => ({ cat: k, name: l, codes: docs.filter((d) => catKey(key, d) === k).map((d) => d.code) })).filter((c) => c.codes.length);

  window.CMDocMatrix = { of, group, TONE, STATUS };
})();
