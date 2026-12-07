# ECH Modular Homes: plan for an end-to-end client portal

*Interview prototype proposal, December 2026. I've noted where legal and regulatory points still need to be confirmed with ECH's lawyers and the regulators.*

---

## 1. Why does "Sign in" go to Shopify?

The website is a **Shopify store**. Its theme is Shopify's "Motion" theme, customised by an agency. The person icon in the header is Shopify's built-in **customer accounts** feature. Customers type their email, get a 6-digit code, and sign in on a page Shopify hosts (`shopify.com/authentication/...`), not on ECH's own domain. Shopify then creates a "customer" record the way a retailer would.

That works well for selling dresses. It doesn't work for selling a home:

| What Shopify accounts are built for | What an ECH customer actually needs |
|---|---|
| Orders of products in a cart | A contract worth hundreds of thousands of dollars, with variations |
| Card checkout and Shop Pay | Staged payments by bank transfer, tied to build milestones and regulated by law |
| "Order shipped" status | Around 15 build stages over several months, in the factory and on site, with photos |
| Order history | Contracts, plans, approvals, certificates, warranties, defect claims |
| One buyer | Couples, co-owners, a broker or lender, a solicitor, sometimes a certifier |

**The login method itself is fine.** Emailing a one-time code instead of using a password is a modern pattern. The problem is what sits behind the login: there's nothing there for a home build.

**How larger companies handle this:** the marketing website and the customer platform are separate systems. Shopify, WordPress or similar keeps doing the marketing site. The customer portal is its own application on the company's own domain (e.g. `my.echmodularhomes.com.au`). It is linked to the CRM, the construction-management software and the accounting system. The person icon on the website just takes people there.

---

## 2. Who uses the portal

| Who | What they do |
|---|---|
| **Prospective customer** | Browses designs, configures a home, books a site assessment, receives and negotiates quotes |
| **Contracted customer** (plus invited co-owners) | Signs the contract, makes selections, approves variations, pays stage claims, tracks the build, reports defects |
| **Invited third parties** (broker, lender, solicitor) | Read-only access to specific documents, e.g. the contract and payment schedule for a construction loan |
| **ECH staff** (sales, estimating, project management, accounts) | Run each job and publish updates to the customer. They use a staff console, not the customer portal |

---

## 3. The customer journey, end to end

### Stage A: Sign up and sign in
- **Ways to sign in:** "Continue with Google" or "Continue with Apple", an emailed one-time code, and **passkeys** (Face ID or a fingerprint) as an option. Phone numbers are used for notifications, and **SMS codes only as a fallback**. NIST's digital identity guidelines (SP 800-63B-4, 2025) now classify SMS codes as a *restricted* method because of SIM-swap attacks.
- **Extra check for sensitive actions:** customers re-confirm their identity before signing a contract, approving a variation, or viewing bank details. This is called step-up authentication.
- **Shared access:** the main customer can invite a partner or co-owner. Each person gets their own login, rather than everyone sharing one account.
- **Consent:** record privacy consent and marketing consent separately, as the Spam Act requires.

### Stage B: Explore and configure (new customers)
- Choose a design (The Weston, The Hurley, The Daly, and so on), a floor plan, a façade, and options such as decking, verandah, extra air conditioning or a hot water upgrade.
- **Questions specific to modular homes:** site address, slope, how trucks and cranes can get in, power and water connection, and the council area. These drive transport, crane and site-works costs, which are often the biggest unknown in a modular quote.
- Show a **live indicative price**, clearly labelled "estimate, subject to site assessment".
- Save and share configurations, so a couple can compare options.

### Stage C: Site assessment, quote and negotiation
- Customers book the site assessment from the portal. The assessor's notes and photos are attached to the job.
- **Quotes are versioned:** v1, v2, v3. Each has line items, inclusions and exclusions, an expiry date, and its own PDF.
- **Negotiation happens in the portal, not over email.** The customer comments on a quote or requests a change. Sales replies with a new version. Every offer and counter-offer is time-stamped. This protects both sides if there's a dispute later.
- Accepting a quote creates a contract draft automatically. Nobody re-keys it.

### Stage D: Contract and e-signature (regulated step)
The portal must enforce the rules automatically. Two that apply in NSW, where ECH is based in Albury:

- **NSW rules:** for residential work over $20,000:
  - The contract must be in writing, with a progress-payment schedule, and signed and dated by both parties.
  - The deposit is capped at **10%**.
  - **No money can be taken until the home building compensation (HBCF) insurance certificate has been issued.**
  - The owner gets a copy of the signed contract within 5 business days.
  - The portal should block the deposit invoice until the insurance certificate has been uploaded.
