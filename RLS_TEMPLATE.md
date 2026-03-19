# Supabase Row Level Security (RLS) Quick Reference

## What is RLS?

Row Level Security is Supabase's way of restricting data access at the database level. When you **enable RLS on a table**, ALL access is blocked by default. You must explicitly create **policies** to define who can SELECT, INSERT, UPDATE, and DELETE.

## When to Use RLS

✅ **Enable RLS when:**
- Table contains sensitive data (user profiles, documents, financial info)
- You need different access rules for different user roles
- You're building a production app with security requirements

❌ **Skip RLS when:**
- Table is completely public (anyone can view/modify)
- You're still in development and testing

---

## Standard RLS Pattern for Admin Tables

For tables where **all authenticated (logged-in) users** act as admins and can fully CRUD all rows:

```sql
-- Step 1: Enable RLS
ALTER TABLE public.<table_name> ENABLE ROW LEVEL SECURITY;

-- Step 2: Allow authenticated SELECT
CREATE POLICY "Allow authenticated select on <table_name>"
  ON public.<table_name>
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Step 3: Allow authenticated INSERT
CREATE POLICY "Allow authenticated insert on <table_name>"
  ON public.<table_name>
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Step 4: Allow authenticated UPDATE
CREATE POLICY "Allow authenticated update on <table_name>"
  ON public.<table_name>
  FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Step 5: Allow authenticated DELETE
CREATE POLICY "Allow authenticated delete on <table_name>"
  ON public.<table_name>
  FOR DELETE
  USING (auth.role() = 'authenticated');
```

**Replace `<table_name>` with your actual table name.**

---

## Common RLS Patterns

### Pattern 1: Public Read, Authenticated Write
(Anyone can view, but only logged-in users can create/edit)

```sql
ALTER TABLE public.<table_name> ENABLE ROW LEVEL SECURITY;

-- Public can read
CREATE POLICY "Public read" ON public.<table_name> FOR SELECT USING (true);

-- Only authenticated users can write
CREATE POLICY "Authenticated insert" ON public.<table_name> FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated update" ON public.<table_name> FOR UPDATE 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated delete" ON public.<table_name> FOR DELETE 
  USING (auth.role() = 'authenticated');
```

### Pattern 2: User-Owned Records (owner can edit their own)
(Assumes table has a `user_id` or similar owner field)

```sql
ALTER TABLE public.<table_name> ENABLE ROW LEVEL SECURITY;

-- Anyone can read
CREATE POLICY "Allow read" ON public.<table_name> FOR SELECT USING (true);

-- Only the owner can update/delete their records
CREATE POLICY "Allow user update own" ON public.<table_name> FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Allow user delete own" ON public.<table_name> FOR DELETE
  USING (user_id = auth.uid());

-- Only authenticated users can insert (and they set their own user_id)
CREATE POLICY "Allow authenticated insert" ON public.<table_name> FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND user_id = auth.uid());
```

### Pattern 3: Role-Based Access (e.g., admin-only)
(Assumes table has a `role` column in users table)

```sql
ALTER TABLE public.<table_name> ENABLE ROW LEVEL SECURITY;

-- Only users with 'admin' role can read/write
CREATE POLICY "Admin only select" ON public.<table_name> FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'
  ));

CREATE POLICY "Admin only insert" ON public.<table_name> FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'
  ));

CREATE POLICY "Admin only update" ON public.<table_name> FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'
  ));

CREATE POLICY "Admin only delete" ON public.<table_name> FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'
  ));
```

---

## How to Apply Policies

1. **Go to Supabase Dashboard** → Your Project → **SQL Editor**
2. **Paste the SQL** from one of the patterns above
3. **Click "Run"** to execute
4. **Verify in Dashboard** → Authentication → **Policies**
   - Select your table in the left sidebar
   - You should see the policies listed
5. **Test your app:**
   - If you're logged in and get 403 errors, policies may be wrong
   - If you're not logged in and get 401 errors, you may need to adjust policies

---

## Debugging RLS Issues

### Problem: 403 Forbidden (Permission Denied)
- User is logged in but access is blocked
- **Check:** Policies allow authenticated users? Is the condition correct?

### Problem: 401 Unauthorized (Not Authenticated)
- User is not logged in
- **Check:** Is your app calling `supabase.auth.getUser()` or `getSession()`?
- **Check:** Are policies set to require authentication?

### Problem: Still getting errors after adding policies
1. Open **Browser DevTools** → **Console**
2. Look for Supabase error messages (they mention which policy blocked it)
3. In Supabase Dashboard, check **Logs** → **Postgres Logs** for details

---

## Example: Documents Table

For the `documents` table (all authenticated users can CRUD):

```sql
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated select on documents"
  ON public.documents FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated insert on documents"
  ON public.documents FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated update on documents"
  ON public.documents FOR UPDATE 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated delete on documents"
  ON public.documents FOR DELETE USING (auth.role() = 'authenticated');
```

---

## Quick Checklist for New Tables

Every time you create a new Supabase table:

- [ ] Create the table schema (SQL or UI)
- [ ] Add indexes if needed (for search/filter performance)
- [ ] Decide: **Should this table be restricted?**
  - [ ] If **YES**: Go to SQL Editor and apply one of the RLS patterns above
  - [ ] If **NO**: Leave RLS off (public/unrestricted)
- [ ] Test CRUD operations in your app
- [ ] Monitor Supabase Logs for permission errors

---

## Files Reference

- **`DOCUMENT_RLS_POLICIES.sql`** — Ready-to-run SQL policies for documents table
- **`RLS_TEMPLATE.md`** — This file; reference for future tables
- **Supabase Docs** — https://supabase.com/docs/guides/auth/row-level-security
