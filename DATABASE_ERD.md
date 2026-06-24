# CRRDC Database - Entity Relationship Diagram (ERD)

## Mermaid ERD Visualization

```mermaid
erDiagram
    AUTH ||--|| USERS : "1:1 JWT"
    USERS ||--|| USER_PROFILES : "1:1 CASCADE"
    USERS ||--o{ ACTIVITY_LOGS : "1:many audit"
    USERS ||--o{ CONTENT_VERSIONS : "1:many saves"
    USERS ||--o{ DOCUMENTS : "1:many creates/updates"
    USERS ||--o{ PROJECTS : "1:many creates/updates"
    USERS ||--o{ EXTENSION_ACTIVITIES : "1:many creates/updates"
    USERS ||--o{ SERVICES : "1:many creates/updates"
    USERS ||--o{ SYSTEM_BACKUPS : "1:many initiates"

    PROJECTS ||--o{ PROJECT_MILESTONES : "1:many CASCADE"
    PROJECTS ||--o{ PROJECT_APPROVALS : "1:many CASCADE"

    EXTENSION_ACTIVITIES ||--o{ EXTENSION_ACTIVITY_EVENTS : "1:many CASCADE analytics"
    EXTENSION_ACTIVITIES ||--o{ EXTENSION_ACTIVITY_ATTENDANCE : "1:many CASCADE tracking"

    SERVICES ||--o{ SERVICE_AVAILABILITY : "1:many CASCADE schedule"
    SERVICES ||--o{ SERVICE_LINK_CHECKS : "1:many CASCADE health"

    CONTENT_EDITORIAL_STATUS ||--o{ CONTENT_SECTIONS : "1:many status"

    USER_PROFILES {
        uuid user_id PK "REFERENCES users(id)"
        string employee_type "academic|non_academic|contractual|part_time|others"
        string clsu_email UK "unique per user"
        string division "department assignment"
        string phone "contact"
        jsonb avatar_drive_meta "Google Drive metadata"
        jsonb pds_drive_meta "PDS document location"
        jsonb cv_drive_meta "CV document location"
        timestamp created_at
        timestamp updated_at
    }

    USERS {
        uuid id PK
        string email UK "unique"
        string full_name "display name"
        string phone "contact"
        string role "administrative|information_communication|pending"
        string avatar_url "profile picture"
        boolean is_active "account status"
        string invitation_status "none|pending_invite|invite_sent|accepted|expired"
        timestamp invitation_sent_at
        timestamp last_invitation_sent_at
        timestamp last_login
        timestamp created_at
        timestamp updated_at
    }

    DOCUMENTS {
        uuid id PK
        string document_name "title"
        string document_type "PDF|Word|Image"
        string category "Project Report|Research Paper"
        string status "pending|approved|archived"
        string file_link "GDrive/Storage URL"
        string submitted_by "email/name"
        jsonb uploader_info "metadata object"
        string hash UK "deduplication"
        uuid created_by FK "REFERENCES users(id)"
        uuid updated_by FK "REFERENCES users(id)"
        string notes "comments"
        timestamp created_at
        timestamp updated_at
    }

    PROJECTS {
        uuid id PK
        string project_title "name"
        string project_summary "description"
        string project_leader "lead researcher"
        jsonb project_staff "array of staff"
        string project_status "proposal|submitted|completed"
        string funding_agency_name "sponsor name"
        string agency_status "internal|external"
        numeric funding_amount "budget"
        string terminal_report_status "not submitted|submitted|approved"
        jsonb publication "published flag + details"
        string ip_status "submitted application|granted"
        string ip_category "patent|trademark"
        uuid created_by FK "REFERENCES users(id)"
        uuid updated_by FK "REFERENCES users(id)"
        timestamp created_at
        timestamp updated_at
    }

    PROJECT_MILESTONES {
        uuid id PK
        uuid project_id FK "REFERENCES projects(id) CASCADE"
        string title "milestone name"
        string description "details"
        date due_date "target date"
        timestamp completed_at "null if not done"
        string status "pending|in_progress|completed|skipped"
        uuid created_by FK "REFERENCES users(id)"
        timestamp created_at
        timestamp updated_at
    }

    PROJECT_APPROVALS {
        uuid id PK
        uuid project_id FK "REFERENCES projects(id) CASCADE"
        string stage "proposal|review|approved|rejected"
        uuid approved_by FK "REFERENCES users(id)"
        string approved_by_email "approver email"
        string notes "approval comments"
        timestamp approved_at
    }

    EXTENSION_ACTIVITIES {
        uuid id PK
        string title "activity name"
        string summary "description"
        string image_url "featured image"
        date activity_date "event date"
        string location "venue"
        string partner "partner org"
        string category "community outreach|training"
        string cta_link "call-to-action URL"
        string editorial_status "draft|in_review|approved|published"
        boolean is_active "visibility flag"
        boolean is_featured "promote to top"
        string[] tags "activity tags array"
        string outcomes "results/impact"
        integer outcome_beneficiaries "# of people helped"
        string outcome_notes "benefit notes"
        uuid created_by FK "REFERENCES users(id)"
        uuid updated_by FK "REFERENCES users(id)"
        timestamp created_at
        timestamp updated_at
    }

    EXTENSION_ACTIVITY_EVENTS {
        uuid id PK
        uuid activity_id FK "REFERENCES extension_activities(id) CASCADE"
        string event_type "page_view|filter_change|cta_click|featured_cta_click"
        string category "filter category"
        string filter_year "year filter"
        string filter_month "month filter"
        string session_id "browser session"
        jsonb metadata "additional context"
        timestamp created_at
    }

    EXTENSION_ACTIVITY_ATTENDANCE {
        uuid id PK
        uuid activity_id FK "REFERENCES extension_activities(id) CASCADE"
        string participant_name "attendee name"
        string participant_email "attendee email"
        string participant_organization "org affiliation"
        date attended_at "attendance date"
        string notes "remarks"
        timestamp created_at
    }

    SERVICES {
        uuid id PK
        string title "service name"
        string description "service details"
        string category "service category"
        string icon_url "icon/graphic"
        string image_url "featured image"
        string form_link "Google Form URL"
        boolean is_active "visibility"
        integer display_order "sort order in UI"
        uuid created_by FK "REFERENCES users(id)"
        uuid updated_by FK "REFERENCES users(id)"
        timestamp created_at
        timestamp updated_at
    }

    SERVICE_AVAILABILITY {
        uuid id PK
        uuid service_id FK "REFERENCES services(id) CASCADE"
        integer[] day_of_week "0=Sun..6=Sat"
        time start_time "operating hours"
        time end_time "operating hours"
        boolean is_available "operational status"
        string unavailable_reason "why unavailable"
        date effective_from "date range start"
        date effective_until "date range end"
        timestamp created_at
        timestamp updated_at
    }

    SERVICE_LINK_CHECKS {
        uuid id PK
        uuid service_id FK "REFERENCES services(id) CASCADE"
        string url "form link to check"
        integer http_status "200|404|503"
        boolean is_healthy "health check result"
        timestamp checked_at
        string error_message "failure reason"
    }

    ACTIVITY_LOGS {
        uuid id PK
        uuid user_id FK "REFERENCES users(id)"
        string action "CREATE|UPDATE|DELETE|APPROVE|PUBLISH"
        string table_name "affected table"
        uuid record_id "affected record"
        jsonb details "change metadata"
        string ip_address "client IP"
        timestamp created_at
    }

    NOTIFICATIONS {
        uuid id PK
        string title "notification title"
        string message "notification text"
        string type "document_approved|project_update"
        string actor_email "recipient email"
        string target_type "document|project|activity"
        string target_id "what entity"
        timestamp read_at "null if unread"
        timestamp created_at
    }

    CONTENT_EDITORIAL_STATUS {
        string section_key PK "hero|about|mission|impact|cta|contact|activities"
        string status "draft|in_review|approved|published"
        string notes "workflow notes"
        timestamp scheduled_publish_at "future publish date"
        uuid scheduled_by FK "REFERENCES users(id)"
        string scheduled_by_email "scheduler email"
        timestamp created_at
        timestamp updated_at
    }

    CONTENT_VERSIONS {
        uuid id PK
        string section "section key"
        jsonb snapshot "full section row JSON"
        uuid saved_by FK "REFERENCES users(id)"
        string saved_by_email "version creator"
        string label "version label/note"
        timestamp created_at
    }

    HERO_SECTION {
        uuid id PK
        string main_heading "hero title"
        string subtitle "hero subtitle"
        string primary_button_text "CTA button"
        string primary_button_link "CTA link"
        string secondary_button_text "secondary CTA"
        string secondary_button_link "secondary link"
        string stat1_number "stat value"
        string stat1_label "stat label"
        string stat2_number "stat value"
        string stat2_label "stat label"
        string background_image_url "hero background"
        boolean is_active "published"
        timestamp created_at
        timestamp updated_at
    }

    ABOUT_SECTION {
        uuid id PK
        string section_title "section heading"
        string first_paragraph "body text"
        string second_paragraph "body text"
        string stat1_number "stat value"
        string stat1_label "stat label"
        string stat2_number "stat value"
        string stat2_label "stat label"
        string stat3_number "stat value"
        string stat3_label "stat label"
        string logo_image_url "section logo"
        boolean is_active "published"
        timestamp created_at
        timestamp updated_at
    }

    MISSION_VISION {
        uuid id PK
        string section_title "section heading"
        string mission_statement "mission text"
        string vision_statement "vision text"
        string[] divisions "list of divisions"
        string[] rd_facilities "list of facilities"
        boolean is_active "published"
        timestamp created_at
        timestamp updated_at
    }

    IMPACT_SECTION {
        uuid id PK
        string section_title "section heading"
        string section_description "description"
        jsonb impact_cards "array of impact items"
        jsonb stats_section "statistics block"
        boolean is_active "published"
        timestamp created_at
        timestamp updated_at
    }

    CTA_SECTION {
        uuid id PK
        string main_heading "CTA heading"
        string description "CTA description"
        string button1_text "button 1 label"
        string button1_link "button 1 URL"
        string button2_text "button 2 label"
        string button2_link "button 2 URL"
        string button3_text "button 3 label"
        string button3_link "button 3 URL"
        string background_image_url "background"
        boolean is_active "published"
        timestamp created_at
        timestamp updated_at
    }

    CONTACT_SECTION {
        uuid id PK
        string section_title "section heading"
        string description "intro text"
        string address_title "address label"
        string full_address "physical address"
        string phone_label "phone label"
        string phone_number "phone"
        string email_address "contact email"
        string facebook_url "social link"
        string twitter_url "social link"
        string instagram_url "social link"
        string linkedin_url "social link"
        string youtube_url "social link"
        string map_embed_url "embedded map URL"
        boolean is_active "published"
        timestamp created_at
        timestamp updated_at
    }

    ACTIVITIES {
        uuid id PK
        string category_tag "activity category"
        string card_title "card heading"
        string description "card description"
        string image_url "card image"
        string learn_more_link "link to details"
        integer display_order "sort order"
        boolean is_active "visibility"
        timestamp created_at
        timestamp updated_at
    }

    EMAIL_WHITELIST {
        uuid id PK
        string email UK "allowed email"
        string full_name "display name"
        string role "administrative|information_communication"
        string employee_type "academic|non_academic"
        string division "department"
        string phone "contact"
        boolean is_active "whitelist status"
        uuid created_by FK "REFERENCES users(id)"
        timestamp created_at
    }

    SYSTEM_BACKUPS {
        uuid id PK
        string backup_name "backup identifier"
        string backup_type "full|incremental"
        numeric backup_size_mb "file size"
        string backup_url "cloud storage URL"
        string status "pending|completed|failed"
        uuid created_by FK "REFERENCES users(id)"
        timestamp created_at
    }

    APP_SETTINGS {
        uuid id PK
        string settings_key UK "configuration key"
        string drive_root_folder_id "GDrive folder ID"
        string drive_root_folder_name "GDrive folder name"
        string drive_avatars_folder_id "avatars location"
        string drive_pds_folder_id "PDS location"
        string drive_cv_folder_id "CV location"
        string drive_study_leave_folder_id "study leave location"
        string drive_workload_folder_id "workload location"
        string drive_token_email "service account email"
        string drive_refresh_token "encrypted token"
        string drive_access_token "short-lived token"
        bigint drive_token_expires_at "token expiry timestamp"
        timestamp created_at
        timestamp updated_at
    }

    AUTH {
        uuid id PK
        string email "unique email"
        string provider "google|email"
        boolean email_confirmed "verified"
        timestamp last_sign_in_at
        jsonb user_metadata "custom claims"
    }
```