- **Victorian rules:** Albury–Wodonga is a cross-border market, so Victorian customers need their own contract templates and rules. The current deposit cap is **5%** for contracts of $20,000 or more. Victoria's *Domestic Building Contracts Amendment Act 2025* lets regulations set deposits and stage limits from around **1 December 2026**, so the current figures need checking.
- **E-signatures:** these are valid in NSW under the *Electronic Transactions Act 2000*, provided the signing method reliably identifies the person and they have agreed to sign electronically. Use a recognised e-signature provider (DocuSign, Adobe Acrobat Sign, or similar). That provider supplies the audit certificate and a tamper-proof PDF.
- **Mandatory documents:** the Consumer Building Guide is attached automatically, the start of the cooling-off period is shown, and the insurance certificate is stored on the job.

### Stage E: Pre-start and selections
- Colours, fixtures and finishes are chosen from a catalogue with prices.
- Each category has a **lock date**, e.g. "Kitchen selections lock 14 Feb", so the factory schedule isn't held up.
- Any upgrade chosen here creates a variation automatically (see Stage G).

### Stage F: Approvals and build tracking (what existing customers see)
The timeline should reflect how a modular home is actually built, not the generic "slab, frame, lock-up" stages:

1. Contract signed and deposit paid
2. Approvals: DA or CDC, engineering, council conditions
3. **Factory:** steel frame, then wall linings, roof and services, then fit-out, then quality check and pre-delivery inspection
4. **Site:** site preparation, footings or piers, services trenching
5. **Transport and crane day:** shows the scheduled date, with weather and traffic notices
6. Installation, joining modules, decks and verandahs
7. Connections and final inspections, then occupation certificate
8. Handover

**Each stage shows:**
- Its status: not started, in progress, or complete
- The planned date against the forecast date
- Photos and short videos
- Who signed it off
- Any delay, with a plain-English reason

**The customer's home screen shows:**
- Current stage and percentage complete
- Next milestone
- Next payment due
- Things that need their attention (e.g. "2 selections due Friday")
- Latest photos
- Unread messages

### Stage G: Variations (changes)
The customer or ECH raises a change. ECH prices it and shows the time impact. The customer approves it in the portal with a signature. The contract total and timeline update automatically, and everyone sees a complete variations log. Variations need to be **in writing and signed** to protect both parties, so the portal has no "approve by email" shortcut.

### Stage H: Payments (high-value, high-fraud-risk)
- **Every stage claim is an invoice tied to a completed milestone,** with evidence attached: photos and certificates. No early or extra payments: in NSW, payments outside the contract schedule may not be covered by HBCF insurance.
- **Customers pay by bank transfer or PayTo, not by card.** Card fees on a six-figure home are significant, and cards aren't how anyone pays for a build. Payments reconcile automatically into Xero or MYOB.
- **Anti-fraud controls (most important).** Payment-redirection scams, where criminals send fake "updated bank details" emails, cost Australians about **$152 million** a year (figure cited when Confirmation of Payee launched in 2025). Controls:
  - ECH's bank details appear **only inside the portal**, behind step-up authentication. They're never in an email.
  - The portal states clearly: "We will never change our bank details by email."
  - Every invoice carries the **Confirmation of Payee** account name, which Australian banks have checked when paying a new account since July 2025.
  - Notification emails never contain links or bank details. They say "You have a new invoice. Log in to view it."
- Receipts and a running statement are always available. Lenders invited to the job can see the payment schedule.

### Stage I: Handover and aftercare
- The handover pack lives in the portal: occupation certificate, compliance certificates, warranties, appliance manuals, the as-built plan, and maintenance instructions.
- **Defects and warranty claims** are submitted through the portal, with photos and a location on the floor plan. The customer can track status until each one is fixed.
- Afterwards: maintenance reminders, requests for reviews and referrals, and the option to order extra modules or decks later.

---

## 4. Enterprise standards checklist

