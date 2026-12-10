/* The bell's notifications, remembered for this tab: which were read and which were archived
   (on notifications.html). An archived one leaves the bell; the counts follow what is unread.
   Every page with the bell loads this after its own notification scripts; the notifications page
   reads the same state through window.CMNotes. */
(() => {
  const KEY = 'cm-nt';
  const nt = document.getElementById('nt');
  const persona = document.documentElement.dataset.persona || 'miguel';
  let st = { read: {}, arch: {} };
  try { st = Object.assign(st, JSON.parse(sessionStorage.getItem(KEY) || 'null') || {}); } catch (e) {}
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const txt = (el) => (el ? el.textContent : '');
  // which notification it is, the same on every page: the id its own script gave it, or its title
  // and what it is about (not its date, which reads "today" one day and "yesterday" the next)
  const idOf = (a) => {
    if (a.dataset.ntId) return a.dataset.ntId;
    const k = a.dataset.consent ? `c:${a.dataset.consent}` : a.dataset.pjNote ? `p:${a.dataset.pjNote}` : a.hasAttribute('data-profile-note') ? 'profile'
      : `${txt(a.querySelector('.nt-body b'))}|${txt(a.querySelector('.nt-body small')).split('·')[0]}`;
    return (a.dataset.ntId = k.toLowerCase().replace(/[^a-z0-9|:]+/g, ''));
  };
  // this person's notifications in the bell (each persona has its own list)
  const mine = () => (nt ? [...nt.querySelectorAll('.nt-item')].filter((i) => !i.closest(`.nt-list[class*="persona-"]:not(.persona-${persona}-only)`)) : []);
  const count = () => {
    const n = mine().filter((i) => i.classList.contains('is-unread') && !i.closest('li[hidden]')).length;
    const quiet = !!document.querySelector('#empty:not([hidden])'); // the company page before it's filled shows no count
    document.querySelectorAll('[data-sn-count]').forEach((c) => { if (c.textContent !== String(n)) c.textContent = n; c.hidden = !n || quiet; });
    const bell = document.getElementById('hdr-bell');
    if (bell) bell.setAttribute('aria-label', n ? `Notifications, ${n} new` : 'Notifications');
  };
  let busy = false;
  const apply = () => {
    if (busy || !nt) return; busy = true;
    mine().forEach((a) => {
      const id = idOf(a), li = a.closest('li');
      if (li) li.hidden = !!st.arch[id];
      if (st.arch[id]) a.classList.remove('is-unread');
      else if (id in st.read) a.classList.toggle('is-unread', !st.read[id]);
    });
    // everything archived: the bell says so, and where the rest is
    const list = nt.querySelector(`.nt-list.persona-${persona}-only`) || nt.querySelector('.nt-list');
    if (list) {
      const none = !mine().some((a) => !a.closest('li[hidden]'));
      let e = list.querySelector('.nt-none');
      if (none && !e) { e = document.createElement('li'); e.className = 'nt-none'; e.textContent = 'Nothing new. Earlier notifications are in View all.'; list.appendChild(e); }
      if (!none && e) e.remove();
    }
    count(); busy = false;
  };
  const set = (id, on) => { st.read[id] = on; save(); };
  if (nt) {
    // opened from the bell, or all marked as read there: remembered
    nt.addEventListener('click', (e) => {
      const a = e.target.closest('.nt-item'); if (a) set(idOf(a), true);
      if (e.target.closest('#nt-readall')) { mine().forEach((x) => { st.read[idOf(x)] = true; }); save(); }
    }, true);
    // the bell's View all: the notifications page
    const all = nt.querySelector('.nt-foot a'); if (all) { all.removeAttribute('onclick'); all.setAttribute('href', 'notifications.html'); }
    if (!document.getElementById('nt-state-css')) {
      const css = document.createElement('style'); css.id = 'nt-state-css';
      css.textContent = '.nt-none { padding: 1.25rem 0.75rem; text-align: center; font-size: 0.875rem; color: var(--color-ink-subtle); }';
      document.head.appendChild(css);
    }
    // the notification scripts add theirs as the page loads, and some later: each time, again
    // (the lists only: the bell's own count changing isn't one)
    const watch = new MutationObserver((recs) => { if (recs.some((r) => r.target.closest && r.target.closest('.nt-list') || [...r.addedNodes].some((x) => x.matches && x.matches('.nt-list')))) apply(); });
    watch.observe(nt, { childList: true, subtree: true });
  }
  apply();
  addEventListener('load', apply);
  window.CMNotes = { st, save, idOf, mine, apply, persona };
})();