## Table Relationship Summary

### One-to-One Relationships
- `users` ↔ `user_profiles` (1:1, CASCADE delete on profile)
- `auth.users` ↔ `users` (1:1, managed by Supabase)

### One-to-Many Relationships
- `users` → `documents` (1:many, via created_by, updated_by)
- `users` → `projects` (1:many, via created_by, updated_by)
- `users` → `extension_activities` (1:many, via created_by, updated_by)
- `users` → `services` (1:many, via created_by, updated_by)
- `projects` → `project_milestones` (1:many, CASCADE)
- `projects` → `project_approvals` (1:many, CASCADE)
- `extension_activities` → `extension_activity_events` (1:many, CASCADE)
- `extension_activities` → `extension_activity_attendance` (1:many, CASCADE)
- `services` → `service_availability` (1:many, CASCADE)
- `services` → `service_link_checks` (1:many, CASCADE)

### No Direct Relationships (Denormalized)
- `projects.project_staff` → stored as JSONB array (should be normalized)
- `projects.publication` → stored as JSONB object
- `documents.uploader_info` → stored as JSONB object
- `impact_section.impact_cards` → stored as JSONB array
- `mission_vision.divisions` → stored as TEXT[] array
- `extension_activities.tags` → stored as TEXT[] array

## Referential Integrity Summary

| Constraint | Count |
|---|---|
| PRIMARY KEY | 35+ |
| UNIQUE | 4 (email, hash, settings_key, constraint names) |
| FOREIGN KEY | 15+ |
| CHECK | 10+ (enum validations) |
| DEFAULT | 30+ (timestamps, booleans, defaults) |
| CASCADE DELETE | 10+ (parent deletions cascade) |
| ON DELETE SET NULL | 8+ (nullable parents) |

## Cardinality Notation

```
One-to-One:   ||--||
One-to-Many:  ||--o{
Many-to-One:  }o--||
Many-to-Many: }o--o{
```

---

**Visual ERD created with Mermaid ER Diagram syntax**  
**Last Updated:** June 23, 2026
