# CRRDC Portal

Next.js 15 (App Router, Turbopack) + React 19 + TypeScript + Tailwind 4 web app for CRRDC (CLSU).
A public website plus a staff portal. Data and auth are in Supabase (project `adspewlhlqtmvqpvsxar`),
files are in a shared Google Drive, email goes through EmailJS.

## Commands

- `npm run dev`: dev server on http://localhost:3000
- `npm run build`: production build (the only full check; there are no tests)
- `npx tsc --noEmit`: typecheck
- `npx eslint <paths>`: lint the files you changed. Plain `npm run lint` currently fails on the
  17 MB `tmp_drawdb_bundle.js` at the repo root; that error is not yours.
- `npm run check:public-links`, `npm run check:content-quality`: content checks for public pages

## Layout

- `app/(public)`: public website (home, services, products, extension activities, legal pages)
- `app/(protected)`: login (`/loginaccesscrrdc2026`), signup, `/access` passcode page
- `app/(authenticated)`: staff portal modules (dashboard, faculties-staff, document-management,
  project-management, user-approvals, settings, ...). Pages are client components and read
  Supabase directly from the browser, so RLS is the real security boundary for those reads.
- `app/api/*`: route handlers (server). `app/auth/callback`: magic-link / OAuth login callback.
- `utils/auth`: `api-guard.ts` (`requireModuleAccess`, `requireSuperAdmin`), `rbac.ts` (roles and
  which routes each role may open), email-domain and provisioning helpers
- `utils/supabase`: `client.ts` (browser), `admin.ts` (service role, server only), `middleware.ts`
- `utils/google`: `drive.ts` (Drive client + token storage), `drive-oauth.ts` (Connect Drive flow)
- `db/migrations`: hand-written SQL, applied manually to Supabase. There is no ordering or
  migration tool yet; check the live database before assuming a file was applied.
- `docs/md`, `DATABASE_ARCHITECTURE.md`, `DATABASE_ERD.md`, `RECOMMENDATIONS.md`: project docs

## Roles

`users.role` drives access (see `utils/auth/rbac.ts`): `administrative`, `information_communication`,
super admin (`super_admin` and aliases), and `pending` (also `user`). Only `@clsu.edu.ph`
accounts on the `email_whitelist` can log in. The SQL also has `is_crrdc_super_account()`
(hard-coded email) and `is_approved_member()` (active + approved role).

## Security rules (follow these in every change)

- Every API route must start with `requireModuleAccess(<page route>)` or `requireSuperAdmin(...)`.
  Exceptions are the sign-in steps under `app/api/auth/*` and anonymous endpoints under
  `app/api/public/*` (for example visitor statistics). Public endpoints must validate every field,
  cap the body size, rate limit per IP (`utils/auth/rate-limit.ts`) and write through `supabaseAdmin`
  instead of opening a table to `anon` in RLS.
  The guard denies by default: no session, no `users` row, inactive or pending all get 401/403.
  Never authorize on a client-supplied id, role or email.
- `supabaseAdmin` (service role) bypasses RLS. Use it only in server code, only after the guard,
  and never import `utils/supabase/admin` from a client component.
- Never put a secret in a `NEXT_PUBLIC_*` variable; those are shipped to the browser.
  Server secrets: `SUPABASE_SERVICE_ROLE_KEY`, `EMAILJS_PRIVATE_KEY`, `GOOGLE_CLIENT_SECRET`.
- Every new table needs RLS enabled. Tables used only by the server (`app_settings`,
  `email_whitelist`, `activity_logs`) have RLS on and no policies.
- Validate request bodies (types, allowed values, lengths) and wrap `request.json()` in try/catch.
  Return generic error messages; log details with `console.error`, don't return `error.message`.
- Redirect targets from query strings must be same-origin paths (see `sanitizeNextPath` in
  `app/auth/callback/route.ts`).
- Google Drive uses one shared account (the Drive owner). Its token lives in `app_settings` and
  is only saved through `/api/drive/connect` -> `/api/auth/callback/google`.

## Working agreements

- Develop on a branch; the default branch is `master`, deployed on Vercel.
- Database changes: write the SQL as a file in `db/migrations`, test it, and get the owner's
  approval before applying it to the production Supabase project.
- Specialist subagents live in `.claude/agents/` (converted from the earlier GitHub Copilot
  agents in `.github/agents/`).
