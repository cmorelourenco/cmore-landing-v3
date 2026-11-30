/* What ALMA read on one of your workers', machines' or products' documents: the fields the catalog
   lists for it, each with its value as the record says (the person's name and ID, the machine's make
   and serial, the product's maker), or as such a document reads. Prototype: the values are made up
   from the record and the document's dates. Shared by Documents (js/company-details.js) and a
   project's drawer (js/project.js), so the two read the same.
   CMRecordVals.fieldsOf(code), .valOf(kind, record, doc, name, h, exp, et, issued, issuer),
   .read(kind, i, doc): { fields: [{ name, type, value }], file, issuer }, .readRec(kind, record, doc, key) */
window.CMRecordVals = (() => {
  const M = window.DOC_MODEL; if (!M) return null;
  const decode = (h) => { const el = document.createElement('textarea'); el.innerHTML = h; return el.value; };
  const hash = (s) => [...String(s)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 100003, 11);
  // their own documents' fields, where the catalog has none (the ID, and the optional ones)
  const OWN_FIELDS = { ID: ['Document type', 'Document number', 'Full name', 'Birth date', 'Nationality', 'Expiry date'], DRV: ['Full name', 'Licence number', 'Categories', 'Issue date', 'Expiry date'], CRM: ['Full name', 'Certificate number', 'Result', 'Issue date'] };
  const fieldsOf = (code) => { const c = (M.DOCS.find((x) => x.code === code) || {}).cat; return c && c.fields && c.fields.length ? c.fields.map((f) => ({ name: f.name, type: f.type, profile: !!f.profile })) : (OWN_FIELDS[code] || []).map((name) => ({ name, type: /date/i.test(name) ? 'Date' : 'Text' })); };
  // a machine's: what its profile says, then what such a document reads (as ALMA reads it, js/doc-upload.js)
  const eqVal = (m, d, n, h, exp, issued, issuer) => {
    const pl = (x) => decode(String(x || ''));
    if (/expiry|valid until|end date/.test(n)) return exp;
    if (/issue date/.test(n)) return issued;
    if (/^equipment$|equipment covered|system name/.test(n)) return pl(`${m.type} · ${m.brand} ${m.model}`);
    if (/manufacturer|make and model/.test(n)) return pl(/make/.test(n) ? `${m.brand} ${m.model}` : m.brand);
    if (/machine type/.test(n)) return pl(m.type);
    if (/^model$/.test(n)) return pl(m.model);
    if (/serial number|vin|chassis/.test(n)) return pl(m.serial);
    if (/year built/.test(n)) return String(m.yearBuilt || '');
    if (/plate/.test(n)) return pl(m.plate);
    if (/owner/.test(n)) return pl(m.owner || M.D.company);
    if (/eu rules/.test(n)) return 'Machinery Directive 2006/42/EC';
    if (/signatory/.test(n)) return 'Head of product compliance';
    if (/inspector|examiner|inspection body|inspection centre|assessing entity|laboratory|tester|technician/.test(n)) return issuer || ['ISQ', 'TÜV Rheinland Portugal', 'Bureau Veritas'][h % 3];
    if (/result/.test(n)) return /pass/.test(n) ? 'Pass' : 'Compliant';
    if (/defects/.test(n)) return 'None';
    if (/work done/.test(n)) return ['Oil and filters changed', 'Hydraulic hoses checked', 'Brakes and tracks serviced'][h % 3];
    if (/language/.test(n)) return 'Portuguese';
    if (/capacity|load limits|safe working load/.test(n)) return ['2,000 kg', '6 t at 60 m', '227 kg platform'][h % 3];
    if (/power/.test(n)) return ['121 kW', '45 kW', '9 kW'][h % 3];
    if (/maximum allowable pressure/.test(n)) return '12 bar';
    if (/accreditation/.test(n)) return 'ISO/IEC 17025 · IPAC L0123';
    if (/insurer/.test(n)) return 'Fidelidade';
    if (/insured value/.test(n)) return `€${(20 + h % 180) * 1000}`;
    if (/vehicle category/.test(n)) return 'N3 · goods vehicle';
    if (/period/.test(n)) return '12 months';
    if (/equipment group/.test(n)) return 'Group II, category 3';
    if (/ex marking/.test(n)) return 'II 3G Ex nA IIC T4 Gc';
    if (/load class/.test(n)) return 'Class 4';
    if (/standard/.test(n)) return 'EN 12810';
    if (/number/.test(n)) return `${d.code}-${(exp.match(/\d{4}/) || ['2026'])[0]}/${1000 + (h % 9000)}`;
    return '';
  };
  // a product's: what its profile says, then what such a document reads (as ALMA reads it, js/doc-upload.js)
  const prVal = (x, d, n, h, exp, issued, issuer) => {
    const pl = (v) => decode(String(v || ''));
    if (/expiry|valid until|end date/.test(n)) return exp;
    if (/issue date/.test(n)) return issued;
    if (/identification code|reference|^model$/.test(n)) return pl(x.ref);
    if (/^products? covered|^product|commercial name|article group/.test(n)) return pl(x.name);
    if (/signatory/.test(n)) return 'Head of product compliance';
    if (/manufacturer|^operator$|installation/.test(n)) return /installation/.test(n) ? `${pl(x.maker)} plant, Portugal` : pl(x.maker);
    if (/main characteristics/.test(n)) return ({ Cement: 'Compressive strength class 42.5R', Concrete: 'Strength class C30/37, exposure XC2', Steel: 'Yield strength 500 MPa, ductility class SD', Insulation: 'Reaction to fire A1, λ 0.036 W/mK' })[pl(x.family)] || 'As listed on the sheet';
    if (/^version/.test(n)) return `${1 + (h % 4)}.0`;
    if (/hazard classification/.test(n)) return x.hazardous ? 'Skin Irrit. 2; Eye Dam. 1' : 'Not classified';
    if (/language/.test(n)) return 'Portuguese';
    if (/supplied or used/.test(n)) return 'Used';
    if (/intended use|conditions of use/.test(n)) return 'Construction works';
    if (/avcp/.test(n)) return x.notifiedBody ? 'System 1+' : 'System 4';
    if (/notified body number/.test(n)) return '1328';
    if (/declared performances/.test(n)) return 'As listed on the declaration';
    if (/eu rules/.test(n)) return x.ppe ? 'Regulation (EU) 2016/425 (PPE)' : 'Low Voltage Directive 2014/35/EU; RoHS 2011/65/EU';
    if (/declaration type/.test(n)) return 'REACH';
    if (/svhc/.test(n)) return 'No';
    if (/\(yes\/no\)/.test(n)) return 'Yes';
    if (/ppe category/.test(n)) return 'Category II';
    if (/accreditation/.test(n)) return 'ISO/IEC 17025 · IPAC L0123';
    if (/standard/.test(n)) return pl(x.standard || 'EN 15804');
    if (/certification mark/.test(n)) return 'CERTIF product mark';
    if (/product group|^material$/.test(n)) return pl(x.family);
    if (/commodity/.test(n)) return 'Wood';
    if (/country/.test(n)) return 'Portugal';
    if (/cn code/.test(n)) return pl(x.family) === 'Cement' ? '2523 29 00' : '7214 20 00';
    if (/production route/.test(n)) return pl(x.family) === 'Cement' ? 'Dry process kiln' : 'Electric arc furnace';
    if (/direct embedded/.test(n)) return pl(x.family) === 'Cement' ? '0.69' : '0.32';
    if (/indirect embedded/.test(n)) return '0.11';
    if (/carbon price/.test(n)) return 'EU ETS';
    if (/reporting period/.test(n)) return '2025';
    if (/batch/.test(n)) return `L${1000 + (h % 9000)}`;
    if (/result/.test(n)) return 'Compliant';
    if (/body|laborator|operator|authority|institute|agency|verifier/.test(n)) return issuer || ['CERTIF', 'LNEC', 'SGS Portugal'][h % 3];
    if (/number/.test(n)) return `${d.code}-${(exp.match(/\d{4}/) || ['2026'])[0]}/${1000 + (h % 9000)}`;
    return '';
  };
  // a worker's: what their record says, then what such a document reads
  const wkVal = (p, d, n, h, exp, et, issued) => {
    if (/expiry|valid until|end date/.test(n)) return d.code === 'ID' ? p.id[2] || exp : Number.isNaN(et) ? '' : exp;
    if (/issue date/.test(n)) return issued;
    if (/worker name|full name/.test(n)) return decode(p.name);
    if (/employer/.test(n)) return decode(String(p.employer || M.D.company || ''));
    if (/birth/.test(n)) return p.birth || '';
    if (/nationality/.test(n)) return p.nationalityName || '';
    if (/document type/.test(n)) return decode(p.id[0] || '');
    if (/document number/.test(n)) return decode(p.id[1] || '');
    if (/right to work/.test(n)) return 'Yes';
    if (/permit type|application type/.test(n)) return p.permit && p.permit.type ? p.permit.type : 'Residence permit';
    if (/exam type/.test(n)) return h % 3 ? 'Periodic' : 'Admission';
    if (/^result/.test(n)) return d.code === 'CRM' ? 'No record' : 'Fit';
    if (/restrictions/.test(n)) return 'None';
    if (/doctor/.test(n)) return ['Dr. Ana Costa', 'Dr. Rui Moreira', 'Dr. Inês Lopes'][h % 3];
    if (/signed by worker/.test(n)) return 'Yes';
    if (/training topic/.test(n)) return decode(d.name).replace(/ (training )?certificate$/i, '');
    if (/training entity/.test(n)) return ['Formasafe, Lda.', 'Instituto da Construção', 'Segurança Total'][h % 3];
    if (/hours/.test(n)) return String([8, 16, 25, 35][h % 4]);
    if (/ppe items/.test(n)) return 'Helmet, safety boots, gloves, high-visibility vest';
    if (/categories/.test(n)) return h % 2 ? 'B, C' : 'B';
    if (/number|serial/.test(n)) return `${d.code}-${(exp.match(/\d{4}/) || ['2026'])[0]}/${1000 + (h % 9000)}`;
    return '';
  };
  const valOf = (kind, p, d, n, h, exp, et, issued, issuer) => {
    n = n.toLowerCase();
    if (kind === 'equipment') return eqVal(p, d, n, h, Number.isNaN(et) ? '' : exp, issued, issuer);
    if (kind === 'products') return prVal(p, d, n, h, Number.isNaN(et) ? '' : exp, issued, issuer);
    return wkVal(p, d, n, h, exp, et, issued);
  };
  // one document ({ code, name, exp }) of your record i: its fields with values, its file's name, its issuer
  const read = (kind, i, d) => {
    const p = (kind === 'equipment' ? M.MACHINE : kind === 'products' ? M.PRODUCT : M.PERSON)[i];
    return p ? readRec(kind, p, d, i) : null;
  };
  // the same of a record that isn't yours (on a project, a supplier's machine: { type, brand, model, serial, owner };
  // worker: { name, id, birth, nationalityName, employer }; material: { name, ref, maker, family }); key: what makes it its own
  const readRec = (kind, p, d, key) => {
    const h = hash(d.code + key), cat = (M.DOCS.find((x) => x.code === d.code) || {}).cat || {};
    const exp = decode(String(d.exp || '').replace(/<[^>]+>/g, '')), et = Date.parse(exp), MO = M.MONTHS;
    const issued = Number.isNaN(et) ? `${1 + (h % 27)} ${MO[h % 12]} 2025` : (() => { const x = new Date(et); x.setFullYear(x.getFullYear() - 1); while (x > Date.now()) x.setFullYear(x.getFullYear() - 1); return `${x.getDate()} ${MO[x.getMonth()]} ${x.getFullYear()}`; })();
    const issuer = (cat.usuallyIssuedBy || '').split(';')[0].trim();
    const eq = kind === 'equipment', pr = kind === 'products';
    const file = `${decode(d.name).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${eq ? decode(p.model).split(/\s/)[0].replace(/[^A-Za-z0-9]+/g, '') : pr ? decode(p.ref || p.name).split(/\s/)[0].replace(/[^A-Za-z0-9]+/g, '') : decode(p.name).split(' ').pop()}.pdf`;
    return { issuer, file, fields: fieldsOf(d.code).map((x) => ({ name: x.name, type: x.type, value: valOf(kind, p, d, x.name, h, exp, et, issued, issuer) })).filter((x) => x.value) };
  };
  return { fieldsOf, valOf, read, readRec };
})();
