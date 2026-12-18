# MOTTADAMS LOCK
**Your Documents. Your Security. Your Control.**

A full-stack, installable (PWA) personal and family document locker.
React + Vite + Tailwind · Node/Express API · Supabase (PostgreSQL, Auth, private Storage).

> Independent document-storage platform. Not affiliated with DigiLocker or any government system; it does not verify documents.

```
mottadams-lock/
  frontend/   React app + PWA (vite-plugin-pwa / Workbox)
  backend/    Express REST API (service-role access, validation, audit, rate limits)
  supabase/   migrations (schema, categories, RLS + buckets, functions), seed.sql, tests/
  render.yaml Render blueprint (API + static web)
```

## 1. What you need
Node.js 18+ (tested on 22), a free Supabase project, (optional) Render + Vercel accounts.

## 2. Supabase setup (about 5 minutes)
1. Create a project at https://supabase.com.
2. **SQL Editor** → run these files in order (paste each and Run):
   `supabase/migrations/001_schema.sql` → `002_categories.sql` → `003_rls_storage.sql` → `004_functions.sql`
3. **Authentication → Providers → Email**: keep *Confirm email* ON (email verification). Under **URL Configuration** set *Site URL* to your frontend URL (`http://localhost:5173` for local) and add `http://localhost:5173/**` and your production URL to *Redirect URLs* (needed for the verification and password-reset links).
4. **Settings → API**: copy the *Project URL*, the *anon* key and the *service_role* key.
5. Register your own account in the app, then make yourself the first administrator by running `supabase/seed.sql` after replacing the e-mail. (There is intentionally **no** public admin registration.)
6. Optional check: `supabase/tests/rls_test.sql` (SQL editor, replace the two UUIDs).

Buckets `documents` (25 MB limit) and `avatars` (2 MB) are created **private** by migration 003. Do not make them public.

## 3. Run locally
```bash
# API
cd backend
cp .env.example .env        # fill SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
npm install
npm run dev                 # http://localhost:4000/api/health

# Web (new terminal)
cd frontend
cp .env.example .env        # fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (leave VITE_API_URL empty)
npm install
npm run dev                 # http://localhost:5173
```
Production build / PWA test: `npm run build && npm run preview` (service worker only runs on the built app, over HTTPS or localhost).

## 4. Deploy
**API → Render** (Web Service, root `backend`, build `npm install`, start `npm start`, health check `/api/health`).
Env vars: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CLIENT_URL` (your frontend origin, comma-separate several), `NODE_ENV=production`, optional `MAX_FILE_MB`, `STORAGE_TOTAL_BYTES`, SMTP vars. `render.yaml` does this for you.

**Web → Vercel** (root `frontend`, framework Vite). Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL=https://<your-api>.onrender.com/api`. `vercel.json` adds SPA routing and security headers. Then put the Vercel URL into the API's `CLIENT_URL` and into Supabase *Redirect URLs*.

Free Render services sleep when idle: the first request after a pause takes ~30–60 s.

## 5. Features (all backed by real API + database calls)
User: dashboard · all documents (grid/list, search, filters, sort, favourites, rename, edit, trash/restore/permanent delete, preview PDF + images, signed downloads) · Property (properties with survey number/location, documents per property, search by name or survey no.) · Identity · Education (organise by institution/year/qualification/course) · Government · Financial · Personal · custom folders and custom categories · drag-and-drop + camera upload with per-file progress and clear errors · family locker (groups, invitations, roles, per-document sharing, revoke, history) · secure expiring share links (password, view limit, revoke, access log) · expiry reminders (30/15/7/1 day + expired) · storage analytics with 70/80/90/100% warnings · notifications · profile, password change, session sign-out · English/Telugu.

Admin (`/admin`): overview + charts · user management (search, suspend/reactivate, roles for super admins) · security/audit log · storage analytics · live system health · abuse reports. Admin endpoints return account metadata and aggregates only; no admin route can read or sign a document.

PWA: installable (Android/desktop prompt + iPhone instructions), manifest, maskable icon, offline app shell + online/offline banner, update toast. The service worker precaches only static assets. API responses, Supabase calls, tokens and signed URLs are never cached.

## 6. Security model (what is and is not true)
- Private buckets; files are reached only via signed URLs that expire (`SIGNED_URL_TTL`, default 60 s) and are issued after an ownership/permission check.
- Row Level Security on every table and storage object; users cannot change their own `role`/`status`/quota (column-level grants). The API uses the service-role key, so every query is additionally scoped by `owner_id` in code. **The service-role key lives only in `backend/.env`.**
- Uploads: extension allow-list, real file-signature check, size limit, per-user quota; storage path is a random UUID.
- Rate limiting, Helmet headers, CORS allow-list, zod validation, audit log, short-lived link tokens stored as SHA-256 hashes, link passwords hashed with bcrypt.
- **Not end-to-end encrypted.** Files are encrypted in transit and at rest by Supabase, but the service can technically read them. Client-side encryption was not implemented (it needs a designed key-recovery system); the UI and policies do not claim it. Account recovery = Supabase e-mail password reset; there are no encryption keys to lose.
- E-mail notifications are sent **only** if SMTP is configured (admin → System health shows this); in-app notifications always work.
- Failed-login events are reported by the browser to a rate-limited endpoint, so they are indicative rather than tamper-proof.

## 7. Tests included
`supabase/tests/rls_pglite_test.mjs` (Postgres-in-WASM: applies all migrations and checks cross-user isolation and privilege escalation) and `rls_test.sql` (run against your real project).

## 8. Known limits / next steps
Storage quota per user defaults to 1 GB (`profiles.storage_quota_bytes`) and the project total to Supabase Free (1 GB) – adjust for your plan. Account self-deletion, client-side encryption, and push notifications are not included.
