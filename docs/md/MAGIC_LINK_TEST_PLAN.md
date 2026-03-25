# Magic Link Authentication System - Test Plan

## Overview
This test plan validates the complete Magic Link passwordless email authentication flow, from employee invitation through approval and dashboard access.

## System Components

### 1. **Admin Invitation Flow** (`/api/auth/invite-employee`)
- Super-admin only endpoint
- Accepts: email, fullName, division, employeeType
- Creates pending user records
- Sends magic link via Supabase OTP

### 2. **Magic Link Signup** (`/api/auth/send-magic-link`)
- Validates @clsu.edu.ph domain
- Auto-creates user if not in auth
- Marks user as `pending` role initially
- Sets `invitation_status` to `pending_invite` → `invite_sent`

### 3. **Callback Handler** (`/auth/callback`)
- Processes magic link redirect from email
- Verifies domain (@clsu.edu.ph)
- Auto-provisions if new user
- Routes based on approval status

### 4. **Approval Gate** (`/login` with pending notice)
- Users see "Waiting for approval" message if not approved
- Prevents dashboard access until `is_active=true`

---

## Test Cases

### **TEST 1: Super-Admin Invites New Employee**

**Preconditions:**
- Logged in as super-admin (crrdc@clsu.edu.ph)
- On Faculties & Staff page

**Steps:**
1. Click "Invite Employee" button (blue icon with Mail)
2. Enter email: `testemployee@clsu.edu.ph`
3. Enter full name: `Test Employee`
4. Select Employee Type: Faculty
5. Select Division: Information and Communication Division
6. Click "Send Invitation"

**Expected Results:**
- ✅ Toast shows: "Invitation sent to testemployee@clsu.edu.ph"
- ✅ Modal closes
- ✅ Email sent to testemployee@clsu.edu.ph with magic link
- ✅ Database: users table has new row with:
  - `email`: testemployee@clsu.edu.ph
  - `role`: pending
  - `is_active`: false
  - `invitation_status`: invite_sent
  - `invitation_sent_at`: [current timestamp]

**SQL Verification:**
```sql
SELECT id, email, role, is_active, invitation_status, invitation_sent_at 
FROM users 
WHERE email = 'testemployee@clsu.edu.ph';
```

---

### **TEST 2: Employee Clicks Magic Link in Email**

**Preconditions:**
- Test email (Gmail, Outlook, etc.) ready to receive emails
- Magic link email received from previous test

**Steps:**
1. Check inbox for email from Supabase Auth
2. Subject line should mention "Sign in to [app name]"
3. Click the magic link (button or URL in email)

**Expected Results:**
- ✅ Browser opens `/auth/callback` with tokens
- ✅ Supabase processes magic link
- ✅ Authenticated session created
- ✅ User sees "Your account is pending approval" notice
- ✅ Dashboard button is hidden/disabled

**Screenshot Evidence Needed:**
- Email received screenshot
- Pending approval notice on login page

---

### **TEST 3: Super-Admin Approves Pending User**

**Preconditions:**
- Pending user in "Pending Portal Access" table on Faculties & Staff page

**Steps:**
1. Locate test employee in Pending Portal Access table
2. Verify Employee Type and Division dropdowns are set
3. Select a Role from Grant Role dropdown (e.g., "Administrative")
4. Click "Approve" button (green checkmark)

**Expected Results:**
- ✅ Toast shows: "User approved"
- ✅ Employee removed from pending list
- ✅ Database updated:
  - `role`: administrative (or selected role)
  - `is_active`: true
  - `invitation_status`: accepted (optional, for tracking)

**SQL Verification:**
```sql
SELECT email, role, is_active FROM users 
WHERE email = 'testemployee@clsu.edu.ph';
-- Should show: administrative, true
```

---

### **TEST 4: Approved Employee Signs In**

**Preconditions:**
- Test employee approved (TEST 3 completed)

**Steps:**
1. Go to `/login` page
2. Enter email: `testemployee@clsu.edu.ph`
3. Click "Send Sign-In Link"
4. Check email for new magic link
5. Click the magic link

**Expected Results:**
- ✅ Magic link email received immediately
- ✅ Session created on click
- ✅ Redirected to `/dashboard` (not pending notice)
- ✅ Can access all dashboard modules based on role

**Validation:**
- Check browser DevTools → Application → Cookies
- Should see `sb-[...]-auth-token` and session cookies

---

### **TEST 5: Email Domain Validation**

**Preconditions:**
- On login page or invite dialog

**Steps (Invite Dialog):**
1. Click "Invite Employee"
2. Try email: `test@gmail.com`
3. Click "Send Invitation"

**Steps (Login Page):**
1. Enter email: `test@gmail.com`
2. Click "Send Sign-In Link"

**Expected Results:**
- ✅ Toast error: "Only @clsu.edu.ph email addresses are allowed"
- ✅ Request rejected (no user created, no email sent)

---

### **TEST 6: Duplicate Invitation**

**Preconditions:**
- Test employee already invited and in pending state

**Steps:**
1. Admin tries to invite same email again
2. Enter: `testemployee@clsu.edu.ph`
3. Click "Send Invitation"

**Expected Results:**
- ✅ System allows re-invitation (upsert logic)
- ✅ Toast: "Invitation sent to testemployee@clsu.edu.ph"
- ✅ New magic link email sent
- ✅ Database `last_invitation_sent_at` updated
- ✅ Old invitation still valid but new email allows latest sign-in