| Area | Standard / best practice |
|---|---|
| **Identity** | Use OpenID Connect (OIDC) via a dedicated identity provider such as Auth0/Okta, Microsoft Entra External ID, or AWS Cognito. Passwordless sign-in plus passkeys, SMS only as a fallback (NIST SP 800-63B-4). Extra identity check before signing or paying. |
| **Staff access** | Single sign-on through ECH's Microsoft 365 or Google Workspace, with multi-factor authentication required. Staff see only what their role needs. |
| **Audit trail** | Record every view, change, approval and signature: who did it, when, and from what device. Records can't be edited. |
| **Data** | Hosted in Australia. Encrypted in transit and at rest. Daily backups with a tested restore. One source of truth per record, so the CRM, build system and accounts don't disagree. |
| **Documents** | Version control. Signed PDFs can't be altered and come with the e-signature audit certificate. Records retained for at least the statutory warranty periods (up to 6 years for major defects in NSW). |
| **Privacy** | Privacy Act 1988 and the Australian Privacy Principles. Notifiable Data Breaches scheme. **From about 10 December 2026, if a computer program makes or substantially informs decisions that significantly affect individuals, the privacy policy must disclose it** (Privacy Act amendments, 2024). That applies directly if ECH uses AI. |
| **Building law** | NSW Home Building Act: written contract, deposit cap, insurance before any money, progress-payment schedule. Victorian Domestic Building Contracts Act for Victorian jobs. Track the NSW *Building (Approvals and Practitioners) Act 2026*: it brings prefabricated buildings into the regime, and regulations are still being written. |
| **E-signing** | Electronic Transactions Act 2000 (NSW), using a recognised e-signature provider. The customer's consent to sign electronically is recorded. |
| **Security** | Tested against the OWASP Application Security Verification Standard (ASVS) level 2. Independent penetration test before launch. ACSC Essential Eight controls on staff devices. Vendors certified to SOC 2 or ISO 27001. |
| **Accessibility** | WCAG 2.2 AA, designed for phones first. Most customers will check progress on their phone. |
| **Notifications** | Email, SMS and push messages carry no sensitive content. They tell people to log in to see what's new. Customers choose which notifications they get. |
| **Reliability** | 99.9% uptime target, monitoring and alerting, and a published support contact and response times. |

---

## 5. Build or buy?

| Option | Examples | Pros | Cons |
|---|---|---|---|
| **Buy a builder platform** | **ClickHome** (an Australian product for volume builders; its "MyHome" customer portal covers selections, timelines, documents and warranty requests), **Buildxact** (Australian; client portal for quotes, approvals, variations and progress photos), Buildertrend, Procore | Fastest to launch, and it's proven | Generic stages that don't model factory and transport steps, limited branding, cost per user |
| **Hybrid (recommended)** | Keep Shopify as the marketing site. Use a CRM (e.g. HubSpot) for leads and quotes and a build platform for each job. Put a **thin, ECH-branded portal** on top that uses them via their APIs. | Fits modular workflows, keeps the brand and one login, and the data stays in systems the team already uses | Integrations take work, so it needs an owner |
| **Build fully custom** | Bespoke web app | Full control | Highest cost and risk, and ECH carries the long-term maintenance |

**Recommendation:** go hybrid, in phases. Start with the part that removes the most pain, which is existing customers asking "where's my home at?"

---

## 6. Where AI improves the process (the interview angle)

| Use | What it does | Guardrail |
|---|---|---|
| **Weekly progress summaries** | Turns the site diary, factory updates and photos into a plain-English update for each customer | A project manager approves it before it's sent |
| **Photo sorting** | Tags uploaded photos by stage and room automatically | Staff can correct the tags |
| **"Where's my home at?" assistant** | Answers questions using the customer's own job data (stage, dates, documents). Builds on ECH's existing "AI Jessica" chat. | Answers come only from that customer's own job data. Contractual or money questions go to a human. |
| **Draft variation pricing** | Builds a first-pass variation price from the price book | Must be approved by the estimator |
| **Document intake** | Pulls conditions out of council approvals and engineering certificates and turns them into tasks | Staff check the results |
| **Delay prediction** | Flags jobs likely to slip (weather, factory capacity, approvals) so customers are told early | Advice to staff only, never sent automatically |
| **Lead qualification** | Summarises enquiries and configurations for the sales team | Discloses that AI is used, per the 2026 privacy changes |

**Principle:** AI drafts and humans decide anything contractual or financial. That keeps ECH compliant with the automated decision-making disclosure rules, and it builds trust.

---

## 7. Phased roadmap

