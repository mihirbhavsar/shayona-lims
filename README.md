# Shayona LIMS

A full-stack Laboratory Information Management System built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma + PostgreSQL**, and **NextAuth v5**, generated from the Shayona LIMS HTML prototype (login + dashboard + 26 master modules + 6 transactional screens).

---

## 1. What's implemented

| Area | Status |
|---|---|
| Auth (credentials + RBAC, 5 roles) | ✅ Working |
| Audit trail (GxP / 21 CFR Part 11 style) | ✅ Working |
| 26 master modules (config-driven generic CRUD engine) | ✅ Working |
| Test Master + parameter/reference-range editor | ✅ Working |
| Role & Permission grid | ✅ Working |
| User Master | ✅ Working |
| Barcode configuration | ✅ Working |
| Patient registration | ✅ Working |
| Sample registration (patient intake → test/panel selection → billing → barcode) | ✅ Working |
| Sample tracking pipeline + chain-of-custody log | ✅ Working |
| Result entry with age/gender reference ranges, panic-value flags (mandatory comment), concurrent-edit lock | ✅ Working |
| Dual-step verification (Tech entry → Pathologist sign-off) | ✅ Working |
| Order authorization (pathologist final sign-off, blocks until all results verified) | ✅ Working |
| Dynamic PDF report generation (`@react-pdf/renderer`) | ✅ Working |
| Dashboard KPIs | ✅ Working |