---

### **TEST 7: Error Handling - Invalid Email Format**

**Steps:**
1. Try email without @ symbol: `testemployee`
2. Try empty email: ``
3. Try email with spaces: `test employee@clsu.edu.ph`

**Expected Results:**
- ✅ Toast error: "Please enter a valid email address"
- ✅ Form not submitted
- ✅ No HTTP request made

---

### **TEST 8: Admin-Only Access Verification**

**Preconditions:**
- Logged in as regular (non-super-admin) user

**Steps:**
1. Try direct API call:
   ```bash
   curl -X POST http://localhost:3000/api/auth/invite-employee \
     -H "Content-Type: application/json" \
     -H "Cookie: [session cookie]" \
     -d '{"email":"test@clsu.edu.ph"}'
   ```
2. Or attempt to access invite button on Faculties & Staff page

**Expected Results:**
- ✅ API returns 403 Forbidden: "Only super-admin can invite employees"
- ✅ Invite button not visible (only super-admin sees it)

---

### **TEST 9: Database Migration Applied**

**Preconditions:**
- Migration script: `invitation_tracking_migration.sql` executed

**Steps:**
1. Connect to Supabase SQL editor
2. Check users table schema

**SQL:**
```sql
\d public.users;
```

**Expected Results:**
- ✅ New columns exist:
  - `invitation_status` (varchar)
  - `invitation_sent_at` (timestamp)
  - `last_invitation_sent_at` (timestamp)
- ✅ Indexes created:
  - `users_invitation_status_idx`
  - `users_invitation_sent_at_idx`

---

## Performance Tests

### **TEST 10: Magic Link Email Delivery Time**

**Steps:**
1. Admin invites employee at time: T₀
2. Check email received at time: T₁
3. Measure delivery latency

**Expected Results:**
- ✅ Email received within 30 seconds (Supabase SLA)
- ✅ Link remains valid for 24 hours
- ✅ Multiple links can be sent; latest link works

---

## Rollback Scenarios

### **TEST 11: Undo Approval** (if needed)

**Steps:**
1. Approved user needs to be re-pending
2. Contact super-admin to update database:
   ```sql
   UPDATE users 
   SET role = 'pending', is_active = false 
   WHERE email = 'testemployee@clsu.edu.ph';
   ```
3. User logs out and tries to sign in

**Expected Results:**
- ✅ User sees "Waiting for approval" notice again
- ✅ Cannot access dashboard

---

## Comparison: Magic Link vs Google OAuth

| Feature | Magic Link | Google OAuth (Previous) |
|---------|-----------|------------------------|
| Domain Config Issues | ✅ None | ❌ Vercel/Supabase integration keeps reverting |
| Email Verification | ✅ Built-in (OTP) | ⚠️ Requires Google account |
| Internal Only | ✅ Yes (@clsu.edu.ph) | ✅ Yes |
| Invitation Flow | ✅ Admin-driven | ❌ User self-signup |
| Session Management | ✅ Centralized | ✅ Centralized |
| Approval Gate | ✅ Intact | ✅ Was intact |

---

## Sign-Off Checklist

- [ ] All TEST 1-9 pass
- [ ] Magic link emails deliver within 30 seconds
- [ ] Database migration applied successfully
- [ ] No errors in browser console during auth flow
- [ ] Super-admin access control verified
- [ ] Domain validation works (@clsu.edu.ph only)
- [ ] Approved users can access dashboard
- [ ] Pending users see approval notice
- [ ] Build completes without warnings
- [ ] Activity logs record invitation events

---

## Troubleshooting

### Magic Link Email Not Received
1. Check spam/junk folder
2. Verify Supabase email service enabled in Dashboard
3. Check `users.invitation_status = 'invite_failed'` in DB
4. Admin resend invitation

### Link Expired
1. Request new magic link (click "Send Sign-In Link" again)
2. Check `invitation_sent_at` timestamp in DB

### User Still Sees Pending Notice After Approval
1. Clear browser cookies: DevTools → Application → Cookies → Delete all
2. Hard refresh: Ctrl+Shift+R
3. Verify DB: `SELECT is_active FROM users WHERE email = '...';` → should be true

### API Returns 403 Forbidden
1. Verify logged-in user is super-admin
2. Check `users.role` in DB → should be 'super_admin'
3. Verify `isSuperUser()` logic in `utils/auth/rbac.ts`

---

## Deployment Checklist

Before going live:
- [ ] Migration SQL executed on production Supabase
- [ ] Environment variables set (NEXT_PUBLIC_APP_URL, SUPABASE_URL, etc.)
- [ ] Email service configured in Supabase
- [ ] Super-admin email whitelisted
- [ ] Test with production email account
- [ ] Rollback plan documented
- [ ] Staff trained on "Invite Employee" button location
- [ ] Documentation updated on wiki/README

---

## Success Metrics

✅ **Adoption:** All new employees onboarded via magic link without OAuth issues
✅ **Reliability:** 100% email delivery within SLA
✅ **Security:** Only authenticated @clsu.edu.ph emails
✅ **UX:** Three-click invitation process (invite, click link, done)
✅ **Support:** Zero domain configuration issues post-launch
