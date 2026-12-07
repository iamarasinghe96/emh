/* ECH customer portal (prototype) */
(function () {
  'use strict';
  const E = window.ECH;
  const { esc, $, $$, icon, toast, run, modal, form, stepUp, sign, lightbox, badge, showDoc, route, session, IMG } = window.UI;
  const A = E.actions;
  const app = $('#app');
  const S = () => E.state;

  // ---------------------------------------------------------------------------
  // Session
  // ---------------------------------------------------------------------------
  const me = () => { const id = session.get('customer'); return id ? S().customers.find((c) => c.id === id) : null; };
  const actor = () => E.actorCustomer(me());
  function myJobs() { const c = me(); return c ? S().jobs.filter((j) => j.customerId === c.id) : []; }
  function job() {
    const jobs = myJobs();
    const sel = session.get('job');
    return jobs.find((j) => j.id === sel) || jobs[0];
  }
  let bankUnlockedUntil = 0;

  // ---------------------------------------------------------------------------
  // Render loop
  // ---------------------------------------------------------------------------
  function render() {
    const r = route();
    if (r.name === 'start') return renderWizard();
    if (!me()) return renderLogin();
    const j = job();
    if (!j) { session.clear('customer'); return renderLogin(); }
    const views = { home: vHome, progress: vProgress, approvals: vApprovals, estimate: vEstimate, agreements: vAgreements, payments: vPayments, changes: vChanges, selections: vSelections, documents: vDocuments, messages: vMessages, aftercare: vAftercare };
    const name = views[r.name] ? r.name : 'home';
    app.innerHTML = layout(j, name, views[name](j, r.args));
    window.scrollTo(0, window.__keepScroll || 0);
    window.__keepScroll = 0;
  }
  E.onChange(() => { window.__keepScroll = window.scrollY; render(); });
  window.addEventListener('hashchange', render);

  function layout(j, active, content) {
    const c = me();
    const p = E.product(S(), j.productId);
    const actions = E.customerActions(S(), j).filter((a) => !a.soft);
    const unreadMsgs = 0;
    const count = (route) => { const n = actions.filter((a) => a.route === route).length; return n ? '<span class="count">' + n + '</span>' : ''; };
    const nav = [
      ['home', 'home', 'Overview'],
      ['progress', 'timeline', 'Build progress'],
      ['approvals', 'shield', 'Approvals & checks'],
      ['estimate', 'doc', 'Estimate'],
      ['agreements', 'pen', 'Agreements'],
      ['payments', 'money', 'Payments'],
      ['changes', 'swap', 'Changes (variations)'],
      ['selections', 'palette', 'Selections'],
      ['documents', 'folder', 'Documents'],
      ['messages', 'chat', 'Messages'],
      ['aftercare', 'wrench', 'Aftercare & defects']
    ];
    const jobs = myJobs();
    return '<header class="topbar"><div class="topbar-inner"><a class="logo" href="../" title="Back to website"><img src="' + IMG + 'logo.png" alt="ECH Modular Homes"></a><span class="app-name">My Home</span><span class="spacer"></span>' +
      (jobs.length > 1 ? '<select class="i" style="width:auto" data-change="switchJob">' + jobs.map((x) => '<option value="' + x.id + '"' + (x.id === j.id ? ' selected' : '') + '>' + x.id + ' — ' + esc(E.product(S(), x.productId).name) + '</option>').join('') + '</select>' : '') +
      '<div class="user"><span class="avatar">' + esc(initials(c.name)) + '</span><div><div style="font-weight:600">' + esc(c.name) + '</div><div class="muted" style="font-size:12px">' + esc(j.id) + ' · ' + esc(p.name) + '</div></div><button class="btn sm ghost" data-act="logout" title="Sign out">' + icon('out') + '</button></div></div></header>' +
      '<div class="shell"><nav class="nav">' + nav.map((n) => '<a href="#/' + n[0] + '" class="' + (active === n[0] ? 'active' : '') + '">' + icon(n[1]) + n[2] + count(n[0]) + '</a>').join('') +
      '<div class="sep"></div><a href="tel:1300821333">' + icon('chat') + 'Call 1300 821 333</a></nav><main class="main">' + content + '</main></div>';
  }
  const initials = (n) => n.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();

  // ---------------------------------------------------------------------------
  // Login
  // ---------------------------------------------------------------------------
  function renderLogin() {
    const s = S();
    const demo = s.customers.filter((c) => s.jobs.some((j) => j.customerId === c.id));
    app.innerHTML = '<div class="login-wrap"><div class="login-art"><div class="cap"><div class="eyebrow" style="color:var(--green-300)">ECH Modular Homes</div><h2>Your home, every step of the way.</h2><p>Sign your agreements, follow the factory build and delivery, approve changes and pay stage invoices securely, all in one place.</p></div></div>' +
      '<div class="login-pane"><div class="login-box"><img class="logo" src="' + IMG + 'logo.png" alt="ECH Modular Homes"><h1>Sign in</h1><p class="muted">Use the email you gave us. We\'ll send you a one-time code: no password needed.</p>' +
      '<form data-submit="login"><label class="f"><span>Email</span><input class="i" type="email" name="email" placeholder="you@example.com" autocomplete="email" required></label><button class="btn primary block" type="submit">Email me a code</button></form>' +
      '<p class="hint" style="margin-top:8px">' + icon('lock').replace('<svg', '<svg style="width:12px;height:12px;vertical-align:-1px"') + ' In production: passkeys (Face ID / fingerprint) and two-step checks before signing or paying.</p>' +
      '<div class="divider">New to ECH?</div><a class="btn cream block" href="#/start">Start your home: tell us about you, your land and your design</a>' +
      '<div class="divider">Demo customers</div>' +
      demo.map((c) => { const j = s.jobs.find((x) => x.customerId === c.id); const ph = E.PHASES.find((p) => p.key === E.phaseOf(j)); return '<button class="persona" data-act="demoLogin" data-arg="' + c.id + '"><span class="avatar sm">' + esc(initials(c.name)) + '</span><span><div class="who">' + esc(c.name) + '</div><div class="what">' + esc(E.product(s, j.productId).name) + ' · ' + esc(j.site.suburb) + ' · Step ' + ph.n + ': ' + esc(ph.label) + '</div></span></button>'; }).join('') +
      '<p class="hint"><a href="#" data-act="resetDemo">Reset demo data</a> (restores the demo customers, in this browser only).</p></div></div></div>';
  }

  function signIn(c) {
    session.set('customer', c.id);
    session.clear('job');
    bankUnlockedUntil = 0;
    location.hash = '#/home';
    render();
    toast('Signed in as ' + c.name);
  }

  // ---------------------------------------------------------------------------
  // New customer wizard (after the showroom visit / discovery call)
  // ---------------------------------------------------------------------------
  const WSTEPS = ['About you', 'Your land', 'Your home', 'Extras & finishes', 'Finance & timing', 'Review'];
  function wiz() { return session.get('wizard') || { step: 0, data: { mode: 'install', options: [], site: { state: 'NSW' }, selections: {} } }; }
  function saveWiz(w) { session.set('wizard', w); }

  function renderWizard() {
    const w = wiz();
    const d = w.data;
    const s = S();
    const field = (name, label, val, attrs) => '<label class="f"><span>' + label + '</span><input class="i" name="' + name + '" value="' + esc(val || '') + '" ' + (attrs || '') + '></label>';
    const select = (name, label, opts, val) => '<label class="f"><span>' + label + '</span><select class="i" name="' + name + '">' + opts.map((o) => '<option' + (o === val ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select></label>';
    let body = '';
    if (w.step === 0) {
      body = '<h2>About you</h2><p class="muted">This creates your secure portal account. You can invite a partner or co-owner later.</p><div class="grid g2">' +
        field('name', 'Full name', d.name, 'required autocomplete="name"') + field('email', 'Email', d.email, 'type="email" required autocomplete="email"') +
        field('phone', 'Mobile', d.phone, 'autocomplete="tel"') + field('coOwner', 'Partner / co-owner (optional)', d.coOwner) + '</div>';
    } else if (w.step === 1) {
      const st = d.site || {};
      body = '<h2>Your land</h2><p class="muted">Modular homes depend on the site: access for trucks and the crane, slope and services drive the install cost.</p><div class="grid g2">' +
        field('address', 'Street address', st.address) + field('suburb', 'Suburb / town', st.suburb) +
        select('state', 'State', ['NSW', 'VIC', 'QLD', 'SA', 'ACT', 'TAS', 'WA'], st.state) + field('postcode', 'Postcode', st.postcode) +
        field('council', 'Council (if known)', st.council) + select('ownLand', 'Do you own the land?', ['Yes', 'Buying', 'Not yet'], st.ownLand) +
        select('slope', 'Slope of the building area', ['Flat', 'Gentle (under 5°)', 'Moderate (5–10°)', 'Steep (over 10°)', 'Not sure'], st.slope) +
        select('access', 'Access for a semi-trailer and 60t crane', ['Good — wide driveway / open paddock', 'Narrow gate or tight corners', 'Steep or soft access track', 'Not sure'], st.access) +
        select('services', 'Services available', ['Power, water, sewer', 'Power, water, septic', 'Power, tank water, septic', 'Off-grid', 'Not sure'], st.services) +
        select('bushfire', 'Bushfire-prone land?', ['No', 'Yes', 'Not sure'], st.bushfire) + '</div>';
    } else if (w.step === 2) {
      body = '<h2>Your home</h2><div class="row" style="margin-bottom:12px"><label class="check"><input type="radio" name="mode" value="install"' + (d.mode !== 'module' ? ' checked' : '') + '> <span><b>Home &amp; Install</b> — we build, deliver and install on your site</span></label><label class="check"><input type="radio" name="mode" value="module"' + (d.mode === 'module' ? ' checked' : '') + '> <span><b>Home Only</b> — built, fitted out and shipped to your chosen Australian port</span></label></div>' +
        '<div class="products">' + s.products.map((p) => '<div class="pcard' + (d.productId === p.id ? ' selected' : '') + '" data-act="pickProduct" data-arg="' + p.id + '"><img src="' + IMG + p.img + '" alt=""><div class="body"><div class="name">' + esc(p.name) + '</div><div class="muted">' + esc(p.features) + '</div><div class="muted">' + p.area + ' m² · ' + esc(p.dims) + '</div><div class="price"><span>Home Only</span><b>' + E.money(p.homeOnly) + '</b></div><div class="price"><span>Home &amp; Install (approx.)</span><b>' + E.money(p.homeInstall) + '</b></div></div></div>').join('') + '</div><p class="hint" style="margin-top:10px">Prices from the ECH 2026 Home Design &amp; Price Guide, incl. GST. Installation prices are approximate; every site is quoted individually.</p>';
    } else if (w.step === 3) {
      const bonusOn = true;
      body = '<h2>Extras &amp; finishes</h2>' + (bonusOn ? '<div class="alert ok">' + icon('spark') + '<div><b>Christmas Bonus:</b> up to $5,000 off eligible extras (★) when your engagement agreement is signed and the $10,000 initial engagement payment is received between 1 and 24 December 2026. The portal checks this automatically.</div></div>' : '') +
        '<div class="grid g2"><div><h3>Extras</h3>' + s.options.map((o) => '<label class="check"><input type="checkbox" name="opt" value="' + o.id + '"' + ((d.options || []).includes(o.id) ? ' checked' : '') + '> <span>' + esc(o.name) + (o.bonus ? ' ★' : '') + ' <span class="muted">— ' + E.money(o.price) + (o.source === 'demo' ? ' (demo price)' : '') + '</span></span></label>').join('') + '</div><div><h3>Finishes</h3>' +
        Object.keys(E.SELECTIONS).map((k) => select('sel_' + k, E.SELECTIONS[k].label, ['Decide later'].concat(E.SELECTIONS[k].options), (d.selections || {})[k] || 'Decide later')).join('') + '<p class="hint">Premium tapware is included at no extra cost.</p></div></div>';
    } else if (w.step === 4) {
      body = '<h2>Finance &amp; timing</h2><div class="grid g2">' + select('finance', 'How will you pay?', ['Cash / savings', 'Construction loan (lender)', 'ECH finance options', 'Not sure yet'], d.finance) +
        select('moveIn', 'When would you like to move in?', ['As soon as possible', 'Within 6 months', '6–12 months', 'Late 2027', 'Not sure'], d.moveIn) + '</div>' +
        '<div class="alert info">' + icon('info') + '<div><b>What happens next:</b> your consultant reviews your details and sends the <b>Non-Domestic Works Request</b> ($10,000 incl. GST) to sign here. That covers your site plan, standard drawings, a $2,500 planning allowance and project management of your reports and approvals.</div></div>';
    } else {
      const p = s.products.find((x) => x.id === d.productId);
      const opts = s.options.filter((o) => (d.options || []).includes(o.id));
      body = '<h2>Review</h2><div class="grid g2"><div class="card"><h3>You</h3><dl class="kv"><dt>Name</dt><dd>' + esc(d.name) + '</dd><dt>Email</dt><dd>' + esc(d.email) + '</dd><dt>Mobile</dt><dd>' + esc(d.phone || '—') + '</dd><dt>Co-owner</dt><dd>' + esc(d.coOwner || '—') + '</dd></dl></div>' +
        '<div class="card"><h3>Your land</h3><dl class="kv"><dt>Address</dt><dd>' + esc([d.site.address, d.site.suburb, d.site.state, d.site.postcode].filter(Boolean).join(', ')) + '</dd><dt>Slope</dt><dd>' + esc(d.site.slope) + '</dd><dt>Access</dt><dd>' + esc(d.site.access) + '</dd><dt>Services</dt><dd>' + esc(d.site.services) + '</dd></dl></div>' +
        '<div class="card span2"><div class="row"><img src="' + IMG + p.img + '" style="width:160px;height:100px;object-fit:cover;border-radius:8px" alt=""><div><h3 style="margin:0">' + esc(p.name) + ' — ' + (d.mode === 'module' ? 'Home Only' : 'Home &amp; Install') + '</h3><div class="muted">' + esc(p.features) + '</div><div style="margin-top:4px"><b>' + E.money(d.mode === 'module' ? p.homeOnly : p.homeInstall) + '</b> base price incl. GST' + (opts.length ? ' + extras: ' + opts.map((o) => esc(o.name)).join(', ') : '') + '</div></div></div></div></div>' +
        '<label class="check"><input type="checkbox" name="privacy"> <span>I agree to ECH collecting and using my information to prepare my home, as set out in the Privacy Policy. <span class="muted">(Required)</span></span></label>' +
        '<label class="check"><input type="checkbox" name="marketing"> <span>Send me occasional news and offers. <span class="muted">(Optional — separate consent, Spam Act 2003)</span></span></label>';
    }
    app.innerHTML = '<header class="topbar"><div class="topbar-inner"><a class="logo" href="../"><img src="' + IMG + 'logo.png" alt="ECH Modular Homes"></a><span class="app-name">Start your home</span><span class="spacer"></span><a class="btn sm" href="#/">Already a customer? Sign in</a></div></header>' +
      '<div style="max-width:980px;margin:24px auto;padding:0 16px"><div class="wizard-steps">' + WSTEPS.map((t, i) => '<div class="ws ' + (i < w.step ? 'done' : i === w.step ? 'current' : '') + '">' + (i + 1) + '. ' + t + '</div>').join('') + '</div>' +
      '<form class="card" data-submit="wizardNext" id="wizform">' + body + '<div class="row between" style="margin-top:16px">' + (w.step > 0 ? '<button type="button" class="btn" data-act="wizardBack">Back</button>' : '<a class="btn" href="#/">Cancel</a>') +
      '<button class="btn primary" type="submit">' + (w.step === WSTEPS.length - 1 ? 'Create my portal' : 'Continue') + '</button></div></form></div>';
  }

  function wizardCollect(w) {
    const f = $('#wizform');
    const val = (n) => { const el = f.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : undefined; };
    const d = w.data;
    if (w.step === 0) {
      Object.assign(d, { name: val('name'), email: val('email'), phone: val('phone'), coOwner: val('coOwner') });
      if (!d.name || !d.email || !/^\S+@\S+\.\S+$/.test(d.email)) throw new Error('Please enter your name and a valid email.');
      if (S().customers.some((c) => c.email === d.email.toLowerCase())) throw new Error('That email already has an account. Please sign in instead.');
    } else if (w.step === 1) {
      d.site = { address: val('address'), suburb: val('suburb'), state: val('state'), postcode: val('postcode'), council: val('council'), ownLand: val('ownLand'), slope: val('slope'), access: val('access'), services: val('services'), bushfire: val('bushfire') };
      if (!d.site.address || !d.site.suburb) throw new Error('Please enter the site address and suburb.');
    } else if (w.step === 2) {
      d.mode = (f.querySelector('[name=mode]:checked') || {}).value || 'install';
      if (!d.productId) throw new Error('Please choose a design.');
    } else if (w.step === 3) {
      d.options = $$('[name=opt]:checked', f).map((x) => x.value);
      d.selections = {};
      Object.keys(E.SELECTIONS).forEach((k) => { const v = val('sel_' + k); if (v && v !== 'Decide later') d.selections[k] = v; });
    } else if (w.step === 4) {
      d.finance = val('finance'); d.moveIn = val('moveIn');
    } else {
      if (!f.querySelector('[name=privacy]').checked) throw new Error('Please agree to the privacy terms to continue.');
      d.marketing = f.querySelector('[name=marketing]').checked;
    }
  }

  // ---------------------------------------------------------------------------
  // Views
  // ---------------------------------------------------------------------------
  function journey(j) {
    const cur = E.PHASES.findIndex((p) => p.key === E.phaseOf(j));
    const last = j.mode === 'module' && E.phaseOf(j) === 'handover';
    return '<div class="journey">' + E.PHASES.map((p, i) => {
      const skip = j.mode === 'module' && p.key === 'install';
      const cls = i < cur || (last && i <= cur) ? 'done' : i === cur ? 'current' : '';
      return '<div class="step ' + cls + '"' + (skip ? ' style="opacity:.4" title="Not part of Home Only"' : '') + '><div class="n">' + (cls === 'done' ? icon('check').replace('<svg', '<svg style="width:14px;height:14px"') : p.n) + '</div>' + esc(p.label) + '</div>';
    }).join('') + '</div>';
  }

  function vHome(j) {
    const s = S();
    const c = me();
    const p = E.product(s, j.productId);
    const ph = E.PHASES.find((x) => x.key === E.phaseOf(j));
    const acts = E.customerActions(s, j);
    const next = j.stages.find((st) => st.status !== 'done');
    const pct = E.progressPct(s, j);
    const lastUpdate = j.updates.filter((u) => u.status === 'published').slice(-1)[0];
    const photos = j.stages.filter((st) => st.photos.length).slice(-3).reverse();
    const due = s.invoices.filter((i) => i.jobId === j.id && i.status === 'issued');
    const nextLine = E.billingLines(s, j).find((l) => l.status === 'locked');
    const intro = {
      enquiry: 'Thanks for your enquiry. Your consultant is reviewing your site and will send your engagement agreement to sign here.',
      engage: 'Sign your Non-Domestic Works Request and pay the $10,000 initial engagement. That starts your drawings and approvals.',
      approvals: 'We\'re preparing your drawings, site reports and approvals. Track each check under Approvals & checks.',
      contract: 'Your project estimate is ready. Review it, ask questions, then sign your building contract.',
      factory: 'Your modules are being built in the factory.',
      shipping: 'Your modules are finished and on their way.',
      install: 'Your home is on site and being installed.',
      handover: j.mode === 'module' ? 'Your modules have landed. Thank you for building with ECH.' : 'Welcome home! Your handover documents and warranty are in the portal.'
    }[ph.key];
    return '<div class="page-head"><div><div class="eyebrow">Step ' + ph.n + ' of 8 · ' + esc(ph.label) + '</div><h1>Hi ' + esc(c.name.split(' ')[0]) + (c.coOwner ? ' &amp; ' + esc(c.coOwner.split(' ')[0]) : '') + '</h1><p>' + intro + '</p></div></div>' +
      '<div class="card"><div class="hero-job"><img src="' + IMG + p.img + '" alt=""><div><h2 style="margin-bottom:2px">' + (j.qty > 1 ? j.qty + ' x ' : '') + esc(p.name) + ' <span class="badge">' + (j.mode === 'module' ? 'Home Only' : 'Home &amp; Install') + '</span></h2><div class="muted">' + esc(j.site.address + ', ' + j.site.suburb + ' ' + j.site.state) + ' · ' + j.id + '</div>' +
      (j.contract && j.contract.status === 'executed' ? '<div style="margin:12px 0 4px" class="row between"><b>Build progress</b><span class="muted">' + pct + '% of stages complete</span></div><div class="progress"><div style="width:' + pct + '%"></div></div>' + (next ? '<p style="margin-top:8px">Next: <b>' + esc(next.label) + '</b> — forecast ' + E.fmtDate(next.forecast) + (next.forecast !== next.planned ? ' <span class="muted">(planned ' + E.fmtDate(next.planned) + ')</span>' : '') + '</p>' : '') : '<p style="margin-top:10px">' + esc(p.features) + ' · ' + p.area + ' m²</p>') +
      '</div></div><div style="margin-top:16px">' + journey(j) + '</div></div>' +
      '<div class="grid g2"><div class="card"><div class="card-head"><h3>Things to do</h3>' + (acts.length ? '<span class="badge amber">' + acts.filter((a) => !a.soft).length + ' need you</span>' : '') + '</div>' +
      (acts.length ? '<ul class="actions-list">' + acts.map((a) => '<li class="' + (a.soft ? 'soft' : '') + '"><span class="ico">' + icon(a.soft ? 'info' : 'alert') + '</span><span class="txt">' + esc(a.text) + '</span><a class="btn sm" href="#/' + a.route + '">Open</a></li>').join('') + '</ul>' : '<div class="empty">' + icon('check') + '<br>Nothing needs your attention right now.</div>') + '</div>' +
      '<div class="card"><h3>Payments</h3>' + (due.length ? due.map((i) => '<div class="row between" style="padding:6px 0"><div><b>' + i.id + '</b> <span class="muted">' + esc(i.label) + '</span><div class="muted" style="font-size:13px">Due ' + E.fmtDate(i.dueAt) + '</div></div><b class="mono">' + E.money(i.total, 2) + '</b></div>').join('') + '<a class="btn primary sm" href="#/payments" style="margin-top:8px">View &amp; pay</a>' : '<p class="muted">No payments due.</p>' + (nextLine ? '<p>Next payment: <b>' + esc(nextLine.label) + '</b> (' + E.money(nextLine.amount) + ') when ' + esc(nextLine.reason.replace(/^Waits for stage: /, '').toLowerCase()) + ' is complete.</p>' : '')) +
      '<div class="alert shield" style="margin-top:12px;margin-bottom:0">' + icon('shield') + '<div><strong>We never change bank details by email.</strong> Only pay using the details inside this portal.</div></div></div></div>' +
      (lastUpdate ? '<div class="card"><div class="card-head"><h3>Latest update from your project manager</h3><span class="muted">' + E.fmtDate(lastUpdate.publishedAt) + '</span></div><p style="white-space:pre-line">' + esc(lastUpdate.text) + '</p><p class="muted" style="font-size:12px">Approved by ' + esc(lastUpdate.approvedBy) + '</p></div>' : '') +
      (photos.length ? '<div class="card"><div class="card-head"><h3>Latest photos</h3><a href="#/progress" class="btn sm">See full timeline</a></div><div class="photos">' + photos.map((st) => st.photos.map((ph2) => '<img src="' + IMG + ph2 + '" alt="" data-act="photo" data-arg="' + ph2 + '" data-cap="' + esc(st.label) + '">').join('')).join('') + '</div></div>' : '') +
      '<div class="card"><h3>Your ECH team</h3><div class="grid g3">' + [['EW', 'Emma Walsh', 'Sales Consultant'], ['DK', 'Dan Kelly', 'Project Manager'], ['RP', 'Raj Patel', 'Accounts']].map((t) => '<div class="row"><span class="avatar">' + t[0] + '</span><div><b>' + t[1] + '</b><div class="muted" style="font-size:13px">' + t[2] + '</div></div></div>').join('') + '</div><p class="muted" style="margin-top:12px;margin-bottom:0">Message us any time under <a href="#/messages">Messages</a>. Every conversation stays with your job.</p></div>';
  }

  function vProgress(j) {
    const s = S();
    if (!j.contract || j.contract.status !== 'executed') {
      return '<div class="page-head"><div><h1>Build progress</h1><p>Your factory and site timeline starts when your building contract is signed by both parties.</p></div></div>' +
        '<div class="card">' + journey(j) + '</div><div class="card"><h3>How it works</h3><div class="timeline">' + [
        ['Talk to us', 'Tell us about your property, budget and what you need the home for.'],
        ['Engage ECH', 'Sign the Non-Domestic Works Request ($10,000 incl. GST). We prepare your site plan, floor plan and elevations, and manage the planning application.'],
        ['Approvals', 'Site reports and permits are coordinated for your property and council. Third-party reports are billed separately at cost.'],
        ['Contract & estimate', 'A full project estimate confirming what\'s included, what\'s an allowance and what\'s your responsibility.'],
        ['Factory build', 'Your modules are built and fitted out in the factory while site works and footings are prepared.'],
        ['Shipping & delivery', 'Modules are shipped to an Australian port, then transported to your site.'],
        ['Installation', 'Modules are craned onto footings, joined, connected to services and finished on site.'],
        ['Handover', 'An occupancy certificate is obtained and we hand over the keys.']
      ].map((x, i) => { const cur = E.PHASES.findIndex((p) => p.key === E.phaseOf(j)); return '<div class="tl-item ' + (i < cur ? 'done' : i === cur ? 'next' : '') + '"><span class="marker">' + (i < cur ? icon('check') : '') + '</span><div class="tl-title">' + (i + 1) + '. ' + x[0] + '</div><div class="tl-note">' + x[1] + '</div></div>'; }).join('') + '</div></div>';
    }
    const next = j.stages.find((st) => st.status !== 'done');
    const updates = j.updates.filter((u) => u.status === 'published').slice().reverse();
    return '<div class="page-head"><div><h1>Build progress</h1><p>Every stage, with photos from the factory and your site. Dates update as the project moves.</p></div></div>' +
      '<div class="card">' + journey(j) + '</div>' +
      '<div class="grid g2" style="grid-template-columns:1.6fr 1fr"><div class="card"><h3>Timeline</h3><div class="timeline">' + j.stages.map((st) => {
        const late = st.status !== 'done' && st.forecast && st.planned && new Date(st.forecast) > new Date(st.planned);
        return '<div class="tl-item ' + (st.status === 'done' ? 'done' : (next && st.key === next.key ? 'next' : '')) + '"><span class="marker">' + (st.status === 'done' ? icon('check') : '') + '</span><div class="tl-head"><span class="tl-title">' + esc(st.label) + '</span><span class="tl-meta">' + (st.status === 'done' ? 'Completed ' + E.fmtDate(st.completedAt) : 'Forecast ' + E.fmtDate(st.forecast) + (late ? ' <span class="badge amber">moved</span>' : '')) + '</span></div><div class="tl-note">' + esc(st.note || st.desc) + '</div>' + (late && st.delayReason ? '<div class="tl-note"><b>Why it moved:</b> ' + esc(st.delayReason) + '</div>' : '') +
          (st.photos.length ? '<div class="photos">' + st.photos.map((ph) => '<img src="' + IMG + ph + '" alt="" data-act="photo" data-arg="' + ph + '" data-cap="' + esc(st.label) + '">').join('') + '</div>' : '') + '</div>';
      }).join('') + '</div></div>' +
      '<div><div class="card"><h3>Weekly updates</h3>' + (updates.length ? updates.map((u) => '<div style="border-bottom:1px solid var(--line-2);padding-bottom:10px;margin-bottom:10px"><div class="muted" style="font-size:13px">' + E.fmtDate(u.publishedAt) + ' · ' + esc(u.approvedBy) + '</div><p style="white-space:pre-line;font-size:14px">' + esc(u.text) + '</p></div>').join('') : '<p class="muted">Your project manager posts an update each week once the build starts.</p>') + '</div>' +
      '<div class="card"><h3>Your programme</h3><table class="t"><tbody>' + j.stages.map((st) => '<tr><td>' + esc(st.label) + '</td><td class="num">' + (st.status === 'done' ? badge('done') : E.fmtDate(st.forecast)) + '</td></tr>').join('') + '</tbody></table></div></div></div>';
  }

  function vApprovals(j) {
    const s = S();
    if (!j.ndwr || !j.ndwr.paidAt) return '<div class="page-head"><div><h1>Approvals &amp; checks</h1><p>These start once your engagement agreement is signed and paid.</p></div></div><div class="card">' + checksTable(j, false) + '</div>';
    const third = j.checks.filter((c) => c.cost);
    const thirdTotal = third.filter((c) => c.status !== 'na').reduce((a, c) => a + c.cost * 1.1, 0);
    return '<div class="page-head"><div><h1>Approvals &amp; checks</h1><p>Everything that must be in place before your contract, your deposit and work on site. You can see who is responsible for each item.</p></div></div>' +
      '<div class="grid g3" style="margin-bottom:16px">' + kpi('Complete', j.checks.filter((c) => c.status === 'done' || c.status === 'na').length + ' / ' + j.checks.length) + kpi('Waiting on you', j.checks.filter((c) => c.owner === 'Customer' && c.status === 'pending').length) + kpi('Third-party site costs', E.money(thirdTotal), 'Billed at cost. Recommended allowance $10,000') + '</div>' +
      '<div class="card">' + checksTable(j, true) + '</div>';
  }
  const kpi = (label, value, sub) => '<div class="kpi"><div class="label">' + label + '</div><div class="value">' + value + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>';
  function checksTable(j, live) {
    const before = { contract: 'Before contract', deposit: 'Before deposit', footings: 'Before footings' };
    return '<div class="table-wrap"><table class="t"><thead><tr><th>Check</th><th>Who</th><th>Needed</th><th>Status</th><th>Document</th><th></th></tr></thead><tbody>' + j.checks.map((c) =>
      '<tr><td><b>' + esc(c.label) + '</b>' + (c.note ? '<div class="muted" style="font-size:13px">' + esc(c.note) + '</div>' : '') + (c.cost ? '<div class="muted" style="font-size:12px">Approx. ' + E.money(c.cost * 1.1) + ' at cost</div>' : '') + '</td><td>' + (c.owner === 'Customer' ? '<span class="badge amber">You</span>' : '<span class="badge">' + esc(c.owner) + '</span>') + '</td><td class="muted">' + before[c.before] + '</td><td>' + badge(c.status) + '</td><td>' + (c.doc ? icon('doc').replace('<svg', '<svg style="width:14px;height:14px;vertical-align:-2px"') + ' ' + esc(c.doc) : '—') + '</td><td>' +
      (live && c.owner === 'Customer' && c.status === 'pending' ? '<button class="btn sm primary" data-act="uploadCheck" data-arg="' + c.key + '">' + icon('upload') + 'Upload</button>' + (c.key === 'finance' ? ' <button class="btn sm" data-act="naCheck" data-arg="' + c.key + '">Paying cash</button>' : '') : '') + '</td></tr>').join('') + '</tbody></table></div>';
  }

  function vEstimate(j) {
    const s = S();
    const ests = j.estimates.filter((e) => e.status !== 'draft');
    if (!ests.length) return '<div class="page-head"><div><h1>Project estimate</h1><p>Your full project estimate is prepared once your site reports and approvals are under way.</p></div></div><div class="card empty">' + icon('doc') + '<br>No estimate yet. We\'ll let you know as soon as it\'s ready.</div>';
    const cur = ests.slice(-1)[0];
    const bonus = j.bonus && j.bonus.eligible;
    return '<div class="page-head"><div><h1>Project estimate</h1><p>Every version is kept, so you can see exactly what changed during negotiation.</p></div><div class="row">' + ests.slice().reverse().map((e) => '<button class="btn sm" data-act="viewEstimate" data-arg="' + e.v + '">v' + e.v + ' ' + badge(e.status) + '</button>').join('') + '</div></div>' +
      (bonus ? '<div class="alert ok">' + icon('spark') + '<div><b>Christmas Bonus applied.</b> Your engagement was signed and paid between 1 and 24 December 2026, so up to $5,000 comes off your eligible extras. Your build must take place within 12 months.</div></div>' : '') +
      '<div class="card"><div class="card-head"><h2>Estimate v' + cur.v + ' ' + badge(cur.status) + '</h2><span class="muted">Valid until ' + E.fmtDate(cur.validUntil) + '</span></div>' + UI.docEstimate(s, j, cur) +
      (cur.status === 'sent' ? '<div class="row" style="margin-top:16px"><button class="btn primary" data-act="acceptEstimate" data-arg="' + cur.v + '">' + icon('check') + 'Accept estimate v' + cur.v + '</button><button class="btn" data-act="changeEstimate" data-arg="' + cur.v + '">Ask for changes</button><span class="muted">Accepting lets us prepare your building contract. You only commit when you sign the contract.</span></div>' : '') +
      (cur.status === 'changes-requested' ? '<div class="alert warn" style="margin-top:14px">' + icon('info') + '<div>You asked for changes. Your consultant will send an updated version.</div></div>' : '') + '</div>';
  }

  function vAgreements(j) {
    const s = S();
    const c = me();
    const n = j.ndwr;
    const k = j.contract;
    const card = (title, status, desc, buttons) => '<div class="card"><div class="card-head"><h3>' + title + '</h3>' + status + '</div><p class="muted">' + desc + '</p><div class="row">' + buttons + '</div></div>';
    let html = '<div class="page-head"><div><h1>Agreements</h1><p>Sign securely online. Each signature records your typed name, the time and a one-time code sent to your email.</p></div></div>';
    html += card('1. Non-Domestic Works Request (engagement)', n ? badge(n.status === 'issued' ? 'pending' : 'signed', n.status === 'issued' ? 'Ready to sign' : 'Signed ' + E.fmtDate(n.signedAt)) : badge('locked', 'Not issued yet'),
      'Starts your drawings and approvals. $10,000 incl. GST, payable on signing. Includes a $2,500 planning allowance, site plan, standard modular drawings and project management of your reports.',
      n ? '<button class="btn" data-act="viewNdwr">View</button>' + (n.status === 'issued' ? '<button class="btn primary" data-act="signNdwr">' + icon('pen') + 'Review &amp; sign</button>' : '') : '');
    html += card('2. Building contract', k ? badge(k.status === 'issued' ? 'pending' : k.status, k.status === 'issued' ? 'Ready to sign' : null) : badge('locked', 'After you accept an estimate'),
      k ? E.contractType(s, k.contractTypeId).name + ' · ' + E.money(k.price) + ' incl. GST' + (k.status === 'executed' ? ' · fully signed ' + E.fmtDate(k.executedAt) : '') : 'Your building contract is issued once you accept a project estimate and the pre-contract approvals are complete.',
      k ? '<button class="btn" data-act="viewContract">View</button>' + (k.status === 'issued' ? '<button class="btn primary" data-act="signContract">' + icon('pen') + 'Review &amp; sign</button>' : '') : '');
    if (k && k.status === 'issued') html += '<div class="alert info">' + icon('info') + '<div>Before signing, read the Consumer Building Guide (attached to your contract). You have a ' + (k.coolingOffDays || 5) + '-business-day cooling-off period after receiving the signed contract.</div></div>';
    return html;
  }

  function vPayments(j) {
    const s = S();
    const invs = s.invoices.filter((i) => i.jobId === j.id).slice().reverse();
    const lines = E.billingLines(s, j);
    const f = E.jobFinance(s, j);
    const unlocked = Date.now() < bankUnlockedUntil;
    const bank = E.BANK;
    return '<div class="page-head"><div><h1>Payments</h1><p>Invoices are raised automatically from your contract\'s payment schedule as each stage is completed and verified.</p></div></div>' +
      '<div class="alert shield">' + icon('shield') + '<div><strong>Protect yourself from payment scams.</strong> ECH will never send or change bank details by email, SMS or phone. Only pay using the details below, inside this portal. Your bank will also show a <b>Confirmation of Payee</b> name check: it should match the account name below. If anything looks different, stop and call 1300 821 333.</div></div>' +
      '<div class="grid g4" style="margin-bottom:16px">' + kpi('Contract value', f.contractValue ? E.money(f.contractValue) : '—', f.contractValue ? 'incl. approved variations' : 'after contract') + kpi('Paid to date', E.money(f.received)) + kpi('Awaiting payment', E.money(f.outstanding)) + kpi('Remaining under contract', f.contractValue ? E.money(Math.max(0, f.contractValue - invs.filter((i) => i.stream === 'build').reduce((a, i) => a + i.total, 0))) : '—') + '</div>' +
      '<div class="grid g2" style="grid-template-columns:1.5fr 1fr"><div class="card"><h3>Invoices &amp; receipts</h3>' + (invs.length ? '<div class="table-wrap"><table class="t"><thead><tr><th>Invoice</th><th>For</th><th>Due</th><th class="num">Amount</th><th>Status</th><th></th></tr></thead><tbody>' + invs.map((i) => '<tr><td class="mono"><b>' + i.id + '</b></td><td>' + esc(i.label) + '</td><td class="muted">' + E.fmtDate(i.dueAt) + '</td><td class="num">' + E.money(i.total, 2) + '</td><td>' + (i.status === 'issued' && j.paidNotices.includes(i.id) ? badge('in-progress', 'Checking payment') : badge(i.status)) + '</td><td style="white-space:nowrap"><button class="btn sm" data-act="viewInvoice" data-arg="' + i.id + '">View</button>' + (i.receiptId ? ' <button class="btn sm" data-act="viewReceipt" data-arg="' + i.receiptId + '">Receipt</button>' : '') + (i.status === 'issued' && !j.paidNotices.includes(i.id) ? ' <button class="btn sm primary" data-act="saysPaid" data-arg="' + i.id + '">I\'ve paid</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">No invoices yet.</div>') + '</div>' +
      '<div class="card"><h3>' + icon('lock').replace('<svg', '<svg style="width:16px;height:16px;vertical-align:-2px"') + ' ECH bank details</h3>' + (unlocked ? '<dl class="kv"><dt>Account name</dt><dd><b>' + esc(bank.name) + '</b></dd><dt>BSB</dt><dd class="mono">' + bank.bsb + '</dd><dt>Account</dt><dd class="mono">' + bank.account + '</dd><dt>Reference</dt><dd class="mono">' + j.id + ' + invoice number</dd></dl><p class="muted" style="font-size:12px;margin-top:8px">' + esc(bank.note) + ' Hidden again in 10 minutes.</p>' : '<p class="muted">Hidden for your security. We\'ll confirm it\'s you with a one-time code before showing them.</p><button class="btn primary" data-act="unlockBank">' + icon('lock') + 'Show bank details</button>') + '</div></div>' +
      (lines.length ? '<div class="card"><h3>Payment schedule</h3><div class="table-wrap"><table class="t"><thead><tr><th>Stage</th><th class="num">%</th><th class="num">Amount</th><th>Status</th></tr></thead><tbody>' + lines.map((l) => '<tr><td><b>' + esc(l.label) + '</b><div class="muted" style="font-size:13px">' + esc(l.desc) + '</div></td><td class="num">' + (l.pct != null ? l.pct + '%' : '—') + '</td><td class="num">' + E.money(l.amount, 2) + '</td><td>' + (l.status === 'locked' ? '<span class="muted" style="font-size:13px">' + esc(l.reason.replace('Blocked: ', '')) + '</span>' : l.status === 'ready' ? badge('in-progress', 'Stage complete — invoice coming') : badge(l.status === 'paid' ? 'paid' : 'issued')) + '</td></tr>').join('') + '</tbody></table></div><p class="hint">Payment stages follow ECH\'s standard schedule for your contract type. Stage claims are only raised once the stage is verified by your project manager.</p></div>' : '');
  }

  function vChanges(j) {
    const s = S();
    const vars = j.variations.slice().reverse();
    const canRequest = j.ndwr && j.ndwr.paidAt;
    return '<div class="page-head"><div><h1>Changes (variations)</h1><p>Any change to your home is priced, shows its effect on time, and only goes ahead once you approve and sign it here.</p></div>' + (canRequest ? '<button class="btn primary" data-act="requestVariation">Request a change</button>' : '') + '</div>' +
      (vars.length ? vars.map((v) => '<div class="card"><div class="card-head"><h3>' + v.id + ' · ' + esc(v.title) + '</h3>' + badge(v.status) + '</div><p>' + esc(v.description || '') + '</p><dl class="kv"><dt>Requested by</dt><dd>' + esc(v.requestedBy) + ' · ' + E.fmtDate(v.createdAt) + '</dd>' +
        (v.status !== 'requested' && v.status !== 'draft' ? '<dt>Price</dt><dd><b>' + E.money(v.amount, 2) + '</b> incl. GST</dd><dt>Time impact</dt><dd>' + (v.days ? '+' + v.days + ' working day' + (v.days > 1 ? 's' : '') : 'None') + '</dd><dt>Billed with</dt><dd>' + esc((j.stages.find((st) => st.key === v.stage) || {}).label || v.stage || '—') + '</dd>' : '<dt>Status</dt><dd>Your project manager is pricing this change.</dd>') +
        (v.signature ? '<dt>Signed</dt><dd>' + esc(v.signature.name) + ' · ' + E.fmtDate(v.signature.at, true) + '</dd>' : '') + '</dl>' +
        (v.status === 'priced' ? '<div class="row" style="margin-top:12px"><button class="btn primary" data-act="approveVariation" data-arg="' + v.id + '">' + icon('pen') + 'Approve &amp; sign</button><button class="btn" data-act="declineVariation" data-arg="' + v.id + '">Decline</button></div>' : '') + '</div>').join('')
        : '<div class="card empty">No changes yet.</div>');
  }

  function vSelections(j) {
    const locked = j.selectionsLockAt && new Date(j.selectionsLockAt) < new Date();
    const pal = { Light: 'A fresh, timeless backdrop that works with any décor.', Neutral: 'Earthy textures and organic materials for a warm, grounded feel.', Dark: 'Timber, marble and concrete with black accents.' };
    return '<div class="page-head"><div><h1>Selections</h1><p>Choose your finishes. Selections lock when your modules go into production, so the factory has everything it needs.</p></div>' + (j.selectionsLockAt ? badge(locked ? 'closed' : 'scheduled', locked ? 'Locked ' + E.fmtDate(j.selectionsLockAt) : 'Locks ' + E.fmtDate(j.selectionsLockAt)) : '') + '</div>' +
      (locked ? '<div class="alert warn">' + icon('lock') + '<div>Your selections are locked for production. To change one, request a change (variation).</div></div>' : '') +
      '<div class="grid g2">' + Object.keys(E.SELECTIONS).map((k) => '<div class="card"><h3>' + esc(E.SELECTIONS[k].label) + '</h3>' + E.SELECTIONS[k].options.map((o) => '<label class="check"><input type="radio" name="sel-' + k + '" data-change="setSelection" data-key="' + k + '" value="' + esc(o) + '"' + (j.selections[k] === o ? ' checked' : '') + (locked ? ' disabled' : '') + '> <span><b>' + esc(o) + '</b>' + (k === 'palette' ? '<div class="muted" style="font-size:13px">' + pal[o] + '</div>' : '') + '</span></label>').join('') + '</div>').join('') + '</div>';
  }

  function vDocuments(j) {
    const s = S();
    const rows = [];
    if (j.ndwr) rows.push({ name: 'Non-Domestic Works Request', kind: 'Agreement', at: j.ndwr.signedAt || j.ndwr.issuedAt, act: 'viewNdwr' });
    j.estimates.filter((e) => e.status !== 'draft').forEach((e) => rows.push({ name: 'Project estimate v' + e.v, kind: 'Estimate', at: e.sentAt, act: 'viewEstimate', arg: e.v }));
    if (j.contract) rows.push({ name: 'Building contract', kind: 'Contract', at: j.contract.issuedAt, act: 'viewContract' });
    s.invoices.filter((i) => i.jobId === j.id).forEach((i) => rows.push({ name: 'Tax invoice ' + i.id, kind: 'Invoice', at: i.issuedAt, act: 'viewInvoice', arg: i.id }));
    s.receipts.filter((r) => r.jobId === j.id).forEach((r) => rows.push({ name: 'Receipt ' + r.id, kind: 'Receipt', at: r.at, act: 'viewReceipt', arg: r.id }));
    j.documents.filter((d) => d.visible && d.ref !== 'contract').forEach((d) => rows.push({ name: d.name, kind: d.kind, at: d.at, file: true }));
    if (E.phaseOf(j) === 'handover' && j.mode === 'install') ['Occupancy certificate.pdf', 'Builder\'s warranty.pdf', 'Appliance manuals.pdf', 'As-built plans.pdf', 'Maintenance guide.pdf'].forEach((n) => rows.push({ name: n, kind: 'Handover pack', at: (j.stages.find((x) => x.key === 'oc') || {}).completedAt, file: true }));
    rows.sort((a, b) => new Date(b.at) - new Date(a.at));
    return '<div class="page-head"><div><h1>Documents</h1><p>Everything for your home in one place: agreements, estimates, invoices, receipts, reports, certificates and your handover pack.</p></div></div><div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Document</th><th>Type</th><th>Date</th><th></th></tr></thead><tbody>' +
      rows.map((r) => '<tr><td>' + icon('doc').replace('<svg', '<svg style="width:15px;height:15px;vertical-align:-2px;margin-right:4px"') + esc(r.name) + '</td><td><span class="badge">' + esc(r.kind) + '</span></td><td class="muted">' + E.fmtDate(r.at) + '</td><td>' + (r.act ? '<button class="btn sm" data-act="' + r.act + '" data-arg="' + esc(r.arg || '') + '">View</button>' : '<span class="muted" style="font-size:12px">File (demo placeholder)</span>') + '</td></tr>').join('') + '</tbody></table></div></div>';
  }

  function vMessages(j) {
    const c = me();
    return '<div class="page-head"><div><h1>Messages</h1><p>Talk to your ECH team. Messages stay with your job, so everyone working on your home sees the same history.</p></div></div><div class="card"><div class="msgs" id="msgs">' +
      (j.messages.length ? j.messages.slice().sort((a, b) => new Date(a.at) - new Date(b.at)).map((m) => '<div class="msg ' + (m.type === 'customer' ? 'me' : '') + '"><div class="who">' + esc(m.from) + (m.type !== 'customer' ? ' · ECH ' + esc(E.ROLE_LABELS[m.role] || '') : '') + '</div>' + esc(m.text) + '<div class="when">' + E.fmtDate(m.at, true) + '</div></div>').join('') : '<div class="empty">No messages yet.</div>') +
      '</div><form class="row" data-submit="sendMessage" style="margin-top:12px"><input class="i" name="text" placeholder="Write a message…" style="flex:1" autocomplete="off"><button class="btn primary">Send</button></form><p class="hint">For your security, never send bank details or passwords in messages.</p></div>';
  }

  function vAftercare(j) {
    const installed = j.stages.some((st) => (st.key === 'lockup' || st.key === 'landed') && st.status === 'done');
    return '<div class="page-head"><div><h1>Aftercare &amp; defects</h1><p>Report anything that needs fixing. We\'ll schedule it and keep you posted here.</p></div>' + (installed ? '<button class="btn primary" data-act="reportDefect">Report an issue</button>' : '') + '</div>' +
      (!installed ? '<div class="card empty">Available once your home is installed.</div>' : '') +
      (j.defects.length ? j.defects.slice().reverse().map((d) => '<div class="card"><div class="card-head"><h3>' + d.id + ' · ' + esc(d.title) + '</h3>' + badge(d.status) + '</div><p><b>Where:</b> ' + esc(d.location) + '</p><p>' + esc(d.description) + '</p>' + (d.history.length ? '<div class="timeline">' + d.history.map((h) => '<div class="tl-item done"><span class="marker">' + icon('check') + '</span><div class="tl-head"><span class="tl-title">' + esc(h.status) + '</span><span class="tl-meta">' + E.fmtDate(h.at) + '</span></div><div class="tl-note">' + esc(h.note) + '</div></div>').join('') + '</div>' : '<p class="muted">Received ' + E.fmtDate(d.createdAt) + '. We\'ll be in touch shortly.</p>') + '</div>').join('') : (installed ? '<div class="card empty">No issues reported.</div>' : '')) +
      (E.phaseOf(j) === 'handover' && j.mode === 'install' ? '<div class="card"><h3>Your warranty</h3><p>Standard builder\'s warranty included' + (j.options.includes('warranty10') ? ', plus the <b>10-year structural warranty</b>' : '') + '. Statutory warranties in NSW: 6 years for major defects, 2 years for other defects.</p></div>' : '');
  }

  // ---------------------------------------------------------------------------
  // Events
  // ---------------------------------------------------------------------------
  const handlers = {
    logout() { session.clear('customer'); session.clear('job'); location.hash = '#/'; render(); },
    demoLogin(arg) { signIn(S().customers.find((c) => c.id === arg)); },
    resetDemo() { UI.confirmBox('Reset all demo data?', '<p>This restores the demo customers and jobs and clears anything created during the demo, in this browser only.</p>', 'Reset', () => { E.reset(); session.clear('customer'); session.clear('job'); UI.toast('Demo data reset.'); render(); }, 'danger'); },
    photo(arg, el) { lightbox(IMG + arg, el.dataset.cap); },
    pickProduct(arg) { const w = wiz(); w.data.productId = arg; const m = $('#wizform [name=mode]:checked'); if (m) w.data.mode = m.value; saveWiz(w); renderWizard(); },
    wizardBack() { const w = wiz(); w.step = Math.max(0, w.step - 1); saveWiz(w); renderWizard(); },
    uploadCheck(key) {
      const j = job();
      const ch = j.checks.find((c) => c.key === key);
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = '.pdf,.jpg,.jpeg,.png';
      inp.onchange = () => {
        const file = inp.files[0];
        if (!file) return;
        // Demo: only the file name is stored. In production the file goes to encrypted storage in Australia.
        run((s) => A.updateCheck(s, j.id, key, { status: 'done', doc: file.name }, actor()), 'Uploaded ' + file.name + '. ECH has been notified.');
      };
      inp.click();
      toast('Choose a file for: ' + ch.label);
    },
    naCheck(key) { const j = job(); run((s) => A.updateCheck(s, j.id, key, { status: 'na', note: 'Customer paying cash' }, actor()), 'Marked as not applicable.'); },
    viewEstimate(v) { const j = job(); const e = j.estimates.find((x) => String(x.v) === String(v)); showDoc('Project estimate v' + e.v, UI.docEstimate(S(), j, e)); },
    acceptEstimate(v) {
      const j = job();
      UI.confirmBox('Accept estimate v' + v + '?', '<p>We\'ll prepare your building contract based on this estimate. You don\'t commit to the build until you sign the contract.</p>', 'Accept estimate', () => run((s) => A.acceptEstimate(s, j.id, +v, actor()), 'Estimate accepted. Your consultant will issue your contract.'));
    },
    changeEstimate(v) {
      const j = job();
      form('Ask for changes to estimate v' + v, '<label class="f"><span>What would you like changed?</span><textarea class="i" name="text" required></textarea></label>', 'Send request', (d) => { if (!d.text.trim()) { toast('Please describe the change.', true); return false; } run((s) => A.requestEstimateChanges(s, j.id, +v, d.text.trim(), actor()), 'Sent to your consultant.'); });
    },
    viewNdwr() { const j = job(); showDoc('Non-Domestic Works Request', UI.docNdwr(S(), j)); },
    viewContract() { const j = job(); showDoc('Building contract', UI.docContract(S(), j)); },
    async signNdwr() {
      const j = job(); const c = me();
      const sig = await sign({ title: 'Sign: Non-Domestic Works Request', summary: UI.docNdwr(S(), j), name: c.name, email: c.email, extraConsent: 'I understand $10,000 (incl. GST) is payable on signing.' });
      if (sig) run((s) => A.signNdwr(s, j.id, actor(), sig), 'Signed. Your $10,000 engagement invoice is in Payments.');
    },
    async signContract() {
      const j = job(); const c = me();
      const sig = await sign({ title: 'Sign: Building contract', summary: UI.docContract(S(), j), name: c.name, email: c.email, extraConsent: 'I have received and read the Consumer Building Guide and understand my cooling-off rights.' });
      if (sig) run((s) => A.signContract(s, j.id, actor(), sig), 'Contract signed. ECH will countersign and send your copy.');
    },
    viewInvoice(id) { const inv = S().invoices.find((i) => i.id === id); showDoc('Tax invoice ' + id, UI.docInvoice(S(), inv)); },
    viewReceipt(id) { const r = S().receipts.find((x) => x.id === id); showDoc('Receipt ' + id, UI.docReceipt(S(), r)); },
    saysPaid(id) { UI.confirmBox('Tell ECH you\'ve paid ' + id + '?', '<p>Accounts will match your transfer with our bank statement and send your receipt here. Transfers can take 1–2 business days to arrive.</p>', 'Yes, I\'ve paid', () => run((s) => A.customerSaysPaid(s, id, actor()), 'Thanks! Accounts has been notified.')); },
    async unlockBank() {
      const ok = await stepUp('Bank details are protected. Confirm it\'s you to view them.', me().email);
      if (ok) { bankUnlockedUntil = Date.now() + 10 * 60 * 1000; render(); }
    },
    requestVariation() {
      const j = job();
      form('Request a change', '<label class="f"><span>What would you like to change?</span><input class="i" name="title" placeholder="e.g. Add a second split system in the study" required></label><label class="f"><span>Details</span><textarea class="i" name="description"></textarea></label><p class="hint">Your project manager will price it and show any time impact. Nothing changes until you approve and sign.</p>', 'Send request', (d) => {
        if (!d.title.trim()) { toast('Please describe the change.', true); return false; }
        run((s) => A.createVariation(s, j.id, { title: d.title.trim(), description: d.description.trim() }, actor()), 'Change requested. We\'ll price it for you.');
      });
    },
    async approveVariation(vid) {
      const j = job(); const c = me(); const v = j.variations.find((x) => x.id === vid);
      const sig = await sign({ title: 'Approve variation ' + vid, summary: '<div class="card"><h3>' + esc(v.title) + '</h3><p>' + esc(v.description) + '</p><dl class="kv"><dt>Price</dt><dd><b>' + E.money(v.amount, 2) + '</b> incl. GST (added to your contract)</dd><dt>Time impact</dt><dd>' + (v.days ? '+' + v.days + ' working day(s) to remaining stages' : 'None') + '</dd><dt>Invoiced</dt><dd>When "' + esc((j.stages.find((st) => st.key === v.stage) || {}).label || v.stage) + '" is complete</dd></dl></div>', name: c.name, email: c.email });
      if (sig) run((s) => A.decideVariation(s, j.id, vid, true, actor(), sig), 'Variation approved and signed.');
    },
    declineVariation(vid) { const j = job(); UI.confirmBox('Decline variation ' + vid + '?', '<p>The change won\'t go ahead. You can request it again later.</p>', 'Decline', () => run((s) => A.decideVariation(s, j.id, vid, false, actor()), 'Variation declined.'), 'danger'); },
    reportDefect() {
      const j = job();
      form('Report an issue', '<label class="f"><span>What\'s wrong?</span><input class="i" name="title" required></label><label class="f"><span>Where in the home?</span><input class="i" name="location" placeholder="e.g. Kitchen, under the sink"></label><label class="f"><span>Details</span><textarea class="i" name="description"></textarea></label><label class="f"><span>Photo (optional)</span><input class="i" type="file" accept="image/*" name="photo"></label>', 'Submit', (d) => {
        if (!d.title.trim()) { toast('Please describe the issue.', true); return false; }
        run((s) => A.createDefect(s, j.id, { title: d.title.trim(), location: d.location, description: d.description }, actor()), 'Reported. Your project manager will be in touch.');
      });
    }
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const h = handlers[el.dataset.act];
    if (h) { e.preventDefault(); h(el.dataset.arg, el); }
  });
  document.addEventListener('change', (e) => {
    const el = e.target.closest('[data-change]');
    if (!el) return;
    if (el.dataset.change === 'switchJob') { session.set('job', el.value); render(); }
    if (el.dataset.change === 'setSelection') { const j = job(); run((s) => A.setSelection(s, j.id, el.dataset.key, el.value, actor()), 'Saved: ' + el.value); }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-submit]');
    if (!f) return;
    e.preventDefault();
    const kind = f.dataset.submit;
    if (kind === 'login') {
      const email = f.email.value.trim().toLowerCase();
      const c = S().customers.find((x) => x.email === email);
      if (!c) { toast('We couldn\'t find an account for that email. New to ECH? Choose "Start your home".', true); return; }
      stepUp('Enter the code we sent to sign in.', email).then((ok) => { if (ok) signIn(c); });
    }
    if (kind === 'wizardNext') {
      const w = wiz();
      try { wizardCollect(w); } catch (err) { toast(err.message, true); return; }
      if (w.step < WSTEPS.length - 1) { w.step++; saveWiz(w); renderWizard(); window.scrollTo(0, 0); return; }
      const d = w.data;
      stepUp('Confirm your email to create your secure portal.', d.email).then((ok) => {
        if (!ok) return;
        const r = run((s) => A.registerCustomer(s, d));
        if (r) { session.clear('wizard'); signIn(r.customer); }
      });
    }
    if (kind === 'sendMessage') {
      const text = f.text.value.trim();
      if (!text) return;
      const j = job();
      run((s) => A.addMessage(s, j.id, actor(), text));
      const box = $('#msgs'); if (box) box.scrollTop = box.scrollHeight;
    }
  });

  render();
})();
