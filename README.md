# ECH Modular Homes: client portal prototype (interview demo)

A working prototype of an end-to-end customer portal and staff back office for a
modular home builder, built on a static copy of the echmodularhomes.com.au homepage.

**Not affiliated with or published by ECH Modular Homes. Interview prototype only.**
All customer and staff names, emails, bank details and codes are fictional. Product
names and prices come from ECH's public Product & Price Guide (Nov 2026).

## What's here

| Path | What it is |
|---|---|
| `index.html`, `assets/` | The cloned homepage. The account icon (top right) opens the client portal instead of Shopify's login. |
| `portal/` | **Customer portal**: "Start your home" form, journey tracker, approvals, estimates, e-signing, payments, variations, selections, documents, messages, aftercare. |
| `staff/` | **Staff portal** (not linked from the public site): CRM and pipeline, build tracking, approvals checklist, estimates, contracts, progress claims, receipts, AASB 15 revenue recognition, journals, settings. Role-based: Sales, Project Manager, Accounts, Admin. |
| `common/` | Shared data model and business rules (`store.js`), UI helpers (`ui.js`), styles, fonts and images. |
| `docs/client-portal-plan.md` | The plan: why Shopify, the customer journey, enterprise standards, build vs buy, AI, roadmap, ECH's 8-step process, contract types and revenue, the staff portal, and questions for ECH. |
| `tools/build_clone.py` | Regenerates the homepage clone from a saved copy of the live page. |

## How the demo works

- **No backend.** Everything runs in the browser. The "database" is the browser's
  localStorage (`ech-portal-demo-v1`), shared by both portals and synced across tabs.
  A change made in the staff portal shows up in an open customer tab straight away.
- **No real sign-in.** One-time codes are shown on screen. Uploads store only the file name.
  Nothing is sent anywhere.
- **Reset** with "Reset demo data" on the customer sign-in page or under Staff → Settings.

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/, http://localhost:8000/portal/ and http://localhost:8000/staff/.

## GitHub Pages

The site is served as-is from the repository root (`.nojekyll` turns off Jekyll). All paths are relative:

- https://iamarasinghe96.github.io/emh/: homepage clone
- https://iamarasinghe96.github.io/emh/portal/: customer portal
- https://iamarasinghe96.github.io/emh/staff/: staff portal

Every page carries a `noindex` tag and a visible "prototype" notice, so it isn't
mistaken for, or indexed alongside, the official site.
