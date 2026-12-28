/* ALMA's templates (My actions, js/actions.js and js/alma.js): for a document a client asks for that the
   company writes itself, and may not have at all, ALMA hands over a template to fill in, sign and drop back
   on her. It's a Word document, made out to the company (from its profile, js/co-profile.js), with what the
   client asks it to include.
   - Written-out templates for the code of conduct and the human rights and forced labour statement (what
     Walmart's plan and its supplier risk ask for).
   - Any other document the catalog says the company issues itself (js/doc-catalog.js usuallyIssuedBy
     "Company…"): a plain one, from the fields ALMA reads on it.
   - Documents someone else issues (an insurer, a broker, an agency): no template, but ALMA drafts the
     request to send whoever issues it, with what the client needs on it.
   CM_TEMPLATES.has(code), .issuer(code), .download(code, { sections, client }),
   .canAsk(code), .who(code), .request(code, { sections, client }). */
window.CM_TEMPLATES = (() => {
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const cat = (code) => ((window.DOC_CATALOG || {}).docs || []).find((d) => d.code === code);
  const W = {
    'CO-COC': { name: 'Code of Conduct', file: 'code-of-conduct',
      lead: 'The principles and rules of behaviour for everyone who works for or with [Company], approved by its management.',
      parts: [
        ['Our commitment', 'Why [Company] has this code, who approved it and when. Who it applies to: employees, managers, contractors and business partners.'],
        ['Human rights and labour', 'No child labour and no forced, bonded or trafficked labour. No recruitment fees charged to workers. Fair wages and benefits, legal working hours, freedom of association.'],
        ['Health and safety', 'A safe workplace for everyone, training, and the right to stop unsafe work.'],
        ['Anti-corruption and fair business', 'No bribes, kickbacks or improper gifts. Conflicts of interest are declared. Competition and trade sanctions laws are respected.'],
        ['Environment', 'How [Company] limits its impact: energy, water, waste and emissions.'],
        ['Speaking up', 'How to raise a concern, anonymously if wished, and the promise of no retaliation.'],
        ['Audits and verification', 'Clients may check that this code is followed, including by audit, and [Company] will give them access.'],
        ['Breaches', 'What happens when the code is broken.'],
      ] },
    'UN-22': { name: 'Human Rights and Forced Labour Statement', file: 'human-rights-statement',
      lead: 'The statement [Company] publishes each year on how it prevents forced labour and human rights abuse in its business and supply chain.',
      parts: [
        ['Reporting year', 'The year this statement covers.'],
        ['Our business and supply chain', 'What [Company] does, where, and who supplies it.'],
        ['Policies', 'The policies that apply (for example the code of conduct), and the standards they follow: the UN Guiding Principles and the ILO core conventions.'],
        ['Due diligence', 'How risks are found and assessed: which suppliers, countries and products are higher risk, and what is checked.'],
        ['What we found, and what we did', 'Cases found in the year, and how they were put right.'],
        ['Grievance mechanism', 'How workers and others can raise a concern, and how it is handled.'],
        ['Training', 'Who was trained on forced labour and human rights this year.'],
        ['Approval', 'Approved by the board or management, with the date. Valid for one year from that date.'],
      ] },
    'CO-WBP': { name: 'Whistleblowing Policy', file: 'whistleblowing-policy',
      lead: 'How anyone can report a concern about [Company], safely and anonymously if they wish.',
      parts: [
        ['Who can report, and what about', 'Employees, contractors, suppliers and their workers, customers and neighbours. Any breach of law or of the code of conduct: fraud, bribery, safety, harassment, forced labour, environmental harm.'],
        ['How to report', 'The channels: a phone line, a web form, an email address, a named person. At least one must allow anonymous reports.'],
        ['Who handles reports', 'The person or team who receives them, kept apart from anyone the report is about.'],
        ['What happens next', 'Receipt confirmed within 7 days, an answer within 3 months. How cases are looked into and closed.'],
        ['Confidentiality and no retaliation', 'The reporter’s identity is protected. Nobody is punished for a report made in good faith.'],
        ['Records and reporting', 'How reports are kept, for how long, and the yearly summary (without names) to management.'],
      ] },
    'CO-WBC': { name: 'Whistleblowing Channel Evidence', file: 'whistleblowing-channel-evidence',
      lead: 'Proof that [Company]’s whistleblowing channel is in place and that people know about it.',
      parts: [
        ['The channel', 'Its phone number, web address or email, and the hours it’s open.'],
        ['Who receives reports', 'Name and role, or the outside provider that runs the channel.'],
        ['Where it’s published', 'For example: the website, notice boards at each site, the employee handbook, supplier contracts. Add a photo or screenshot of each.'],
        ['Who was told', 'Employees, and suppliers’ workers. When and how.'],
        ['Languages', 'The languages the channel can be used in.'],
      ] },
    'CO-WBR': { name: 'Whistleblowing Annual Report', file: 'whistleblowing-annual-report',
      lead: 'What came through [Company]’s whistleblowing channel this year. No names.',
      parts: [
        ['Reporting year', 'The year this report covers.'],
        ['Reports received', 'How many, and how many were anonymous.'],
        ['By kind', 'For example: safety, harassment, fraud or bribery, labour and human rights, environment, other.'],
        ['Handling', 'How many were closed, how many are still open, and the average days to close one.'],
        ['What was done', 'The actions taken, and any changes made because of them.'],
        ['No retaliation', 'Any retaliation claim, and how it was dealt with.'],
      ] },
  };
  // anything else the company writes itself: the fields ALMA reads on it, as sections to fill in
  const fromCat = (code) => {
    const d = cat(code); if (!d || !/^Company\b/.test(d.usuallyIssuedBy || '')) return null;
    const parts = (d.fields || []).map((f) => f.name.replace(/\s*\(.*\)\s*$/, '')).filter((n) => !/^(Company|Signatory|Issue date|Expiry date)$/i.test(n)).map((n) => [n, '']);
    return { name: d.name.en, file: d.name.en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), lead: (d.description && d.description.en) || '', parts };
  };
  const get = (code) => W[code] || fromCat(code);
  const has = (code) => !!get(code);
  const issuer = (code) => { const d = cat(code); return d ? d.usuallyIssuedBy || '' : ''; };
  const company = () => { const P = window.CO_PROFILE; try { const p = P && P.load(); return (p && (p.trading || p.name)) || ''; } catch (e) { return ''; } };
  const legal = () => { const P = window.CO_PROFILE; try { const p = P && P.load(); return (p && p.name) || company(); } catch (e) { return company(); } };

  const download = (code, opt) => {
    const t = get(code); if (!t) return false;
    opt = opt || {};
    const co = company() || 'Your company', fill = (s) => esc(s).replace(/\[Company\]/g, esc(co));
    const asks = (opt.sections || []).filter(Boolean);
    const blank = '<p style="color:#8a8a8a">[Write this part.]</p><p>&nbsp;</p>';
    const body = [
      `<p style="color:#8a8a8a;font-size:9pt">Template from ALMA (C-MORE)${opt.client ? `, for ${esc(opt.client)}` : ''}: fill in each part, delete the grey notes, sign it and drop it back on ALMA.</p>`,
      `<h1>${esc(t.name)}</h1>`, `<p><b>${esc(legal() || co)}</b></p>`, t.lead ? `<p>${fill(t.lead)}</p>` : '',
      asks.length ? `<p style="color:#8a8a8a">${esc(opt.client || 'Your client')} asks it to include: ${esc(asks.join(', '))}.</p>` : '',
      t.parts.map((p, i) => `<h2>${i + 1}. ${esc(p[0])}</h2>${p[1] ? `<p style="color:#8a8a8a">${fill(p[1])}</p>` : ''}${blank}`).join(''),
      asks.filter((s) => !t.parts.some((p) => p[0].toLowerCase() === s.toLowerCase())).map((s, i) => `<h2>${t.parts.length + i + 1}. ${esc(s)}</h2>${blank}`).join(''),
      '<h2>Approval</h2><p>Approved by: ______________________ &nbsp; Role: ______________________</p><p>Date: ______________ &nbsp; Signature: ______________________</p>',
      /Statement/.test(t.name) ? '' : '<p>Next review date: ______________</p>',
    ].join('');
    const html = `\ufeff<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(t.name)}</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.4}h1{font-size:20pt;margin:0 0 4pt}h2{font-size:13pt;margin:16pt 0 4pt}</style></head><body>${body}</body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: 'application/msword' }));
    const a = document.createElement('a'); a.href = url; a.download = `${t.file}-template-${co.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.doc`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    if (window.CMAlmaJob && window.CMAlmaJob.toast) window.CMAlmaJob.toast(`Here&rsquo;s your template: ${esc(t.name.toLowerCase())}, made out to ${esc(co)}. Fill it in, sign it and drop it back on me.`);
    return true;
  };
  // ---- someone else issues it: the request to send them ------------------------------------------
  const canAsk = (code) => !has(code) && !!issuer(code);
  const who = (code) => { const x = String(issuer(code) || '').replace(/\s*\(.*?\)/g, ''); return !x ? 'whoever issues it' : /^[A-Z][a-z]/.test(x) ? 'your ' + x[0].toLowerCase() + x.slice(1) : 'the ' + x; };
  const request = (code, opt) => {
    const d = cat(code); if (!d) return false;
    opt = opt || {};
    const co = company() || 'our company', client = opt.client || 'our client', name = d.name.en;
    const fields = (d.fields || []).map((f) => f.name.replace(/\s*\(Y\/N\)\s*$/, '')).filter((n) => !/^(Issue date)$/i.test(n));
    const holder = fields.some((f) => /certificate holder/i.test(f));
    const asks = (opt.sections || []).filter(Boolean);
    const body = [
      `<p style="color:#8a8a8a;font-size:9pt">Request drafted by ALMA (C-MORE). Fill in the blanks, then send it to ${esc(who(code))}, by email or on your letterhead.</p>`,
      `<p><b>Subject:</b> Request for a current ${esc(name)}, ${esc(legal() || co)}</p>`,
      '<p>Dear ______________________,</p>',
      `<p>Our client, ${esc(client)}, has asked us for a current ${esc(name)}. Could you please issue one for ${esc(legal() || co)} and send it to us by ______________?</p>`,
      fields.length ? `<p>It needs to show:</p><ul>${fields.map((f) => `<li>${esc(f)}</li>`).join('')}${asks.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '',
      holder ? `<p>Please name ${esc(client)} as certificate holder${/walmart/i.test(client) ? ' (Walmart Inc., 702 SW 8th Street, Bentonville, AR 72716)' : ''}.</p>` : '',
      '<p>Our account or policy number is ______________.</p>',
      `<p>Thank you,</p><p>______________________<br>${esc(legal() || co)}</p>`,
    ].join('');
    const html = `\ufeff<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Request: ${esc(name)}</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.4}ul{margin-top:2pt}</style></head><body>${body}</body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: 'application/msword' }));
    const a = document.createElement('a'); a.href = url; a.download = `request-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${co.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.doc`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    if (window.CMAlmaJob && window.CMAlmaJob.toast) window.CMAlmaJob.toast(`Here&rsquo;s your request for ${esc(who(code))}. Fill in the blanks, send it, and drop what they send back on me.`);
    return true;
  };
  return { has, get, issuer, download, canAsk, who, request };
})();
