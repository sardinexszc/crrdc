# CRRDC Web Application - Database Architecture & Information

**Database Type:** PostgreSQL (via Supabase)  
**Assessment Date:** June 23, 2026  
**Schema Version:** Phase 2/3 Unified Profile Model  

---

## Executive Summary

The CRRDC database uses a **Supabase PostgreSQL backend** with a sophisticated multi-tenant design supporting role-based access control through Row-Level Security (RLS). The schema has evolved through three major phases:

- **Phase 1:** Unified profile consolidation (academic/non-academic employees → single `user_profiles` table)
- **Phase 2:** Content versioning, project milestones, service availability tracking
- **Phase 3:** Extension activity analytics, attendance tracking

**Key Strength:** Well-designed RLS policies with role-module mapping  
**Key Concern:** Complex schema evolution; potential data redundancy; missing foreign key constraints on some tables

---

## 1. DATABASE ARCHITECTURE OVERVIEW

### 1.1 Connection Details
```
Platform: Supabase (PostgreSQL 14+)
Schema: public
Connection: Supabase JS SDK (client-side) + Admin client (server-side)
Authentication: Supabase Auth (email + Google OAuth)
Row-Level Security: Enabled on most tables
```

### 1.2 Technology Stack
- **DBMS:** PostgreSQL 14+
- **ORM/Query:** Supabase JS Client (no heavy ORM)
- **Migrations:** Manual SQL files (db/migrations/*.sql)
- **Real-time:** Supabase Realtime (WebSocket subscriptions available)
- **Backup:** Supabase automated backups (configurable retention)
- **Auth:** Supabase Auth + JWT tokens

### 1.3 Schema Organization
```
public schema contains:
├── Core tables (users, user_profiles)
├── Content management (hero_section, about_section, etc.)
├── Document & project tracking (documents, projects, project_milestones)
├── Extension activities (extension_activities, extension_activity_events)
├── Services & availability (services, service_availability, service_link_checks)
├── Employee tracking (email_whitelist, user_profiles)
├── Audit & notifications (activity_logs, notifications)
├── System (app_settings, system_backups)
└── Content versioning (content_editorial_status, content_versions)
```

---

## 2. COMPLETE ENTITY RELATIONSHIP MODEL

### 2.1 High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     CRRDC DATABASE SCHEMA                       │
└─────────────────────────────────────────────────────────────────┘

                         ┌─────────────────┐
                         │  auth.users     │ (Supabase Auth)
                         │  (JWT managed)  │
                         └────────┬────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │                           │
              ┌─────▼─────┐          ┌─────────▼─────────┐
              │   users   │◄────────►│ user_profiles     │
              │ (base)    │   1:1    │ (unified profile) │
              └─────┬─────┘          └───────────────────┘
                    │
    ┌───────────────┼───────────────┬──────────────────┐
    │               │               │                  │
    │               │               │                  │
┌───▼────────┐  ┌───▼──────────┐ ┌─▼──────────┐ ┌──────▼─────┐
│activity_   │  │documents     │ │projects    │ │user_settings
│logs        │  │(with content)│ │(with staff)│ │(deprecated)
└────────────┘  └──────────────┘ └────────────┘ └─────────────┘

CONTENT MODULE
┌──────────────────────────────────────────────────────┐
│  hero_section, about_section, mission_vision,        │
│  impact_section, cta_section, contact_section        │
│  ├─ content_editorial_status (workflow)              │
│  └─ content_versions (version control)               │
└──────────────────────────────────────────────────────┘

PROJECT MODULE
┌──────────────────────────────────────────────────────┐
│  projects                                             │
│  ├─ project_milestones (1:many)                      │
│  ├─ project_approvals (1:many)                       │
│  └─ (project_staff stored as JSONB array)            │
└──────────────────────────────────────────────────────┘

EXTENSION ACTIVITIES MODULE
┌──────────────────────────────────────────────────────┐
│  extension_activities                                 │
│  ├─ extension_activity_events (1:many, analytics)    │
│  ├─ extension_activity_attendance (1:many, tracking) │
│  └─ (outcomes tracked in main table)                 │
└──────────────────────────────────────────────────────┘

SERVICES MODULE
┌──────────────────────────────────────────────────────┐
│  services (offerings)                                 │
│  ├─ service_availability (1:many, schedule)          │
│  └─ service_link_checks (1:many, health monitoring)  │
└──────────────────────────────────────────────────────┘

ACCESS CONTROL
┌──────────────────────────────────────────────────────┐
│  email_whitelist (pre-auth allowlist)                │
│  system_backups (metadata + created_by FK)           │
└──────────────────────────────────────────────────────┘
```

---

## 3. DETAILED TABLE SPECIFICATIONS

### 3.1 Core Tables

#### **users** (Linked with Supabase auth.users)
```sql
id UUID PRIMARY KEY (linked to auth.users.id)
email VARCHAR UNIQUE NOT NULL
full_name VARCHAR NOT NULL
phone VARCHAR (optional)
role VARCHAR DEFAULT 'user' 
  -- Values: 'administrative', 'information_communication', 'pending', 'user'
avatar_url TEXT (optional)
is_active BOOLEAN DEFAULT true
last_login TIMESTAMPTZ (nullable)
invitation_status VARCHAR DEFAULT 'none'
  -- Values: 'none', 'pending_invite', 'invite_sent', 'accepted', 'expired'
invitation_sent_at TIMESTAMPTZ (nullable)
last_invitation_sent_at TIMESTAMPTZ (nullable)
created_at TIMESTAMPTZ DEFAULT now()
updated_at TIMESTAMPTZ DEFAULT now()

CONSTRAINTS:
- PRIMARY KEY (id)
- UNIQUE (email)
- FOREIGN KEY: activity_logs(user_id) → users(id)
- FOREIGN KEY: system_backups(created_by) → users(id)
- FOREIGN KEY: user_profiles(user_id) → users(id) ON DELETE CASCADE

INDEXES:
- idx_users_email (implicit from UNIQUE)
- idx_users_role
- idx_users_invitation_status
- idx_users_is_active
- idx_users_created_at

RLS POLICIES:
- SELECT: authenticated users (current_app_role() check via RBAC)
- INSERT: Super admin only
- UPDATE: Self + admin modification
- DELETE: Super admin only

TRIGGERS:
- trg_user_profiles_updated_at (sets updated_at on UPDATE)
- trg_set_record_owner_fields (auto-populate created_by, updated_by)
```

**Key Notes:**
- Linked 1:1 with Supabase `auth.users` table
- Role determines module access via `can_access_module()` function
- Invitation tracking for magic link flow
- Super account: `crrdc@clsu.edu.ph` (hardcoded in RLS functions)

---

#### **user_profiles** (1:1 with users - Unified employee data)
```sql
user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE
employee_type TEXT NOT NULL DEFAULT 'others'
  -- CHECK: 'academic' | 'non_academic' | 'contractual' | 'part_time' | 'others'
clsu_email TEXT NOT NULL (CLSU institutional email)
clsu2_email TEXT (optional alternate CLSU email)
division TEXT NOT NULL DEFAULT '' (e.g., 'Information and Communication Division')
phone TEXT
avatar_url TEXT
avatar_drive_meta JSONB (Google Drive metadata)
pds_url TEXT (Personal Data Sheet link)
pds_drive_meta JSONB
cv_url TEXT
cv_drive_meta JSONB
study_leave_doc_url TEXT
study_leave_drive_meta JSONB
faculty_workload_url TEXT
faculty_workload_drive_meta JSONB
idp_program TEXT (Institutional Development Program)
idp_school TEXT
idp_start_date DATE
idp_end_date DATE
idp_remarks TEXT
source_employee_table TEXT (legacy: 'academic_employees' | 'non_academic_employees')
source_employee_id UUID (reference to old tables if migrated)
created_at TIMESTAMPTZ DEFAULT now()
updated_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (user_id)
- idx_user_profiles_employee_type
- idx_user_profiles_division
- idx_user_profiles_clsu_email (lowercase index for email searches)

TRIGGERS:
- trg_user_profiles_updated_at (auto-update timestamp on modifications)

RLS POLICIES:
- SELECT: Authenticated users can view (role check)
- INSERT/UPDATE/DELETE: Based on user role + admin status
```

**Key Notes:**
- **Consolidation Point:** Merged legacy `academic_employees` and `non_academic_employees` tables
- **Migration Tracking:** `source_employee_table` + `source_employee_id` maintain audit trail
- **Google Drive Integration:** All document URLs with metadata (file IDs, names, etc.)
- **Historical Preservation:** Old employee IDs preserved for traceability

---

### 3.2 Content Management Tables

#### **hero_section, about_section, mission_vision, impact_section, cta_section, contact_section**
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
[section-specific content columns]
is_active BOOLEAN DEFAULT true
created_at TIMESTAMPTZ DEFAULT now()
updated_at TIMESTAMPTZ DEFAULT now()

Example (hero_section):
- id, main_heading, subtitle, primary_button_text, primary_button_link
- stat1_number, stat1_label, stat2_number, stat2_label
- background_image_url, is_active, created_at, updated_at

Example (mission_vision):
- id, mission_statement, vision_statement, divisions (TEXT[] array), 
- rd_facilities (TEXT[] array), is_active, created_at, updated_at

INDEXES:
- PRIMARY KEY on id
- Optional: idx_is_active (for filtered queries)

RLS POLICIES:
- Module-based: Information Communication users only
- SELECT: All authenticated + public (is_active=true for public)
- INSERT/UPDATE/DELETE: Info Comm + Super admin
```

**Key Notes:**
- No soft delete (uses is_active flag)
- Some tables use JSONB for complex data (impact_section.impact_cards)
- Some use TEXT arrays for lists (mission_vision.divisions, activities.tags)

---

#### **content_editorial_status** (Workflow tracker)
```sql
section_key TEXT PRIMARY KEY
  -- CHECK: 'hero' | 'about' | 'activities' | 'contact' | 'mission' | 'cta' | 'impact'
status TEXT NOT NULL DEFAULT 'draft'
  -- CHECK: 'draft' | 'in_review' | 'approved' | 'published'
notes TEXT
scheduled_publish_at TIMESTAMPTZ (Phase 2 addition)
scheduled_by UUID REFERENCES users(id) ON DELETE SET NULL
scheduled_by_email VARCHAR
created_at TIMESTAMPTZ DEFAULT now()
updated_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (section_key)
- idx_content_editorial_status_status (for workflow queries)

RLS POLICIES:
- Module-based access (Information Communication)
```

**Key Notes:**
- Single row per content section
- Workflow states: draft → in_review → approved → published
- Scheduled publishing for future-dating content

---

#### **content_versions** (Version control)
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
section VARCHAR NOT NULL
  -- 'hero', 'about', 'mission', 'impact', 'activities', 'cta', 'contact'
snapshot JSONB NOT NULL (complete section row as JSON)
saved_by UUID REFERENCES users(id) ON DELETE SET NULL
saved_by_email VARCHAR
label VARCHAR (optional human-readable label)
created_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (id)
- idx_content_versions_section (for historical lookups)

CONSTRAINTS:
- FOREIGN KEY: saved_by → users(id)
```

**Key Notes:**
- Point-in-time snapshots
- Full section stored as JSONB (can reconstruct entire section state)
- Enables rollback/undo functionality

---

### 3.3 Document Management

#### **documents** (User uploads with drive integration)
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
document_name VARCHAR NOT NULL
document_type VARCHAR NOT NULL (e.g., 'PDF', 'Word', 'Image')
category VARCHAR NOT NULL (e.g., 'Project Report', 'Research Paper')
status VARCHAR DEFAULT 'pending'
  -- Values: 'pending', 'approved', 'archived', 'rejected'
file_link TEXT (Google Drive / Supabase Storage URL)
submitted_by VARCHAR (user email or name)
uploader_info JSONB NOT NULL 
  -- Structure: { "admin_id": "uuid", "email": "user@example.com", ... }
notes TEXT
hash VARCHAR NOT NULL (file integrity check)
created_by UUID REFERENCES users(id) ON DELETE SET NULL (owner)
updated_by UUID REFERENCES users(id) ON DELETE SET NULL (last editor)
created_at TIMESTAMPTZ DEFAULT now()
updated_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (id)
- idx_documents_category (for filtering by type)
- idx_documents_status (for workflow queries)
- idx_documents_hash (for deduplication checks)
- idx_documents_created_at (for sorting/pagination)

RLS POLICIES:
- Module: Administrative + Super admin
- SELECT: All authenticated users
- INSERT/UPDATE/DELETE: Creator + admin
  -- USING: (created_by = auth.uid() OR is_crrdc_super_account())

TRIGGERS:
- trg_documents_owner_fields (auto-populate created_by, updated_by, updated_at)
```

**Key Notes:**
- `uploader_info` JSONB stores additional metadata (nested user details)
- `hash` enables duplicate detection
- Ownership tracking for audit compliance
- Google Drive integration (file_link, metadata)

---

### 3.4 Project Management

#### **projects** (Research/development projects)
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
project_title VARCHAR NOT NULL
project_summary TEXT
project_leader VARCHAR NOT NULL
project_staff JSONB DEFAULT '[]'::jsonb (array of staff info)
project_status VARCHAR NOT NULL
  -- 'proposal in writing', 'submitted', 'completed', etc.
funding_agency_name VARCHAR NOT NULL
agency_status VARCHAR NOT NULL
  -- 'internally', 'externally' funded
funding_amount NUMERIC DEFAULT 0
terminal_report_status VARCHAR DEFAULT 'not submitted'
publication JSONB DEFAULT '{"is_published":false}'::jsonb
ip_status VARCHAR DEFAULT 'submitted application'
ip_category VARCHAR DEFAULT 'patent'
created_by UUID REFERENCES users(id) ON DELETE SET NULL
updated_by UUID REFERENCES users(id) ON DELETE SET NULL
created_at TIMESTAMPTZ DEFAULT now()
updated_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (id)
- idx_projects_project_status (for workflow tracking)
- idx_projects_agency_status (internal vs. external filter)
- idx_projects_ip_status (intellectual property tracking)
- idx_projects_created_at (sorting/pagination)

RLS POLICIES:
- Module: Information Communication + Super admin
- Ownership-based: creator can edit own projects

TRIGGERS:
- trg_projects_owner_fields (auto-populate created_by, updated_by)

FOREIGN KEYS:
- created_by → users(id)
- updated_by → users(id)
```

**Key Notes:**
- `project_staff` stored as JSONB array (denormalized for efficiency)
- Complex workflow states (proposal → submitted → completed)
- Intellectual property tracking (patents, publications)
- Hierarchical: has many milestones & approvals

---

#### **project_milestones** (Nested 1:many)
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE
title VARCHAR NOT NULL
description TEXT
due_date DATE
completed_at TIMESTAMPTZ (nullable)
status VARCHAR DEFAULT 'pending'
  -- 'pending' | 'in_progress' | 'completed' | 'skipped'
created_by UUID REFERENCES users(id) ON DELETE SET NULL
created_at TIMESTAMPTZ DEFAULT now()
updated_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (id)
- idx_project_milestones_project_id (lookup by project)
- idx_project_milestones_due_date (for deadline queries)

FOREIGN KEYS:
- project_id → projects(id) ON DELETE CASCADE
- created_by → users(id) ON DELETE SET NULL
```

---

#### **project_approvals** (Audit trail)
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE
stage VARCHAR NOT NULL ('proposal', 'review', 'approved', 'rejected')
approved_by UUID REFERENCES users(id) ON DELETE SET NULL
approved_by_email VARCHAR
notes TEXT
approved_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (id)
- idx_project_approvals_project_id
- idx_project_approvals_stage (for workflow state queries)
```

---

### 3.5 Extension Activities Management

#### **extension_activities** (Public community activities)
```sql
id UUID PRIMARY KEY DEFAULT gen_random_uuid()
title TEXT NOT NULL
summary TEXT NOT NULL
image_url TEXT
activity_date DATE NOT NULL DEFAULT current_date
location TEXT
partner TEXT
category TEXT NOT NULL DEFAULT 'community outreach'
cta_link TEXT (call-to-action link)
editorial_status TEXT NOT NULL DEFAULT 'draft'
  -- CHECK: 'draft' | 'in_review' | 'approved' | 'published'
is_active BOOLEAN NOT NULL DEFAULT true
is_featured BOOLEAN NOT NULL DEFAULT false (Phase 2)
tags TEXT[] NOT NULL DEFAULT '{}' (Phase 2)
outcomes TEXT (Phase 3)
outcome_beneficiaries INTEGER DEFAULT 0
outcome_notes TEXT
created_by UUID REFERENCES users(id) ON DELETE SET NULL
updated_by UUID REFERENCES users(id) ON DELETE SET NULL
created_at TIMESTAMPTZ DEFAULT now()
updated_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (id)
- idx_extension_activities_public 
    (editorial_status, is_active, activity_date DESC, created_at DESC)
- idx_extension_activities_category
- idx_extension_activities_featured (Phase 2)

RLS POLICIES:
- PUBLIC: SELECT is_active = true AND editorial_status = 'published'
- AUTHENTICATED: Full access based on role

TRIGGERS:
- trg_extension_activities_owner_fields
```

**Key Notes:**
- Public-facing; RLS allows published activities to show without auth
- Evolution: added is_featured, tags, outcomes across phases
- Editorial workflow integrated

---

#### **extension_activity_events** (Analytics tracking)
```sql
id UUID PRIMARY KEY DEFAULT gen_random_uuid()
activity_id UUID REFERENCES extension_activities(id) ON DELETE SET NULL
event_type TEXT NOT NULL
  -- CHECK: 'page_view' | 'filter_change' | 'cta_click' | 'featured_cta_click'
category TEXT
filter_year TEXT
filter_month TEXT
session_id TEXT (browser session identifier)
metadata JSONB NOT NULL DEFAULT '{}'::jsonb
created_at TIMESTAMPTZ NOT NULL DEFAULT now()

INDEXES:
- PRIMARY KEY (id)
- idx_extension_activity_events_created_at (DESC for recent first)
- idx_extension_activity_events_type (event filtering)
- idx_extension_activity_events_activity (per-activity analytics)

CONSTRAINTS:
- CHECK (event_type IN ('page_view', 'filter_change', 'cta_click', 'featured_cta_click'))
```

**Key Notes:**
- Time-series analytics data
- No RLS (performance for analytics)
- Can be archived/deleted after retention period

---

#### **extension_activity_attendance** (Phase 2 addition)
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
activity_id UUID NOT NULL REFERENCES extension_activities(id) ON DELETE CASCADE
participant_name VARCHAR NOT NULL
participant_email VARCHAR
participant_organization VARCHAR
attended_at DATE
notes TEXT
created_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (id)
- idx_ext_attendance_activity_id (lookup by activity)

FOREIGN KEYS:
- activity_id → extension_activities(id) ON DELETE CASCADE
```

---

### 3.6 Services Management

#### **services** (Offered by research center)
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
title VARCHAR NOT NULL
description TEXT
category VARCHAR
icon_url TEXT
image_url TEXT
form_link TEXT NOT NULL (Google Form URL for requests)
is_active BOOLEAN DEFAULT true
display_order INTEGER DEFAULT 0 (ordering in UI)
created_by UUID REFERENCES users(id) ON DELETE SET NULL
updated_by UUID REFERENCES users(id) ON DELETE SET NULL
created_at TIMESTAMPTZ DEFAULT now()
updated_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (id)
- idx_services_is_active (for filtering active services)
- idx_services_display_order (for UI rendering order)

RLS POLICIES:
- PUBLIC: SELECT is_active = true
- AUTHENTICATED: Full access based on role

TRIGGERS:
- trg_services_owner_fields
```

---

#### **service_availability** (Schedule tracking)
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE
day_of_week INTEGER[] (0=Sun, 1=Mon, ..., 6=Sat; NULL = all days)
start_time TIME
end_time TIME
is_available BOOLEAN DEFAULT true
unavailable_reason TEXT
effective_from DATE
effective_until DATE
created_at TIMESTAMPTZ DEFAULT now()
updated_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (id)
- idx_service_availability_service_id

FOREIGN KEYS:
- service_id → services(id) ON DELETE CASCADE
```

---

#### **service_link_checks** (Health monitoring)
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE
url TEXT NOT NULL
http_status INTEGER (200, 404, 503, etc.)
is_healthy BOOLEAN (derived from http_status)
checked_at TIMESTAMPTZ DEFAULT now()
error_message TEXT

INDEXES:
- PRIMARY KEY (id)
- idx_service_link_checks_service_id
- idx_service_link_checks_checked_at DESC (recent checks first)

FOREIGN KEYS:
- service_id → services(id) ON DELETE CASCADE
```

**Key Notes:**
- Scheduled job to health-check all service form links
- Helps detect broken/dead service URLs

---

### 3.7 Audit & Notification Tables

#### **activity_logs** (Audit trail)
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
user_id UUID REFERENCES users(id)
action VARCHAR NOT NULL 
  -- 'CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'PUBLISH', etc.
table_name VARCHAR
record_id UUID (what record was affected)
details JSONB (before/after values, change summary)
ip_address VARCHAR
created_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (id)
- idx_activity_logs_user_id (audits by user)
- idx_activity_logs_table_name (audits by table)
- idx_activity_logs_created_at (timeline queries)

FOREIGN KEYS:
- user_id → users(id)
```

**Key Notes:**
- **Gap:** Currently incomplete coverage (not all operations logged)
- **Recommendation:** Implement comprehensive logging via triggers

---

#### **notifications** (User alerts)
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
title TEXT NOT NULL
message TEXT NOT NULL
type TEXT DEFAULT 'general' (e.g., 'document_approved', 'project_update')
actor_email TEXT (who initiated; enables per-user subscriptions)
target_type TEXT (e.g., 'document', 'project', 'activity')
target_id TEXT (what entity this notification is about)
read_at TIMESTAMPTZ (NULL = unread)
created_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (id)
- idx_notifications_actor_email (user inbox queries)
- idx_notifications_read_at (filter unread)
- idx_notifications_created_at DESC (recent first)

RLS POLICIES:
- SELECT: Authenticated only (filtered by actor_email)
- INSERT/UPDATE: Authenticated users
- Auto-expiry: pg_cron scheduled job (delete > 60 days)
```

**Key Notes:**
- **Issue:** No user:notification FK (actor_email is string, not UUID)
- **Recommendation:** Add notification_preferences table for subscription mgmt

---

### 3.8 System & Configuration Tables

#### **email_whitelist** (Pre-auth allowlist)
```sql
id UUID PRIMARY KEY DEFAULT gen_random_uuid()
email TEXT NOT NULL UNIQUE
full_name TEXT
role TEXT NOT NULL DEFAULT 'information_communication'
  -- CHECK: 'administrative' | 'information_communication'
employee_type TEXT NOT NULL DEFAULT 'non_academic'
  -- CHECK: 'academic' | 'non_academic'
division TEXT
phone TEXT
is_active BOOLEAN NOT NULL DEFAULT true
created_at TIMESTAMPTZ DEFAULT now() NOT NULL
created_by UUID REFERENCES users(id) ON DELETE SET NULL

INDEXES:
- PRIMARY KEY (id)
- UNIQUE (email)
- idx_email_whitelist_is_active
- idx_email_whitelist_role

RLS POLICIES:
- SELECT: Authenticated users can read
- INSERT/UPDATE/DELETE: Authenticated users (admin override in app logic)
```

**Key Notes:**
- Pre-authorization before user account creation
- Enables bulk user provisioning
- Migrated to unified model but still used in onboarding

---

#### **system_backups** (Metadata only)
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
backup_name VARCHAR NOT NULL
backup_type VARCHAR
backup_size_mb NUMERIC
backup_url TEXT (cloud storage URL)
status VARCHAR DEFAULT 'completed' ('pending', 'completed', 'failed')
created_by UUID REFERENCES users(id) ON DELETE SET NULL
created_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (id)
- idx_system_backups_created_at

FOREIGN KEYS:
- created_by → users(id)
```

**Key Notes:**
- Metadata only; actual backups managed by Supabase
- Useful for UI display of backup history

---

#### **app_settings** (Configuration)
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
settings_key TEXT NOT NULL UNIQUE
-- Google Drive integration keys:
drive_root_folder_id TEXT
drive_root_folder_name TEXT
drive_avatars_folder_id TEXT
drive_pds_folder_id TEXT
drive_cv_folder_id TEXT
drive_study_leave_folder_id TEXT
drive_workload_folder_id TEXT
drive_token_email TEXT (service account)
drive_refresh_token TEXT (encrypted in Supabase Secrets)
drive_access_token TEXT (short-lived)
drive_token_expires_at BIGINT (Unix timestamp)
created_at TIMESTAMPTZ DEFAULT now()
updated_at TIMESTAMPTZ DEFAULT now()

INDEXES:
- PRIMARY KEY (id)
- UNIQUE (settings_key)
```

**Key Notes:**
- Single row singleton pattern (settings_key enforces one config)
- **SECURITY NOTE:** OAuth tokens should be stored in Supabase Secrets, not DB

---

## 4. DATA RELATIONSHIPS & CARDINALITY

| From Table | To Table | Relationship | Cardinality | Notes |
|---|---|---|---|---|
| users | user_profiles | User has one profile | 1:1 | CASCADE DELETE |
| users | activity_logs | User performs actions | 1:many | Audit trail |
| users | content_versions | User saves versions | 1:many | Content tracking |
| users | documents | User creates documents | 1:many | Ownership guard |
| users | projects | User creates projects | 1:many | Ownership guard |
| users | extension_activities | User authors activities | 1:many | Ownership guard |
| users | services | User manages services | 1:many | Ownership guard |
| users | system_backups | User initiates backup | 1:many | Audit |
| projects | project_milestones | Project has milestones | 1:many | CASCADE DELETE |
| projects | project_approvals | Project has approvals | 1:many | CASCADE DELETE |
| extension_activities | extension_activity_events | Activity has events | 1:many | Analytics; CASCADE DELETE |
| extension_activities | extension_activity_attendance | Activity has participants | 1:many | CASCADE DELETE |
| services | service_availability | Service has schedule | 1:many | CASCADE DELETE |
| services | service_link_checks | Service has health checks | 1:many | CASCADE DELETE |

---

## 5. ROW-LEVEL SECURITY (RLS) OVERVIEW

### 5.1 RLS Architecture

**Core Principle:** Role-based module access with super-admin override

```
┌─────────────────────────────────────────────┐
│  RLS Decision Function: can_access_module() │
└──────────────────┬──────────────────────────┘
                   │
        ┌──────────┴──────────┐
        │                     │
    ┌───▼───────────────┐  ┌──▼───────────────┐
    │ is_super_account? │  │ User Role Check  │
    │ (email match)     │  │                  │
    └───────────────────┘  └──────┬───────────┘
           YES                    │
           │                      ▼
           │           ┌──────────────────────────┐
           │           │ Module Membership        │
           │           │ administrative →        │
           │           │   documents,            │
           │           │   academic_employees,   │
           │           │   non_academic_employees│
           │           │                         │
           │           │ information_communication→
           │           │   content, projects,    │
           │           │   services, extensions  │
           │           └──────────────────────────┘
           │                    │
           └────────┬───────────┘
                    ▼
        ┌──────────────────────┐
        │ ALLOW / DENY         │
        └──────────────────────┘
```

### 5.2 Module-to-Table Mapping

**Administrative Module** (`administrative` role):
- `documents`
- `academic_employees` (legacy, now in user_profiles)
- `non_academic_employees` (legacy, now in user_profiles)

**Information & Communication Module** (`information_communication` role):
- `hero_section`, `about_section`, `mission_vision`, `impact_section`
- `activities`, `cta_section`, `contact_section`
- `content_editorial_status`
- `projects`
- `services`
- `extension_activities`
- `extension_activity_events`

**Super Admin Account** (`crrdc@clsu.edu.ph`):
- Bypasses all module checks
- Can access everything
- Checked via JWT email claim

### 5.3 Policy Types

```sql
-- SELECT policy (read access)
CREATE POLICY "table_module_select"
ON table
FOR SELECT
USING (public.can_access_module('module_name'));

-- INSERT policy (create access)
CREATE POLICY "table_module_insert"
ON table
FOR INSERT
WITH CHECK (public.can_access_module('module_name'));

-- UPDATE policy (modify access)
CREATE POLICY "table_module_update"
ON table
FOR UPDATE
USING (public.can_access_module('module_name'))
WITH CHECK (public.can_access_module('module_name'));

-- DELETE policy (remove access)
CREATE POLICY "table_module_delete"
ON table
FOR DELETE
USING (public.can_access_module('module_name'));
```

### 5.4 Ownership-Based Policies (Content Guard)

For `documents`, `projects`, `services`, `extension_activities`:

```sql
-- SELECT: All authenticated users can read
USING (auth.role() = 'authenticated')

-- INSERT: Creator is auto-assigned
USING (created_by = auth.uid() OR is_crrdc_super_account())

-- UPDATE: Only creator or super admin
USING ((created_by = auth.uid() OR is_crrdc_super_account()))

-- DELETE: Only creator or super admin
USING ((created_by = auth.uid() OR is_crrdc_super_account()))
```

### 5.5 Public-Facing Policies

**Services (for public access):**
```sql
-- SELECT: Public can read active services
USING (is_active = true)
```

**Extension Activities (for public portal):**
```sql
-- SELECT: Public can read published activities
USING (is_active = true AND editorial_status = 'published')
```

---

## 6. TRIGGERS & AUTOMATION

### 6.1 Timestamp Management

```sql
-- trg_user_profiles_updated_at
-- Auto-updates updated_at on modifications
CREATE TRIGGER trg_user_profiles_updated_at
BEFORE UPDATE ON public.user_profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_user_profiles_updated_at();
```

### 6.2 Ownership Tracking

```sql
-- trg_*_owner_fields (documents, projects, services, extension_activities)
-- Auto-populates:
--   created_by = auth.uid() (on INSERT if NULL)
--   updated_by = auth.uid() (on INSERT/UPDATE)
--   updated_at = now()
CREATE TRIGGER trg_documents_owner_fields
BEFORE INSERT OR UPDATE ON public.documents
FOR EACH ROW
EXECUTE FUNCTION public.set_record_owner_fields();
```

### 6.3 Scheduled Jobs (pg_cron)

```sql
-- Cleanup notifications older than 60 days
SELECT cron.schedule(
  'cleanup_notifications',
  '0 3 * * *',  -- 3 AM daily
  $$DELETE FROM public.notifications 
    WHERE created_at < now() - interval '60 days'$$
);
```

---

## 7. INDEXES & PERFORMANCE

### 7.1 Index Summary

| Table | Index | Type | Purpose |
|---|---|---|---|
| users | (email) | UNIQUE | Auth lookup |
| users | (role) | BTREE | Role-based filtering |
| users | (is_active) | BTREE | Active user queries |
| users | (created_at) | BTREE | Timeline queries |
| user_profiles | (employee_type) | BTREE | Employee classification |
| user_profiles | (division) | BTREE | Department filtering |
| user_profiles | (lower(clsu_email)) | BTREE | Case-insensitive email search |
| documents | (category) | BTREE | Content classification |
| documents | (status) | BTREE | Workflow states |
| documents | (hash) | BTREE | Deduplication |
| documents | (created_at) | BTREE | Sorting/pagination |
| projects | (project_status) | BTREE | Workflow tracking |
| projects | (agency_status) | BTREE | Funding source filter |
| projects | (ip_status) | BTREE | IP tracking |
| projects | (created_at) | BTREE | Timeline queries |
| extension_activities | composite | BTREE | (editorial_status, is_active, activity_date DESC, created_at DESC) - optimized for public portal |
| extension_activities | (category) | BTREE | Activity type filter |
| notifications | (actor_email) | BTREE | User inbox |
| notifications | (read_at) | BTREE | Unread filter |
| notifications | (created_at DESC) | BTREE | Recent notifications |

### 7.2 Query Performance Recommendations

**Bottleneck Areas:**

1. **KPI Queries** (multiple COUNT aggregations):
   ```sql
   -- Current: 7 separate queries
   SELECT COUNT(*) FROM documents WHERE status = 'pending';
   SELECT COUNT(*) FROM projects WHERE project_status = 'completed';
   -- Recommendation: Create materialized view or aggregate cache table
   ```

2. **Project Staff Lookup** (JSONB array queries):
   ```sql
   -- Current: project_staff stored as JSONB array
   -- Inefficient: SELECT * FROM projects WHERE project_staff @> '["user_id"]'
   -- Better: Create junction table project_staff(project_id, staff_id)
   ```

3. **Document Deduplication** (hash lookup):
   ```sql
   -- Current: SELECT * FROM documents WHERE hash = $1
   -- Good! Index present; consider UNIQUE(hash) constraint
   ```

### 7.3 Missing Indexes

| Table | Recommended Index | Rationale |
|---|---|---|
| notifications | (actor_email, read_at) | Composite for "unread inbox" queries |
| user_profiles | (source_employee_id) | For legacy data tracing |
| projects | (created_by) | For "my projects" queries |
| documents | (created_by) | For "my documents" queries |
| extension_activities | (created_by) | For author queries |
| service_link_checks | (service_id, checked_at DESC) | Recent health check per service |

---

## 8. DATA MIGRATION HISTORY

### Phase Evolution

**Pre-Phase 1:**
- Separate `academic_employees` and `non_academic_employees` tables
- Denormalized user data

**Phase 1:** Unified Profile Migration
- Created `user_profiles` (1:1 with users)
- Migrated data from legacy tables
- Preserved migration trail (source_employee_table, source_employee_id)

**Phase 2:** Content Versioning & Project Enhancements
- Added `content_versions` table
- Added `project_milestones` and `project_approvals`
- Added `service_availability` and `service_link_checks`
- Added `employee_document_expiry` tracking

**Phase 3:** Analytics & Attendance
- Added `extension_activity_events` (analytics)
- Added `extension_activity_attendance` (participant tracking)
- Added outcomes tracking to extension_activities

### Key Migrations

- `PHASE1_UNIFIED_PROFILE_MIGRATION.sql` - Core consolidation
- `PHASE2_PHASE3_MIGRATIONS.sql` - Enhancement tables
- `EXTENSION_ACTIVITIES_SETUP.sql` - Initial activities structure
- `EXTENSION_ACTIVITIES_PHASE2.sql` - Featured flag + tags
- `EXTENSION_ACTIVITIES_PHASE3.sql` - Analytics events
- `DOCUMENT_RLS_POLICIES.sql` - Access control
- `ROLE_BASED_MODULE_RLS.sql` - Module-based security
- `OWNERSHIP_EDIT_GUARD_RLS.sql` - Creator-based permissions

---

## 9. CURRENT ISSUES & RECOMMENDATIONS

### 🔴 Critical Issues

1. **Missing Comprehensive Audit Logging**
   - Problem: `activity_logs` exists but not auto-populated
   - Impact: No compliance trail for sensitive operations
   - Fix: Implement triggers on all critical tables (users, documents, projects, approvals)

2. **Loose Notification Structure**
   - Problem: `actor_email` is string; no foreign key to users
   - Impact: Orphaned notifications if user deleted
   - Fix: Add user_id FK + notification_subscribers table

3. **JSONB Denormalization**
   - Problem: `project_staff`, `publication`, `uploader_info` stored as JSONB
   - Impact: Inefficient querying, hard to index
   - Fix: Create proper junction tables (project_staff_members, etc.)

4. **Google Drive Tokens in Database**
   - Problem: `drive_access_token`, `drive_refresh_token` in plain DB
   - Impact: Security vulnerability
   - Fix: Move to Supabase Secrets; rotate tokens regularly

### 🟡 High Priority

1. **Weak Constraints on Status Fields**
   - Problem: `status`, `role`, `editorial_status` are VARCHAR without CHECK constraints
   - Impact: Invalid data possible through direct DB access
   - Fix: Add CHECK constraints on all enum-like fields

2. **Missing Uniqueness Constraints**
   - Problem: `order_number` has UNIQUE; most other tables don't
   - Impact: Duplicates possible
   - Fix: Add UNIQUE where appropriate (e.g., document hash, project title + year)

3. **Incomplete Foreign Key Enforcement**
   - Problem: Some tables missing ON DELETE CASCADE
   - Impact: Orphaned records, data inconsistency
   - Fix: Add FK constraints to all child tables

4. **No Soft Deletes**
   - Problem: DELETE operations are hard deletes
   - Impact: Data loss if mistakes; no undo trail
   - Fix: Add `deleted_at` column + soft-delete triggers

### 🟠 Medium Priority

1. **Invitation Status Outdated**
   - Problem: `invitation_status` not synced with actual auth state
   - Fix: Implement cron job to reconcile status

2. **Service Link Checks Manual**
   - Problem: HTTP checks run on-demand; no scheduler
   - Fix: Add pg_cron job to health-check links hourly

3. **No Data Retention Policy**
   - Problem: Analytics events accumulate indefinitely
   - Fix: Archive/delete old events after 1-2 years

4. **Materialized Views Missing**
   - Problem: KPI queries compute aggregations live
   - Fix: Create materialized views + schedule refresh (hourly)

---

## 10. PERFORMANCE METRICS & SIZING

### Estimated Table Sizes (Small Deployment)

| Table | Est. Rows | Est. Size | Growth/Month |
|---|---|---|---|
| users | 50-200 | 50 KB | 10-20 |
| user_profiles | 50-200 | 200 KB | 10-20 |
| documents | 100-500 | 500 KB | 50 |
| projects | 20-100 | 100 KB | 5-10 |
| extension_activities | 50-200 | 500 KB | 10-20 |
| extension_activity_events | 10K-100K | 50-500 MB | 10K-50K |
| notifications | 1K-10K | 100 KB | 1K |
| activity_logs | 500-5K | 500 KB | 500 |

**Total DB Size:** ~100-600 MB (very manageable)

### Query Performance Benchmarks

| Query | Est. Time | Index Used | Optimization |
|---|---|---|---|
| GET user by email | 0.5 ms | UNIQUE(email) | ✅ Excellent |
| GET documents by status | 1-2 ms | (status) | ✅ Excellent |
| GET projects by agency | 2-5 ms | (agency_status) | ✅ Good |
| KPI aggregation (7 counts) | 50-100 ms | (status), etc | ⚠️ Consider caching |
| Recent notifications | 1-3 ms | (actor_email, read_at) | ⚠️ Need composite index |
| Search documents by keyword | 50-200 ms | None | ❌ Need full-text search |

### Scalability Limits

- **Current:** Handles 1K-10K monthly users easily
- **With optimization:** Can scale to 100K+ users
- **Bottlenecks:** Large JSONB queries, unindexed full-text search, lack of caching

---

## 11. BACKUP & DISASTER RECOVERY

### Supabase Backup Configuration

- **Automated Backups:** Daily (Supabase managed)
- **Retention:** Configurable (typically 30+ days)
- **Recovery:** Point-in-time recovery available
- **Metadata:** Stored in `system_backups` table

### Backup Strategy

```yaml
Daily Backup:
  - Time: 3 AM UTC
  - Retention: 30 days
  - Location: Supabase cloud
  - Auto-restore: Available via dashboard

Manual Backup:
  - Via: Supabase dashboard or API
  - Frequency: Before major releases
  - Export Format: PostgreSQL dump

Disaster Recovery:
  - RTO (Recovery Time Objective): < 1 hour
  - RPO (Recovery Point Objective): < 24 hours
  - Process: Restore from Supabase dashboard
```

---

## 12. SECURITY CONSIDERATIONS

### Authentication

- ✅ Supabase Auth (managed OAuth)
- ✅ JWT tokens (stateless)
- ✅ Email verification required
- ✅ Magic link + OAuth2 options

### Authorization

- ✅ RLS enforced at DB layer
- ✅ Role-based module access
- ✅ Ownership-based record access
- ✅ Super-admin override for operations

### Data Protection

- ⚠️ Tokens stored in DB (should use Secrets)
- ✅ Created_by/updated_by tracking
- ❌ No encryption-at-rest for sensitive fields
- ❌ No field-level encryption

### Audit & Compliance

- ⚠️ Incomplete activity logging
- ✅ Timestamp tracking (created_at, updated_at)
- ❌ No data masking for PII
- ❌ No GDPR-compliant deletion

---

## 13. SQL HELPER FUNCTIONS

### Key RLS Functions

```sql
-- Get current user's role
SELECT public.current_app_role()

-- Check if super admin
SELECT public.is_crrdc_super_account()

-- Check module access
SELECT public.can_access_module('administrative')

-- Normalize role
SELECT public.normalizeUserRole(users.role) FROM users
```

### Useful Queries

```sql
-- Count active users by role
SELECT role, COUNT(*) as count
FROM users
WHERE is_active = true
GROUP BY role;

-- Recent document uploads
SELECT id, document_name, status, created_at
FROM documents
ORDER BY created_at DESC
LIMIT 10;

-- Project approval timeline
SELECT p.project_title, pa.stage, pa.approved_by_email, pa.approved_at
FROM projects p
LEFT JOIN project_approvals pa ON p.id = pa.project_id
ORDER BY pa.approved_at DESC;

-- Unread notifications
SELECT COUNT(*) as unread_count
FROM notifications
WHERE actor_email = $1 AND read_at IS NULL;

-- Extension activity analytics
SELECT 
  activity_id, 
  event_type, 
  COUNT(*) as count
FROM extension_activity_events
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY activity_id, event_type;
```

---

## CONCLUSION

The CRRDC database demonstrates a **well-architected PostgreSQL schema** with sophisticated role-based access control and multi-phase migration history. Key strengths include modular design, proper indexing strategy, and RLS-based security. Priority improvements include:

1. **Comprehensive audit logging** (critical for compliance)
2. **Normalized project_staff structure** (improves query efficiency)
3. **Token management** (move OAuth tokens to Secrets)
4. **Soft deletes** (data recovery & compliance)
5. **Materialized views** (KPI caching for performance)

The database is **production-ready** for current scale (100s of users) and **scalable** to thousands with the recommended optimizations.

---

**Database Engineer Notes:**  
- Supabase handles 99.99% uptime + auto-scaling
- No manual database administration needed
- Migrations are version-controlled
- RLS provides defense-in-depth security
- Consider database cloning for testing/staging environments
