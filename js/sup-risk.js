/* Walmart's supplier risk, the same on both sides: Rian's My suppliers (js/suppliers-page.js) places
   every supplier on it, and a supplier of Walmart's (Megan Collins at Ozark Valley Dairy) sees where it
   stands and why (js/sup-risk-view.js).
   - Walmart starts with one ready-made: "Supplier risk", Low / Medium / High, on four of the CSRD /
     CSDDD supplier documents (js/risk-docs.js). Rian can change it on new-risk.html; what's saved
     there ('cm-risks-walmart') wins over this one.
   - rate(s, r, k, has): the level a supplier fits (as js/suppliers-page.js always did): s is the supplier
     ({ id, status, consents }), r the risk, k how far behind its papers are ({ bad, soon }), and has the
     documents it's known to share ({ R19: true }: its supplier, having shared them, knows).
   window.CM_SUP_RISK: { WALMART, KEY, load(), rate(s, r, k) }. */
window.CM_SUP_RISK = (() => {
  const KEY = 'cm-risks-walmart';
  const WALMART = {
    id: 'rk-walmart', name: 'Supplier risk', on: '2 Dec 2026', otherwise: 0,
    scale: { kind: 'lbl', labels: ['Low', 'Medium', 'High'] },
    docs: [
      { id: 'R08', fields: ['Anti-corruption policy (Y/N)', 'Sanctions or restricted-party listing (Y/N)', 'Expiry date (calculated)'] },
      { id: 'R15', fields: ['Audit and verification rights accepted (Y/N)'] },
      { id: 'R19', fields: ['Recordable work accidents', 'Fatalities'] },
      { id: 'R22', fields: ['Closed (Y/N)'] },
    ],
    levels: [
      { label: 'Low', color: 'c2', rules: [] },
      { label: 'Medium', color: 'c6', rules: [
        [{ doc: 'R08', field: 'Anti-corruption policy (Y/N)', is: 'bad' }],
        [{ doc: 'R08', field: 'Expiry date (calculated)', is: 'bad' }],
      ] },
      { label: 'High', color: 'c9', rules: [
        [{ doc: 'R15', field: null, is: 'missing' }, { doc: 'R19', field: null, is: 'missing' }],
        [{ doc: 'R08', field: 'Sanctions or restricted-party listing (Y/N)', is: 'bad' }, { doc: 'R22', field: 'Closed (Y/N)', is: 'bad' }],
      ] },
    ],
  };
  // Walmart's risk: the one Rian saved, else the ready-made one
  const load = () => { try { const v = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (v && v.length) return v[0]; } catch (e) {} return WALMART; };
  // the prototype's stand-in for what each supplier shared and how each field reads: made up, but the
  // same each time, and worse when its papers are behind
  const hsh = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; };
  const rate = (s, r, k, has) => {
    if (s.status === 'invited' || !s.consents.some((c) => c.state === 'given')) return null;
    const p = k.bad ? 0.55 : k.soon ? 0.75 : 0.94;
    if (!r.levels.some((l) => (l.rules || []).length)) return null;
    const shared = (id) => (has && has[id]) || hsh(`${s.id}|${r.id}|${id}`) > (k.bad ? 0.3 : k.soon ? 0.12 : 0.03);
    const ok = (id, n) => shared(id) && hsh(`${s.id}|${id}|${n}`) < p;
    const fits = (c) => (c.is === 'missing' ? !shared(c.doc) : c.is === 'shared' ? shared(c.doc) : c.is === 'ok' ? ok(c.doc, c.field) : !ok(c.doc, c.field));
    for (let i = r.levels.length - 1; i >= 0; i--) { const ru = (r.levels[i].rules || []).find((x) => x.length && x.every(fits)); if (ru) return { level: r.levels[i], why: ru, i }; }
    const i = r.otherwise || 0;
    return { level: r.levels[i] || r.levels[0], why: null, i };
  };
  return { WALMART, KEY, load, rate };
})();