| Phase | Scope | Why this order |
|---|---|---|
| **1. Build tracker for existing customers** | Sign in (one-time code, Google or Apple), job home screen, stage timeline with photos, documents, payment schedule (view only), messages | Removes "where are we at?" calls and emails straight away. Low risk: no money or signing involved. |
| **2. Variations, e-signing and invoices** | Variation approvals with signature, stage invoices with anti-fraud controls, Xero sync, invite co-owners and lenders | Takes regulated steps out of email |
| **3. New-customer journey** | Configurator, site-assessment booking, versioned quotes and negotiation, contract generation with insurance gate, e-sign | Turns the website's leads into a structured sales pipeline |
| **4. Aftercare and AI** | Defects and warranty, handover pack, AI summaries, assistant and delay prediction | Adds AI once there's clean, structured data to work from |

### How success is measured

| Measure | Target |
|---|---|
| "Status update" calls and emails per job | Down 50% or more |
| Time from quote accepted to contract signed | |
| Variation turnaround (raised to approved) | |
| Days to payment after a stage claim | |
| Customer satisfaction / reviews at handover | |
| Payment-fraud incidents | Zero |

---

## 8. What I'll demo

The cloned homepage at `https://iamarasinghe96.github.io/emh/`. The account icon will open a **prototype** portal:
- A sign-in screen: a demo only, with no real accounts and no data collected
- A sample job, "The Weston, Lavington NSW":
  - Modular stage timeline with photos
  - Next payment, shown with the anti-fraud bank-details notice
  - A variation waiting for approval
  - Documents
  - An AI-drafted weekly update

---

### Sources
- NSW Government – [Contracts for residential building work](https://www.nsw.gov.au/housing-and-construction/building-or-renovating-a-home/preparing/contracts); [Protecting yourself in case of builder insolvency](https://www.nsw.gov.au/housing-and-construction/building-or-renovating-a-home/protecting-yourself-case-of-builder-insolvency); [Guide to providing home building contracts](https://www.nsw.gov.au/housing-and-construction/compliance-and-regulation/your-obligations-to-your-customers/guide-to-providing-home-building-contracts)
- SIRA – [Home building compensation for homeowners](https://www.sira.nsw.gov.au/home-building-compensation/home-building-compensation-for-homeowners)
- Consumer Affairs Victoria – [Deposits and payments for building work](https://consumer.vic.gov.au/housing/building-and-renovating/plan-and-manage-your-building-project/deposits-and-payments); [New domestic building contract laws passed](https://www.consumer.vic.gov.au/latest-news/new-domestic-building-contract-laws-passed-in-victoria)
- QBCC – [Making sense of modular home deposits and payment schedules](https://qbcc.qld.gov.au/news/making-sense-modular-home-deposits-payment-schedules); WA Government – [Modular building: buy with confidence](https://www.wa.gov.au/organisation/department-of-local-government-industry-regulation-and-safety/modular-building-buy-confidence)
- Mondaq – [NSW Building (Approvals and Practitioners) Bill 2026 passes Parliament](https://www.mondaq.com/australia/construction-planning/1828566/nsw-build%C2%ADing-approvals-and-prac%C2%ADti%C2%ADtion%C2%ADers-bill-2026-pass%C2%ADes-parliament)
- HIA – [Residential building contracts: electronic signatures](https://hia.com.au/resources-and-advice/managing-your-business/dealing-with-contracts/articles/residential-building-contracts-electronic-signatures-witnesses-and-photocopying); NSW legislation – [Electronic Transactions Act 2000](https://legislation.nsw.gov.au/view/whole/html/inforce/current/act-2000-008)
- Australian Banking Association – [Confirmation of Payee](https://www.ausbanking.org.au/scam-safe-accord/confirmation-of-payee/); ABC – [Banks to roll out Confirmation of Payee](https://www.abc.net.au/news/2025-07-03/banks-to-roll-out-confirmation-of-payee-system-to-combat-scams/105485526)
- NIST – [SP 800-63B-4 (final)](https://csrc.nist.gov/pubs/sp/800/63/b/4/final)
- Norton Rose Fulbright – [Parliament passes major privacy law reform](https://www.nortonrosefulbright.com/en-au/knowledge/publications/be98b0ff/australian-privacy-alert-parliament-passes-major-and-meaningful-privacy-law-reform); Ashurst – [First tranche of privacy reforms](https://ashurst.com/en/insights/australias-first-tranche-of-privacy-reforms-a-deep-dive-and-why-they-matter)
- Shopify Help – [New customer accounts](https://help.shopify.com/en/manual/customers/customer-accounts/customer-login)
- ClickHome – [MyHome customer portal](https://www.clickhome.com.au/modules/my-home); Buildxact – [Client portal](https://www.buildxact.com/au/?p=8464)
