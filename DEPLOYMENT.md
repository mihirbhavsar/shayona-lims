# Deployment Checklist — Vercel + Neon

Use this as a straight-through checklist. Every step here reflects an actual issue
hit during setup, not a hypothetical — if something looks over-explained, that's why.

---

## Part 1 — Database (Neon)

Your schema has grown substantially since any earlier setup (Doctor split into
title/firstName/lastName, plus dozens of new columns across ~20 master tables).
**Don't try to patch this incrementally — wipe and rebuild.** You have no real
production data yet (just test logins), so this is safe and far less error-prone
than hand-writing ALTER statements against a fast-moving schema.

- [ ] **1.1** Open **Neon's own SQL Editor** — go to [console.neon.tech](https://console.neon.tech),
      not Vercel's "Query" tool inside the Storage tab. (Vercel's Query tool only
      accepts one SQL statement per run and will error with "cannot insert multiple
      commands into a prepared statement" if you paste a multi-statement script.)

- [ ] **1.2** Confirm you're in the **correct project** — the one whose hostname
      matches what's actually in Vercel's `DATABASE_URL`. If you have more than one
      Neon project (easy to end up with, if "Create Database" was clicked more than
      once), check Vercel → Settings → Integrations → Neon → "Manage" to see which
      one is actually connected to `shayona-lims`.

- [ ] **1.3** Wipe it clean:
      ```sql
      DROP SCHEMA public CASCADE;
      CREATE SCHEMA public;
      ```

- [ ] **1.4** Open `schema-for-neon.sql` (included at the project root — auto-generated
      directly from `prisma/schema.prisma`, not hand-written), select all, copy, paste
      into Neon's SQL Editor, click Run. This creates all 49 tables **and** seeds:
      - 5 roles (System Admin, Lab Technologist, Pathologist, Front Desk, Sample Collector)
      - 1 branch ("Shayona Diagnostics — Head Office", code `HO`)
      - Admin login: username `admin`, password `admin123`
      - Default permission grid
      - Barcode config + payment modes

- [ ] **1.5** Confirm it worked — still in Neon's SQL Editor, run:
      ```sql
      SELECT username, email FROM "users";
      ```
      You should see exactly one row: `admin` / `admin@shayonalims.local`.

---

## Part 2 — Environment Variables (Vercel)

No new variables are needed beyond what's already documented in `.env.example` —
the schema growth was all database columns, not new services. Go to
**Vercel → your project → Settings → Environment Variables** and confirm each of
these exists, applied to **Production, Preview, and Development** (all three boxes):

- [ ] **2.1** `DATABASE_URL` — the **pooled** connection string (hostname contains
      `-pooler`). Get it from Neon → Connect panel.
      ⚠️ If this row shows a green Neon icon / lock icon and won't let you edit the
      value, it's managed by the Neon integration and may be silently pointed at a
      *different* database than you expect. See 2.3 below to verify.

- [ ] **2.2** `DIRECT_URL` — the **unpooled** connection string (no `-pooler` in
      hostname). This one is easy to miss since Vercel's Neon integration doesn't
      always create it automatically — add it manually if it's missing.

- [ ] **2.3** **Verify these two variables actually point at the database you just
      rebuilt in Part 1.** A diagnostic route is included at `/api/health` for
      exactly this — visit `https://<your-app>.vercel.app/api/health` after
      deploying and check `connectionTargets.DATABASE_URL.host` against the
      hostname in Neon's Connect panel. Don't assume Vercel's UI is showing
      accurate state — this exact mismatch (Vercel silently connected to a
      different, empty database) was the single biggest time-sink in getting this
      deployed the first time. (This route is meant to be temporary — delete
      `src/app/api/health/route.ts` once everything's confirmed working, since
      it doesn't belong in a GxP-adjacent app long-term.)

- [ ] **2.4** `AUTH_SECRET` — any random 32+ byte string. Generate with:
      ```
      node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
      ```

- [ ] **2.5** `NEXTAUTH_URL` — your production URL, e.g. `https://shayona-lims.vercel.app`
      (only strictly required in some NextAuth versions/configs, but cheap to set).

---

## Part 3 — Deploy

- [ ] **3.1** Go to **Deployments** tab → find the latest deployment → **`•••`** menu
      → **Redeploy**. This step gets missed constantly — editing an environment
      variable does **nothing** to an already-running deployment. Only a new
      deployment picks up new values.

- [ ] **3.2** Wait for status to go **Building → Ready**.

- [ ] **3.3** Visit `https://<your-app>.vercel.app/login` and sign in:
      - Username: `admin`
      - Password: `admin123`

- [ ] **3.4** **Change the admin password immediately** — it's a known value
      documented in a file you now have on your computer.

---

## If something still doesn't work

Don't guess from the login page's error message alone — it always shows the same
generic failure regardless of the actual cause. Instead:

1. Confirm the database has data (Part 1.5's query, re-run any time).
2. Confirm which database Vercel is actually pointed at — visit `/api/health` and
   check `connectionTargets.DATABASE_URL.host`.
3. Confirm a deployment has actually run *after* your last env var change (Part 3.1).

Those three checks, in that order, resolve the overwhelming majority of "it still
doesn't work" cases here.
