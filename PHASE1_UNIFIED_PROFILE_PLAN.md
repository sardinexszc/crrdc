# Phase 1: Unified Users + Faculty/Staff Plan

## Objective
Unify account identity and faculty/staff profile data so each person has one account record (`users`) and one profile record (`user_profiles`).

## Decisions Confirmed
- Unified profile table name: `user_profiles`
- Supported employee types: `academic`, `non_academic`, `contractual`, `part_time`, `others`
- Required fields at signup (Phase 1): `full_name`, `clsu_email`, `division`, `employee_type`
- Admin-only fields: role assignment, approval/activation (`users.role`, `users.is_active`), and `division`
- Phase 1 output includes planning artifacts and SQL migration draft
- Backward compatibility target: full backfill from existing records

## Target Data Model
- `users` (existing): authentication/authorization, approval, role, activation
- `user_profiles` (new): faculty/staff profile and document metadata, 1:1 with `users`

### `user_profiles` key columns
- `user_id` (PK, FK -> `users.id`)
- `employee_type` (`academic|non_academic|contractual|part_time|others`)
- `clsu_email` (required)
- `clsu2_email`
- `division` (required)
- `phone`
- `avatar_url`
- `avatar_drive_meta` (jsonb)
- `pds_url`, `pds_drive_meta` (jsonb)
- `cv_url`, `cv_drive_meta` (jsonb)
- `study_leave_doc_url`, `study_leave_drive_meta` (jsonb)
- `faculty_workload_url`, `faculty_workload_drive_meta` (jsonb)
- `idp_program`, `idp_school`, `idp_start_date`, `idp_end_date`, `idp_remarks`
- `source_employee_table`, `source_employee_id` (migration lineage)
- `created_at`, `updated_at`

## Field Mapping (Legacy -> Unified)
- `users.id` -> `user_profiles.user_id`
- `users.email` -> `user_profiles.clsu_email` (default fallback)
- `users.phone` -> `user_profiles.phone` (fallback)
- `academic_employees.*` -> `user_profiles.*` with `employee_type='academic'`
- `non_academic_employees.*` -> `user_profiles.*` with `employee_type='non_academic'`

## Access and Ownership
- Super admin / admins:
  - Approve and activate users (`users.role`, `users.is_active`)
  - Edit `division`
  - Manage document links/metadata
- End users (self-service):
  - Can edit non-sensitive profile fields (to be enforced in Phase 3 API/RLS)

## Phase 1 Implementation Scope
1. Add `user_profiles` schema and indexes.
2. Backfill all existing `users` into `user_profiles`.
3. Backfill from `academic_employees` and `non_academic_employees` into matching profiles using `clsu_email`.
4. Keep existing tables and pages working (no destructive changes).

## Out of Scope for Phase 1
- Replacing all frontend modules with unified APIs
- Removing old employee tables
- Final RLS field-level self-edit policies

## Acceptance Criteria
- Every row in `users` has exactly one row in `user_profiles`.
- Existing academic and non-academic records are merged into matching `user_profiles` where email matches.
- No existing module breaks after migration script execution.
- Signup extension and UI consolidation can be built on top of this schema in Phase 2+.