**Not built in this pass** (see Roadmap below): SMS/Email/WhatsApp dispatch logic (config masters exist, sending doesn't), instrument ASTM/HL7 ingestion listener (schema field `instrumentRaw` reserved for this), B2B/B2C invoicing beyond the discount field, report designer/letterhead builder UI, offline-mode safeguards for front desk.

---

## 2. Architecture

```
src/
  app/
    login/                     Public login page
    (app)/                     Authenticated shell (sidebar + topbar)
      dashboard/
      patients/
      orders/new/               Sample registration
      orders/[id]/              Order detail
      samples/                  Sample tracking pipeline
      results/[sampleId]/       Result entry + pathologist sign-off
      authorization/            Authorization queue
      masters/[slug]/           Generic master CRUD (24 of 26 modules)
      masters/tests/[testId]/parameters/   Test parameter & reference-range editor
      masters/roles/            Role permission grid
      masters/users/            User master
      masters/barcode-config/   Barcode settings
    api/                        Route handlers mirroring the pages above
  components/
    ui/                         Hand-built Tailwind primitives (no external UI kit)
    layout/                     Sidebar, topbar
    masters/                    Generic master screen + form + test parameter editor
    orders/, samples/, results/ Feature-specific client components
  lib/
    masters-config.ts           Declarative config driving the generic CRUD engine
    rbac.ts                     Permission checks
    prisma.ts                   Prisma client singleton
    utils.ts                    Formatters, code generators
  auth.ts                       NextAuth v5 config
  middleware.ts                 Route protection
prisma/
  schema.prisma                 Full data model
  seed.ts                       Demo data (roles, users, masters, test catalog)
```

### Why a config-driven master engine?

26 of the prototype's modules (Country, State, City, Doctor, Specimen, Test Group, Payment Mode, etc.) are structurally identical: a searchable list with add/edit/deactivate. Rather than hand-writing 26 nearly-identical CRUD screens, `src/lib/masters-config.ts` declares each module's fields, relations, and table columns, and one generic screen (`components/masters/master-screen.tsx`) + one generic API route (`app/api/masters/[slug]/route.ts`) drive all of them. Adding a 27th master is a ~20-line config addition, not a new page.

Three modules that don't fit this shape got dedicated screens instead: Test Master (has nested parameters + age/gender reference ranges), Role Master (permission matrix), and User Master (password hashing, role/branch assignment).

### Soft deletes

Masters are referenced widely (a Test references a Specimen; an Order references a Doctor). Deleting a row via the master UI sets `isActive: false` rather than removing it, to preserve referential integrity and historical order/report accuracy — consistent with GxP expectations that data isn't silently destroyed.

---

## 3. Local setup

```bash
npm install                 # also runs "prisma generate" via postinstall
cp .env.example .env        # fill in DATABASE_URL / DIRECT_URL / AUTH_SECRET
npm run db:push             # creates tables from schema.prisma
npm run db:seed             # roles, admin user, demo masters, demo test catalog
npm run dev
```

Open http://localhost:3000 — you'll land on `/login`.

Demo credentials (from `prisma/seed.ts`):

| Username | Password | Role |
|---|---|---|
| admin | admin123 | System Admin |
| tech1 | password123 | Lab Technologist |
| pathologist1 | password123 | Pathologist / Lab Director |
| frontdesk1 | password123 | Front Desk |
| collector1 | password123 | Sample Collector |

---

## 4. Deploying to Vercel + Neon

**A `schema-for-neon.sql` file is included at the project root.** It's auto-generated directly from `prisma/schema.prisma` (not hand-written — verified against the schema field-by-field, foreign-key-by-foreign-key, with table creation order resolved automatically), and includes seed data for the admin login. Use it if you'd rather not run Prisma CLI commands against your production database.

### Option A — SQL script (no Prisma CLI needed against production)

1. Create a Postgres database on [Neon](https://neon.tech) (directly, or via Vercel → Storage → Create Database → Postgres, which is Neon-backed).
2. Open Neon's own **SQL Editor** (not Vercel's Query tool inside Storage — that one only accepts a single statement per run) and paste the entire contents of `schema-for-neon.sql`. Run it once.
3. This creates all 49 tables and seeds the `admin` / `admin123` login.
4. In Vercel → Project Settings → Environment Variables, set:
   ```
   DATABASE_URL=<pooled connection string, from Neon's Connect panel>
   DIRECT_URL=<direct/non-pooled connection string>
   AUTH_SECRET=<generate with: openssl rand -base64 32>
   ```
   Apply to Production, Preview, and Development.
5. Deploy (or redeploy if you've already deployed once).
6. Visit `/login` and sign in with `admin` / `admin123`. **Change this password immediately** since it's a known value from this file.

### Option B — Prisma CLI (if you're comfortable with a terminal)

```bash
npx prisma migrate dev --name init   # against your Neon DATABASE_URL/DIRECT_URL
npm run db:seed
```

### Common pitfalls (learned the hard way — see if any apply to you)

- **`DATABASE_URL` shows a lock icon / green integration badge in Vercel and won't save your edits:** it's managed by Vercel's Neon integration and gets silently re-synced. Either edit it through the integration's own connection settings, or fully disconnect and reconnect the integration to force a resync, rather than editing the Environment Variables row directly.
- **Multiple Neon projects/databases exist under one Vercel account:** if you've clicked "Create Database" more than once, you may have several. Confirm which one `DATABASE_URL` actually points to (hostname, not just project name) before debugging further — a mismatch here causes exactly the "column does not exist" error even when your schema is correctly set up elsewhere.
- **Env var changes don't take effect on their own:** Vercel bakes env vars in at deploy time. After any change, trigger a new deployment (Deployments tab → latest → Redeploy) — editing the variable alone does nothing to a running deployment.
- **`prisma:error column does not exist` despite a correct-looking schema:** almost always means the *live* app is connected to a different database than the one you just modified. Add a temporary `/api/health` route (see git history / ask for one) that reports the connection's hostname to confirm definitively, rather than guessing from error messages alone.

---

## 5. Demo walkthrough

1. Log in as `admin`.
2. Masters → Test Master → open Complete Blood Count → Parameters icon → note the seeded Hemoglobin/WBC reference ranges (male/female, with panic thresholds).
3. Sample Registration → register a new patient, select the Full Body Checkup panel (or CBC individually), take payment, submit → note the generated barcode.
4. Sample Tracking → walk the sample through Mark Collected → Accession → Start Processing.
5. Results (from the sample row) → enter a Hemoglobin value below 6 (male) to see the mandatory panic-comment prompt appear → save → note the result locks to "Pending Sign-off".
6. Log out, log in as `pathologist1` → Results → Pathologist Sign-off.
7. Authorization → once every result on the order is verified, Authorize & Sign Off unlocks → Download Report streams a generated PDF with the panic value highlighted in red.

---

## 6. Roadmap

Natural next phases, in priority order:

1. Instrument interfacing — an ASTM/HL7 listener that writes into `ResultValue.instrumentRaw` and auto-fills `numericValue`, so the Lab Technologist role becomes review-only for automated analyzers.
2. Notification dispatch — wire `SmsConfig`/`EmailConfig`/`WhatsAppConfig` + `MessageTemplate` to an actual provider (Twilio, MSG91, etc.) triggered on `REPORT_DISPATCHED`.
3. Report Designer — a drag-and-drop letterhead/branding editor writing into `ReportTemplate.headerHtml/footerHtml`, consumed by the PDF generator instead of the current hardcoded layout.
4. B2B invoicing — periodic statement generation per `B2BClient`, applying `B2BClassification.discountPct` automatically at registration.
5. Offline-safe front desk — local-first queueing (e.g. IndexedDB) for patient registration during connectivity drops, syncing on reconnect.
6. Trend charts — patient order-history graphs on the Patient detail page using historical `ResultValue` rows (schema already supports this via Patient → Order → Sample → TestResult → ResultValue).

---

## 7. Tech stack reference

- Next.js 15, App Router, React 19, TypeScript
- Tailwind CSS v4 (hand-built UI primitives — no external component library, so there's nothing to eject later)
- Prisma 6 + PostgreSQL
- NextAuth v5 (credentials provider, JWT sessions)
- @react-pdf/renderer for report PDFs
- bcryptjs for password hashing
