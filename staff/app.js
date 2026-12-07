/* ECH staff portal (prototype): sales, project management, accounts, admin */
(function () {
  'use strict';
  const E = window.ECH;
  const { esc, $, $$, icon, toast, run, modal, form, lightbox, badge, showDoc, route, session, IMG } = window.UI;
  const A = E.actions;
  const app = $('#app');
  const S = () => E.state;

  const me = () => { const id = session.get('staff'); return id ? S().staff.find((x) => x.id === id) : null; };
  const actor = () => E.actorStaff(me());
  const can = (perm) => E.can(actor(), perm);
  const ROLE_HOME = { sales: 'Sales', pm: 'Project management', accounts: 'Accounts', admin: 'Admin' };
  const PHOTO_LIBRARY = ['stage-factory.jpg', 'stage-interior.jpg', 'stage-interior2.jpg', 'stage-kitchen.jpg', 'stage-delivery.jpg', 'stage-crane.jpg', 'stage-footings.jpg', 'stage-onsite.jpg', 'stage-elevated.jpg', 'stage-complete.jpg', 'stage-complete2.jpg', 'stage-bega.jpg', 'stage-tocumwal.jpg', 'progress-frame.jpg'];

  // Disabled button with the reason, when the role may not do something.
  function btn(perm, label, act, arg, cls, extraAttrs) {
    const allowed = !perm || can(perm);
    const need = perm ? (E.PERMISSIONS[perm] || []).map((r) => E.ROLE_LABELS[r]).join(' / ') : '';
    const why = perm === 'never' ? 'Blocked until the checks above are complete' : need + ' only (segregation of duties)';
    return '<button class="btn sm ' + (cls || '') + (allowed ? '' : ' disabled') + '" ' + (allowed ? 'data-act="' + act + '" data-arg="' + esc(arg == null ? '' : arg) + '"' : 'title="' + esc(why) + '"') + ' ' + (extraAttrs || '') + '>' + label + '</button>';
  }
  const kpi = (label, value, sub) => '<div class="kpi"><div class="label">' + label + '</div><div class="value">' + value + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>';
  const initials = (n) => n.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();
  const phaseLabel = (j) => { const p = E.PHASES.find((x) => x.key === E.phaseOf(j)); return p.n + '. ' + p.label; };

  // ---------------------------------------------------------------------------
  function render() {
    if (!me()) return renderLogin();
    const r = route();
    const views = { dashboard: vDashboard, jobs: vJobs, job: vJob, finance: vFinance, outbox: vOutbox, settings: vSettings };
    const name = views[r.name] ? r.name : 'dashboard';
    app.innerHTML = layout(name === 'job' ? 'jobs' : name, views[name](r.args));
    window.scrollTo(0, window.__keepScroll || 0);
    window.__keepScroll = 0;
  }
  E.onChange(() => { window.__keepScroll = window.scrollY; render(); });
  window.addEventListener('hashchange', render);

  function layout(active, content) {
    const u = me();
    const q = E.staffQueues(S());
    const mine = u.role === 'admin' ? q.admin.length + q.sales.length : q[u.role].filter((x) => !x.soft).length;
    const nav = [['dashboard', 'grid', 'My work', mine], ['jobs', 'users', 'Jobs & pipeline'], ['finance', 'chart', 'Finance & revenue'], ['outbox', 'inbox', 'Notifications log'], ['settings', 'gear', 'Settings & controls']];
    return '<header class="topbar"><div class="topbar-inner"><a class="logo" href="#/"><img src="' + IMG + 'logo.png" alt="ECH"></a><span class="app-name">Staff portal</span><span class="spacer"></span>' +
      '<select class="i" style="width:auto;font-size:13px" data-change="switchUser" title="Demo: switch staff member">' + S().staff.map((x) => '<option value="' + x.id + '"' + (x.id === u.id ? ' selected' : '') + '>' + esc(x.name) + ' — ' + esc(E.ROLE_LABELS[x.role]) + '</option>').join('') + '</select>' +
      '<div class="user"><span class="avatar">' + u.initials + '</span><div><div style="font-weight:600">' + esc(u.name) + '</div><div class="muted" style="font-size:12px">' + esc(u.title) + '</div></div><button class="btn sm ghost" data-act="logout" title="Sign out">' + icon('out') + '</button></div></div></header>' +
      '<div class="shell"><nav class="nav">' + nav.map((n) => '<a href="#/' + n[0] + '" class="' + (active === n[0] ? 'active' : '') + '">' + icon(n[1]) + n[2] + (n[3] ? '<span class="count">' + n[3] + '</span>' : '') + '</a>').join('') +
      '<div class="sep"></div><a href="../portal/" target="_blank" rel="noopener">' + icon('home') + 'Customer portal ↗</a></nav><main class="main">' + content + '</main></div>';
  }

  function renderLogin() {
    app.innerHTML = '<div class="login-wrap"><div class="login-art" style="background-image:url(' + IMG + 'stage-factory.jpg)"><div class="cap"><div class="eyebrow" style="color:var(--green-300)">ECH Modular Homes</div><h2>Staff portal</h2><p>One place for sales, project management and accounts: every job from first enquiry to handover, with the controls built in.</p></div></div>' +
      '<div class="login-pane"><div class="login-box"><img class="logo" src="' + IMG + 'logo.png" alt="ECH"><h1>Staff sign-in</h1>' +
      '<button class="btn primary block" disabled title="Production only">Sign in with Microsoft 365 (SSO + MFA)</button><p class="hint">In production staff sign in with company single sign-on and multi-factor authentication. Access is by role.</p>' +
      '<div class="divider">Demo: choose a role</div>' + S().staff.map((x) => '<button class="persona" data-act="loginAs" data-arg="' + x.id + '"><span class="avatar sm">' + x.initials + '</span><span><div class="who">' + esc(x.name) + '</div><div class="what">' + esc(x.title) + ' — ' + esc(roleBlurb(x.role)) + '</div></span></button>').join('') +
      '</div></div></div>';
  }
  function roleBlurb(r) { return { sales: 'enquiries, engagements, estimates, contracts', pm: 'checks, stages, photos, variations, weekly updates', accounts: 'claims, invoices, receipts, revenue recognition', admin: 'countersigning, settings, all access' }[r]; }

  // ---------------------------------------------------------------------------
  // Dashboard (role-based work queue)
  // ---------------------------------------------------------------------------
  function vDashboard() {
    const s = S();
    const u = me();
    const q = E.staffQueues(s);
    const active = s.jobs.filter((j) => E.phaseOf(j) !== 'handover');
    const fin = s.jobs.map((j) => E.jobFinance(s, j));
    const sum = (f) => fin.reduce((a, x) => a + f(x), 0);
    const ready = q.accounts.filter((x) => x.money).reduce((a, x) => a + x.money, 0);
    const queueCard = (role, title) => {
      const items = q[role];
      return '<div class="card"><div class="card-head"><h3>' + title + '</h3><span class="badge ' + (items.filter((x) => !x.soft).length ? 'amber' : 'green') + '">' + items.filter((x) => !x.soft).length + ' to do</span></div>' +
        (items.length ? '<ul class="actions-list">' + items.map((x) => '<li class="' + (x.soft ? 'soft' : '') + '"><span class="ico">' + icon(x.soft ? 'info' : 'alert') + '</span><span class="txt">' + esc(x.text) + '<div class="tag">' + esc(x.tag) + (x.warn ? ' · <span style="color:var(--red)">' + esc(x.warn) + '</span>' : '') + '</div></span><a class="btn sm" href="#/job/' + x.job + '/' + x.tab + '">Open</a></li>').join('') + '</ul>' : '<div class="empty">All clear.</div>') + '</div>';
    };
    const order = u.role === 'admin' ? ['admin', 'sales', 'pm', 'accounts'] : [u.role].concat(['sales', 'pm', 'accounts', 'admin'].filter((r) => r !== u.role));
    return '<div class="page-head"><div><div class="eyebrow">' + ROLE_HOME[u.role] + '</div><h1>Good ' + (new Date().getHours() < 12 ? 'morning' : 'afternoon') + ', ' + esc(u.name.split(' ')[0]) + '</h1><p>Your queue is built from live job data: no spreadsheets, no chasing emails.</p></div></div>' +
      '<div class="grid g4" style="margin-bottom:16px">' + kpi('Active jobs', active.length, s.jobs.length + ' total') + kpi('Contracted (incl. variations)', E.money(sum((f) => f.contractValue)), 'signed contracts') + kpi('Receivables', E.money(sum((f) => f.outstanding)), sum((f) => f.overdue.length) + ' overdue invoice(s)') + kpi('Ready to claim', E.money(ready), 'stages verified, not yet invoiced') + '</div>' +
      '<div class="grid g2">' + queueCard(order[0], 'My queue — ' + E.ROLE_LABELS[order[0]]) + '<div>' + order.slice(1).map((r) => queueCard(r, E.ROLE_LABELS[r] + ' queue')).join('') + '</div></div>';
  }

  // ---------------------------------------------------------------------------
  // Jobs & pipeline
  // ---------------------------------------------------------------------------
  function vJobs() {
    const s = S();
    const cols = E.PHASES.map((p) => {
      const jobs = s.jobs.filter((j) => E.phaseOf(j) === p.key);
      return '<div class="col"><h4>' + p.n + '. ' + esc(p.label) + '<span>' + jobs.length + '</span></h4>' + jobs.map((j) => { const c = E.customerOf(s, j); const pr = E.product(s, j.productId); return '<div class="jc" data-act="openJob" data-arg="' + j.id + '"><b>' + esc(c.name) + '</b>' + (j.qty > 1 ? j.qty + ' x ' : '') + esc(pr.name) + '<div class="muted">' + j.id + ' · ' + esc(j.site.suburb) + ' ' + esc(j.site.state) + '</div></div>'; }).join('') + '</div>';
    }).join('');
    const rows = s.jobs.map((j) => { const c = E.customerOf(s, j); const f = E.jobFinance(s, j); return '<tr class="clickable" data-act="openJob" data-arg="' + j.id + '"><td class="mono"><b>' + j.id + '</b></td><td>' + esc(c.name) + '</td><td>' + esc(E.product(s, j.productId).name) + (j.qty > 1 ? ' x' + j.qty : '') + '</td><td>' + (j.mode === 'module' ? 'Home Only' : 'Home & Install') + '</td><td>' + esc(j.site.suburb + ' ' + j.site.state) + '</td><td>' + esc(phaseLabel(j)) + '</td><td class="num">' + (f.contractValue ? E.money(f.contractValue) : '—') + '</td><td class="num">' + E.money(f.outstanding) + '</td></tr>'; }).join('');
    return '<div class="page-head"><div><h1>Jobs &amp; pipeline</h1><p>ECH\'s 8-step process, from first enquiry to handover.</p></div></div>' +
      '<div class="card"><div class="pipeline">' + cols + '</div></div><div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Job</th><th>Customer</th><th>Design</th><th>Type</th><th>Site</th><th>Step</th><th class="num">Contract</th><th class="num">Owing</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  // ---------------------------------------------------------------------------
  // Job workspace
  // ---------------------------------------------------------------------------
  function vJob(args) {
    const s = S();
    const j = s.jobs.find((x) => x.id === args[0]);
    if (!j) return '<div class="card empty">Job not found.</div>';
    const tab = args[1] || 'overview';
    const c = E.customerOf(s, j);
    const p = E.product(s, j.productId);
    const f = E.jobFinance(s, j);
    const q = E.staffQueues(s);
    const cnt = (t) => { const n = Object.values(q).flat().filter((x) => x.job === j.id && x.tab === t && !x.soft).length; return n ? '<span class="count">' + n + '</span>' : ''; };
    const tabs = [['overview', 'Overview'], ['approvals', 'Approvals & checks'], ['estimate', 'Estimate'], ['stages', 'Stages & photos'], ['billing', 'Billing & revenue'], ['changes', 'Variations'], ['updates', 'Weekly updates'], ['messages', 'Messages'], ['defects', 'Defects'], ['documents', 'Documents'], ['audit', 'Audit trail']];
    const views = { overview: tOverview, approvals: tApprovals, estimate: tEstimate, stages: tStages, billing: tBilling, changes: tChanges, updates: tUpdates, messages: tMessages, defects: tDefects, documents: tDocuments, audit: tAudit };
    return '<div class="page-head"><div><div class="eyebrow"><a href="#/jobs">Jobs</a> / ' + j.id + '</div><h1>' + esc(c.name) + (c.coOwner ? ' &amp; ' + esc(c.coOwner) : '') + ' — ' + (j.qty > 1 ? j.qty + ' x ' : '') + esc(p.name) + '</h1><p>' + esc(j.site.address + ', ' + j.site.suburb + ' ' + j.site.state + ' ' + (j.site.postcode || '')) + ' · ' + (j.mode === 'module' ? 'Home Only' : 'Home &amp; Install') + ' · <b>' + esc(phaseLabel(j)) + '</b>' + (j.bonus && j.bonus.eligible ? ' · <span class="badge green">Christmas Bonus eligible</span>' : '') + '</p></div>' +
      '<div class="row">' + (f.contractValue ? '<div class="kpi" style="padding:8px 14px"><div class="label">Contract</div><div class="value" style="font-size:18px">' + E.money(f.contractValue) + '</div></div>' : '') + '<div class="kpi" style="padding:8px 14px"><div class="label">Owing</div><div class="value" style="font-size:18px">' + E.money(f.outstanding) + '</div></div></div></div>' +
      '<div class="tabs">' + tabs.map((t) => '<a href="#/job/' + j.id + '/' + t[0] + '" class="' + (tab === t[0] ? 'active' : '') + '">' + t[1] + cnt(t[0]) + '</a>').join('') + '</div>' + (views[tab] || tOverview)(j);
  }

  function tOverview(j) {
    const s = S();
    const c = E.customerOf(s, j);
    const p = E.product(s, j.productId);
    const ph = E.phaseOf(j);
    const next = [];
    if (!j.ndwr) next.push('<div class="alert info">' + icon('info') + '<div><b>New enquiry.</b> Review the site details, then issue the Non-Domestic Works Request ($10,000 incl. GST) for the customer to sign in their portal.</div></div><div class="row">' + btn('ndwr.issue', icon('pen') + 'Issue NDWR for signing', 'issueNdwr', j.id, 'primary') + '</div>');
    else if (j.ndwr.status === 'issued') next.push('<div class="alert info">' + icon('info') + '<div>Waiting for the customer to sign the NDWR in their portal. The $10,000 invoice is raised automatically on signing.</div></div>');
    else if (!j.ndwr.paidAt) next.push('<div class="alert warn">' + icon('money') + '<div>NDWR signed. Waiting for the $10,000 engagement payment. Accounts records it under Billing.</div></div>');
    const est = E.acceptedEstimate(j);
    if (est && !j.contract) {
      const blockers = E.blockingChecks(j, 'contract');
      next.push('<div class="alert ' + (blockers.length ? 'warn' : 'ok') + '">' + icon(blockers.length ? 'alert' : 'check') + '<div><b>Estimate v' + est.v + ' accepted (' + E.money(est.total) + ').</b> ' + (blockers.length ? 'Contract blocked until: ' + blockers.map((b) => esc(b.label)).join('; ') : 'All pre-contract checks complete. Ready to issue the contract.') + '</div></div><div class="row">' + btn(blockers.length ? 'never' : 'contract.issue', icon('doc') + 'Issue building contract', 'issueContract', j.id, 'primary') + '</div>');
    }
    if (j.contract && j.contract.status === 'issued') next.push('<div class="alert info">' + icon('info') + '<div>Contract issued ' + E.fmtDate(j.contract.issuedAt) + '. Waiting for customer signature.</div></div>');
    if (j.contract && j.contract.status === 'signed-customer') next.push('<div class="alert warn">' + icon('pen') + '<div>Customer signed ' + E.fmtDate(j.contract.customerSignature.at, true) + '. ECH countersignature needed (Admin). Executing the contract creates the build timeline and sends the signed copy.</div></div><div class="row">' + btn('contract.countersign', icon('pen') + 'Countersign contract', 'countersign', j.id, 'primary') + '</div>');
    const configured = (j.options || []).map((id) => s.options.find((o) => o.id === id)).filter(Boolean);
    return (next.length ? '<div class="card"><h3>Next step</h3>' + next.join('') + '</div>' : '') +
      '<div class="grid g2"><div class="card"><h3>Customer</h3><dl class="kv"><dt>Name</dt><dd>' + esc(c.name) + (c.company ? ' · ' + esc(c.company) : '') + '</dd><dt>Co-owner</dt><dd>' + esc(c.coOwner || '—') + '</dd><dt>Email</dt><dd>' + esc(c.email) + '</dd><dt>Mobile</dt><dd>' + esc(c.phone || '—') + '</dd><dt>Finance</dt><dd>' + esc(j.finance || '—') + '</dd><dt>Move-in target</dt><dd>' + esc(j.moveIn || '—') + '</dd><dt>Consents</dt><dd>' + (c.consents ? 'Privacy ✓' + (c.consents.marketing ? ' · Marketing ✓' : ' · Marketing ✗') : 'Privacy ✓ (recorded at showroom)') + '</dd></dl></div>' +
      '<div class="card"><h3>Site</h3><dl class="kv"><dt>Address</dt><dd>' + esc(j.site.address + ', ' + j.site.suburb + ' ' + j.site.state + ' ' + (j.site.postcode || '')) + '</dd><dt>Council</dt><dd>' + esc(j.site.council || '—') + '</dd><dt>Owns land</dt><dd>' + esc(j.site.ownLand || '—') + '</dd><dt>Slope</dt><dd>' + esc(j.site.slope || '—') + '</dd><dt>Truck &amp; crane access</dt><dd>' + esc(j.site.access || '—') + '</dd><dt>Services</dt><dd>' + esc(j.site.services || '—') + '</dd><dt>Bushfire-prone</dt><dd>' + esc(j.site.bushfire || '—') + '</dd></dl></div></div>' +
      '<div class="card"><h3>Configuration</h3><div class="row" style="align-items:flex-start"><img src="' + IMG + p.img + '" style="width:200px;height:130px;object-fit:cover;border-radius:8px" alt=""><dl class="kv" style="flex:1"><dt>Design</dt><dd>' + (j.qty > 1 ? j.qty + ' x ' : '') + esc(p.name) + ' — ' + esc(p.features) + ' · ' + p.area + ' m² · ' + esc(p.dims) + '</dd><dt>Price list</dt><dd>Home Only ' + E.money(p.homeOnly) + ' · Home &amp; Install ' + E.money(p.homeInstall) + ' (approx.)</dd><dt>Shipping allowance</dt><dd>' + esc(p.shipping) + '</dd><dt>Extras</dt><dd>' + (configured.length ? configured.map((o) => esc(o.name) + ' (' + E.money(o.price) + (o.bonus ? ', ★ eligible' : '') + ')').join('<br>') : '—') + '</dd><dt>Selections</dt><dd>' + (Object.keys(E.SELECTIONS).map((k) => E.SELECTIONS[k].label + ': ' + esc(j.selections[k] || 'not chosen')).join(' · ')) + '</dd></dl></div></div>';
  }

  function tApprovals(j) {
    const before = { contract: 'Before contract', deposit: 'Before deposit', footings: 'Before footings' };
    const gate = (b) => { const n = E.blockingChecks(j, b).length; return n ? '<span class="badge amber">' + n + ' open</span>' : '<span class="badge green">clear</span>'; };
    return '<div class="grid g3" style="margin-bottom:16px">' + kpi('Gate: contract', gate('contract')) + kpi('Gate: deposit', gate('deposit'), 'insurance before any money') + kpi('Gate: footings', gate('footings'), 'permit before site works') + '</div>' +
      '<div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Check</th><th>Owner</th><th>Gate</th><th>Status</th><th>Document / note</th><th class="num">Cost</th><th></th></tr></thead><tbody>' + j.checks.map((c) =>
        '<tr><td><b>' + esc(c.label) + '</b>' + (c.by ? '<div class="muted" style="font-size:12px">' + esc(c.by) + ' · ' + E.fmtDate(c.at) + '</div>' : '') + '</td><td>' + esc(c.owner) + '</td><td class="muted">' + before[c.before] + '</td><td>' + badge(c.status) + '</td><td>' + (c.doc ? esc(c.doc) : '') + (c.note ? '<div class="muted" style="font-size:13px">' + esc(c.note) + '</div>' : '') + '</td><td class="num">' + (c.cost ? E.money(c.cost * 1.1) + (c.billed ? '<div><span class="badge green">billed</span></div>' : '') : '') + '</td><td style="white-space:nowrap">' +
        (c.status !== 'done' && c.status !== 'na' ? btn('check.update', 'Update', 'editCheck', j.id + '|' + c.key) : '') + (c.cost && c.status === 'done' && !c.billed ? ' ' + btn('billing.claim', 'Bill at cost', 'billSite', j.id + '|' + c.key) : '') + '</td></tr>').join('') + '</tbody></table></div><p class="hint">Third-party site costs are passed through at cost (proposed treatment: ECH acts as agent, so they are not revenue; to confirm with ECH\'s accountant).</p></div>';
  }

  function tEstimate(j) {
    const s = S();
    if (!j.ndwr || !j.ndwr.paidAt) return '<div class="card empty">Estimates can be prepared once the engagement payment is received.</div>';
    const ests = j.estimates.slice().reverse();
    const cur = j.estimates.slice(-1)[0];
    const openComments = j.estimates.filter((e) => e.comments.length);
    return '<div class="card"><div class="card-head"><h3>Project estimate</h3><div class="row">' + btn('estimate.edit', icon('doc') + (cur ? 'New version' : 'Prepare estimate'), 'newEstimate', j.id, 'primary') + (cur && cur.status === 'draft' ? ' ' + btn('estimate.edit', 'Send v' + cur.v + ' to customer', 'sendEstimate', j.id + '|' + cur.v) : '') + '</div></div>' +
      (E.blockingChecks(j, 'contract').length ? '<div class="alert warn">' + icon('info') + '<div>You can negotiate now, but the contract stays blocked until: ' + E.blockingChecks(j, 'contract').map((b) => esc(b.label)).join('; ') + '.</div></div>' : '') +
      (openComments.length ? '<h4>Customer feedback</h4>' + openComments.map((e) => e.comments.map((cm) => '<div class="alert warn">' + icon('chat') + '<div><b>On v' + e.v + ' — ' + esc(cm.from) + ', ' + E.fmtDate(cm.at) + ':</b> ' + esc(cm.text) + '</div></div>').join('')).join('') : '') +
      (ests.length ? '<table class="t"><thead><tr><th>Version</th><th>Prepared</th><th>Contract type</th><th class="num">Total</th><th>Status</th><th></th></tr></thead><tbody>' + ests.map((e) => '<tr><td><b>v' + e.v + '</b>' + (e.note ? '<div class="muted" style="font-size:13px">' + esc(e.note) + '</div>' : '') + '</td><td>' + E.fmtDate(e.createdAt) + ' · ' + esc(e.by) + '</td><td>' + esc(E.contractType(s, e.contractTypeId).name) + '</td><td class="num">' + E.money(e.total, 2) + '</td><td>' + badge(e.status) + '</td><td><button class="btn sm" data-act="viewEstimate" data-arg="' + j.id + '|' + e.v + '">View</button></td></tr>').join('') + '</tbody></table>' : '<div class="empty">No estimate yet.</div>') + '</div>';
  }

  function tStages(j) {
    if (!j.contract || j.contract.status !== 'executed') return '<div class="card empty">The build timeline is created when the contract is executed.</div>';
    const s = S();
    const ct = E.contractType(s, j.contract.contractTypeId);
    const lines = j.contract.billing || ct.billing;
    return '<div class="card"><div class="card-head"><h3>Stages — ' + esc(ct.name) + '</h3><span class="muted">Completing a stage notifies the customer and, where it triggers a payment, puts the claim in the Accounts queue.</span></div><div class="table-wrap"><table class="t"><thead><tr><th>Stage</th><th>Planned</th><th>Forecast</th><th>Status</th><th>Triggers</th><th></th></tr></thead><tbody>' +
      j.stages.map((st) => {
        const bl = lines.find((b) => b.trigger === st.key);
        const w = (j.contract.weights || {})[st.key];
        return '<tr><td><b>' + esc(st.label) + '</b><div class="muted" style="font-size:13px">' + esc(st.note || st.desc) + '</div>' + (st.photos.length ? '<div class="photos">' + st.photos.map((ph) => '<img src="' + IMG + ph + '" style="width:90px;height:60px" data-act="photo" data-arg="' + ph + '" alt="">').join('') + '</div>' : '') + '</td><td class="muted">' + E.fmtDate(st.planned) + '</td><td>' + (st.status === 'done' ? '—' : E.fmtDate(st.forecast) + (st.delayReason ? '<div class="muted" style="font-size:12px">' + esc(st.delayReason) + '</div>' : '')) + '</td><td>' + (st.status === 'done' ? badge('done', 'Done ' + E.fmtDate(st.completedAt)) + '<div class="muted" style="font-size:12px">' + esc(st.by) + '</div>' : badge('pending')) + '</td><td style="font-size:13px">' + (bl ? '<span class="badge blue">Claim: ' + esc(bl.label) + ' ' + bl.pct + '%</span> ' : '') + (w ? '<span class="badge">Revenue ' + w + '%</span>' : '') + '</td><td style="white-space:nowrap">' +
          (st.status !== 'done' ? btn('stage.update', icon('check') + 'Complete', 'completeStage', j.id + '|' + st.key, 'primary') + ' ' + btn('stage.update', 'Move date', 'moveStage', j.id + '|' + st.key) : '') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }

  function tBilling(j) {
    const s = S();
    const f = E.jobFinance(s, j);
    const lines = E.billingLines(s, j);
    const invs = s.invoices.filter((i) => i.jobId === j.id).slice().reverse();
    const rev = E.revenueItems(s, j);
    const ct = j.contract ? E.contractType(s, j.contract.contractTypeId) : null;
    const method = j.contract ? (j.contract.revenue || ct.revenue) : null;
    const journals = s.ledger.filter((l) => l.jobId === j.id).slice().sort((a, b) => new Date(b.at) - new Date(a.at));
    return '<div class="grid g4" style="margin-bottom:16px">' + kpi('Contract value', f.contractValue ? E.money(f.contractValue) : '—', f.contractValue ? E.money(f.contractValueEx) + ' ex GST' : 'no contract yet') + kpi('Invoiced / received', E.money(f.billedIncl) + ' / ' + E.money(f.received), E.money(f.outstanding) + ' owing') + kpi('Revenue recognised', E.money(f.recognised), j.contract ? f.pctRecognised + '% of contract (ex GST)' : 'engagement only') + kpi(f.contractAsset ? 'Contract asset' : 'Contract liability', E.money(f.contractAsset || f.contractLiability), f.contractAsset ? 'revenue earned ahead of billing' : 'billed ahead of revenue') + '</div>' +
      (j.paidNotices.length ? '<div class="alert warn">' + icon('bell') + '<div>Customer says they have paid: <b>' + j.paidNotices.join(', ') + '</b>. Check the bank statement, then record the payment to issue the receipt.</div></div>' : '') +
      (lines.length ? '<div class="card"><div class="card-head"><h3>Progress claims — ' + esc(ct.name) + '</h3><span class="muted">Schedule locked into the signed contract</span></div><div class="table-wrap"><table class="t"><thead><tr><th>Stage</th><th class="num">%</th><th class="num">Amount incl. GST</th><th>Status</th><th></th></tr></thead><tbody>' + lines.map((l) => '<tr><td><b>' + esc(l.label) + '</b><div class="muted" style="font-size:13px">' + esc(l.desc) + '</div></td><td class="num">' + (l.pct != null ? l.pct + '%' : '—') + '</td><td class="num">' + E.money(l.amount, 2) + '</td><td>' + badge(l.status) + (l.invoice ? ' <span class="mono" style="font-size:12px">' + l.invoice.id + '</span>' : '') + (l.status === 'locked' ? '<div class="muted" style="font-size:12px;max-width:340px">' + esc(l.reason) + '</div>' : '') + '</td><td>' + (l.status === 'ready' ? btn('billing.claim', icon('doc') + 'Issue claim', 'issueClaim', j.id + '|' + l.key, 'primary') : '') + '</td></tr>').join('') + '</tbody></table></div></div>' : '') +
      '<div class="card"><h3>Invoices &amp; receipts</h3>' + (invs.length ? '<div class="table-wrap"><table class="t"><thead><tr><th>Invoice</th><th>Description</th><th>Issued</th><th>Due</th><th class="num">Total</th><th>Status</th><th></th></tr></thead><tbody>' + invs.map((i) => { const overdue = i.status === 'issued' && new Date(i.dueAt) < new Date(); return '<tr><td class="mono"><b>' + i.id + '</b></td><td>' + esc(i.label) + '</td><td class="muted">' + E.fmtDate(i.issuedAt) + '</td><td>' + E.fmtDate(i.dueAt) + (overdue ? ' <span class="badge red">overdue</span>' : '') + '</td><td class="num">' + E.money(i.total, 2) + '</td><td>' + badge(i.status) + (j.paidNotices.includes(i.id) ? ' <span class="badge amber">customer says paid</span>' : '') + '</td><td style="white-space:nowrap"><button class="btn sm" data-act="viewInvoice" data-arg="' + i.id + '">View</button>' + (i.status === 'issued' ? ' ' + btn('billing.payment', 'Record payment', 'recordPayment', i.id, 'primary') : '') + (i.receiptId ? ' <button class="btn sm" data-act="viewReceipt" data-arg="' + i.receiptId + '">' + i.receiptId + '</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">No invoices yet.</div>') + '</div>' +
      '<div class="card"><div class="card-head"><h3>Revenue recognition (AASB 15)</h3>' + (method ? '<span class="badge dark">' + esc(method.basis) + '</span>' : '') + '</div><p class="muted" style="font-size:14px">Billing follows the contract\'s payment schedule. Revenue follows performance. The difference sits in the contract asset/liability account. Proposed rules per contract type, to confirm with ECH\'s accountant.</p>' +
      (rev.length ? '<div class="table-wrap"><table class="t"><thead><tr><th>Performance milestone</th><th class="num">Revenue ex GST</th><th>Status</th><th></th></tr></thead><tbody>' + rev.map((r) => '<tr><td>' + esc(r.label) + '</td><td class="num">' + E.money(r.amount, 2) + '</td><td>' + (r.recognised ? badge('done', 'Recognised ' + E.fmtDate(r.recognised.at)) + '<div class="muted" style="font-size:12px">' + esc(r.recognised.by) + '</div>' : r.available ? badge('ready', 'Ready') : '<span class="muted" style="font-size:13px">' + esc(r.reason) + '</span>') + '</td><td>' + (!r.recognised && r.available ? btn('revenue.recognise', 'Recognise', 'recognise', j.id + '|' + r.key, 'primary') : '') + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">Nothing to recognise yet.</div>') + '</div>' +
      '<div class="card"><div class="card-head"><h3>Journal entries</h3><button class="btn sm" data-act="exportJob" data-arg="' + j.id + '">Export CSV (Xero/MYOB import)</button></div>' + journalTable(journals.slice(0, 12)) + (journals.length > 12 ? '<p class="hint">Showing latest 12 of ' + journals.length + '. Full ledger under Finance.</p>' : '') + '</div>';
  }
  function journalTable(js) {
    if (!js.length) return '<div class="empty">No entries.</div>';
    return '<div class="table-wrap"><table class="t"><thead><tr><th>Date</th><th>Ref</th><th>Account</th><th class="num">Debit</th><th class="num">Credit</th></tr></thead><tbody>' + js.map((e) => e.lines.map((l, i) => '<tr' + (i === 0 ? ' style="border-top:2px solid var(--line)"' : '') + '><td class="muted">' + (i === 0 ? E.fmtDate(e.at) : '') + '</td><td class="mono" style="font-size:12px">' + (i === 0 ? esc(e.ref) + '<div class="muted" style="font-family:Jost">' + esc(e.memo) + '</div>' : '') + '</td><td>' + esc(l.acct) + '</td><td class="num">' + (l.dr ? E.money(l.dr, 2) : '') + '</td><td class="num">' + (l.cr ? E.money(l.cr, 2) : '') + '</td></tr>').join('')).join('') + '</tbody></table></div>';
  }

  function tChanges(j) {
    const s = S();
    return '<div class="card"><div class="card-head"><h3>Variations</h3>' + btn('variation.price', 'Raise variation', 'newVariation', j.id) + '</div>' + (j.variations.length ? '<div class="table-wrap"><table class="t"><thead><tr><th>#</th><th>Change</th><th>Requested</th><th class="num">Price</th><th>Time</th><th>Status</th><th></th></tr></thead><tbody>' + j.variations.slice().reverse().map((v) => '<tr><td class="mono"><b>' + v.id + '</b></td><td><b>' + esc(v.title) + '</b><div class="muted" style="font-size:13px">' + esc(v.description) + '</div></td><td>' + esc(v.requestedBy) + '<div class="muted" style="font-size:12px">' + E.fmtDate(v.createdAt) + '</div></td><td class="num">' + (v.amount ? E.money(v.amount, 2) : '—') + '</td><td>' + (v.days ? '+' + v.days + 'd' : '—') + '</td><td>' + badge(v.status) + (v.signature ? '<div class="muted" style="font-size:12px">Signed ' + esc(v.signature.name) + '</div>' : '') + '</td><td>' + (['requested', 'draft', 'priced'].includes(v.status) ? btn('variation.price', v.status === 'priced' ? 'Re-price' : 'Price', 'priceVariation', j.id + '|' + v.id, v.status === 'priced' ? '' : 'primary') : '') + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">No variations.</div>') + '<p class="hint">Customers approve variations with an electronic signature in their portal. An approved variation adds to the contract value and is invoiced with the stage it belongs to.</p></div>';
  }

  function tUpdates(j) {
    const ups = j.updates.slice().reverse();
    return '<div class="card"><div class="card-head"><h3>Weekly updates</h3>' + btn('update.publish', icon('spark') + 'Generate AI draft', 'draftUpdate', j.id, 'primary') + '</div><p class="muted" style="font-size:14px">The AI drafts from this job\'s stages, photos, variations and invoices. A project manager always reviews and edits before it reaches the customer. <span class="ai-tag">' + icon('spark').replace('<svg', '<svg style="width:11px;height:11px"') + 'AI</span> drafts are labelled.</p>' +
      (ups.length ? ups.map((u) => '<div class="card" style="box-shadow:none"><div class="card-head"><div>' + (u.status === 'draft' ? '<span class="ai-tag">AI draft</span> ' : '') + badge(u.status) + ' <span class="muted" style="font-size:13px">' + E.fmtDate(u.createdAt, true) + (u.approvedBy ? ' · approved by ' + esc(u.approvedBy) : '') + '</span></div></div>' +
        (u.status === 'draft' ? '<textarea class="i" id="up-' + u.id + '" style="min-height:180px">' + esc(u.text) + '</textarea><div class="row" style="margin-top:8px">' + btn('update.publish', icon('check') + 'Approve &amp; publish to customer', 'publishUpdate', j.id + '|' + u.id, 'primary') + '<span class="hint">' + esc(u.source) + '</span></div>' : '<p style="white-space:pre-line">' + esc(u.text) + '</p>') + '</div>').join('') : '<div class="empty">No updates yet.</div>') + '</div>';
  }

  function tMessages(j) {
    return '<div class="card"><div class="msgs" id="msgs">' + (j.messages.length ? j.messages.slice().sort((a, b) => new Date(a.at) - new Date(b.at)).map((m) => '<div class="msg ' + (m.type !== 'customer' ? 'me' : '') + '"><div class="who">' + esc(m.from) + (m.type !== 'customer' ? ' · ' + esc(E.ROLE_LABELS[m.role] || 'ECH') : ' · Customer') + '</div>' + esc(m.text) + '<div class="when">' + E.fmtDate(m.at, true) + '</div></div>').join('') : '<div class="empty">No messages.</div>') +
      '</div><form class="row" data-submit="staffMessage" data-job="' + j.id + '" style="margin-top:12px"><input class="i" name="text" placeholder="Reply to customer…" style="flex:1" autocomplete="off"><button class="btn primary">Send</button></form></div>';
  }

  function tDefects(j) {
    return '<div class="card"><h3>Defects &amp; warranty</h3>' + (j.defects.length ? '<table class="t"><thead><tr><th>#</th><th>Issue</th><th>Reported</th><th>Status</th><th></th></tr></thead><tbody>' + j.defects.map((d) => '<tr><td class="mono"><b>' + d.id + '</b></td><td><b>' + esc(d.title) + '</b><div class="muted" style="font-size:13px">' + esc(d.location) + ' — ' + esc(d.description) + '</div>' + d.history.map((h) => '<div class="muted" style="font-size:12px">' + E.fmtDate(h.at) + ' · ' + esc(h.status) + ': ' + esc(h.note) + '</div>').join('') + '</td><td>' + E.fmtDate(d.createdAt) + '</td><td>' + badge(d.status) + '</td><td>' + (d.status !== 'closed' ? btn('defect.update', 'Update', 'updateDefect', j.id + '|' + d.id) : '') + '</td></tr>').join('') + '</tbody></table>' : '<div class="empty">No defects reported.</div>') + '</div>';
  }

  function tDocuments(j) {
    const s = S();
    const rows = [];
    if (j.ndwr) rows.push(['Non-Domestic Works Request', 'Agreement', j.ndwr.signedAt || j.ndwr.issuedAt, '<button class="btn sm" data-act="viewNdwr" data-arg="' + j.id + '">View</button>']);
    if (j.contract) rows.push(['Building contract', 'Contract', j.contract.issuedAt, '<button class="btn sm" data-act="viewContract" data-arg="' + j.id + '">View</button>']);
    j.documents.forEach((d) => rows.push([d.name, d.kind, d.at, '<span class="muted" style="font-size:12px">uploaded by ' + esc(d.by) + '</span>']));
    rows.sort((a, b) => new Date(b[2]) - new Date(a[2]));
    return '<div class="card"><h3>Documents</h3><table class="t"><thead><tr><th>Document</th><th>Type</th><th>Date</th><th></th></tr></thead><tbody>' + rows.map((r) => '<tr><td>' + esc(r[0]) + '</td><td><span class="badge">' + esc(r[1]) + '</span></td><td class="muted">' + E.fmtDate(r[2]) + '</td><td>' + r[3] + '</td></tr>').join('') + '</tbody></table></div>';
  }

  function tAudit(j) {
    const rows = j.audit.slice().sort((a, b) => new Date(b.at) - new Date(a.at));
    return '<div class="card"><div class="card-head"><h3>Audit trail</h3><span class="muted">Append-only record of every action on this job</span></div><div class="table-wrap"><table class="t"><thead><tr><th>When</th><th>Who</th><th>Role</th><th>Action</th></tr></thead><tbody>' + rows.map((a) => '<tr><td class="muted" style="white-space:nowrap">' + E.fmtDate(a.at, true) + '</td><td>' + esc(a.who) + '</td><td><span class="badge">' + esc(E.ROLE_LABELS[a.role] || a.role) + '</span></td><td>' + esc(a.action) + (a.detail ? '<div class="muted" style="font-size:13px">' + esc(a.detail) + '</div>' : '') + '</td></tr>').join('') + '</tbody></table></div></div>';
  }

  // ---------------------------------------------------------------------------
  // Finance (company-wide)
  // ---------------------------------------------------------------------------
  function vFinance() {
    const s = S();
    const rows = s.jobs.map((j) => ({ j, f: E.jobFinance(s, j), c: E.customerOf(s, j) }));
    const tot = (k) => rows.reduce((a, r) => a + r.f[k], 0);
    const open = s.invoices.filter((i) => i.status === 'issued');
    const bucket = (i) => { const d = Math.floor((Date.now() - new Date(i.dueAt)) / 86400000); return d <= 0 ? 'current' : d <= 30 ? '1–30' : d <= 60 ? '31–60' : '60+'; };
    const ages = { current: 0, '1–30': 0, '31–60': 0, '60+': 0 };
    open.forEach((i) => { ages[bucket(i)] += i.total; });
    const ledger = s.ledger.slice().sort((a, b) => new Date(b.at) - new Date(a.at));
    const trial = {};
    s.ledger.forEach((e) => e.lines.forEach((l) => { trial[l.acct] = (trial[l.acct] || 0) + l.dr - l.cr; }));
    return '<div class="page-head"><div><h1>Finance &amp; revenue</h1><p>Contract balances, receivables and journals generated from stage completions, claims and payments.</p></div><div class="row"><button class="btn" data-act="exportAll">Export journals (CSV)</button></div></div>' +
      '<div class="grid g4" style="margin-bottom:16px">' + kpi('Revenue recognised (to date)', E.money(tot('recognised')), 'ex GST') + kpi('Contract assets', E.money(tot('contractAsset')), 'earned, not yet billed') + kpi('Contract liabilities', E.money(tot('contractLiability')), 'billed in advance') + kpi('Receivables', E.money(tot('outstanding')), open.length + ' open invoice(s)') + '</div>' +
      '<div class="card"><h3>Contract balances (WIP schedule)</h3><div class="table-wrap"><table class="t dense"><thead><tr><th>Job</th><th>Customer</th><th>Type</th><th class="num">Contract ex GST</th><th class="num">% recognised</th><th class="num">Revenue</th><th class="num">Billed ex GST</th><th class="num">Asset</th><th class="num">Liability</th><th class="num">Owing</th></tr></thead><tbody>' +
      rows.map((r) => '<tr class="clickable" data-act="openJobTab" data-arg="' + r.j.id + '|billing"><td class="mono"><b>' + r.j.id + '</b></td><td>' + esc(r.c.name) + '</td><td>' + (r.j.contract ? esc(E.contractType(s, r.j.contract.contractTypeId).name) : '<span class="muted">pre-contract</span>') + '</td><td class="num">' + (r.f.contractValue ? E.money(r.f.contractValueEx) : '—') + '</td><td class="num">' + (r.j.contract ? r.f.pctRecognised + '%' : '—') + '</td><td class="num">' + E.money(r.f.recognised) + '</td><td class="num">' + E.money(r.f.billedBuild + r.f.billedNdwr) + '</td><td class="num">' + (r.f.contractAsset ? E.money(r.f.contractAsset) : '') + '</td><td class="num">' + (r.f.contractLiability ? E.money(r.f.contractLiability) : '') + '</td><td class="num">' + E.money(r.f.outstanding) + '</td></tr>').join('') +
      '<tr class="total"><td colspan="5">Total</td><td class="num">' + E.money(tot('recognised')) + '</td><td class="num">' + E.money(rows.reduce((a, r) => a + r.f.billedBuild + r.f.billedNdwr, 0)) + '</td><td class="num">' + E.money(tot('contractAsset')) + '</td><td class="num">' + E.money(tot('contractLiability')) + '</td><td class="num">' + E.money(tot('outstanding')) + '</td></tr></tbody></table></div></div>' +
      '<div class="grid g2"><div class="card"><h3>Receivables ageing</h3><table class="t"><tbody>' + Object.keys(ages).map((k) => '<tr><td>' + (k === 'current' ? 'Not yet due' : k + ' days overdue') + '</td><td class="num">' + E.money(ages[k], 2) + '</td></tr>').join('') + '</tbody></table></div>' +
      '<div class="card"><h3>Trial balance (demo ledger)</h3><table class="t"><tbody>' + Object.keys(trial).map((k) => '<tr><td>' + esc(k) + '</td><td class="num">' + (trial[k] >= 0 ? E.money(trial[k], 2) + ' Dr' : E.money(-trial[k], 2) + ' Cr') + '</td></tr>').join('') + '<tr class="total"><td>Check (Dr − Cr)</td><td class="num">' + E.money(Object.values(trial).reduce((a, b) => a + b, 0), 2) + '</td></tr></tbody></table></div></div>' +
      '<div class="card"><h3>Journal (latest 40)</h3>' + journalTable(ledger.slice(0, 40)) + '</div>';
  }

  function vOutbox() {
    const s = S();
    const rows = s.outbox.slice().sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 80);
    return '<div class="page-head"><div><h1>Notifications log</h1><p>Every email and SMS the system would send. By design they contain <b>no links, amounts or bank details</b>: they only tell people to open the portal. That defeats look-alike payment-redirection emails.</p></div></div>' +
      '<div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>When</th><th>Channel</th><th>To</th><th>Subject / message</th></tr></thead><tbody>' + rows.map((m) => '<tr><td class="muted" style="white-space:nowrap">' + E.fmtDate(m.at, true) + '</td><td><span class="badge ' + (m.channel === 'internal' ? '' : 'blue') + '">' + m.channel + '</span></td><td>' + esc(m.to) + '</td><td><b>' + esc(m.subject) + '</b><div class="muted" style="font-size:13px">' + esc(m.body) + '</div></td></tr>').join('') + '</tbody></table></div><p class="hint">Showing latest 80 of ' + s.outbox.length + '. Demo: nothing is actually sent.</p></div>';
  }

  // ---------------------------------------------------------------------------
  // Settings & controls
  // ---------------------------------------------------------------------------
  function vSettings() {
    const s = S();
    const admin = can('settings.edit');
    const ctCards = s.contractTypes.map((ct) => '<div class="card"><div class="card-head"><h3>' + esc(ct.name) + '</h3><div class="row"><span class="badge dark">' + esc(ct.revenue.basis) + '</span>' + btn('settings.edit', 'Edit', 'editCT', ct.id) + '</div></div>' +
      '<div class="grid g2"><div><h4>Payment schedule (billing)</h4><table class="t"><tbody>' + ct.billing.map((b) => '<tr><td>' + esc(b.label) + '<div class="muted" style="font-size:12px">' + esc(b.desc) + '</div></td><td class="num">' + b.pct + '%</td></tr>').join('') + '</tbody></table>' +
      (ct.depositCap ? '<p class="hint">Statutory deposit cap enforced: ' + ct.depositCap + '% (' + ct.state + '). ' + (ct.insurance ? 'Deposit blocked until ' + esc(ct.insurance) + ' is uploaded.' : '') + '</p>' : '<p class="hint">Module-only supply. Confirm with legal whether home-building deposit caps and insurance apply.</p>') + '</div>' +
      '<div><h4>Revenue recognition</h4><table class="t"><tbody>' + ct.stages.map((st) => '<tr><td>' + esc(st.label) + '</td><td class="num">' + (st.weight ? st.weight + '%' : '<span class="muted">—</span>') + '</td></tr>').join('') + '</tbody></table><p class="hint">Signed contracts keep the schedule and weights they were signed with.</p></div></div></div>').join('');
    const perms = Object.keys(E.PERMISSIONS);
    return '<div class="page-head"><div><h1>Settings &amp; controls</h1><p>' + (admin ? 'You can edit these settings (Admin).' : 'Read-only for your role. Admin can edit.') + '</p></div><div class="row">' + btn('settings.edit', 'Reset demo data', 'resetDemo', '', 'danger') + '</div></div>' +
      '<h2>Contract types</h2>' + ctCards +
      '<h2 style="margin-top:24px">Price list</h2><div class="card"><p class="muted" style="font-size:14px">Design prices from the ECH 2026 Home Design &amp; Price Guide. Extras marked "demo" are placeholders.</p><div class="table-wrap"><table class="t"><thead><tr><th>Design</th><th>Size</th><th class="num">Home Only</th><th class="num">Home &amp; Install</th><th></th></tr></thead><tbody>' + s.products.map((p) => '<tr><td><b>' + esc(p.name) + '</b><div class="muted" style="font-size:12px">' + esc(p.features) + '</div></td><td>' + p.area + ' m² · ' + esc(p.dims) + '</td><td class="num">' + E.money(p.homeOnly) + '</td><td class="num">' + E.money(p.homeInstall) + '</td><td>' + btn('settings.edit', 'Edit', 'editProduct', p.id) + '</td></tr>').join('') + '</tbody></table></div>' +
      '<h4 style="margin-top:14px">Extras</h4><table class="t"><tbody>' + s.options.map((o) => '<tr><td>' + esc(o.name) + (o.bonus ? ' <span class="badge green">★ Christmas Bonus eligible</span>' : '') + ' <span class="badge">' + esc(o.source) + '</span></td><td class="num">' + E.money(o.price) + '</td><td>' + btn('settings.edit', 'Edit', 'editOption', o.id) + '</td></tr>').join('') + '</tbody></table></div>' +
      '<h2 style="margin-top:24px">Roles &amp; permissions</h2><div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Permission</th>' + ['sales', 'pm', 'accounts', 'admin'].map((r) => '<th>' + E.ROLE_LABELS[r] + '</th>').join('') + '</tr></thead><tbody>' + perms.map((p) => '<tr><td class="mono" style="font-size:13px">' + p + '</td>' + ['sales', 'pm', 'accounts', 'admin'].map((r) => '<td>' + (E.PERMISSIONS[p].includes(r) ? '<span class="badge green">✓</span>' : '') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div><p class="hint">Segregation of duties: the project manager verifies a stage, Accounts raises the claim and records payment, Admin countersigns contracts. Nobody does all three.</p></div>' +
      '<h2 style="margin-top:24px">Security &amp; payment controls</h2><div class="card"><ul>' +
      '<li><b>Bank details</b> are shown only inside the portal after a one-time code. Changing ECH\'s bank details requires two approvers and a call-back, and every customer is notified in the portal (production).</li>' +
      '<li><b>Notifications</b> never include links, amounts or bank details (see Notifications log).</li>' +
      '<li><b>Insurance before money</b>: deposit claims are blocked until the HBCF/DBI certificate is uploaded.</li>' +
      '<li><b>Statutory deposit caps</b> are enforced in the contract-type settings (NSW 10%, VIC 5%).</li>' +
      '<li><b>Signed contracts are immutable</b>: settings changes never alter a signed schedule.</li>' +
      '<li><b>Audit trail</b> on every job; staff sign in with SSO + MFA; customers with email code or passkeys (production).</li></ul></div>' +
      '<h2 style="margin-top:24px">Integrations (production)</h2><div class="card"><div class="grid g3">' + [['Accounting', 'Xero or MYOB: invoices, receipts and journals sync automatically. Bank feeds match payments.'], ['E-signature', 'DocuSign / Adobe Acrobat Sign: certified audit trail and tamper-proof PDFs.'], ['Identity', 'Microsoft Entra ID (staff SSO) and a customer identity provider with passkeys.'], ['CRM', 'HubSpot or similar: website leads and the "Free Product & Price Guide" downloads flow straight into Enquiries.'], ['Payments', 'PayTo / bank transfer with Confirmation of Payee; no card payments for stage claims.'], ['Storage', 'Documents and photos in encrypted storage hosted in Australia.']].map((x) => '<div><h4>' + x[0] + '</h4><p class="muted" style="font-size:14px">' + x[1] + '</p></div>').join('') + '</div></div>';
  }

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------
  const split = (a) => String(a).split('|');
  const jobOf = (id) => S().jobs.find((x) => x.id === id);
  function csv(rows) { return rows.map((r) => r.map((v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(',')).join('\n'); }
  function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
  function journalsCsv(entries) {
    const rows = [['Date', 'Reference', 'Job', 'Narration', 'Account', 'Debit', 'Credit']];
    entries.forEach((e) => e.lines.forEach((l) => rows.push([e.at.slice(0, 10), e.ref, e.jobId, e.memo, l.acct, l.dr ? l.dr.toFixed(2) : '', l.cr ? l.cr.toFixed(2) : ''])));
    return csv(rows);
  }

  const handlers = {
    loginAs(id) { session.set('staff', id); location.hash = '#/dashboard'; render(); },
    logout() { session.clear('staff'); render(); },
    openJob(id) { location.hash = '#/job/' + id + '/overview'; },
    openJobTab(a) { const [id, t] = split(a); location.hash = '#/job/' + id + '/' + t; },
    photo(ph) { lightbox(IMG + ph); },
    issueNdwr(id) { UI.confirmBox('Issue engagement for signing?', '<p>The customer will be asked to sign the Non-Domestic Works Request in their portal. On signing, the $10,000 (incl. GST) invoice is raised automatically.</p>', 'Issue NDWR', () => run((s) => A.issueNdwr(s, id, actor()), 'NDWR issued. Customer notified.')); },
    issueContract(id) {
      const j = jobOf(id); const est = E.acceptedEstimate(j); const ct = E.contractType(S(), est.contractTypeId);
      UI.confirmBox('Issue building contract?', '<p><b>' + esc(ct.name) + '</b> for <b>' + E.money(est.total) + '</b> incl. GST, based on estimate v' + est.v + '.</p><p class="muted">The payment schedule and revenue rules are locked into this contract.</p>', 'Issue contract', () => run((s) => A.issueContract(s, id, actor()), 'Contract issued for signing.'));
    },
    countersign(id) {
      form('Countersign contract', '<p>You are signing on behalf of ECH Modular Homes. This executes the contract, creates the build timeline and issues the signed copy to the customer.</p><label class="f"><span>Your full name</span><input class="i" name="name" value="' + esc(me().name) + '"></label><label class="check"><input type="checkbox" name="consent"> <span>I am authorised to sign for ECH Modular Homes.</span></label>', 'Countersign', (d) => {
        if (!d.consent) { toast('Please confirm you are authorised.', true); return false; }
        run((s) => A.countersignContract(s, id, actor(), { name: d.name }), 'Contract executed. Build timeline created.');
      });
    },
    editCheck(a) {
      const [id, key] = split(a);
      const c = jobOf(id).checks.find((x) => x.key === key);
      form('Update: ' + c.label, '<label class="f"><span>Status</span><select class="i" name="status">' + ['pending', 'in-progress', 'done', 'na'].map((st) => '<option value="' + st + '"' + (c.status === st ? ' selected' : '') + '>' + ({ pending: 'Pending', 'in-progress': 'In progress', done: 'Done', na: 'Not applicable' })[st] + '</option>').join('') + '</select></label><label class="f"><span>Document name (demo: file name only)</span><input class="i" name="doc" placeholder="e.g. HBCF certificate.pdf"></label><label class="f"><span>Note (visible to customer)</span><input class="i" name="note" value="' + esc(c.note || '') + '"></label>', 'Save', (d) => {
        if (d.status === 'done' && !d.doc && !c.doc && c.owner !== 'ECH') { toast('Attach the document to mark this done.', true); return false; }
        run((s) => A.updateCheck(s, id, key, { status: d.status, doc: d.doc || null, note: d.note }, actor()), 'Check updated.');
      });
    },
    billSite(a) { const [id, key] = split(a); run((s) => A.billSiteCost(s, id, key, actor()), 'Site cost invoiced at cost.'); },
    newEstimate(id) {
      const s = S();
      const j = jobOf(id);
      const last = j.estimates.slice(-1)[0];
      const ctId = last ? last.contractTypeId : E.defaultContractType(s, j);
      const lines = last ? last.lines : E.estimateLines(s, j, ctId);
      const rowHtml = (l) => '<tr><td><input class="i" name="desc" value="' + esc(l.desc) + '"></td><td style="width:150px"><input class="i" name="amount" type="number" step="0.01" value="' + l.amount + '" style="text-align:right"></td><td style="width:120px"><select class="i" name="kind">' + ['base', 'option', 'site', 'discount', 'allowance'].map((k) => '<option' + (l.kind === k ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></td></tr>';
      modal({
        title: 'Estimate v' + (j.estimates.length + 1) + ' — ' + j.id, wide: true,
        body: '<label class="f"><span>Contract type</span><select class="i" name="ct">' + s.contractTypes.map((ct) => '<option value="' + ct.id + '"' + (ct.id === ctId ? ' selected' : '') + '>' + esc(ct.name) + '</option>').join('') + '</select></label>' +
          '<table class="t" id="estlines"><thead><tr><th>Line</th><th class="num">Amount incl. GST</th><th>Kind</th></tr></thead><tbody>' + lines.map(rowHtml).join('') + '</tbody></table><div class="row" style="margin:8px 0"><button class="btn sm" type="button" id="addline">+ Add line</button><button class="btn sm" type="button" id="rebuild">Rebuild from configuration &amp; price list</button></div>' +
          (j.bonus && j.bonus.eligible ? '<div class="alert ok">' + icon('spark') + '<div>Christmas Bonus eligible: discount on ★ extras is applied automatically when rebuilding (max $5,000).</div></div>' : '') +
          '<label class="f"><span>Note to customer</span><input class="i" name="note" placeholder="What changed in this version?"></label>',
        onOpen: (m) => {
          $('#addline', m).onclick = () => $('#estlines tbody', m).insertAdjacentHTML('beforeend', rowHtml({ desc: '', amount: 0, kind: 'site' }));
          $('#rebuild', m).onclick = () => { $('#estlines tbody', m).innerHTML = E.estimateLines(S(), j, $('[name=ct]', m).value).map(rowHtml).join(''); };
        },
        actions: [{ label: 'Cancel' }, {
          label: 'Save draft', cls: 'primary', onClick: (m, close) => {
            const ls = $$('#estlines tbody tr', m).map((tr) => ({ desc: $('[name=desc]', tr).value.trim(), amount: +$('[name=amount]', tr).value, kind: $('[name=kind]', tr).value })).filter((l) => l.desc);
            if (!ls.length) { toast('Add at least one line.', true); return; }
            const r = run((st) => A.createEstimate(st, id, $('[name=ct]', m).value, actor(), ls, $('[name=note]', m).value.trim()), 'Draft saved. Review it, then send it to the customer.');
            if (r) close();
          }
        }]
      });
    },
    sendEstimate(a) { const [id, v] = split(a); run((s) => A.sendEstimate(s, id, +v, actor()), 'Estimate sent. Customer notified to review in their portal.'); },
    viewEstimate(a) { const [id, v] = split(a); const j = jobOf(id); const e = j.estimates.find((x) => String(x.v) === v); showDoc('Estimate v' + v, UI.docEstimate(S(), j, e)); },
    viewNdwr(id) { showDoc('Non-Domestic Works Request', UI.docNdwr(S(), jobOf(id))); },
    viewContract(id) { showDoc('Building contract', UI.docContract(S(), jobOf(id))); },
    completeStage(a) {
      const [id, key] = split(a);
      const j = jobOf(id);
      const st = j.stages.find((x) => x.key === key);
      modal({
        title: 'Complete stage: ' + st.label, wide: true,
        body: '<label class="f"><span>Note for the customer</span><textarea class="i" name="note" placeholder="What was done?"></textarea></label><div class="f" style="font-size:13px;font-weight:600;color:var(--ink-2)">Attach photos (demo library)</div><div class="photos">' + PHOTO_LIBRARY.map((p) => '<label style="position:relative;cursor:pointer"><input type="checkbox" name="ph" value="' + p + '" style="position:absolute;top:6px;left:6px;width:18px;height:18px;accent-color:var(--green-700)"><img src="' + IMG + p + '" style="width:120px;height:80px" alt=""></label>').join('') + '</div><p class="hint">The customer sees the note and photos on their timeline. If this stage triggers a payment, the claim appears in the Accounts queue.</p>',
        actions: [{ label: 'Cancel' }, { label: icon('check') + 'Mark complete', cls: 'primary', onClick: (m, close) => { const photos = $$('[name=ph]:checked', m).map((x) => x.value); const r = run((s) => A.completeStage(s, id, key, { note: $('[name=note]', m).value.trim(), photos }, actor()), st.label + ' complete. Customer notified.'); if (r !== undefined || true) close(); } }]
      });
    },
    moveStage(a) {
      const [id, key] = split(a);
      const st = jobOf(id).stages.find((x) => x.key === key);
      form('Change forecast: ' + st.label, '<label class="f"><span>New forecast date</span><input class="i" type="date" name="date" value="' + (st.forecast || '').slice(0, 10) + '"></label><label class="f"><span>Reason (shown to customer)</span><input class="i" name="reason" placeholder="e.g. Shipping schedule moved by the carrier"></label>', 'Save', (d) => {
        if (!d.date) { toast('Pick a date.', true); return false; }
        run((s) => A.setForecast(s, id, key, new Date(d.date + 'T10:00:00').toISOString(), d.reason, actor()), 'Forecast updated. Customer notified.');
      });
    },
    issueClaim(a) {
      const [id, key] = split(a);
      const l = E.billingLines(S(), jobOf(id)).find((x) => x.key === key);
      UI.confirmBox('Issue progress claim?', '<p><b>' + esc(l.label) + '</b> — ' + E.money(l.amount, 2) + ' incl. GST (GST ' + E.money(E.gstOf(l.amount), 2) + ').</p><p class="muted">A tax invoice is created and posted to the ledger (Dr Receivables, Cr Contract balance, Cr GST). The customer is notified to view it in their portal.</p>', 'Issue tax invoice', () => run((s) => A.issueClaim(s, id, key, actor()), 'Tax invoice issued.'));
    },
    recordPayment(invId) {
      const inv = S().invoices.find((i) => i.id === invId);
      form('Record payment — ' + invId, '<p>Amount: <b>' + E.money(inv.total, 2) + '</b></p><label class="f"><span>Bank reference</span><input class="i" name="ref" placeholder="As shown on the bank statement"></label><label class="check"><input type="checkbox" name="matched"> <span>I have matched this to the bank statement (Confirmation of Payee name and amount).</span></label>', 'Record & issue receipt', (d) => {
        if (!d.matched) { toast('Confirm you matched the bank statement.', true); return false; }
        run((s) => A.recordPayment(s, invId, { ref: d.ref }, actor()), 'Payment recorded. Receipt issued to customer.');
      });
    },
    recognise(a) { const [id, key] = split(a); run((s) => A.recogniseRevenue(s, id, key, actor()), 'Revenue recognised and journal posted.'); },
    viewInvoice(id) { showDoc('Tax invoice ' + id, UI.docInvoice(S(), S().invoices.find((i) => i.id === id))); },
    viewReceipt(id) { showDoc('Receipt ' + id, UI.docReceipt(S(), S().receipts.find((r) => r.id === id))); },
    newVariation(id) {
      form('Raise variation', '<label class="f"><span>Title</span><input class="i" name="title"></label><label class="f"><span>Description</span><textarea class="i" name="description"></textarea></label>', 'Create', (d) => {
        if (!d.title.trim()) { toast('Add a title.', true); return false; }
        run((s) => A.createVariation(s, id, { title: d.title.trim(), description: d.description }, actor()), 'Variation created. Price it to send for approval.');
      });
    },
    priceVariation(a) {
      const [id, vid] = split(a);
      const j = jobOf(id);
      const v = j.variations.find((x) => x.id === vid);
      if (!j.contract || j.contract.status !== 'executed') { toast('Variations are priced after the contract is executed. Before that, update the estimate.', true); return; }
      form('Price variation ' + vid, '<p><b>' + esc(v.title) + '</b></p><div class="grid g2"><label class="f"><span>Price incl. GST</span><input class="i" type="number" step="0.01" name="amount" value="' + (v.amount || '') + '"></label><label class="f"><span>Time impact (working days)</span><input class="i" type="number" name="days" value="' + (v.days || 0) + '"></label></div><label class="f"><span>Invoice with stage</span><select class="i" name="stage">' + j.stages.filter((st) => st.status !== 'done').map((st) => '<option value="' + st.key + '">' + esc(st.label) + '</option>').join('') + '</select></label>', 'Send to customer for approval', (d) => {
        if (!(+d.amount > 0)) { toast('Enter a price.', true); return false; }
        run((s) => A.priceVariation(s, id, vid, d, actor()), 'Sent to customer for approval and signature.');
      });
    },
    draftUpdate(id) { run((s) => A.draftUpdate(s, id, actor()), 'AI draft created. Review and edit before publishing.'); },
    publishUpdate(a) { const [id, uid] = split(a); const text = ($('#up-' + uid) || {}).value; run((s) => A.publishUpdate(s, id, uid, text, actor()), 'Published to the customer portal.'); },
    updateDefect(a) {
      const [id, did] = split(a);
      form('Update defect ' + did, '<label class="f"><span>Status</span><select class="i" name="status"><option value="scheduled">Scheduled</option><option value="fixed">Fixed</option><option value="closed">Closed</option></select></label><label class="f"><span>Note (shown to customer)</span><input class="i" name="note"></label>', 'Save', (d) => { run((s) => A.updateDefect(s, id, did, d, actor()), 'Defect updated. Customer notified.'); });
    },
    exportJob(id) { download(id + '-journals.csv', journalsCsv(S().ledger.filter((l) => l.jobId === id))); },
    exportAll() { download('ech-journals.csv', journalsCsv(S().ledger)); },
    resetDemo() { UI.confirmBox('Reset all demo data?', '<p>This restores the six demo jobs and clears anything created during the demo, in this browser only.</p>', 'Reset', () => { E.reset(); toast('Demo data reset.'); }, 'danger'); },
    editCT(id) {
      const ct = E.contractType(S(), id);
      form('Edit: ' + ct.name, '<div class="grid g2"><div><h4>Payment schedule %</h4>' + ct.billing.map((b) => '<label class="f"><span>' + esc(b.label) + '</span><input class="i" type="number" step="0.5" name="b_' + b.key + '" value="' + b.pct + '"></label>').join('') + '</div><div><h4>Revenue weights %</h4>' + ct.stages.map((st) => '<label class="f"><span>' + esc(st.label) + '</span><input class="i" type="number" step="0.5" name="w_' + st.key + '" value="' + st.weight + '"></label>').join('') + '</div></div><p class="hint">Both columns must total 100%. Deposit is checked against the statutory cap. Existing signed contracts are not affected.</p>', 'Save', (d) => {
        const billing = {}; const weights = {};
        Object.keys(d).forEach((k) => { if (k.startsWith('b_')) billing[k.slice(2)] = d[k]; if (k.startsWith('w_')) weights[k.slice(2)] = d[k]; });
        const r = run((s) => { A.updateContractType(s, id, { billing, weights }, actor()); return true; }, 'Contract type updated.');
        return r ? undefined : false;
      }, true);
    },
    editProduct(id) {
      const p = E.product(S(), id);
      form('Edit price: ' + p.name, '<label class="f"><span>Home Only (incl. GST)</span><input class="i" type="number" name="homeOnly" value="' + p.homeOnly + '"></label><label class="f"><span>Home &amp; Install approx. (incl. GST)</span><input class="i" type="number" name="homeInstall" value="' + p.homeInstall + '"></label>', 'Save', (d) => {
        const r = run((s) => { A.updatePrice(s, 'product', id, 'homeOnly', d.homeOnly, actor()); A.updatePrice(s, 'product', id, 'homeInstall', d.homeInstall, actor()); return true; }, 'Price updated for new estimates.');
        return r ? undefined : false;
      });
    },
    editOption(id) {
      const o = S().options.find((x) => x.id === id);
      form('Edit price: ' + o.name, '<label class="f"><span>Price (incl. GST)</span><input class="i" type="number" name="price" value="' + o.price + '"></label>', 'Save', (d) => { const r = run((s) => { A.updatePrice(s, 'option', id, 'price', d.price, actor()); return true; }, 'Price updated for new estimates.'); return r ? undefined : false; });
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
    if (el && el.dataset.change === 'switchUser') { session.set('staff', el.value); render(); toast('Now acting as ' + me().name + ' (' + E.ROLE_LABELS[me().role] + ')'); }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-submit]');
    if (!f) return;
    e.preventDefault();
    if (f.dataset.submit === 'staffMessage') {
      const text = f.text.value.trim();
      if (!text) return;
      run((s) => A.addMessage(s, f.dataset.job, actor(), text), 'Sent. Customer notified.');
    }
  });

  render();
})();
