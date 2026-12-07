/*
 * ECH client portal prototype — shared data store and business rules.
 *
 * Everything lives in the browser's localStorage, so the customer portal
 * (/portal/) and the staff portal (/staff/) share one demo database when
 * opened in the same browser. Changes in one tab appear in the other.
 *
 * In production this file's rules belong on a server (API + database);
 * the browser must never be trusted to enforce them. See docs/client-portal-plan.md.
 */
(function () {
  'use strict';

  const KEY = 'ech-portal-demo-v1';
  const DAY = 86400000;
  const GST_RATE = 0.10;

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  const now = () => new Date().toISOString();
  function dayOffset(n, hour) {
    const t = new Date();
    t.setHours(hour == null ? 10 : hour, 0, 0, 0);
    return new Date(t.getTime() + n * DAY).toISOString();
  }
  const round2 = (n) => Math.round(n * 100) / 100;
  const exGst = (inc) => round2(inc / (1 + GST_RATE));
  const gstOf = (inc) => round2(inc - inc / (1 + GST_RATE));
  const uid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // ---------------------------------------------------------------------------
  // Catalogue — ECH 2026 Home Design & Price Guide (Nov 2026). Prices incl. GST.
  // ---------------------------------------------------------------------------
  const PRODUCTS = [
    { id: 'ascot', name: 'The Ascot', category: 'Family home', beds: '4 + Study', baths: 2, area: 124.2, dims: '18m x 10.35m', features: '4 Bed · 1 Study · 2 Bath · Laundry · Kitchen · Living', homeOnly: 358900, homeInstall: 440900, shipping: 'Per module · see shipping allowances', img: 'ascot.jpg', blurb: 'Our largest standard design. Four bedrooms plus a study, two bathrooms and a full laundry around a generous open-plan kitchen, dining and living zone.' },
    { id: 'getaway', name: 'The Getaway', category: 'Family home', beds: 3, baths: 2, area: 82.8, dims: '12m x 9.45m', features: '3 Bed · 2 Bath · Euro Laundry · Kitchen · Living', homeOnly: 258300, homeInstall: 355300, shipping: 'Per module · see shipping allowances', img: 'getaway.jpg', blurb: 'Two wings joined around a central deck, with the bedrooms set apart from the living area.' },
    { id: 'weston', name: 'The Weston', category: 'Family home', beds: '2 + Study', baths: 2, area: 82.8, dims: '18m x 6.9m', features: '2 Bed · 1 Study · 2 Bath · Laundry · Kitchen · Living', homeOnly: 252050, homeInstall: 319050, shipping: 'Per module · see shipping allowances', img: 'weston.jpg', blurb: 'A stepped, architectural layout with two bedrooms, a study and two bathrooms.' },
    { id: 'outback', name: 'The Outback', category: '2 bedroom', beds: 2, baths: 2, area: 57.6, dims: '12m x 4.8m', features: '2 Bed · 2 Bath · Laundry · Kitchen · Living', homeOnly: 176800, homeInstall: 243800, shipping: '2 x 12m x 2.4m modules · $30,000 total', modules: 2, img: 'outback.jpg', blurb: 'Two bedrooms, each with its own bathroom, at either end of a bright central kitchen, dining and living space.' },
    { id: 'gavidi', name: 'The Gavidi', category: '2 bedroom', beds: 2, baths: 1, area: 57.6, dims: '12m x 4.8m', features: '2 Bed · 1 Bath · Laundry · Kitchen · Living', homeOnly: 176800, homeInstall: 243800, shipping: '2 x 12m x 2.4m modules · $30,000 total', modules: 2, img: 'gavidi.jpg', blurb: 'Two bedrooms with walk-in robes either side of a central living space, plus an accessible, step-free bathroom.' },
    { id: 'daly', name: 'The Daly', category: '2 bedroom', beds: 2, baths: 1, area: 41.4, dims: '12m x 3.45m', features: '2 Bed · 1 Bath · Kitchen · Living', homeOnly: 137300, homeInstall: 191300, shipping: '1 x 12m x 3.45m module · $32,000', modules: 1, img: 'daly.jpg', blurb: 'A smart two-bedroom home in a single wide module, delivered in one piece.' },
    { id: 'hurley', name: 'The Hurley', category: '1 bedroom', beds: 1, baths: 1, area: 41.4, dims: '12m x 3.45m', features: '1 Bed · 1 Bath · Kitchen · Living', homeOnly: 137300, homeInstall: 191300, shipping: '1 x 12m x 3.45m module · $32,000', modules: 1, img: 'hurley.jpg', blurb: 'A spacious one-bedroom home with a large living and dining area and a generous bedroom.' },
    { id: 'hudson', name: 'The Hudson', category: '1 bedroom', beds: 1, baths: 1, area: 28.8, dims: '12m x 2.4m', features: '1 Bed · 1 Bath · Kitchen · Living', homeOnly: 101300, homeInstall: 155300, shipping: '1 x 12m x 2.4m module · $15,000', modules: 1, img: 'hudson.jpg', blurb: 'A complete one-bedroom home in a slim, easy-to-transport module.' },
    { id: 'jimmy', name: 'The Jimmy', category: '1 bedroom', beds: 1, baths: 1, area: 28.8, dims: '6m x 4.8m', features: '1 Bed · 1 Bath · Kitchen · Living', homeOnly: 106230, homeInstall: 156230, shipping: '2 x 6m x 2.4m modules · $14,000 total', modules: 2, img: 'jimmy.jpg', blurb: 'A compact, square-format one-bedroom home for shorter or narrow blocks.' },
    { id: 'dallas', name: 'The Dallas', category: 'Studio', beds: 'Studio', baths: 1, area: 20.7, dims: '6m x 3.45m', features: 'Studio · Kitchenette · 1 Bath', homeOnly: 82880, homeInstall: 120880, shipping: '1 x 6m x 3.45m module · $15,000', modules: 1, img: 'dallas.jpg', blurb: 'A self-contained studio with a kitchenette and full bathroom.' },
    { id: 'darling', name: 'The Darling', category: 'Studio', beds: 'Studio', baths: 1, area: 14.4, dims: '6m x 2.4m', features: 'Studio · 1 Bath', homeOnly: 58910, homeInstall: 96910, shipping: '1 x 6m x 2.4m module · $7,000', modules: 1, img: 'darling.jpg', blurb: 'A compact studio with its own bathroom.' }
  ];

  // Optional extras. Only the structural warranty price is from the guide; the
  // rest are DEMO prices so the flow can be shown (editable in Staff > Settings).
  const OPTIONS = [
    { id: 'warranty10', name: '10-year structural warranty', price: 5000, bonus: false, source: 'guide' },
    { id: 'deck', name: 'Deck (approx. 18 m²) with stairs', price: 11800, bonus: true, source: 'demo' },
    { id: 'verandah', name: 'Verandah', price: 12500, bonus: true, source: 'demo' },
    { id: 'split', name: 'Additional split-system air conditioner', price: 3750, bonus: true, source: 'demo' },
    { id: 'hotwater', name: 'Upgraded hot water (heat pump)', price: 4200, bonus: true, source: 'demo' },
    { id: 'bal40', name: 'Thermally broken / BAL-40 windows & doors', price: 9800, bonus: false, source: 'demo' },
    { id: 'dishwasher', name: 'Dishwasher', price: 1250, bonus: false, source: 'demo' },
    { id: 'flyscreens', name: 'Flyscreens', price: 1650, bonus: false, source: 'demo' }
  ];

  const SELECTIONS = {
    palette: { label: 'Interior palette', options: ['Light', 'Neutral', 'Dark'] },
    tapware: { label: 'Tapware finish', options: ['Matt Black', 'Chrome', 'Brass'] },
    cladding: { label: 'Cladding', options: ['Corten steel', 'Fibre-cement (box)', 'Fibre-cement (vertical)', 'Fibre-cement (horizontal)'] },
    colour: { label: 'Cladding colour', options: ['Shale Grey', 'Woodland Grey', 'Ocean Blue', 'White Dove'] }
  };

  // ---------------------------------------------------------------------------
  // Contract types: payment schedule (billing) + revenue recognition, per type.
  // Billing percentages are from the guide (p.32-33). Revenue weights are a
  // proposal for discussion with ECH's accountant (AASB 15).
  // ---------------------------------------------------------------------------
  const INSTALL_STAGES = [
    { key: 'factory-start', label: 'Manufacturing started', phase: 'factory', weight: 0, desc: 'Steel structural walls and floor frame under way in the factory.' },
    { key: 'factory-complete', label: 'Factory complete', phase: 'factory', weight: 40, desc: 'Fit-out finished, pre-shipping quality inspection passed.' },
    { key: 'shipped', label: 'Shipped', phase: 'shipping', weight: 0, desc: 'Modules on the water to the Australian port. 100% transit insured.' },
    { key: 'footings', label: 'Footings installed', phase: 'install', weight: 10, desc: 'Micro-pile footings completed on site (runs in parallel with shipping).' },
    { key: 'landed', label: 'Landed in Australia', phase: 'shipping', weight: 10, desc: 'Modules cleared at port and ready for road transport.' },
    { key: 'delivered', label: 'Delivered to site', phase: 'install', weight: 0, desc: 'Road transport from port to site (within 200 km included).' },
    { key: 'lockup', label: 'Lock-up — craned onto footings', phase: 'install', weight: 20, desc: 'Modules craned onto footings, welded and joined.' },
    { key: 'pc', label: 'Practical completion', phase: 'install', weight: 15, desc: 'All works complete on site: services, decks and balustrades.' },
    { key: 'oc', label: 'Occupancy certificate & handover', phase: 'handover', weight: 5, desc: 'Occupancy certificate obtained. Keys handed over.' }
  ];
  const MODULE_STAGES = [
    { key: 'factory-start', label: 'Manufacturing started', phase: 'factory', weight: 0, desc: 'Steel structural walls and floor frame under way in the factory.' },
    { key: 'factory-complete', label: 'Factory complete', phase: 'factory', weight: 0, desc: 'Modules finished and ready for shipping.' },
    { key: 'shipped', label: 'Shipped', phase: 'shipping', weight: 0, desc: 'Modules on the water to your chosen Australian port. 100% transit insured.' },
    { key: 'landed', label: 'Landed in Australia', phase: 'shipping', weight: 100, desc: 'Ready for transport to your site. Control passes to you at the port.' }
  ];

  const CONTRACT_TYPES = [
    {
      id: 'hi-nsw', name: 'Home & Install — NSW', state: 'NSW', mode: 'install',
      insurance: 'Home Building Compensation (HBCF) certificate — icare NSW',
      depositCap: 10,
      revenue: { method: 'over-time', basis: 'Over time — output method, stages of completion' },
      billing: [
        { key: 'deposit', label: 'Deposit', desc: 'On signing the contract', pct: 10, trigger: 'contract' },
        { key: 'footings', label: 'Footings installed', desc: 'Modular footings completed on site', pct: 30, trigger: 'footings' },
        { key: 'lockup', label: 'Lock-up stage', desc: 'Module arrives on site and is placed onto footings', pct: 30, trigger: 'lockup' },
        { key: 'pc', label: 'Practical completion', desc: 'All works completed on site, including services, decks and balustrades', pct: 25, trigger: 'pc' },
        { key: 'final', label: 'Final payment', desc: 'Occupancy certificate obtained', pct: 5, trigger: 'oc' }
      ],
      stages: INSTALL_STAGES
    },
    {
      id: 'hi-vic', name: 'Home & Install — VIC', state: 'VIC', mode: 'install',
      insurance: 'Domestic Building Insurance (DBI) certificate — VMIA',
      depositCap: 5,
      revenue: { method: 'over-time', basis: 'Over time — output method, stages of completion' },
      billing: [
        { key: 'deposit', label: 'Deposit', desc: 'On signing the contract', pct: 5, trigger: 'contract' },
        { key: 'footings', label: 'Footings installed', desc: 'Modular footings completed on site', pct: 35, trigger: 'footings' },
        { key: 'lockup', label: 'Lock-up stage', desc: 'Module arrives on site and is placed onto footings', pct: 30, trigger: 'lockup' },
        { key: 'pc', label: 'Practical completion', desc: 'All works completed on site, including services, decks and balustrades', pct: 25, trigger: 'pc' },
        { key: 'final', label: 'Final payment', desc: 'Occupancy certificate obtained', pct: 5, trigger: 'oc' }
      ],
      stages: INSTALL_STAGES
    },
    {
      id: 'mo', name: 'Module Only — shipped to port', state: 'Any', mode: 'module',
      insurance: null,
      depositCap: null,
      revenue: { method: 'point-in-time', basis: 'Point in time — when modules land and control passes to the customer' },
      billing: [
        { key: 'deposit', label: 'Deposit', desc: 'Manufacturing begins', pct: 30, trigger: 'contract' },
        { key: 'factory', label: 'Factory complete', desc: 'Your modules are finished and ready for shipping', pct: 60, trigger: 'factory-complete' },
        { key: 'landed', label: 'Landed in Australia', desc: 'Ready for transport to your site', pct: 10, trigger: 'landed' }
      ],
      stages: MODULE_STAGES
    }
  ];

  // Pre-contract checks (ECH step 2 "Engage" and step 3 "Approvals").
  const CHECK_TEMPLATES = [
    { key: 'site-plan', label: 'Site plan & standard modular drawings', owner: 'ECH', before: 'contract', mode: 'all' },
    { key: 'energy', label: 'Energy rating (NatHERS)', owner: 'Third party', before: 'contract', mode: 'install', cost: 650 },
    { key: 'soil', label: 'Soil test', owner: 'Third party', before: 'contract', mode: 'install', cost: 1450 },
    { key: 'survey', label: 'Land survey', owner: 'Third party', before: 'contract', mode: 'install', cost: 2200 },
    { key: 'lpod', label: 'Legal point of discharge (stormwater)', owner: 'Third party', before: 'contract', mode: 'install', cost: 380 },
    { key: 'bal', label: 'Bushfire Attack Level (BAL) assessment', owner: 'Third party', before: 'contract', mode: 'install', cost: 900 },
    { key: 'title', label: 'Proof of land ownership (title search or rates notice)', owner: 'Customer', before: 'contract', mode: 'install' },
    { key: 'finance', label: 'Finance approval (if borrowing)', owner: 'Customer', before: 'contract', mode: 'all' },
    { key: 'planning', label: 'Planning approval (DA or CDC)', owner: 'ECH', before: 'contract', mode: 'install' },
    { key: 'insurance', label: 'Home building insurance certificate', owner: 'ECH', before: 'deposit', mode: 'install' },
    { key: 'permit', label: 'Construction certificate / building permit', owner: 'ECH', before: 'footings', mode: 'install' }
  ];

  const PHASES = [
    { key: 'enquiry', label: 'Talk to us', n: 1 },
    { key: 'engage', label: 'Engage ECH', n: 2 },
    { key: 'approvals', label: 'Approvals', n: 3 },
    { key: 'contract', label: 'Contract & estimate', n: 4 },
    { key: 'factory', label: 'Factory build', n: 5 },
    { key: 'shipping', label: 'Shipping & delivery', n: 6 },
    { key: 'install', label: 'Installation', n: 7 },
    { key: 'handover', label: 'Handover', n: 8 }
  ];

  const STAFF = [
    { id: 'st-emma', name: 'Emma Walsh', role: 'sales', title: 'Sales Consultant', initials: 'EW' },
    { id: 'st-dan', name: 'Dan Kelly', role: 'pm', title: 'Project Manager', initials: 'DK' },
    { id: 'st-raj', name: 'Raj Patel', role: 'accounts', title: 'Accounts', initials: 'RP' },
    { id: 'st-olivia', name: 'Olivia Grant', role: 'admin', title: 'Operations Manager (Admin)', initials: 'OG' }
  ];

  const ROLE_LABELS = { sales: 'Sales', pm: 'Project Manager', accounts: 'Accounts', admin: 'Admin' };

  // What each role may do. Enforced in the UI here; in production, on the server.
  const PERMISSIONS = {
    'ndwr.issue': ['sales', 'admin'],
    'check.update': ['sales', 'pm', 'admin'],
    'estimate.edit': ['sales', 'admin'],
    'contract.issue': ['sales', 'admin'],
    'contract.countersign': ['admin'],
    'stage.update': ['pm', 'admin'],
    'variation.price': ['pm', 'sales', 'admin'],
    'update.publish': ['pm', 'admin'],
    'defect.update': ['pm', 'admin'],
    'billing.claim': ['accounts', 'admin'],
    'billing.payment': ['accounts', 'admin'],
    'revenue.recognise': ['accounts', 'admin'],
    'settings.edit': ['admin'],
    'message.post': ['sales', 'pm', 'accounts', 'admin']
  };

  const BANK = { name: 'ECH Modular Homes (DEMO ACCOUNT)', bsb: '000-000', account: '0000 0000', note: 'Demo only. Not real bank details.' };

  // ---------------------------------------------------------------------------
  // Seed data — fictional customers at different points of the journey.
  // ---------------------------------------------------------------------------
  function seed() {
    const s = {
      version: 1,
      seededAt: now(),
      seq: { job: 2059, inv: 10318, rct: 5520, var: 1, jn: 7001 },
      products: clone(PRODUCTS),
      options: clone(OPTIONS),
      contractTypes: clone(CONTRACT_TYPES),
      staff: clone(STAFF),
      customers: [],
      jobs: [],
      invoices: [],
      receipts: [],
      ledger: [],
      revenue: [],
      outbox: []
    };

    const cust = (id, name, email, phone, extra) => {
      const c = Object.assign({ id, name, email, phone, createdAt: dayOffset(-200) }, extra || {});
      s.customers.push(c);
      return c;
    };

    const c1 = cust('cu-sarah', 'Sarah Mitchell', 'sarah@example.com', '0400 000 101', { coOwner: 'James Mitchell' });
    const c2 = cust('cu-priya', 'Priya Nair', 'priya@example.com', '0400 000 102');
    const c3 = cust('cu-tom', 'Tom Baker', 'tom@example.com', '0400 000 103', { coOwner: 'Lisa Baker' });
    const c4 = cust('cu-mark', 'Mark Russo', 'mark@example.com', '0400 000 104', { company: 'Russo Developments (demo)' });
    const c5 = cust('cu-helen', 'Helen Park', 'helen@example.com', '0400 000 105');
    const c6 = cust('cu-david', 'David Chen', 'david@example.com', '0400 000 106');

    // Build a job, then replay actions so invoices, ledger and audit are consistent.
    const J = (o) => {
      const job = Object.assign({
        id: 'ECH-' + (s.seq.job++),
        createdAt: dayOffset(-120),
        options: [],
        selections: {},
        selectionsLockAt: null,
        checks: [],
        estimates: [],
        ndwr: null,
        contract: null,
        stages: [],
        variations: [],
        updates: [],
        messages: [],
        documents: [],
        defects: [],
        audit: [],
        bonus: null,
        paidNotices: []
      }, o);
      s.jobs.push(job);
      return job;
    };

    // Run seed actions against this state with a fixed actor and back-dated time.
    const at = (days, fn) => { const prev = clock.offset; clock.offset = days; try { fn(); } finally { clock.offset = prev; } };
    const staff = (id) => s.staff.find((x) => x.id === id);
    const EMMA = actorStaff(staff('st-emma'));
    const DAN = actorStaff(staff('st-dan'));
    const RAJ = actorStaff(staff('st-raj'));
    const OLIVIA = actorStaff(staff('st-olivia'));

    // --- Job 1: Sarah — The Weston, Home & Install NSW — on site, lock-up just completed.
    const j1 = J({ customerId: c1.id, productId: 'weston', mode: 'install', options: ['deck', 'warranty10'], createdAt: dayOffset(-230),
      site: { address: '14 Ridge Road', suburb: 'Jindera', state: 'NSW', postcode: '2642', council: 'Greater Hume Shire', slope: 'Gentle (under 5°)', access: 'Good — wide gravel driveway', services: 'Power, town water, septic', bushfire: 'Yes', ownLand: 'Yes' },
      finance: 'Construction loan (lender)', moveIn: 'Autumn 2027',
      selections: { palette: 'Neutral', tapware: 'Matt Black', cladding: 'Corten steel', colour: 'Woodland Grey' }, selectionsLockAt: dayOffset(-150) });
    withState(s, () => {
      at(-228, () => { initChecks(s, j1); addMessage(s, j1, EMMA, 'Welcome to your ECH portal, Sarah and James! Everything about your Weston build will be here.'); });
      at(-226, () => issueNdwr(s, j1.id, EMMA));
      at(-225, () => signNdwr(s, j1.id, actorCustomer(c1), signatureOf(c1.name)));
      at(-223, () => recordPayment(s, ndwrInvoice(s, j1).id, { ref: 'MITCHELL NDWR' }, RAJ));
      ['site-plan'].forEach((k) => at(-210, () => updateCheck(s, j1.id, k, { status: 'done', doc: 'Site plan rev B.pdf' }, DAN)));
      ['energy', 'soil', 'survey', 'lpod', 'bal'].forEach((k, i) => at(-200 + i * 3, () => updateCheck(s, j1.id, k, { status: 'done', doc: labelFor(k) + '.pdf' }, DAN)));
      ['energy', 'soil', 'survey', 'lpod', 'bal'].forEach((k) => at(-180, () => billSiteCost(s, j1.id, k, RAJ)));
      at(-176, () => s.invoices.filter((i) => i.jobId === j1.id && i.type === 'site-cost' && i.status === 'issued').forEach((i) => recordPayment(s, i.id, { ref: 'MITCHELL SITE' }, RAJ)));
      at(-190, () => updateCheck(s, j1.id, 'title', { status: 'done', doc: 'Rates notice 2026.pdf' }, actorCustomer(c1)));
      at(-170, () => updateCheck(s, j1.id, 'finance', { status: 'done', doc: 'Unconditional approval.pdf' }, actorCustomer(c1)));
      at(-160, () => updateCheck(s, j1.id, 'planning', { status: 'done', doc: 'CDC approval.pdf' }, DAN));
      at(-159, () => { recogniseRevenue(s, j1.id, 'ndwr', RAJ); });
      at(-158, () => { createEstimate(s, j1.id, 'hi-nsw', EMMA); sendEstimate(s, j1.id, 1, EMMA); });
      at(-156, () => acceptEstimate(s, j1.id, 1, actorCustomer(c1)));
      at(-155, () => issueContract(s, j1.id, EMMA));
      at(-154, () => signContract(s, j1.id, actorCustomer(c1), signatureOf(c1.name)));
      at(-153, () => countersignContract(s, j1.id, OLIVIA, signatureOf('Olivia Grant')));
      at(-152, () => updateCheck(s, j1.id, 'insurance', { status: 'done', doc: 'HBCF certificate.pdf' }, OLIVIA));
      at(-151, () => issueClaim(s, j1.id, 'deposit', RAJ));
      at(-147, () => recordPayment(s, lastInvoice(s, j1).id, { ref: 'MITCHELL DEP' }, RAJ));
      at(-145, () => completeStage(s, j1.id, 'factory-start', { note: 'Steel frames for both modules are under way.', photos: ['stage-factory.jpg'] }, DAN));
      at(-120, () => updateCheck(s, j1.id, 'permit', { status: 'done', doc: 'Construction certificate.pdf' }, DAN));
      at(-95, () => completeStage(s, j1.id, 'factory-complete', { note: 'Fit-out finished and quality inspection passed. Modules wrapped for shipping.', photos: ['stage-factory.jpg', 'stage-kitchen.jpg'] }, DAN));
      at(-95, () => recogniseRevenue(s, j1.id, 'factory-complete', RAJ));
      at(-80, () => completeStage(s, j1.id, 'shipped', { note: 'On the water. ETA Port Melbourne in about four weeks.', photos: [] }, DAN));
      at(-60, () => completeStage(s, j1.id, 'footings', { note: 'Micro-pile footings installed and inspected.', photos: ['stage-footings.jpg'] }, DAN));
      at(-59, () => issueClaim(s, j1.id, 'footings', RAJ));
      at(-59, () => recogniseRevenue(s, j1.id, 'footings', RAJ));
      at(-52, () => recordPayment(s, lastInvoice(s, j1).id, { ref: 'MITCHELL FOOT' }, RAJ));
      at(-48, () => completeStage(s, j1.id, 'landed', { note: 'Modules cleared at Port Melbourne.', photos: [] }, DAN));
      at(-48, () => recogniseRevenue(s, j1.id, 'landed', RAJ));
      at(-6, () => completeStage(s, j1.id, 'delivered', { note: 'Both modules arrived on site this morning.', photos: ['stage-delivery.jpg'] }, DAN));
      at(-2, () => completeStage(s, j1.id, 'lockup', { note: 'Crane day went smoothly: both modules are on the footings, welded and joined.', photos: ['stage-crane.jpg', 'stage-onsite.jpg'] }, DAN));
      at(-12, () => createVariation(s, j1.id, { title: 'Additional split-system air conditioner (study)', description: 'Customer requested a second split system in the study.', requestedBy: 'customer' }, actorCustomer(c1)));
      at(-3, () => priceVariation(s, j1.id, s.jobs.find((j) => j.id === j1.id).variations[0].id, { amount: 3750, days: 1, stage: 'pc' }, DAN));
      at(-1, () => draftUpdate(s, j1.id, DAN));
      at(-30, () => addMessage(s, j1, actorCustomer(c1), 'Hi Dan, is the crane day still on track for next week?'));
      at(-29, () => addMessage(s, j1, DAN, 'Yes, it is. We will confirm the exact day once the transport is booked. You will see it on your timeline.'));
      setForecasts(j1, { pc: 21, oc: 35 });
    });

    // --- Job 2: Priya — The Gavidi, Home & Install VIC — in approvals.
    const j2 = J({ customerId: c2.id, productId: 'gavidi', mode: 'install', options: ['split', 'flyscreens'], createdAt: dayOffset(-60),
      site: { address: '7 Kinchington Street', suburb: 'Wodonga', state: 'VIC', postcode: '3690', council: 'City of Wodonga', slope: 'Flat', access: 'Good — street frontage', services: 'Power, water, sewer', bushfire: 'No', ownLand: 'Yes' },
      finance: 'Cash / savings', moveIn: 'Mid 2027', selections: { palette: 'Light', tapware: 'Brass' } });
    withState(s, () => {
      at(-58, () => initChecks(s, j2));
      at(-55, () => issueNdwr(s, j2.id, EMMA));
      at(-54, () => signNdwr(s, j2.id, actorCustomer(c2), signatureOf(c2.name)));
      at(-52, () => recordPayment(s, ndwrInvoice(s, j2).id, { ref: 'NAIR ENGAGE' }, RAJ));
      at(-40, () => updateCheck(s, j2.id, 'site-plan', { status: 'done', doc: 'Site plan rev A.pdf' }, DAN));
      at(-30, () => updateCheck(s, j2.id, 'energy', { status: 'done', doc: 'NatHERS certificate.pdf' }, DAN));
      at(-25, () => updateCheck(s, j2.id, 'survey', { status: 'done', doc: 'Feature survey.pdf' }, DAN));
      at(-20, () => updateCheck(s, j2.id, 'soil', { status: 'in-progress' }, DAN));
      at(-18, () => updateCheck(s, j2.id, 'planning', { status: 'in-progress', note: 'Building permit application lodged with private surveyor.' }, DAN));
      at(-35, () => updateCheck(s, j2.id, 'title', { status: 'done', doc: 'Title search.pdf' }, actorCustomer(c2)));
      at(-5, () => billSiteCost(s, j2.id, 'energy', RAJ));
      at(-5, () => billSiteCost(s, j2.id, 'survey', RAJ));
      ['lpod', 'bal'].forEach((k) => at(-20, () => updateCheck(s, j2.id, k, { status: 'na', note: 'Not required for this site.' }, DAN)));
      at(-15, () => recogniseRevenue(s, j2.id, 'ndwr', RAJ));
      at(-9, () => addMessage(s, j2, actorCustomer(c2), 'Is there anything else you need from me for the approvals?'));
      at(-8, () => addMessage(s, j2, DAN, 'Just the finance step: as you are paying cash, please mark it as not applicable or upload a bank statement showing funds.'));
    });

    // --- Job 3: Tom & Lisa — The Outback, Home & Install NSW — negotiating the estimate (Christmas bonus eligible).
    const j3 = J({ customerId: c3.id, productId: 'outback', mode: 'install', options: ['verandah', 'split', 'hotwater'], createdAt: dayOffset(-10),
      site: { address: '220 Federation Way', suburb: 'Corowa', state: 'NSW', postcode: '2646', council: 'Federation Council', slope: 'Moderate (5–10°)', access: 'Narrow gate — crane positioning to confirm', services: 'Power, tank water, septic', bushfire: 'Yes', ownLand: 'Yes' },
      finance: 'Construction loan (lender)', moveIn: 'Winter 2027', selections: { palette: 'Dark', tapware: 'Matt Black' } });
    withState(s, () => {
      at(-9, () => initChecks(s, j3));
      at(-6, () => issueNdwr(s, j3.id, EMMA));
      at(-5, () => signNdwr(s, j3.id, actorCustomer(c3), signatureOf(c3.name)));
      at(-4, () => recordPayment(s, ndwrInvoice(s, j3).id, { ref: 'BAKER NDWR' }, RAJ));
      // Fast-tracked for the demo: checks complete so the estimate can be negotiated.
      ['site-plan', 'energy', 'soil', 'survey', 'lpod', 'bal', 'planning'].forEach((k) => at(-2, () => updateCheck(s, j3.id, k, { status: 'done', doc: labelFor(k) + '.pdf' }, DAN)));
      at(-3, () => updateCheck(s, j3.id, 'title', { status: 'done', doc: 'Rates notice.pdf' }, actorCustomer(c3)));
      at(-2, () => { createEstimate(s, j3.id, 'hi-nsw', EMMA); sendEstimate(s, j3.id, 1, EMMA); });
      at(-1, () => requestEstimateChanges(s, j3.id, 1, 'Can you check the crane allowance? Our gate is narrow and we may need a bigger crane. Also, can the split system go in the main bedroom?', actorCustomer(c3)));
      at(0, () => {
        const job = s.jobs.find((j) => j.id === j3.id);
        const v1 = job.estimates[0];
        const lines = clone(v1.lines);
        lines.splice(lines.length - 1, 0, { desc: 'Site-specific: extended crane hire (narrow access), 2 extra hours', amount: 1950, kind: 'site' });
        createEstimate(s, j3.id, 'hi-nsw', EMMA, lines, 'Added extended crane hire for the narrow gate. Split system location noted as main bedroom.');
        sendEstimate(s, j3.id, 2, EMMA);
      });
    });

    // --- Job 4: Mark — 2 x The Hudson, Module Only — factory complete, claim ready.
    const j4 = J({ customerId: c4.id, productId: 'hudson', qty: 2, mode: 'module', options: [], createdAt: dayOffset(-120),
      site: { address: 'Lot 3, 55 Union Road', suburb: 'Lavington', state: 'NSW', postcode: '2641', council: 'Albury City', slope: 'Flat', access: 'Good', services: 'Customer arranging', bushfire: 'No', ownLand: 'Yes' },
      finance: 'Cash / savings', moveIn: 'Q2 2027', selections: { palette: 'Light', tapware: 'Chrome', cladding: 'Fibre-cement (horizontal)', colour: 'White Dove' } });
    withState(s, () => {
      at(-118, () => initChecks(s, j4));
      at(-117, () => issueNdwr(s, j4.id, EMMA));
      at(-116, () => signNdwr(s, j4.id, actorCustomer(c4), signatureOf(c4.name)));
      at(-115, () => recordPayment(s, ndwrInvoice(s, j4).id, { ref: 'RUSSO NDWR' }, RAJ));
      at(-110, () => updateCheck(s, j4.id, 'site-plan', { status: 'done', doc: 'Module drawings.pdf' }, DAN));
      at(-109, () => recogniseRevenue(s, j4.id, 'ndwr', RAJ));
      at(-108, () => updateCheck(s, j4.id, 'finance', { status: 'na', note: 'Cash purchase' }, actorCustomer(c4)));
      at(-100, () => { createEstimate(s, j4.id, 'mo', EMMA); sendEstimate(s, j4.id, 1, EMMA); });
      at(-98, () => acceptEstimate(s, j4.id, 1, actorCustomer(c4)));
      at(-97, () => issueContract(s, j4.id, EMMA));
      at(-96, () => signContract(s, j4.id, actorCustomer(c4), signatureOf(c4.name)));
      at(-95, () => countersignContract(s, j4.id, OLIVIA, signatureOf('Olivia Grant')));
      at(-95, () => issueClaim(s, j4.id, 'deposit', RAJ));
      at(-90, () => recordPayment(s, lastInvoice(s, j4).id, { ref: 'RUSSO DEP' }, RAJ));
      at(-88, () => completeStage(s, j4.id, 'factory-start', { note: 'Both Hudson modules started.', photos: ['stage-factory.jpg'] }, DAN));
      at(-1, () => completeStage(s, j4.id, 'factory-complete', { note: 'Both modules finished, inspected and ready for shipping.', photos: ['stage-factory.jpg', 'stage-interior2.jpg'] }, DAN));
      setForecasts(j4, { shipped: 7, landed: 35 });
    });

    // --- Job 5: Helen — The Daly, Home & Install NSW — handed over, one defect open.
    const j5 = J({ customerId: c5.id, productId: 'daly', mode: 'install', options: ['flyscreens'], createdAt: dayOffset(-420),
      site: { address: '3 Murray Street', suburb: 'Khancoban', state: 'NSW', postcode: '2642', council: 'Snowy Valleys', slope: 'Flat', access: 'Good', services: 'Power, water, sewer', bushfire: 'Yes', ownLand: 'Yes' },
      finance: 'Cash / savings', moveIn: 'Done', selections: { palette: 'Light', tapware: 'Chrome', cladding: 'Fibre-cement (box)', colour: 'White Dove' } });
    withState(s, () => {
      at(-418, () => initChecks(s, j5));
      at(-416, () => issueNdwr(s, j5.id, EMMA));
      at(-415, () => signNdwr(s, j5.id, actorCustomer(c5), signatureOf(c5.name)));
      at(-414, () => recordPayment(s, ndwrInvoice(s, j5).id, { ref: 'PARK NDWR' }, RAJ));
      ['site-plan', 'energy', 'soil', 'survey', 'lpod', 'bal', 'title', 'planning'].forEach((k) => at(-380, () => updateCheck(s, j5.id, k, { status: 'done', doc: labelFor(k) + '.pdf' }, DAN)));
      at(-380, () => updateCheck(s, j5.id, 'finance', { status: 'na', note: 'Cash purchase' }, DAN));
      at(-379, () => recogniseRevenue(s, j5.id, 'ndwr', RAJ));
      ['energy', 'soil', 'survey', 'lpod', 'bal'].forEach((k) => at(-378, () => billSiteCost(s, j5.id, k, RAJ)));
      at(-372, () => s.invoices.filter((i) => i.jobId === j5.id && i.type === 'site-cost' && i.status === 'issued').forEach((i) => recordPayment(s, i.id, { ref: 'PARK SITE' }, RAJ)));
      at(-370, () => { createEstimate(s, j5.id, 'hi-nsw', EMMA); sendEstimate(s, j5.id, 1, EMMA); });
      at(-368, () => acceptEstimate(s, j5.id, 1, actorCustomer(c5)));
      at(-367, () => issueContract(s, j5.id, EMMA));
      at(-366, () => signContract(s, j5.id, actorCustomer(c5), signatureOf(c5.name)));
      at(-365, () => countersignContract(s, j5.id, OLIVIA, signatureOf('Olivia Grant')));
      at(-365, () => updateCheck(s, j5.id, 'insurance', { status: 'done', doc: 'HBCF certificate.pdf' }, OLIVIA));
      at(-364, () => issueClaim(s, j5.id, 'deposit', RAJ));
      at(-360, () => recordPayment(s, lastInvoice(s, j5).id, { ref: 'PARK DEP' }, RAJ));
      at(-330, () => updateCheck(s, j5.id, 'permit', { status: 'done', doc: 'Construction certificate.pdf' }, DAN));
      const stg = [['factory-start', -350, 'stage-factory.jpg'], ['factory-complete', -290, 'stage-interior.jpg'], ['shipped', -280], ['footings', -250, 'stage-footings.jpg'], ['landed', -248], ['delivered', -230, 'stage-delivery.jpg'], ['lockup', -229, 'stage-onsite.jpg'], ['pc', -200, 'stage-complete.jpg'], ['oc', -180, 'stage-complete2.jpg']];
      stg.forEach(([k, d, p]) => {
        at(d, () => completeStage(s, j5.id, k, { note: '', photos: p ? [p] : [] }, DAN));
        const ct = s.contractTypes.find((c) => c.id === 'hi-nsw');
        const bl = ct.billing.find((b) => b.trigger === k);
        if (bl) {
          at(d, () => issueClaim(s, j5.id, bl.key, RAJ));
          at(d + 5, () => recordPayment(s, lastInvoice(s, j5).id, { ref: 'PARK ' + bl.key.toUpperCase() }, RAJ));
        }
        at(d, () => { if (revenueAvailable(s, s.jobs.find((j) => j.id === j5.id)).some((r) => r.key === k)) recogniseRevenue(s, j5.id, k, RAJ); });
      });
      at(-20, () => createDefect(s, j5.id, { title: 'Sliding door is hard to close', location: 'Living room, deck door', description: 'The deck sliding door catches about halfway when closing.' }, actorCustomer(c5)));
      at(-18, () => updateDefect(s, j5.id, s.jobs.find((j) => j.id === j5.id).defects[0].id, { status: 'scheduled', note: 'Technician booked to adjust rollers.' }, DAN));
    });

    // --- Job 6: David — new enquiry from the website.
    const j6 = J({ customerId: c6.id, productId: 'getaway', mode: 'install', options: ['deck', 'hotwater'], createdAt: dayOffset(-1),
      site: { address: '45 Thurgoona Drive', suburb: 'Thurgoona', state: 'NSW', postcode: '2640', council: 'Albury City', slope: 'Gentle (under 5°)', access: 'Good', services: 'Power, water, sewer', bushfire: 'No', ownLand: 'Buying' },
      finance: 'Not sure yet', moveIn: 'Late 2027' });
    withState(s, () => { at(-1, () => { initChecks(s, j6); logAudit(j6, actorCustomer(c6), 'Submitted new home enquiry through the portal'); notifyStaff(s, j6, 'New enquiry: ' + c6.name + ' — The Getaway'); }); });

    return s;
  }

  // Clock that seed() can back-date.
  const clock = { offset: 0 };
  const stamp = () => (clock.offset ? dayOffset(clock.offset, 10 + Math.floor(Math.random() * 6)) : now());

  // During seeding, actions are applied directly to the seed state.
  let ACTIVE = null;
  function withState(s, fn) { const prev = ACTIVE; ACTIVE = s; try { fn(); } finally { ACTIVE = prev; } }

  // ---------------------------------------------------------------------------
  // Lookups and derived values
  // ---------------------------------------------------------------------------
  const findJob = (s, id) => { const j = s.jobs.find((x) => x.id === id); if (!j) throw new Error('Job not found: ' + id); return j; };
  const product = (s, id) => s.products.find((p) => p.id === id);
  const contractType = (s, id) => s.contractTypes.find((c) => c.id === id);
  const customerOf = (s, job) => s.customers.find((c) => c.id === job.customerId);
  const labelFor = (k) => (CHECK_TEMPLATES.find((c) => c.key === k) || { label: k }).label.replace(/\s*\(.*\)/, '');
  const ndwrInvoice = (s, job) => s.invoices.find((i) => i.jobId === job.id && i.type === 'ndwr');
  const lastInvoice = (s, job) => s.invoices.filter((i) => i.jobId === job.id).slice(-1)[0];
  const signatureOf = (name) => ({ name, consent: true });
  const actorStaff = (st) => ({ type: 'staff', id: st.id, name: st.name, role: st.role });
  const actorCustomer = (c) => ({ type: 'customer', id: c.id, name: c.name, role: 'customer' });
  const SYSTEM = { type: 'system', id: 'system', name: 'System (automated rule)', role: 'system' };

  function can(actor, perm) {
    if (!actor) return false;
    if (actor.type === 'system') return true;
    const roles = PERMISSIONS[perm] || [];
    return roles.includes(actor.role);
  }
  function requirePerm(actor, perm) {
    if (!can(actor, perm)) throw new Error('Your role (' + (ROLE_LABELS[actor.role] || actor.role) + ') is not allowed to do this. Required: ' + (PERMISSIONS[perm] || []).map((r) => ROLE_LABELS[r]).join(' or ') + '.');
  }

  function defaultContractType(s, job) {
    if (job.mode === 'module') return 'mo';
    return job.site && job.site.state === 'VIC' ? 'hi-vic' : 'hi-nsw';
  }

  function acceptedEstimate(job) { return job.estimates.find((e) => e.status === 'accepted'); }
  function currentEstimate(job) { return job.estimates.slice(-1)[0]; }

  function contractPrice(job) { return job.contract ? job.contract.price : 0; }
  function approvedVariations(job) { return job.variations.filter((v) => v.status === 'approved'); }
  function contractValue(job) { return contractPrice(job) + approvedVariations(job).reduce((a, v) => a + v.amount, 0); }

  function stageDone(job, key) { const st = job.stages.find((x) => x.key === key); return !!(st && st.status === 'done'); }
  function checkDone(job, key) { const c = job.checks.find((x) => x.key === key); return !!(c && (c.status === 'done' || c.status === 'na')); }

  function phaseOf(job) {
    if (!job.ndwr || job.ndwr.status === 'draft') return 'enquiry';
    if (!job.ndwr.paidAt) return 'engage';
    if (!job.contract || job.contract.status !== 'executed') {
      return job.estimates.some((e) => e.status !== 'draft') ? 'contract' : 'approvals';
    }
    const last = job.stages.slice(-1)[0];
    if (last && last.status === 'done') return 'handover';
    if (!stageDone(job, 'factory-complete')) return 'factory';
    if (!stageDone(job, 'landed')) return 'shipping';
    if (job.mode === 'module') return 'handover';
    if (!stageDone(job, 'oc')) return 'install';
    return 'handover';
  }

  function progressPct(s, job) {
    if (!job.contract || job.contract.status !== 'executed') return 0;
    const total = job.stages.length || 1;
    return Math.round((job.stages.filter((x) => x.status === 'done').length / total) * 100);
  }

  // Pre-contract checks that block the contract (or the deposit / footings).
  function blockingChecks(job, before) {
    return job.checks.filter((c) => c.before === before && !(c.status === 'done' || c.status === 'na'));
  }

  // Billing lines: payment schedule + approved variations, each with its gate.
  function billingLines(s, job) {
    if (!job.contract) return [];
    const ct = contractType(s, job.contract.contractTypeId);
    const lines = [];
    const executed = job.contract.status === 'executed';
    (job.contract.billing || ct.billing).forEach((b) => {
      const amount = round2(job.contract.price * b.pct / 100);
      const inv = s.invoices.find((i) => i.jobId === job.id && i.lineKey === b.key && i.status !== 'void');
      let ready = false; let reason = '';
      if (!executed) reason = 'Contract not yet signed by both parties';
      else if (b.trigger === 'contract') {
        if (ct.insurance && !checkDone(job, 'insurance')) reason = 'Blocked: ' + ct.insurance.split(' —')[0] + ' not yet uploaded. No money can be taken before insurance is in place.';
        else ready = true;
      } else if (!stageDone(job, b.trigger)) {
        const st = ct.stages.find((x) => x.key === b.trigger);
        reason = 'Waits for stage: ' + (st ? st.label : b.trigger);
      } else ready = true;
      lines.push({ key: b.key, label: b.label, desc: b.desc, pct: b.pct, amount, trigger: b.trigger, invoice: inv || null, status: inv ? (inv.status === 'paid' ? 'paid' : 'claimed') : (ready ? 'ready' : 'locked'), reason });
    });
    approvedVariations(job).forEach((v) => {
      const key = 'var-' + v.id;
      const inv = s.invoices.find((i) => i.jobId === job.id && i.lineKey === key && i.status !== 'void');
      const ready = stageDone(job, v.stage);
      const st = ct.stages.find((x) => x.key === v.stage);
      lines.push({ key, label: 'Variation ' + v.id + ': ' + v.title, desc: 'Billed with stage: ' + (st ? st.label : v.stage), pct: null, amount: v.amount, trigger: v.stage, variation: v.id, invoice: inv || null, status: inv ? (inv.status === 'paid' ? 'paid' : 'claimed') : (ready ? 'ready' : 'locked'), reason: ready ? '' : 'Waits for stage: ' + (st ? st.label : v.stage) });
    });
    return lines;
  }

  // Revenue items that may be recognised now but have not been yet.
  function revenueItems(s, job) {
    const items = [];
    // Engagement (NDWR) — a separate pre-contract service. Proposed trigger:
    // drawings delivered and planning application lodged/decided.
    if (job.ndwr && job.ndwr.paidAt) {
      const trigger = job.mode === 'module' ? checkDone(job, 'site-plan') : (checkDone(job, 'site-plan') && job.checks.some((c) => c.key === 'planning' && (c.status === 'in-progress' || c.status === 'done' || c.status === 'na')));
      items.push({ key: 'ndwr', stream: 'ndwr', label: 'Engagement (NDWR) — drawings and planning lodged', amount: exGst(job.ndwr.amount), available: trigger, reason: trigger ? '' : 'Waits for drawings and planning lodgement' });
    }
    if (job.contract && job.contract.status === 'executed') {
      const ct = contractType(s, job.contract.contractTypeId);
      const base = exGst(job.contract.price);
      const W = job.contract.weights || {};
      ct.stages.forEach((st0) => {
        const st = Object.assign({}, st0, { weight: W[st0.key] != null ? W[st0.key] : st0.weight });
        if (!st.weight) return;
        items.push({ key: st.key, stream: 'build', label: st.label + ' (' + st.weight + '% of contract)', amount: round2(base * st.weight / 100), available: stageDone(job, st.key), reason: stageDone(job, st.key) ? '' : 'Waits for stage: ' + st.label });
      });
      approvedVariations(job).forEach((v) => {
        const stageKey = (job.contract.revenue || ct.revenue).method === 'point-in-time' ? ct.stages.slice(-1)[0].key : v.stage;
        const st = ct.stages.find((x) => x.key === stageKey);
        items.push({ key: 'var-' + v.id, stream: 'build', label: 'Variation ' + v.id + ' — ' + v.title, amount: exGst(v.amount), available: stageDone(job, stageKey), reason: stageDone(job, stageKey) ? '' : 'Waits for stage: ' + (st ? st.label : stageKey) });
      });
    }
    return items.map((it) => Object.assign(it, { recognised: s.revenue.find((r) => r.jobId === job.id && r.key === it.key) || null }));
  }
  function revenueAvailable(s, job) { return revenueItems(s, job).filter((i) => i.available && !i.recognised); }

  function jobFinance(s, job) {
    const invs = s.invoices.filter((i) => i.jobId === job.id && i.status !== 'void');
    const sum = (arr, f) => round2(arr.reduce((a, x) => a + f(x), 0));
    const billedBuild = sum(invs.filter((i) => i.stream === 'build'), (i) => exGst(i.total));
    const billedNdwr = sum(invs.filter((i) => i.stream === 'ndwr'), (i) => exGst(i.total));
    const revs = s.revenue.filter((r) => r.jobId === job.id);
    const recBuild = sum(revs.filter((r) => r.stream === 'build'), (r) => r.amount);
    const recNdwr = sum(revs.filter((r) => r.stream === 'ndwr'), (r) => r.amount);
    const billedIncl = sum(invs, (i) => i.total);
    const received = sum(invs.filter((i) => i.status === 'paid'), (i) => i.total);
    const overdue = invs.filter((i) => i.status === 'issued' && new Date(i.dueAt) < new Date());
    const balance = round2((recBuild + recNdwr) - (billedBuild + billedNdwr));
    return {
      contractValue: contractValue(job), contractValueEx: exGst(contractValue(job)),
      billedIncl, received, outstanding: round2(billedIncl - received), overdue,
      billedBuild, billedNdwr, recBuild, recNdwr, recognised: round2(recBuild + recNdwr),
      contractAsset: balance > 0 ? balance : 0, contractLiability: balance < 0 ? -balance : 0,
      pctRecognised: job.contract ? Math.round((recBuild / (exGst(contractValue(job)) || 1)) * 100) : 0
    };
  }

  // ---------------------------------------------------------------------------
  // Audit, notifications, ledger
  // ---------------------------------------------------------------------------
  function logAudit(job, actor, action, detail) {
    job.audit.push({ at: stamp(), who: actor.name, role: actor.role, action, detail: detail || '' });
  }
  function notifyCustomer(s, job, subject) {
    const c = customerOf(s, job);
    // Notifications never carry links, amounts or bank details (anti-phishing).
    s.outbox.push({ at: stamp(), to: c.email, channel: 'email', subject: 'ECH Modular Homes: ' + subject, body: 'Hi ' + c.name.split(' ')[0] + ', there is an update on your home. Open your ECH portal from our website to view it. We will never ask you to pay or change bank details by email.' });
    if (c.phone) s.outbox.push({ at: stamp(), to: c.phone, channel: 'sms', subject, body: 'ECH: ' + subject + '. Open your portal from echmodularhomes.com.au to view.' });
  }
  function notifyStaff(s, job, subject) {
    s.outbox.push({ at: stamp(), to: 'team inbox', channel: 'internal', subject, body: job.id + ': ' + subject });
  }
  function addMessage(s, job, actor, text) {
    job.messages.push({ id: uid('m'), at: stamp(), from: actor.name, role: actor.role, type: actor.type, text });
  }

  const ACCT = { AR: 'Accounts receivable', BANK: 'Bank', GST: 'GST payable', CB: 'Contract balance (asset / liability)', REV_BUILD: 'Revenue — modular homes', REV_NDWR: 'Revenue — engagement & design', DISB: 'Recoverable site costs (disbursements)' };
  function post(s, job, ref, memo, lines) {
    s.ledger.push({ id: 'JN-' + (s.seq.jn++), at: stamp(), jobId: job.id, ref, memo, lines });
  }

  // ---------------------------------------------------------------------------
  // Actions (each validates, mutates, audits and notifies)
  // ---------------------------------------------------------------------------
  function initChecks(s, job) {
    job.checks = CHECK_TEMPLATES.filter((t) => t.mode === 'all' || t.mode === job.mode).map((t) => ({ key: t.key, label: t.label, owner: t.owner, before: t.before, status: 'pending', cost: t.cost || 0, doc: null, note: '', by: null, at: null, billed: false }));
  }

  function issueNdwr(s, jobId, actor) {
    requirePerm(actor, 'ndwr.issue');
    const job = findJob(s, jobId);
    if (job.ndwr && job.ndwr.status !== 'draft') throw new Error('Engagement already issued.');
    job.ndwr = { status: 'issued', amount: 10000, issuedAt: stamp(), issuedBy: actor.name, includes: ['An allowance of $2,500 towards planning costs', 'Preparation of a site plan', 'Standard modular home drawings', 'Project management administration, including sourcing the additional reports required for your home'] };
    logAudit(job, actor, 'Issued Non-Domestic Works Request (engagement) for signing');
    notifyCustomer(s, job, 'Your engagement agreement is ready to sign');
  }

  function signNdwr(s, jobId, actor, sig) {
    const job = findJob(s, jobId);
    if (actor.type !== 'customer' || actor.id !== job.customerId) throw new Error('Only the customer can sign this.');
    if (!job.ndwr || job.ndwr.status !== 'issued') throw new Error('Nothing to sign.');
    if (!sig || !sig.consent || !sig.name) throw new Error('Signature and consent to sign electronically are required.');
    job.ndwr.status = 'signed';
    job.ndwr.signedAt = stamp();
    job.ndwr.signature = { name: sig.name, at: job.ndwr.signedAt, method: 'Typed name + email one-time code', consent: true };
    logAudit(job, actor, 'Signed Non-Domestic Works Request electronically');
    // Rule: $10,000 is payable on signing, so the invoice is raised automatically.
    raiseInvoice(s, job, { type: 'ndwr', stream: 'ndwr', lineKey: 'ndwr', label: 'Initial engagement — Non-Domestic Works Request', total: job.ndwr.amount }, SYSTEM);
    notifyStaff(s, job, 'NDWR signed by ' + actor.name);
  }

  function raiseInvoice(s, job, o, actor) {
    const total = round2(o.total);
    const inv = {
      id: 'INV-' + (s.seq.inv++), jobId: job.id, type: o.type, stream: o.stream, lineKey: o.lineKey, label: o.label,
      lines: o.lines || [{ desc: o.label, amount: total }], total, gst: gstOf(total), issuedAt: stamp(),
      dueAt: new Date(new Date(stamp()).getTime() + 7 * DAY).toISOString(), status: 'issued', issuedBy: actor.name
    };
    s.invoices.push(inv);
    const creditAcct = o.type === 'site-cost' ? ACCT.DISB : ACCT.CB;
    post(s, job, inv.id, 'Tax invoice: ' + o.label, [
      { acct: ACCT.AR, dr: total, cr: 0 },
      { acct: creditAcct, dr: 0, cr: exGst(total) },
      { acct: ACCT.GST, dr: 0, cr: gstOf(total) }
    ]);
    logAudit(job, actor, 'Issued tax invoice ' + inv.id + ' — ' + o.label, money(total));
    notifyCustomer(s, job, 'New invoice ' + inv.id + ' is in your portal');
    return inv;
  }

  function recordPayment(s, invoiceId, p, actor) {
    requirePerm(actor, 'billing.payment');
    const inv = s.invoices.find((i) => i.id === invoiceId);
    if (!inv) throw new Error('Invoice not found');
    if (inv.status === 'paid') throw new Error('Already paid');
    const job = findJob(s, inv.jobId);
    inv.status = 'paid';
    inv.paidAt = stamp();
    inv.paymentRef = (p && p.ref) || '';
    const rct = { id: 'RCT-' + (s.seq.rct++), invoiceId: inv.id, jobId: job.id, amount: inv.total, at: inv.paidAt, method: 'Bank transfer', ref: inv.paymentRef, by: actor.name };
    s.receipts.push(rct);
    inv.receiptId = rct.id;
    post(s, job, rct.id, 'Payment received for ' + inv.id, [{ acct: ACCT.BANK, dr: inv.total, cr: 0 }, { acct: ACCT.AR, dr: 0, cr: inv.total }]);
    job.paidNotices = job.paidNotices.filter((n) => n !== inv.id);
    logAudit(job, actor, 'Recorded payment and issued receipt ' + rct.id + ' for ' + inv.id, money(inv.total));
    notifyCustomer(s, job, 'Payment received — receipt ' + rct.id + ' is in your portal');
    if (inv.type === 'ndwr') {
      job.ndwr.paidAt = inv.paidAt;
      // Christmas Bonus rule (website T&Cs): NDWR signed AND $10,000 received 1–24 Dec 2026.
      const inWindow = (iso) => { const d = new Date(iso); return d >= new Date('2026-12-01T00:00:00') && d <= new Date('2026-12-24T23:59:59'); };
      const eligible = inWindow(job.ndwr.signedAt) && inWindow(inv.paidAt);
      job.bonus = { eligible, reason: eligible ? 'Signed and paid between 1 and 24 December 2026' : 'Signed or paid outside 1–24 December 2026', cap: 5000 };
      logAudit(job, SYSTEM, 'Christmas Bonus eligibility: ' + (eligible ? 'ELIGIBLE (up to $5,000 off eligible extras)' : 'not eligible'), job.bonus.reason);
    }
    return rct;
  }

  function updateCheck(s, jobId, key, o, actor) {
    const job = findJob(s, jobId);
    const c = job.checks.find((x) => x.key === key);
    if (!c) throw new Error('Unknown check');
    if (actor.type === 'customer') {
      if (actor.id !== job.customerId) throw new Error('Not your job');
      if (c.owner !== 'Customer') throw new Error('ECH completes this check.');
    } else requirePerm(actor, 'check.update');
    if (o.status) c.status = o.status;
    if (o.doc) { c.doc = o.doc; job.documents.push({ id: uid('d'), name: o.doc, kind: c.label, at: stamp(), by: actor.name, visible: true }); }
    if (o.note != null) c.note = o.note;
    c.by = actor.name; c.at = stamp();
    logAudit(job, actor, 'Check "' + c.label + '" → ' + c.status, o.doc ? 'Document: ' + o.doc : (o.note || ''));
    if (actor.type === 'customer') notifyStaff(s, job, actor.name + ' updated: ' + c.label);
    else if (c.status === 'done') notifyCustomer(s, job, c.label + ' completed');
  }

  function billSiteCost(s, jobId, key, actor) {
    requirePerm(actor, 'billing.claim');
    const job = findJob(s, jobId);
    const c = job.checks.find((x) => x.key === key);
    if (!c || !c.cost) throw new Error('No third-party cost on this check');
    if (c.status !== 'done') throw new Error('Report not yet received');
    if (c.billed) throw new Error('Already billed');
    c.billed = true;
    raiseInvoice(s, job, { type: 'site-cost', stream: 'disbursement', lineKey: 'site-' + key, label: 'Site-specific cost at cost: ' + c.label, total: round2(c.cost * 1.1) }, actor);
  }

  function estimateLines(s, job, ctId) {
    const p = product(s, job.productId);
    const ct = contractType(s, ctId);
    const qty = job.qty || 1;
    const base = ct.mode === 'module' ? p.homeOnly : p.homeInstall;
    const lines = [{ desc: (qty > 1 ? qty + ' x ' : '') + p.name + ' — ' + (ct.mode === 'module' ? 'Home Only (built, fitted out and shipped to port)' : 'Home & Install (approx. allowances included)'), amount: base * qty, kind: 'base' }];
    let eligibleTotal = 0;
    (job.options || []).forEach((oid) => {
      const o = s.options.find((x) => x.id === oid);
      if (!o) return;
      lines.push({ desc: o.name + (o.bonus ? ' ★ eligible extra' : ''), amount: o.price, kind: 'option', bonus: o.bonus });
      if (o.bonus) eligibleTotal += o.price;
    });
    if (job.bonus && job.bonus.eligible && eligibleTotal > 0) {
      lines.push({ desc: 'Christmas Bonus — discount on eligible extras (capped at $5,000)', amount: -Math.min(5000, eligibleTotal), kind: 'discount' });
    }
    return lines;
  }

  function createEstimate(s, jobId, ctId, actor, lines, note) {
    requirePerm(actor, 'estimate.edit');
    const job = findJob(s, jobId);
    if (!job.ndwr || !job.ndwr.paidAt) throw new Error('Engagement payment must be received before an estimate.');
    const v = job.estimates.length + 1;
    job.estimates.forEach((e) => { if (e.status === 'sent' || e.status === 'changes-requested' || e.status === 'draft') e.status = 'superseded'; });
    const ls = lines || estimateLines(s, job, ctId);
    const est = { v, status: 'draft', contractTypeId: ctId, lines: ls, total: round2(ls.reduce((a, l) => a + l.amount, 0)), createdAt: stamp(), by: actor.name, note: note || '', validUntil: null, comments: [] };
    job.estimates.push(est);
    logAudit(job, actor, 'Prepared project estimate v' + v, money(est.total));
    return est;
  }

  function sendEstimate(s, jobId, v, actor) {
    requirePerm(actor, 'estimate.edit');
    const job = findJob(s, jobId);
    const est = job.estimates.find((e) => e.v === v);
    est.status = 'sent';
    est.sentAt = stamp();
    est.validUntil = new Date(new Date(est.sentAt).getTime() + 30 * DAY).toISOString();
    logAudit(job, actor, 'Sent estimate v' + v + ' to customer', 'Valid 30 days');
    notifyCustomer(s, job, 'Your project estimate v' + v + ' is ready to review');
  }

  function requestEstimateChanges(s, jobId, v, comment, actor) {
    const job = findJob(s, jobId);
    if (actor.type !== 'customer') throw new Error('Customer action');
    const est = job.estimates.find((e) => e.v === v);
    if (est.status !== 'sent') throw new Error('This estimate is no longer open.');
    est.status = 'changes-requested';
    est.comments.push({ at: stamp(), from: actor.name, text: comment });
    addMessage(s, job, actor, 'Change request on estimate v' + v + ': ' + comment);
    logAudit(job, actor, 'Requested changes to estimate v' + v, comment);
    notifyStaff(s, job, actor.name + ' requested changes to estimate v' + v);
  }

  function acceptEstimate(s, jobId, v, actor) {
    const job = findJob(s, jobId);
    if (actor.type !== 'customer') throw new Error('Customer action');
    const est = job.estimates.find((e) => e.v === v);
    if (est.status !== 'sent') throw new Error('This estimate is no longer open.');
    if (est.validUntil && new Date(est.validUntil) < new Date(stamp())) throw new Error('This estimate has expired. Ask your consultant for an updated one.');
    est.status = 'accepted';
    est.acceptedAt = stamp();
    logAudit(job, actor, 'Accepted estimate v' + v, money(est.total));
    notifyStaff(s, job, actor.name + ' accepted estimate v' + v + ' — contract can be issued');
  }

  function issueContract(s, jobId, actor) {
    requirePerm(actor, 'contract.issue');
    const job = findJob(s, jobId);
    const est = acceptedEstimate(job);
    if (!est) throw new Error('The customer has not accepted an estimate yet.');
    const blockers = blockingChecks(job, 'contract');
    if (blockers.length) throw new Error('Complete these checks first: ' + blockers.map((b) => b.label).join('; '));
    const ct = contractType(s, est.contractTypeId);
    // Snapshot the schedule and revenue rules: later settings changes never alter a signed contract.
    const weights = {}; ct.stages.forEach((st) => { weights[st.key] = st.weight; });
    job.contract = { status: 'issued', contractTypeId: ct.id, price: est.total, estimateV: est.v, issuedAt: stamp(), issuedBy: actor.name, coolingOffDays: ct.mode === 'install' ? 5 : 0, billing: clone(ct.billing), weights, revenue: clone(ct.revenue) };
    logAudit(job, actor, 'Issued building contract (' + ct.name + ') for signing', money(est.total));
    notifyCustomer(s, job, 'Your contract is ready to sign');
  }

  function signContract(s, jobId, actor, sig) {
    const job = findJob(s, jobId);
    if (actor.type !== 'customer' || actor.id !== job.customerId) throw new Error('Only the customer can sign this.');
    if (!job.contract || job.contract.status !== 'issued') throw new Error('Nothing to sign.');
    if (!sig || !sig.consent) throw new Error('Consent to sign electronically is required.');
    job.contract.status = 'signed-customer';
    job.contract.customerSignature = { name: sig.name, at: stamp(), method: 'Typed name + email one-time code', consent: true };
    logAudit(job, actor, 'Signed building contract electronically');
    notifyStaff(s, job, 'Contract signed by customer — awaiting ECH countersignature');
  }

  function countersignContract(s, jobId, actor, sig) {
    requirePerm(actor, 'contract.countersign');
    const job = findJob(s, jobId);
    if (!job.contract || job.contract.status !== 'signed-customer') throw new Error('Customer must sign first.');
    const ct = contractType(s, job.contract.contractTypeId);
    job.contract.status = 'executed';
    job.contract.ecSignature = { name: sig.name, at: stamp(), method: 'Typed name + SSO session' };
    job.contract.executedAt = stamp();
    job.contract.copyDueBy = new Date(new Date(job.contract.executedAt).getTime() + 7 * DAY).toISOString();
    job.stages = ct.stages.map((st) => ({ key: st.key, label: st.label, phase: st.phase, desc: st.desc, status: 'pending', planned: null, forecast: null, completedAt: null, by: null, note: '', photos: [] }));
    // Indicative programme from execution date.
    const plan = { 'factory-start': 21, 'factory-complete': 70, shipped: 84, footings: 98, landed: 112, delivered: 120, lockup: 121, pc: 150, oc: 165 };
    if (ct.mode === 'module') Object.assign(plan, { 'factory-complete': 70, shipped: 84, landed: 112 });
    job.stages.forEach((st) => { st.planned = new Date(new Date(job.contract.executedAt).getTime() + (plan[st.key] || 30) * DAY).toISOString(); st.forecast = st.planned; });
    job.documents.push({ id: uid('d'), name: 'Signed contract — ' + ct.name + '.pdf', kind: 'Contract', at: stamp(), by: 'System', visible: true, ref: 'contract' });
    logAudit(job, actor, 'Countersigned contract — contract executed', 'Signed copy issued to customer (statutory: within 5 business days)');
    notifyCustomer(s, job, 'Your contract is fully signed. Welcome to the build!');
  }

  function completeStage(s, jobId, key, o, actor) {
    requirePerm(actor, 'stage.update');
    const job = findJob(s, jobId);
    const st = job.stages.find((x) => x.key === key);
    if (!st) throw new Error('Unknown stage');
    if (st.status === 'done') throw new Error('Stage already complete');
    if (key === 'footings' && !checkDone(job, 'permit')) throw new Error('Construction certificate / building permit must be in place before footings.');
    st.status = 'done';
    st.completedAt = stamp();
    st.by = actor.name;
    st.note = (o && o.note) || '';
    st.photos = (o && o.photos) || [];
    logAudit(job, actor, 'Marked stage complete: ' + st.label, st.note);
    notifyCustomer(s, job, 'Build update: ' + st.label + ' complete');
    const lines = billingLines(s, job).filter((l) => l.trigger === key && l.status === 'ready');
    if (lines.length) notifyStaff(s, job, 'Ready to claim: ' + lines.map((l) => l.label).join(', '));
  }

  function setForecast(s, jobId, key, iso, reason, actor) {
    requirePerm(actor, 'stage.update');
    const job = findJob(s, jobId);
    const st = job.stages.find((x) => x.key === key);
    const prev = st.forecast;
    st.forecast = iso;
    st.delayReason = reason || '';
    logAudit(job, actor, 'Changed forecast for ' + st.label, (prev ? fmtDate(prev) : '—') + ' → ' + fmtDate(iso) + (reason ? ' (' + reason + ')' : ''));
    notifyCustomer(s, job, 'Timeline update for ' + st.label);
  }

  function setForecasts(job, map) {
    Object.keys(map).forEach((k) => { const st = job.stages.find((x) => x.key === k); if (st && st.status !== 'done') st.forecast = dayOffset(map[k]); });
  }

  function issueClaim(s, jobId, lineKey, actor) {
    requirePerm(actor, 'billing.claim');
    const job = findJob(s, jobId);
    const line = billingLines(s, job).find((l) => l.key === lineKey);
    if (!line) throw new Error('Unknown billing line');
    if (line.status !== 'ready') throw new Error(line.reason || 'Not ready to claim');
    const ct = contractType(s, job.contract.contractTypeId);
    const lines = line.variation
      ? [{ desc: line.label, amount: line.amount }]
      : [{ desc: 'Progress claim — ' + line.label + ' (' + line.pct + '% of contract price ' + money(job.contract.price) + ')', amount: line.amount }];
    raiseInvoice(s, job, { type: line.variation ? 'variation' : 'progress', stream: 'build', lineKey, label: (line.variation ? '' : 'Progress claim: ') + line.label + ' — ' + ct.name, total: line.amount, lines }, actor);
  }

  function customerSaysPaid(s, invoiceId, actor) {
    const inv = s.invoices.find((i) => i.id === invoiceId);
    const job = findJob(s, inv.jobId);
    if (actor.type !== 'customer' || actor.id !== job.customerId) throw new Error('Not your invoice');
    if (!job.paidNotices.includes(invoiceId)) job.paidNotices.push(invoiceId);
    logAudit(job, actor, 'Notified ECH that ' + invoiceId + ' has been paid');
    notifyStaff(s, job, actor.name + ' says ' + invoiceId + ' is paid — please reconcile');
  }

  function recogniseRevenue(s, jobId, key, actor) {
    requirePerm(actor, 'revenue.recognise');
    const job = findJob(s, jobId);
    const it = revenueItems(s, job).find((i) => i.key === key);
    if (!it) throw new Error('Nothing to recognise for ' + key);
    if (it.recognised) throw new Error('Already recognised');
    if (!it.available) throw new Error(it.reason);
    const entry = { id: uid('rv'), jobId: job.id, key, stream: it.stream, label: it.label, amount: it.amount, at: stamp(), by: actor.name };
    s.revenue.push(entry);
    post(s, job, 'REV-' + key, 'Revenue recognised: ' + it.label, [
      { acct: ACCT.CB, dr: it.amount, cr: 0 },
      { acct: it.stream === 'ndwr' ? ACCT.REV_NDWR : ACCT.REV_BUILD, dr: 0, cr: it.amount }
    ]);
    logAudit(job, actor, 'Recognised revenue: ' + it.label, money(it.amount) + ' ex GST');
  }

  function createVariation(s, jobId, o, actor) {
    const job = findJob(s, jobId);
    if (actor.type === 'customer' && actor.id !== job.customerId) throw new Error('Not your job');
    const v = { id: 'V' + String(job.variations.length + 1).padStart(2, '0'), title: o.title, description: o.description || '', requestedBy: actor.type === 'customer' ? 'Customer' : 'ECH', status: actor.type === 'customer' ? 'requested' : 'draft', amount: 0, days: 0, stage: null, createdAt: stamp(), by: actor.name };
    job.variations.push(v);
    logAudit(job, actor, 'Variation ' + v.id + ' raised: ' + v.title);
    if (actor.type === 'customer') notifyStaff(s, job, 'Variation requested: ' + v.title);
    return v;
  }

  function priceVariation(s, jobId, vid, o, actor) {
    requirePerm(actor, 'variation.price');
    const job = findJob(s, jobId);
    const v = job.variations.find((x) => x.id === vid);
    if (!['requested', 'draft', 'priced'].includes(v.status)) throw new Error('Variation is not open for pricing');
    v.amount = round2(+o.amount);
    v.days = +o.days || 0;
    v.stage = o.stage;
    v.status = 'priced';
    v.pricedAt = stamp();
    v.pricedBy = actor.name;
    logAudit(job, actor, 'Priced variation ' + v.id, money(v.amount) + ', ' + v.days + ' day(s) time impact');
    notifyCustomer(s, job, 'Variation ' + v.id + ' needs your approval');
  }

  function decideVariation(s, jobId, vid, approve, actor, sig) {
    const job = findJob(s, jobId);
    if (actor.type !== 'customer' || actor.id !== job.customerId) throw new Error('Only the customer can approve.');
    const v = job.variations.find((x) => x.id === vid);
    if (v.status !== 'priced') throw new Error('Variation is not awaiting approval');
    if (approve) {
      if (!sig || !sig.consent) throw new Error('Signature required');
      v.status = 'approved';
      v.signature = { name: sig.name, at: stamp(), method: 'Typed name + email one-time code' };
      // Time impact moves the remaining forecast dates.
      if (v.days) job.stages.filter((st) => st.status !== 'done').forEach((st) => { st.forecast = new Date(new Date(st.forecast).getTime() + v.days * DAY).toISOString(); });
    } else v.status = 'declined';
    v.decidedAt = stamp();
    logAudit(job, actor, (approve ? 'Approved and signed' : 'Declined') + ' variation ' + v.id, money(v.amount));
    notifyStaff(s, job, 'Variation ' + v.id + ' ' + (approve ? 'approved' : 'declined') + ' by customer');
  }

  // Drafts a weekly update from structured job data. In production this is
  // where an LLM would write the summary; a human always approves it first.
  function draftUpdate(s, jobId, actor) {
    requirePerm(actor, 'update.publish');
    const job = findJob(s, jobId);
    const c = customerOf(s, job);
    const p = product(s, job.productId);
    const since = new Date(new Date(stamp()).getTime() - 7 * DAY);
    const done = job.stages.filter((st) => st.status === 'done' && new Date(st.completedAt) >= since);
    const next = job.stages.find((st) => st.status !== 'done');
    const pendingVar = job.variations.filter((v) => v.status === 'priced');
    const due = s.invoices.filter((i) => i.jobId === job.id && i.status === 'issued');
    const parts = [];
    parts.push('Hi ' + c.name.split(' ')[0] + (c.coOwner ? ' and ' + c.coOwner.split(' ')[0] : '') + ',');
    parts.push(done.length ? 'This week on your ' + p.name + ': ' + done.map((d) => d.label.toLowerCase() + (d.note ? ' (' + d.note.replace(/\.$/, '') + ')' : '')).join('; ') + '.' : 'Work on your ' + p.name + ' is progressing to plan this week.');
    if (next) parts.push('Next up: ' + next.label.toLowerCase() + ', currently forecast for ' + fmtDate(next.forecast) + '.');
    if (pendingVar.length) parts.push('Action for you: variation ' + pendingVar.map((v) => v.id + ' (' + v.title + ')').join(', ') + ' is waiting for your approval in the portal.');
    if (due.length) parts.push('You have ' + due.length + ' invoice' + (due.length > 1 ? 's' : '') + ' in your portal. Please only use the bank details shown in the portal.');
    parts.push('Any questions, reply in Messages and we will get back to you.');
    const up = { id: uid('u'), status: 'draft', text: parts.join('\n\n'), createdAt: stamp(), source: 'AI draft from job data (simulated)', by: actor.name };
    job.updates.push(up);
    logAudit(job, actor, 'Generated AI draft of weekly update (awaiting review)');
    return up;
  }

  function publishUpdate(s, jobId, uidv, text, actor) {
    requirePerm(actor, 'update.publish');
    const job = findJob(s, jobId);
    const up = job.updates.find((u) => u.id === uidv);
    up.text = text != null ? text : up.text;
    up.status = 'published';
    up.publishedAt = stamp();
    up.approvedBy = actor.name;
    logAudit(job, actor, 'Reviewed and published weekly update');
    notifyCustomer(s, job, 'Your weekly build update is here');
  }

  function createDefect(s, jobId, o, actor) {
    const job = findJob(s, jobId);
    const d = { id: 'D' + String(job.defects.length + 1).padStart(2, '0'), title: o.title, location: o.location, description: o.description, status: 'open', createdAt: stamp(), by: actor.name, history: [] };
    job.defects.push(d);
    logAudit(job, actor, 'Reported defect ' + d.id + ': ' + d.title);
    notifyStaff(s, job, 'Defect reported: ' + d.title);
  }

  function updateDefect(s, jobId, did, o, actor) {
    requirePerm(actor, 'defect.update');
    const job = findJob(s, jobId);
    const d = job.defects.find((x) => x.id === did);
    d.status = o.status;
    d.history.push({ at: stamp(), status: o.status, note: o.note || '', by: actor.name });
    logAudit(job, actor, 'Defect ' + d.id + ' → ' + o.status, o.note || '');
    notifyCustomer(s, job, 'Defect ' + d.id + ' update: ' + o.status);
  }

  function setSelection(s, jobId, key, value, actor) {
    const job = findJob(s, jobId);
    if (actor.type === 'customer' && actor.id !== job.customerId) throw new Error('Not your job');
    if (job.selectionsLockAt && new Date(job.selectionsLockAt) < new Date()) throw new Error('Selections are locked for the factory. Raise a variation to change them.');
    job.selections[key] = value;
    logAudit(job, actor, 'Selection: ' + SELECTIONS[key].label + ' = ' + value);
  }

  // Admin: edit a contract type's payment schedule and revenue weights.
  function updateContractType(s, id, o, actor) {
    requirePerm(actor, 'settings.edit');
    const ct = contractType(s, id);
    const billing = ct.billing.map((b) => Object.assign({}, b, { pct: +o.billing[b.key] }));
    const sumB = billing.reduce((a, b) => a + b.pct, 0);
    if (Math.abs(sumB - 100) > 0.001) throw new Error('Payment schedule must total 100% (currently ' + sumB + '%).');
    const dep = billing.find((b) => b.trigger === 'contract');
    if (ct.depositCap && dep && dep.pct > ct.depositCap) throw new Error('Deposit of ' + dep.pct + '% exceeds the ' + ct.state + ' statutory cap of ' + ct.depositCap + '%.');
    const stages = ct.stages.map((st) => Object.assign({}, st, { weight: +o.weights[st.key] }));
    const sumW = stages.reduce((a, st) => a + st.weight, 0);
    if (Math.abs(sumW - 100) > 0.001) throw new Error('Revenue weights must total 100% (currently ' + sumW + '%).');
    ct.billing = billing;
    ct.stages = stages;
    s.jobs.forEach((j) => { if (j.contract && j.contract.contractTypeId === id) logAudit(j, actor, 'Contract type "' + ct.name + '" settings changed — this job keeps the schedule in its signed contract'); });
  }

  function updatePrice(s, kind, id, field, value, actor) {
    requirePerm(actor, 'settings.edit');
    const list = kind === 'product' ? s.products : s.options;
    const it = list.find((x) => x.id === id);
    if (!it) throw new Error('Not found');
    const v = Math.round(+value);
    if (!(v > 0)) throw new Error('Enter a valid price');
    it[field] = v;
    if (kind === 'option') it.source = 'edited';
  }

  // New customer from the portal wizard.
  function registerCustomer(s, data) {
    const email = data.email.trim().toLowerCase();
    if (s.customers.some((c) => c.email === email)) throw new Error('An account with this email already exists. Sign in instead.');
    const c = { id: uid('cu'), name: data.name.trim(), email, phone: data.phone || '', coOwner: data.coOwner || '', createdAt: stamp(), consents: { privacy: stamp(), marketing: data.marketing ? stamp() : null } };
    s.customers.push(c);
    const job = {
      id: 'ECH-' + (s.seq.job++), customerId: c.id, productId: data.productId, mode: data.mode, qty: 1, options: data.options || [],
      site: data.site, finance: data.finance, moveIn: data.moveIn, createdAt: stamp(), selections: data.selections || {}, selectionsLockAt: null,
      checks: [], estimates: [], ndwr: null, contract: null, stages: [], variations: [], updates: [], messages: [], documents: [], defects: [], audit: [], bonus: null, paidNotices: []
    };
    s.jobs.push(job);
    initChecks(s, job);
    const actor = actorCustomer(c);
    logAudit(job, actor, 'Created account and submitted home details through the portal', 'Privacy consent recorded' + (data.marketing ? '; marketing consent recorded' : ''));
    addMessage(s, job, { name: 'ECH Modular Homes', role: 'sales', type: 'staff' }, 'Thanks ' + c.name.split(' ')[0] + '! We have your details. Your consultant will review your site and send your engagement agreement (Non-Domestic Works Request) to sign here in the portal.');
    notifyStaff(s, job, 'New enquiry: ' + c.name + ' — ' + product(s, data.productId).name);
    return { customer: c, job };
  }

  // Customer-facing "things to do".
  function customerActions(s, job) {
    const a = [];
    if (job.ndwr && job.ndwr.status === 'issued') a.push({ key: 'ndwr', text: 'Sign your engagement agreement (Non-Domestic Works Request)', route: 'agreements' });
    s.invoices.filter((i) => i.jobId === job.id && i.status === 'issued').forEach((i) => a.push({ key: 'pay-' + i.id, text: (job.paidNotices.includes(i.id) ? 'Awaiting confirmation: ' : 'Pay ') + i.id + ' — ' + money(i.total) + ' due ' + fmtDate(i.dueAt), route: 'payments', soft: job.paidNotices.includes(i.id) }));
    job.checks.filter((c) => c.owner === 'Customer' && c.status === 'pending').forEach((c) => a.push({ key: 'chk-' + c.key, text: 'Upload: ' + c.label, route: 'approvals' }));
    const est = currentEstimate(job);
    if (est && est.status === 'sent') a.push({ key: 'est', text: 'Review your project estimate v' + est.v, route: 'estimate' });
    if (job.contract && job.contract.status === 'issued') a.push({ key: 'contract', text: 'Sign your building contract', route: 'agreements' });
    job.variations.filter((v) => v.status === 'priced').forEach((v) => a.push({ key: 'var-' + v.id, text: 'Approve or decline variation ' + v.id + ': ' + v.title, route: 'changes' }));
    const missingSel = Object.keys(SELECTIONS).filter((k) => !job.selections[k]);
    if (missingSel.length && (!job.selectionsLockAt || new Date(job.selectionsLockAt) > new Date()) && job.ndwr) a.push({ key: 'sel', text: 'Choose your ' + missingSel.map((k) => SELECTIONS[k].label.toLowerCase()).join(', '), route: 'selections', soft: true });
    return a;
  }

  // Staff work queues by role.
  function staffQueues(s) {
    const q = { sales: [], pm: [], accounts: [], admin: [] };
    s.jobs.forEach((job) => {
      const c = customerOf(s, job);
      const tag = job.id + ' · ' + c.name;
      const ph = phaseOf(job);
      if (!job.ndwr) q.sales.push({ job: job.id, tab: 'overview', text: 'New enquiry — issue engagement (NDWR)', tag });
      const est = currentEstimate(job);
      if (est && est.status === 'changes-requested') q.sales.push({ job: job.id, tab: 'estimate', text: 'Customer requested changes to estimate v' + est.v, tag });
      if (ph === 'approvals' && !job.estimates.length && blockingChecks(job, 'contract').length === 0) q.sales.push({ job: job.id, tab: 'estimate', text: 'Approvals complete — prepare estimate', tag });
      if (acceptedEstimate(job) && !job.contract) q.sales.push({ job: job.id, tab: 'overview', text: 'Estimate accepted — issue contract', tag, warn: blockingChecks(job, 'contract').length ? 'Blocked by checks' : '' });
      if (job.contract && job.contract.status === 'signed-customer') q.admin.push({ job: job.id, tab: 'overview', text: 'Countersign contract', tag });
      const executed = job.contract && job.contract.status === 'executed';
      if (job.ndwr && job.ndwr.paidAt) job.checks.filter((ch) => ch.owner !== 'Customer' && (ch.status === 'pending' || ch.status === 'in-progress') && (ch.before === 'contract' || executed)).forEach((ch) => q.pm.push({ job: job.id, tab: 'approvals', text: 'Check: ' + ch.label + ' (' + ch.status + ')', tag, soft: true }));
      job.variations.filter((v) => v.status === 'requested').forEach((v) => q.pm.push({ job: job.id, tab: 'changes', text: 'Price variation ' + v.id + ': ' + v.title, tag }));
      job.updates.filter((u) => u.status === 'draft').forEach(() => q.pm.push({ job: job.id, tab: 'updates', text: 'Review AI-drafted weekly update', tag }));
      job.defects.filter((d) => d.status !== 'closed').forEach((d) => q.pm.push({ job: job.id, tab: 'defects', text: 'Defect ' + d.id + ' (' + d.status + '): ' + d.title, tag }));
      const next = job.stages.find((st) => st.status !== 'done');
      if (next && job.contract && job.contract.status === 'executed') q.pm.push({ job: job.id, tab: 'stages', text: 'Next stage: ' + next.label + ' — forecast ' + fmtDate(next.forecast), tag, soft: true });
      billingLines(s, job).filter((l) => l.status === 'ready').forEach((l) => q.accounts.push({ job: job.id, tab: 'billing', text: 'Ready to claim: ' + l.label + ' — ' + money(l.amount), tag, money: l.amount }));
      job.paidNotices.forEach((id) => q.accounts.push({ job: job.id, tab: 'billing', text: 'Customer says ' + id + ' is paid — check bank and record', tag }));
      job.checks.filter((ch) => ch.cost && ch.status === 'done' && !ch.billed).forEach((ch) => q.accounts.push({ job: job.id, tab: 'billing', text: 'Bill site cost at cost: ' + ch.label + ' — ' + money(ch.cost * 1.1), tag }));
      revenueAvailable(s, job).forEach((r) => q.accounts.push({ job: job.id, tab: 'billing', text: 'Recognise revenue: ' + r.label + ' — ' + money(r.amount) + ' ex GST', tag, soft: true }));
      s.invoices.filter((i) => i.jobId === job.id && i.status === 'issued' && new Date(i.dueAt) < new Date()).forEach((i) => q.accounts.push({ job: job.id, tab: 'billing', text: 'Overdue: ' + i.id + ' — ' + money(i.total), tag, warn: 'Overdue' }));
    });
    return q;
  }

  // ---------------------------------------------------------------------------
  // Formatting (shared with UI)
  // ---------------------------------------------------------------------------
  function money(n, dp) {
    const v = Math.round(Number(n || 0) * 100) / 100;
    return (v < 0 ? '-' : '') + '$' + Math.abs(v).toLocaleString('en-AU', { minimumFractionDigits: dp == null ? (Math.round(v) === v ? 0 : 2) : dp, maximumFractionDigits: dp == null ? 2 : dp });
  }
  function fmtDate(iso, withTime) {
    if (!iso) return '—';
    const d = new Date(iso);
    const s = d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
    return withTime ? s + ', ' + d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }) : s;
  }

  // ---------------------------------------------------------------------------
  // Persistence + change events (cross-tab sync)
  // ---------------------------------------------------------------------------
  const listeners = [];
  let state = null;
  function load() {
    try { state = JSON.parse(localStorage.getItem(KEY)); } catch (e) { state = null; }
    if (!state || state.version !== 1) { state = seed(); save(); }
    return state;
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
  function reset() { localStorage.removeItem(KEY); state = seed(); save(); listeners.forEach((f) => f()); }
  window.addEventListener('storage', (e) => { if (e.key === KEY) { load(); listeners.forEach((f) => f()); } });

  // Run an action against live state: validate → mutate → save → re-render.
  function act(fn) {
    const backup = JSON.stringify(state);
    try {
      const r = fn(state);
      save();
      listeners.forEach((f) => f());
      return r;
    } catch (e) {
      state = JSON.parse(backup);
      throw e;
    }
  }

  window.ECH = {
    KEY, GST_RATE, PHASES, SELECTIONS, CHECK_TEMPLATES, ROLE_LABELS, PERMISSIONS, BANK, ACCT,
    get state() { return state || load(); },
    load, save, reset, act, onChange: (f) => listeners.push(f),
    can, product, contractType, customerOf, phaseOf, progressPct, billingLines, revenueItems, revenueAvailable, jobFinance,
    blockingChecks, customerActions, staffQueues, acceptedEstimate, currentEstimate, contractValue, estimateLines, defaultContractType,
    actorStaff, actorCustomer, money, fmtDate, exGst, gstOf, round2,
    actions: {
      issueNdwr, signNdwr, recordPayment, updateCheck, billSiteCost, createEstimate, sendEstimate, requestEstimateChanges, acceptEstimate,
      issueContract, signContract, countersignContract, completeStage, setForecast, issueClaim, customerSaysPaid, recogniseRevenue,
      createVariation, priceVariation, decideVariation, draftUpdate, publishUpdate, createDefect, updateDefect, setSelection, registerCustomer,
      updateContractType, updatePrice,
      addMessage: (s, jobId, actor, text) => { const job = findJob(s, jobId); addMessage(s, job, actor, text); if (actor.type === 'customer') notifyStaff(s, job, 'New message from ' + actor.name); else notifyCustomer(s, job, 'New message from ECH'); }
    }
  };
  load();
})();
