(() => {
  const D = window.DEC;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const CAMP = new Map(D.campaigns.map((c) => [c.key, c]));
  const STORE = new Map(D.stores.map((s) => [s.slug, s]));
  const short = (slug) => STORE.get(slug)?.short || STORE.get(slug)?.name || slug;

  // ---------- time helpers (all Central time, as "YYYY-MM-DDTHH:MM" strings) ----------
  const ctNow = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}T${p.hour === '24' ? '00' : p.hour}:${p.minute}`;
  };
  const NOW = ctNow();
  const TODAY = NOW.slice(0, 10);
  const BUILT = D.builtCt;
  const dObj = (ymd) => new Date(ymd + 'T12:00:00Z');
  const addDays = (ymd, n) => { const d = dObj(ymd); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const fmtDate = (ymd) => { const d = dObj(ymd); return `${DOW[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`; };
  const fmtShort = (ymd) => { const d = dObj(ymd); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`; };
  const fmtTime = (hm) => { let [h, m] = hm.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return m ? `${h}:${String(m).padStart(2, '0')} ${ap}` : `${h} ${ap}`; };
  const fmtTimeFull = (hm) => { let [h, m] = hm.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; };
  const rel = (ymd) => (ymd === TODAY ? 'Today' : ymd === addDays(TODAY, 1) ? 'Tomorrow' : ymd === addDays(TODAY, -1) ? 'Yesterday' : fmtDate(ymd));
  const mins = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
  const at = (d, t) => `${d}T${t}`;
  const num = (n) => n.toLocaleString('en-US');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ICON = {
    check: '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    cal: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 3.5v4M16 3.5v4M4 10h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    resend: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M19 8a7.5 7.5 0 1 0 .6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19.5 3.5V8H15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    people: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><circle cx="9" cy="9" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5M15.5 6.2a3 3 0 0 1 0 5.6M17.5 14.8c1.5.6 2.5 2 3 4.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    warn: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 4 2.8 19.5h18.4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v4.2M12 17.2v.1" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  };

  // ---------- status ----------
  const isLate = (e) => e.arrived.send && Math.abs(mins(e.arrived.send) - mins(e.sendTime)) > 30;
  function sendStatus(e) {
    const when = at(e.sendDate, e.sendTime);
    if (e.arrived.send) return isLate(e) ? { key: 'late', text: `Arrived ${fmtTime(e.arrived.send)}, late` } : { key: 'sent', text: `Arrived ${fmtTime(e.arrived.send)}` };
    if (when <= NOW) return when <= BUILT ? { key: 'missing', text: 'Not seen in inbox' } : { key: 'due', text: 'Send time passed' };
    if (e.sendDate === TODAY) return { key: 'today', text: `Today ${fmtTime(e.sendTime)}` };
    return { key: 'scheduled', text: e.sendDate === addDays(TODAY, 1) ? `Tomorrow ${fmtTime(e.sendTime)}` : 'Scheduled' };
  }
  const isPast = (e) => at(e.sendDate, e.sendTime) <= NOW;

  // ---------- events (sends + resends) for the calendar and "next up" ----------
  const events = [];
  for (const e of D.emails) {
    events.push({ e, kind: 'send', date: e.sendDate, time: e.sendTime });
    if (e.resendDate) events.push({ e, kind: 'resend', date: e.resendDate, time: e.resendTime });
  }

  // ---------- state ----------
  let store = 'all';
  const visibleEmails = () => D.emails.filter((e) => store === 'all' || e.store === store);

  // ---------- header ----------
  function renderHeader() {
    const built = BUILT.split('T');
    document.getElementById('sub').textContent = '12 stores · 5 monthly emails · T-Shape 2 launch series at Dominion Creek, New Braunfels and Edina';
    document.getElementById('asof').innerHTML = `<b><span class="dot"></span>Inbox checked ${esc(fmtDate(built[0]))}, ${esc(fmtTimeFull(built[1]))} CT</b>Statuses update on their own as send times pass.`;
  }

  // ---------- KPIs ----------
  function renderKpis() {
    const xs = visibleEmails();
    const monthly = xs.filter((e) => CAMP.get(e.campaign).kind === 'monthly').length;
    const past = xs.filter(isPast);
    const arrived = past.filter((e) => e.arrived.send);
    const upcoming = xs.filter((e) => !isPast(e));
    const upResends = events.filter((v) => v.kind === 'resend' && (store === 'all' || v.e.store === store) && at(v.date, v.time) > NOW).length;
    const last = upcoming.length ? upcoming.reduce((a, b) => (at(a.sendDate, a.sendTime) > at(b.sendDate, b.sendTime) ? a : b)) : null;

    const fut = events.filter((v) => (store === 'all' || v.e.store === store) && at(v.date, v.time) > NOW).sort((a, b) => at(a.date, a.time).localeCompare(at(b.date, b.time)));
    let nextHtml = '<p class="k-val">All done</p><p class="k-sub">Nothing left on the schedule.</p>';
    if (fut.length) {
      const f = fut[0];
      const same = fut.filter((v) => v.date === f.date && v.time === f.time && v.kind === f.kind && v.e.campaign === f.e.campaign);
      const c = CAMP.get(f.e.campaign);
      const what = c.kind === 'monthly' ? `${c.tag} ${f.kind === 'resend' ? 'resend' : 'email'}` : `${f.e.title}${f.kind === 'resend' ? ' resend' : ''}`;
      const where = same.length > 1 ? `${same.length} stores` : f.e.storeName;
      nextHtml = `<p class="k-val">${esc(rel(f.date))} ${esc(fmtTime(f.time))}</p><p class="k-sub"><b>${esc(what)}</b> · ${esc(where)}</p>`;
    }
    const allOk = past.length && arrived.length === past.length;
    document.getElementById('kpis').innerHTML = `
      <div class="kpi"><p class="k-label">Emails built</p><p class="k-val">${xs.length}</p><p class="k-sub">${monthly} monthly · ${xs.length - monthly} T-Shape 2</p></div>
      <div class="kpi"><p class="k-label">Sent so far</p><p class="k-val">${past.length}<small>of ${xs.length}</small></p><p class="k-sub">${allOk ? `<span class="ok">${ICON.check} Every one arrived in your inbox</span>` : past.length ? `${arrived.length} seen in your inbox` : 'None yet'}</p></div>
      <div class="kpi next"><p class="k-label">Next up</p>${nextHtml}</div>
      <div class="kpi"><p class="k-label">Still to come</p><p class="k-val">${upcoming.length}</p><p class="k-sub">${upcoming.length ? `Plus ${upResends} resend${upResends === 1 ? '' : 's'} · last send ${esc(fmtShort(last.sendDate))}` : upResends ? `Plus ${upResends} resend${upResends === 1 ? '' : 's'}` : 'All sent'}</p></div>`;

    const late = xs.filter(isLate);
    const onTime = D.emails.filter((e) => e.arrived.send && !isLate(e));
    const maxGap = onTime.length ? Math.max(...onTime.map((e) => Math.abs(mins(e.arrived.send) - mins(e.sendTime)))) : 0;
    document.getElementById('alerts').innerHTML = late.map((e) => `<div class="alert">${ICON.warn}<div><b>${esc(e.storeName)} · ${esc(e.title || CAMP.get(e.campaign).tag)}</b> (${esc(fmtDate(e.sendDate))}) was scheduled for ${esc(fmtTime(e.sendTime))} but reached your inbox at ${esc(fmtTime(e.arrived.send))}. Every other send arrived within ${maxGap <= 1 ? 'a minute' : `${maxGap} minutes`} of its time.</div></div>`).join('');
  }

  // ---------- filters ----------
  function renderFilters() {
    const count = (slug) => D.emails.filter((e) => e.store === slug).length;
    let html = `<div class="inner"><button class="pill${store === 'all' ? ' on' : ''}" data-store="all">All stores <span>${D.emails.length}</span></button>`;
    const markets = [...new Set(D.stores.map((s) => s.market))];
    for (const mk of markets) {
      html += `<span class="grp"><span class="mk">${esc(mk)}</span>`;
      for (const s of D.stores.filter((x) => x.market === mk)) html += `<button class="pill${store === s.slug ? ' on' : ''}" data-store="${s.slug}">${esc(s.name)} <span>${count(s.slug)}</span></button>`;
      html += '</span>';
    }
    const nav = document.getElementById('filters');
    nav.innerHTML = html + '</div>';
    nav.querySelectorAll('.pill').forEach((b) => b.addEventListener('click', () => { store = b.dataset.store; renderAll(); }));
    nav.querySelector('.pill.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  // ---------- calendar ----------
  function chipsFor(date) {
    const evs = events.filter((v) => v.date === date && (store === 'all' || v.e.store === store));
    const groups = new Map();
    for (const v of evs) {
      const k = `${v.e.campaign}|${v.kind}|${v.time}|${store === 'all' ? '' : v.e.id}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(v);
    }
    return [...groups.values()].sort((a, b) => a[0].time.localeCompare(b[0].time)).map((g) => {
      const v = g[0], c = CAMP.get(v.e.campaign);
      const resend = v.kind === 'resend';
      let label;
      if (c.kind === 'monthly') label = `${c.chip}${resend ? ' resend' : ''}${store === 'all' ? ` · ${g.length === 1 ? short(v.e.store) : g.length}` : ''}`;
      else label = store === 'all' ? (resend ? `${short(v.e.store)} resend` : `T-Shape ${short(v.e.store)}`) : `${resend ? 'Resend · ' : ''}${v.e.title}`;
      if (v.time !== '13:00') label += ` ${fmtTime(v.time)}`;
      const done = at(v.date, v.time) <= NOW;
      const ok = done && !resend && g.every((x) => x.e.arrived.send);
      const title = `${c.tag}${c.kind === 'series' ? ' · ' + c.title : ''}${resend ? ' resend' : ''} · ${fmtTime(v.time)} · ${g.map((x) => x.e.storeName).join(', ')}`;
      return `<button class="chip ${c.kind}${resend ? ' resend' : ''}${done ? ' done' : ''}" data-camp="${c.key}" title="${esc(title)}">${ok ? ICON.check : ''}${esc(label)}</button>`;
    }).join('');
  }
  function renderCalendar() {
    const start = '2026-11-29', end = '2027-01-09';
    let html = DOW.map((d) => `<div class="dow">${d}</div>`).join('');
    let agenda = '';
    for (let d = start; d <= end; d = addDays(d, 1)) {
      const o = dObj(d);
      const inMonth = o.getUTCMonth() === 11 || (o.getUTCMonth() === 0 && o.getUTCDate() <= 5);
      const chips = chipsFor(d);
      const cls = ['day', inMonth ? '' : 'out', d < TODAY ? 'past' : '', d === TODAY ? 'today' : ''].join(' ');
      const label = o.getUTCDate() === 1 ? `${MONTHS[o.getUTCMonth()]} 1` : o.getUTCDate();
      html += `<div class="${cls}"><div class="n">${label}${d === TODAY ? '<i>TODAY</i>' : ''}</div>${chips}</div>`;
      if (chips) agenda += `<div class="ag-row${d === TODAY ? ' today' : ''}"><div class="ag-date">${d === TODAY ? '<i>TODAY</i>' : ''}${esc(fmtDate(d))}</div><div class="ag-chips">${chips}</div></div>`;
    }
    document.getElementById('cal').innerHTML = html;
    document.getElementById('agenda').innerHTML = agenda;
    document.querySelectorAll('.cal .chip, .agenda .chip').forEach((b) => b.addEventListener('click', () => {
      const sec = document.getElementById('c-' + b.dataset.camp);
      if (!sec) return;
      sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      sec.classList.remove('flash'); void sec.offsetWidth; sec.classList.add('flash');
    }));
  }

  // ---------- campaigns ----------
  const mode = (arr) => { const m = new Map(); for (const x of arr) m.set(x, (m.get(x) || 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1])[0][0]; };
  const list = (names) => names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

  function campaignStatus(xs) {
    const past = xs.filter(isPast), ok = past.filter((e) => e.arrived.send);
    if (!past.length) return `<span class="status scheduled"><span class="pulse"></span>Scheduled</span>`;
    if (past.length === xs.length) return ok.length === past.length
      ? `<span class="status sent">${ICON.check} Sent · ${xs.length === 1 ? 'arrived in your inbox' : `all ${xs.length} arrived in your inbox`}</span>`
      : `<span class="status warn">${ICON.warn} Sent · ${ok.length} of ${past.length} seen in your inbox</span>`;
    return `<span class="status mixed"><span class="pulse"></span>${past.length} of ${xs.length} sent</span>`;
  }

  function renderCampaigns() {
    const main = document.getElementById('campaigns');
    // Monthly weeks first, then the T-Shape 2 series, each in date order
    const first = (c) => { const e = D.emails.filter((x) => x.campaign === c.key)[0]; return at(e.sendDate, e.sendTime); };
    const order = [...D.campaigns].sort((a, b) => (a.kind === b.kind ? first(a).localeCompare(first(b)) : a.kind === 'monthly' ? -1 : 1));
    let html = '';
    let lastKind = '';
    for (const c of order) {
      const xs = visibleEmails().filter((e) => e.campaign === c.key);
      if (!xs.length) continue;
      const series = c.kind === 'series';
      if (c.kind !== lastKind) {
        lastKind = c.kind;
        html += series
          ? `<div class="divider"><h2>T-Shape 2 launch emails</h2><p>Only at the stores that offer T-Shape 2</p></div>`
          : `<div class="divider monthly"><h2>Monthly emails</h2><p>${store === 'all' ? 'Every store, one email a week' : 'One email a week'}</p></div>`;
      }
      // schedule line
      let meta = '';
      const exc = [];
      if (series) {
        const first = xs[0], lastE = xs[xs.length - 1];
        meta += `<span class="m">${ICON.cal}${esc(xs.length > 1 ? `${fmtShort(first.sendDate)} – ${fmtShort(lastE.sendDate)}` : fmtDate(first.sendDate))}</span>`;
        meta += `<span class="m">${ICON.clock}${xs.length} email${xs.length > 1 ? 's' : ''}${xs.some((e) => e.resendDate) ? `, ${xs.filter((e) => e.resendDate).length} with a resend` : ', no resends'}</span>`;
        const cs = [...new Set(xs.map((e) => e.contacts))];
        meta += `<span class="m">${ICON.people}${cs.length === 1 ? num(cs[0]) : `${num(Math.min(...cs))}–${num(Math.max(...cs))}`} contacts per email</span>`;
      } else {
        const d = mode(xs.map((e) => e.sendDate)), t = mode(xs.map((e) => e.sendTime));
        const rd = mode(xs.map((e) => e.resendDate || ''));
        meta += `<span class="m">${ICON.cal}${esc(fmtDate(d))} · ${esc(fmtTimeFull(t))}</span>`;
        if (rd) meta += `<span class="m">${ICON.resend}Resend ${esc(fmtDate(rd))} · ${esc(fmtTimeFull(t))}</span>`;
        meta += `<span class="m">${ICON.people}${num(xs.reduce((n, e) => n + (e.contacts || 0), 0))} contacts</span>`;
        for (const e of xs) {
          if (e.sendDate !== d || e.sendTime !== t) exc.push(`${e.storeName} sent ${fmtDate(e.sendDate)} at ${fmtTimeFull(e.sendTime)}${e.resendDate ? '' : ' with no resend'}.`);
          else if ((e.resendDate || '') !== rd) exc.push(`${e.storeName}: ${e.resendDate ? `resend ${fmtDate(e.resendDate)}` : 'no resend'}. ${e.note || ''}`.trim());
        }
      }
      // inbox preview + variants
      const subj = mode(xs.map((e) => e.subject)), prev = mode(xs.map((e) => e.preview));
      const sender = store === 'all' ? (series ? `The DRIPBaR ${xs[0].storeName}` : 'The DRIPBaR [store]') : `The DRIPBaR ${xs[0].storeName}`;
      const variants = [];
      if (!series) {
        const bySubj = new Map(), byPrev = new Map();
        xs.filter((e) => e.subject !== subj).forEach((e) => bySubj.set(e.subject, [...(bySubj.get(e.subject) || []), e.storeName]));
        xs.filter((e) => e.preview !== prev).forEach((e) => byPrev.set(e.preview, [...(byPrev.get(e.preview) || []), e.storeName]));
        bySubj.forEach((names, s) => variants.push(`<li><b>${esc(list(names))}</b> subject: “${esc(s)}”</li>`));
        byPrev.forEach((names, p) => variants.push(`<li><b>${esc(list(names))}</b> preview: “${esc(p)}”</li>`));
      }
      const inbox = series
        ? xs.slice(0, 1).map(() => `<div class="inbox"><div class="av">D</div><div class="from">${esc(sender)}</div><div class="line"><b>${xs.length > 1 ? `${xs.length} emails` : esc(xs[0].subject)}</b> · ${esc(xs.length > 1 ? xs.map((e) => e.title).join(' → ') : xs[0].preview)}</div></div>`).join('')
        : `<div class="inbox"><div class="av">D</div><div class="from">${esc(sender)}</div><div class="line"><b>${esc(subj)}</b> · ${esc(prev)}</div></div>`;
      const notes = [...(store === 'all' ? c.notes : []), ...exc];
      // cards
      const cards = xs.map((e) => {
        const st = sendStatus(e);
        const re = e.resendDate ? (e.arrived.resend ? `<span class="badge re">${ICON.resend} Resend arrived ${esc(fmtTime(e.arrived.resend))}</span>` : at(e.resendDate, e.resendTime) > NOW ? `<span class="badge re">${ICON.resend} Resend ${esc(rel(e.resendDate))}</span>` : '') : '';
        const titleTxt = series || store !== 'all' ? (e.title || c.tag) : e.storeName;
        const subTxt = series || store !== 'all' ? `${fmtDate(e.sendDate)} · ${fmtTime(e.sendTime)}` : (e.sendDate !== mode(xs.map((x) => x.sendDate)) ? `${fmtDate(e.sendDate)} · ${fmtTime(e.sendTime)}` : '');
        return `<button class="card" data-id="${e.id}" aria-label="${esc(`${e.storeName}, ${c.tag}${e.title ? ' ' + e.title : ''}: open full email`)}">
          <div class="shot"><img loading="lazy" src="${e.thumb}" alt=""><span class="view">View email</span></div>
          <span class="c-title">${esc(titleTxt)}</span>${subTxt ? `<span class="c-sub">${esc(subTxt)}</span>` : ''}
          <span class="badge ${st.key}">${st.key === 'sent' || st.key === 'late' ? ICON.check : ''}${esc(st.text)}</span>${re}
        </button>`;
      }).join('');
      html += `<section class="camp ${c.kind}" id="c-${c.key}">
        <div class="camp-head">
          <div>
            <p class="tag">${esc(c.tag)}</p>
            <h2>${esc(c.title)}</h2>
            <p class="theme">${esc(c.theme)}</p>
            <div class="meta">${meta}${campaignStatus(xs)}</div>
          </div>
          <div class="side">${inbox}${variants.length ? `<ul class="variants">${variants.join('')}</ul>` : ''}${notes.length ? `<ul class="notes">${notes.map((n, i) => `<li${i >= (store === 'all' ? c.notes.length : 0) ? ' class="exc"' : ''}>${esc(n)}</li>`).join('')}</ul>` : ''}</div>
        </div>
        <div class="cards">${cards}</div>
      </section>`;
    }
    main.innerHTML = html || '<div class="empty">No emails for this store.</div>';
    main.querySelectorAll('.card').forEach((b) => b.addEventListener('click', () => openModal(b.dataset.id)));
  }

  // ---------- footer ----------
  function renderFoot() {
    document.getElementById('foot').innerHTML = `<h3>How to read this page</h3>
      <p>Send and resend times are the schedules loaded in GoHighLevel, in Central time. Every email went to the store's full contact list.</p>
      <p>A check means the real campaign email (not a test) reached one of your inboxes, where you're on every store's list. Resends only go to people who didn't open the first email, so a resend that never reached you isn't a problem.</p>
      <p>Screenshots are the online copies at phone width, which match what's loaded in GoHighLevel. Click any email to see all of it, or open the online copy.</p>`;
  }

  // ---------- modal ----------
  const modal = document.getElementById('modal');
  let current = null, lastFocus = null;
  const order = () => [...document.querySelectorAll('#campaigns .card')].map((b) => b.dataset.id);
  function openModal(id) {
    const e = D.emails.find((x) => x.id === id);
    if (!e) return;
    current = id;
    const c = CAMP.get(e.campaign);
    const tag = document.getElementById('m-tag');
    tag.textContent = `${c.tag}${c.kind === 'series' ? '' : ' · ' + c.title}${e.title ? ' · ' + e.title : ''}`;
    tag.className = 'm-tag' + (c.kind === 'series' ? ' series' : '');
    document.getElementById('m-store').textContent = e.storeName;
    document.getElementById('m-inbox').innerHTML = `<div class="av">D</div><div class="from">The DRIPBaR ${esc(e.storeName)}</div><div class="line"><b>${esc(e.subject)}</b> · ${esc(e.preview)}</div>`;
    const st = sendStatus(e);
    const sendLine = `${fmtDate(e.sendDate)}, ${fmtTimeFull(e.sendTime)} CT`;
    const inboxLine = e.arrived.send
      ? `<span class="${isLate(e) ? 'warn' : 'ok'}">${isLate(e) ? '' : ICON.check} Arrived ${esc(fmtTimeFull(e.arrived.send))}${isLate(e) ? ', later than scheduled' : ''}</span>`
      : isPast(e) ? `<span class="warn">${esc(st.text)}</span>` : 'Not sent yet';
    let resendLine = 'None';
    if (e.resendDate) {
      resendLine = `${fmtDate(e.resendDate)}, ${fmtTimeFull(e.resendTime)} CT to people who didn't open`;
      if (e.arrived.resend) resendLine += ` <span class="ok">· arrived ${esc(fmtTime(e.arrived.resend))}</span>`;
    }
    document.getElementById('m-facts').innerHTML = `
      <dt>Send</dt><dd>${esc(sendLine)}</dd>
      <dt>Resend</dt><dd>${resendLine}</dd>
      <dt>To</dt><dd>${e.contacts ? `All contacts · ${num(e.contacts)}` : 'All contacts'}</dd>
      <dt>Inbox</dt><dd>${inboxLine}</dd>`;
    const note = document.getElementById('m-note');
    note.hidden = !e.note; note.textContent = e.note || '';
    const link = document.getElementById('m-link'); link.href = e.live;
    const img = document.getElementById('m-img');
    // show the cached thumbnail right away, then swap in the full email once it loads
    img.alt = `${e.storeName} email: ${e.subject}`;
    img.src = e.thumb;
    const full = new Image();
    full.onload = () => { if (current === id) img.src = e.full; };
    full.src = e.full;
    document.getElementById('m-scroll').scrollTop = 0;
    const ids = order(), i = ids.indexOf(id);
    document.getElementById('m-pos').textContent = ids.length > 1 ? `${i + 1} of ${ids.length}` : '';
    document.getElementById('m-prev').disabled = i <= 0;
    document.getElementById('m-next').disabled = i < 0 || i >= ids.length - 1;
    if (modal.hidden) { lastFocus = document.activeElement; modal.hidden = false; document.body.classList.add('locked'); modal.querySelector('.x').focus(); }
  }
  function closeModal() { modal.hidden = true; document.body.classList.remove('locked'); current = null; lastFocus?.focus?.(); }
  function step(d) { const ids = order(), i = ids.indexOf(current); if (i >= 0 && ids[i + d]) openModal(ids[i + d]); }
  modal.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
  document.getElementById('m-prev').addEventListener('click', () => step(-1));
  document.getElementById('m-next').addEventListener('click', () => step(1));
  document.addEventListener('keydown', (ev) => {
    if (modal.hidden) return;
    if (ev.key === 'Escape') closeModal();
    else if (ev.key === 'ArrowLeft') step(-1);
    else if (ev.key === 'ArrowRight') step(1);
  });

  function renderAll() { renderFilters(); renderKpis(); renderCalendar(); renderCampaigns(); }
  renderHeader();
  renderFoot();
  renderAll();
})();
