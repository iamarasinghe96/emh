/* ECH client portal prototype — shared UI helpers (modals, signing, documents) */
(function () {
  'use strict';
  const E = window.ECH;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const ICONS = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    timeline: '<path d="M4 6h16M4 12h10M4 18h13"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>',
    money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>',
    pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
    swap: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
    palette: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="16" cy="10" r="1.3"/>',
    chat: '<path d="M4 5h16v11H8l-4 4z"/>',
    wrench: '<path d="M14 6a4 4 0 0 0 5 5l-9 9-3-3 9-9a4 4 0 0 0-2-2z"/>',
    folder: '<path d="M3 6h6l2 2h10v11H3z"/>',
    bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6"/><circle cx="17" cy="7" r="2.5"/><path d="M16 13c3 0 6 2 6 5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>',
    spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    truck: '<path d="M2 7h11v9H2zM13 10h5l3 3v3h-8z"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>'
  };
  const icon = (n) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>';

  // ---------- Toasts ----------
  function toast(msg, err) {
    let box = $('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast' + (err ? ' err' : '');
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => t.remove(), err ? 6500 : 3500);
  }

  // Run a store action and report errors to the user.
  function run(fn, okMsg) {
    try { const r = E.act(fn); if (okMsg) toast(okMsg); return r; } catch (e) { toast(e.message, true); console.warn(e); return undefined; }
  }

  // ---------- Modal ----------
  function modal(o) {
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = '<div class="modal ' + (o.wide ? 'wide' : '') + '" role="dialog" aria-modal="true"><div class="modal-head"><h3>' + esc(o.title) + '</h3><button class="x" aria-label="Close">&times;</button></div><div class="modal-body">' + (o.body || '') + '</div>' + (o.actions && o.actions.length ? '<div class="modal-foot"></div>' : '') + '</div>';
    document.body.appendChild(back);
    const close = () => { back.remove(); document.body.classList.remove('printing'); if (o.onClose) o.onClose(); };
    $('.x', back).onclick = close;
    back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
    const foot = $('.modal-foot', back);
    (o.actions || []).forEach((a) => {
      const b = document.createElement('button');
      b.className = 'btn ' + (a.cls || '');
      b.innerHTML = a.label;
      b.onclick = () => { if (a.onClick) a.onClick(back, close); else close(); };
      foot.appendChild(b);
    });
    const first = $('input, select, textarea', back);
    if (first) setTimeout(() => first.focus(), 30);
    if (o.onOpen) o.onOpen(back, close);
    return { el: back, close };
  }

  function confirmBox(title, html, okLabel, onOk, cls) {
    modal({ title, body: html, actions: [{ label: 'Cancel' }, { label: okLabel || 'Confirm', cls: cls || 'primary', onClick: (m, close) => { close(); onOk(); } }] });
  }

  function form(title, fieldsHtml, okLabel, onOk, wide) {
    modal({ title, body: '<form onsubmit="return false">' + fieldsHtml + '</form>', wide, actions: [{ label: 'Cancel' }, { label: okLabel || 'Save', cls: 'primary', onClick: (m, close) => { const data = {}; $$('[name]', m).forEach((f) => { data[f.name] = f.type === 'checkbox' ? f.checked : f.value; }); const r = onOk(data, m); if (r !== false) close(); } }] });
  }

  // ---------- One-time codes (simulated) ----------
  // In production the code is emailed/SMSed by the identity provider. Here we
  // show it on screen so the demo works without any real delivery.
  function newCode() { return String(Math.floor(100000 + Math.random() * 900000)); }
  function stepUp(reason, to) {
    return new Promise((resolve) => {
      const code = newCode();
      modal({
        title: 'Confirm it\'s you',
        body: '<p>' + esc(reason) + '</p><p class="muted">We sent a 6-digit code to <b>' + esc(to || 'your email') + '</b>.</p>' +
          '<div class="alert info">' + icon('info') + '<div><b>Demo:</b> no email is sent. Your code is <b class="mono">' + code + '</b></div></div>' +
          '<label class="f"><span>6-digit code</span><input class="i otp" name="otp" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></label>',
        actions: [{ label: 'Cancel', onClick: (m, close) => { close(); resolve(false); } }, {
          label: 'Verify', cls: 'primary', onClick: (m, close) => {
            const v = $('[name=otp]', m).value.trim();
            if (v !== code) { toast('That code doesn\'t match. Try again.', true); return false; }
            close(); resolve(true);
          }
        }]
      });
    });
  }

  // Electronic signature: review → typed name → consent → one-time code.
  function sign(o) {
    return new Promise((resolve) => {
      modal({
        title: o.title,
        wide: true,
        body: (o.summary || '') +
          '<div class="card" style="background:var(--green-50);margin-top:14px">' +
          '<label class="f"><span>Type your full name to sign</span><input class="i" name="signame" value="" placeholder="' + esc(o.name || '') + '" autocomplete="name"></label>' +
          '<label class="check"><input type="checkbox" name="consent"> <span>I agree to sign this document electronically. I understand my typed name, the time and a one-time code sent to my email are recorded as my signature (Electronic Transactions Act 2000 (NSW)).</span></label>' +
          (o.extraConsent ? '<label class="check"><input type="checkbox" name="consent2"> <span>' + o.extraConsent + '</span></label>' : '') +
          '</div>',
        actions: [{ label: 'Cancel', onClick: (m, close) => { close(); resolve(null); } }, {
          label: icon('pen') + ' Sign', cls: 'primary', onClick: (m, close) => {
            const name = $('[name=signame]', m).value.trim();
            const consent = $('[name=consent]', m).checked;
            const c2 = $('[name=consent2]', m);
            if (!name) { toast('Type your full name to sign.', true); return false; }
            if (o.name && name.toLowerCase() !== o.name.toLowerCase()) { toast('The name must match the account holder: ' + o.name, true); return false; }
            if (!consent || (c2 && !c2.checked)) { toast('Please tick the consent box(es).', true); return false; }
            close();
            stepUp('Signing is a legally binding step, so we need to confirm it\'s you.', o.email).then((ok) => resolve(ok ? { name, consent: true } : null));
          }
        }]
      });
    });
  }

  function lightbox(src, caption) {
    modal({ title: caption || 'Photo', wide: true, body: '<div class="lightbox"><img src="' + esc(src) + '" alt=""></div>' });
  }

  // ---------- Status badges ----------
  const BADGE = {
    pending: ['', 'Pending'], 'in-progress': ['blue', 'In progress'], done: ['green', 'Done'], na: ['', 'Not applicable'],
    issued: ['amber', 'Awaiting payment'], paid: ['green', 'Paid'], void: ['', 'Void'],
    ready: ['blue', 'Ready to claim'], locked: ['', 'Not yet due'], claimed: ['amber', 'Invoiced'],
    draft: ['', 'Draft'], sent: ['blue', 'Sent'], accepted: ['green', 'Accepted'], superseded: ['', 'Superseded'], 'changes-requested': ['amber', 'Changes requested'],
    requested: ['amber', 'Requested'], priced: ['blue', 'Awaiting approval'], approved: ['green', 'Approved'], declined: ['red', 'Declined'],
    published: ['green', 'Published'], open: ['amber', 'Open'], scheduled: ['blue', 'Scheduled'], fixed: ['green', 'Fixed'], closed: ['', 'Closed'],
    'signed-customer': ['blue', 'Signed by customer'], executed: ['green', 'Fully signed'], signed: ['green', 'Signed']
  };
  function badge(status, label) { const b = BADGE[status] || ['', status]; return '<span class="badge ' + b[0] + '">' + esc(label || b[1]) + '</span>'; }

  // ---------- Documents ----------
  const IMG = (window.ECH_BASE || '../common/') + 'img/';
  function docShell(title, metaHtml, bodyHtml) {
    return '<div class="doc"><div class="watermark">DEMO</div><div class="doc-head"><div><img src="' + IMG + 'logo.png" alt="ECH Modular Homes"><div class="small" style="margin-top:6px">393 Wagga Road, Lavington NSW 2641 · 1300 821 333<br>ABN 00 000 000 000 (demo)</div></div><div class="doc-title">' + esc(title) + '</div></div><div class="meta">' + metaHtml + '</div>' + bodyHtml + '<p class="small" style="margin-top:18px">Prototype document generated for demonstration only. Not a valid tax invoice, receipt or contract.</p></div>';
  }
  const meta = (k, v) => '<div><span>' + esc(k) + '</span> ' + v + '</div>';

  function docInvoice(s, inv) {
    const job = s.jobs.find((j) => j.id === inv.jobId);
    const c = E.customerOf(s, job);
    const rows = inv.lines.map((l) => '<tr><td>' + esc(l.desc) + '</td><td class="num">' + E.money(l.amount, 2) + '</td></tr>').join('');
    return docShell('Tax invoice', meta('Invoice', '<b>' + inv.id + '</b>') + meta('Job', job.id) + meta('Issued', E.fmtDate(inv.issuedAt)) + meta('Due', E.fmtDate(inv.dueAt)) + meta('Bill to', esc(c.name) + (c.coOwner ? ' & ' + esc(c.coOwner) : '')) + meta('Site', esc(job.site.address + ', ' + job.site.suburb + ' ' + job.site.state)),
      '<table class="t"><thead><tr><th>Description</th><th class="num">Amount (incl. GST)</th></tr></thead><tbody>' + rows +
      '<tr><td class="muted">Includes GST of</td><td class="num muted">' + E.money(inv.gst, 2) + '</td></tr><tr class="total"><td>Total payable</td><td class="num">' + E.money(inv.total, 2) + '</td></tr></tbody></table>' +
      '<div class="alert shield" style="margin-top:16px">' + icon('shield') + '<div><strong>Pay only to the bank details shown inside your ECH portal.</strong> ECH will never send or change bank details by email, text or phone. If you get a message saying our details have changed, call us on 1300 821 333 before paying.</div></div>' +
      (inv.status === 'paid' ? '<p><b>Paid</b> ' + E.fmtDate(inv.paidAt) + ' — receipt ' + inv.receiptId + '</p>' : ''));
  }
  function docReceipt(s, rct) {
    const inv = s.invoices.find((i) => i.id === rct.invoiceId);
    const job = s.jobs.find((j) => j.id === rct.jobId);
    const c = E.customerOf(s, job);
    return docShell('Receipt', meta('Receipt', '<b>' + rct.id + '</b>') + meta('For invoice', inv.id) + meta('Received', E.fmtDate(rct.at)) + meta('Method', esc(rct.method)) + meta('Received from', esc(c.name)) + meta('Reference', esc(rct.ref || '—')),
      '<table class="t"><tbody><tr><td>' + esc(inv.label) + '</td><td class="num">' + E.money(rct.amount, 2) + '</td></tr><tr class="total"><td>Amount received</td><td class="num">' + E.money(rct.amount, 2) + '</td></tr></tbody></table><p class="small" style="margin-top:10px">Thank you. This receipt confirms payment of the invoice above. Recorded by ' + esc(rct.by) + '.</p>');
  }
  function docEstimate(s, job, est) {
    const c = E.customerOf(s, job);
    const ct = E.contractType(s, est.contractTypeId);
    const rows = est.lines.map((l) => '<tr><td>' + esc(l.desc) + (l.kind === 'site' ? ' <span class="badge blue">site-specific</span>' : '') + (l.kind === 'discount' ? ' <span class="badge green">Christmas Bonus</span>' : '') + '</td><td class="num">' + E.money(l.amount, 2) + '</td></tr>').join('');
    const sched = ct.billing.map((b) => '<tr><td>' + esc(b.label) + ' <span class="muted">— ' + esc(b.desc) + '</span></td><td class="num">' + b.pct + '%</td><td class="num">' + E.money(est.total * b.pct / 100, 2) + '</td></tr>').join('');
    return docShell('Project estimate v' + est.v, meta('Job', job.id) + meta('Prepared', E.fmtDate(est.createdAt)) + meta('For', esc(c.name)) + meta('Valid until', E.fmtDate(est.validUntil)) + meta('Contract type', esc(ct.name)) + meta('Site', esc(job.site.address + ', ' + job.site.suburb)),
      '<table class="t"><thead><tr><th>Item</th><th class="num">Amount (incl. GST)</th></tr></thead><tbody>' + rows + '<tr class="total"><td>Total contract price</td><td class="num">' + E.money(est.total, 2) + '</td></tr></tbody></table>' +
      '<h4 style="margin-top:18px">Payment schedule</h4><table class="t"><tbody>' + sched + '</tbody></table>' +
      '<h4 style="margin-top:18px">Not included (no allowance)</h4><p class="small">Stairs, decking or ramps (unless listed above) · Council fees · Fences · NBN · Earthworks · Permit works and costs · Landscaping · Dishwasher · Driveway · Flyscreens (unless listed above). Site-specific third-party costs are billed separately at cost.</p>' +
      (est.note ? '<p><b>Note from your consultant:</b> ' + esc(est.note) + '</p>' : ''));
  }
  function docNdwr(s, job) {
    const c = E.customerOf(s, job);
    const n = job.ndwr;
    return docShell('Non-Domestic Works Request', meta('Job', job.id) + meta('Issued', E.fmtDate(n.issuedAt)) + meta('Client', esc(c.name)) + meta('Site', esc(job.site.address + ', ' + job.site.suburb + ' ' + job.site.state)),
      '<p>The client engages ECH Modular Homes to carry out pre-contract design and approvals work for a modular home at the site above.</p>' +
      '<table class="t"><tbody><tr><td><b>Initial engagement fee</b> (payable on signing)</td><td class="num"><b>' + E.money(n.amount, 2) + '</b> incl. GST</td></tr></tbody></table>' +
      '<h4 style="margin-top:14px">This includes</h4><ul>' + n.includes.map((i) => '<li>' + esc(i) + '</li>').join('') + '</ul>' +
      '<h4>Site-specific costs</h4><p>We recommend allowing approximately $10,000 for site-specific, third-party costs (e.g. energy rating, soil test, land survey, land capability assessment, legal point of discharge, council fees). These are billed at cost only once accurate quotes are obtained.</p>' +
      '<div class="sigs"><div class="sig">' + (n.signature ? '<div class="s">' + esc(n.signature.name) + '</div>' + esc(n.signature.name) + ' · ' + E.fmtDate(n.signature.at, true) + '<br><span class="small">' + esc(n.signature.method) + '</span>' : '<br>Client signature') + '</div><div class="sig"><br>ECH Modular Homes</div></div>');
  }
  function docContract(s, job) {
    const c = E.customerOf(s, job);
    const k = job.contract;
    const ct = E.contractType(s, k.contractTypeId);
    const est = job.estimates.find((e) => e.v === k.estimateV);
    const sched = (k.billing || ct.billing).map((b) => '<tr><td>' + esc(b.label) + '<br><span class="small">' + esc(b.desc) + '</span></td><td class="num">' + b.pct + '%</td><td class="num">' + E.money(k.price * b.pct / 100, 2) + '</td></tr>').join('');
    return docShell('Building contract (summary)', meta('Job', job.id) + meta('Contract type', esc(ct.name)) + meta('Owner', esc(c.name) + (c.coOwner ? ' & ' + esc(c.coOwner) : '')) + meta('Site', esc(job.site.address + ', ' + job.site.suburb + ' ' + job.site.state)) + meta('Based on', 'Estimate v' + k.estimateV + ' (' + E.fmtDate(est.acceptedAt) + ')') + meta('Issued', E.fmtDate(k.issuedAt)),
      '<table class="t"><tbody><tr class="total"><td>Contract price (incl. GST)</td><td class="num">' + E.money(k.price, 2) + '</td></tr></tbody></table>' +
      '<h4 style="margin-top:16px">Progress payment schedule</h4><table class="t"><tbody>' + sched + '</tbody></table>' +
      (ct.insurance ? '<div class="alert info" style="margin-top:14px">' + icon('shield') + '<div><b>Insurance before money:</b> ECH will provide the ' + esc(ct.insurance) + ' before asking for the deposit or any progress payment.</div></div>' : '') +
      (k.coolingOffDays ? '<p class="small">Cooling-off period: ' + k.coolingOffDays + ' business days from receiving the signed contract. The Consumer Building Guide is attached.</p>' : '') +
      '<p class="small">Variations must be agreed in writing and signed before work starts. Full terms and conditions apply: this summary is for the prototype only.</p>' +
      '<div class="sigs"><div class="sig">' + (k.customerSignature ? '<div class="s">' + esc(k.customerSignature.name) + '</div>' + esc(k.customerSignature.name) + ' · ' + E.fmtDate(k.customerSignature.at, true) : '<br>Owner signature') + '</div><div class="sig">' + (k.ecSignature ? '<div class="s">' + esc(k.ecSignature.name) + '</div>' + esc(k.ecSignature.name) + ' for ECH · ' + E.fmtDate(k.ecSignature.at, true) : '<br>ECH Modular Homes') + '</div></div>');
  }
  function showDoc(title, html) {
    modal({ title, wide: true, body: html, actions: [{ label: icon('print') + ' Print / save PDF', onClick: () => { document.body.classList.add('printing'); window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); return false; } }, { label: 'Close', cls: 'primary' }] });
  }

  // Hash router: "#/route/arg1/arg2"
  function route() { const h = location.hash.replace(/^#\/?/, ''); const parts = h.split('/').filter(Boolean).map(decodeURIComponent); return { name: parts[0] || '', args: parts.slice(1) }; }

  // Session (demo): which persona is signed in. sessionStorage = per tab.
  const session = {
    get(k) { try { return JSON.parse(sessionStorage.getItem('ech-session-' + k)); } catch (e) { return null; } },
    set(k, v) { sessionStorage.setItem('ech-session-' + k, JSON.stringify(v)); },
    clear(k) { sessionStorage.removeItem('ech-session-' + k); }
  };

  window.UI = { esc, $, $$, icon, toast, run, modal, confirmBox, form, stepUp, sign, lightbox, badge, docInvoice, docReceipt, docEstimate, docNdwr, docContract, showDoc, route, session, IMG };
})();
