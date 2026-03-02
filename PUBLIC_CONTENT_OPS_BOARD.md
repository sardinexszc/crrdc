# Public Content Ops Board (CRRDC)

Use this board to manage updates for existing public pages: `/`, `/services`, `/products`.

## Status Legend
- `Not Started`
- `Drafting`
- `In Review`
- `Approved`
- `Published`

## Priority Sprint (Broken/High-Impact First)

| Priority | Page/Section | Task | Owner | Due Date | Status | Cadence |
|---|---|---|---|---|---|---|
| P0 | Home / Activities | Confirm activities cards are rendering and ordered by `display_order` | Web Admin | 2026-03-03 | Published | Monthly QA |
| P0 | Home / CTA | Replace any placeholder `#` CTA links with valid targets | Communications | 2026-03-05 | Not Started | Monthly |
| P0 | Services / Cards | Validate every `form_link` opens correct application form | Services Admin | 2026-03-05 | Not Started | Weekly |
| P1 | Home / Contact | Validate social links + map embed + EmailJS submission path | Communications + Web Admin | 2026-03-06 | Not Started | Quarterly |
| P1 | Products / Taxonomy | Align DB categories to UI taxonomy (`seeds`, `rice`, `unhulled_rice`, `token`, `produce`) | Products Admin | 2026-03-08 | Not Started | Monthly |

---

## Page-Level Content Board

### 1) Homepage (`/`)

| Section | Data Source | Owner | Due Date | Status | QA Acceptance |
|---|---|---|---|---|---|
| Hero | `hero_section` | Communications | 2026-03-08 | Not Started | Heading/subtitle clear; both CTA links valid |
| About | `about_section` | Communications | 2026-03-10 | Not Started | Stats have reporting period and evidence source |
| Mission | `mission_vision` | Research Office | 2026-03-12 | Not Started | Divisions/facilities reflect current structure |
| Impact | `impact_section` | Research Office + Communications | 2026-03-12 | Not Started | All metrics are measurable and date-scoped |
| Activities | `activities` | Program Leads | 2026-03-10 | Published | Cards complete (image/title/desc/link/category) |
| CTA | `cta_section` | Communications | 2026-03-08 | Not Started | No placeholder links; buttons map to real campaigns |
| Contact | `contact_section` | Admin Office | 2026-03-10 | Not Started | Phone/email/address/social/map all valid |

### 2) Services Page (`/services`)

| Section | Data Source | Owner | Due Date | Status | QA Acceptance |
|---|---|---|---|---|---|
| Services Hero | Page static copy | Communications | 2026-03-10 | Not Started | Intro clearly explains service application flow |
| Category Filter | Derived from `services.category` | Services Admin | 2026-03-10 | Not Started | No duplicate/ambiguous category names |
| Services Grid | `services` | Services Admin | 2026-03-08 | Not Started | All active services have title/desc/category/form link |

### 3) Products Page (`/products`)

| Section | Data Source | Owner | Due Date | Status | QA Acceptance |
|---|---|---|---|---|---|
| Products Hero | Page static copy | Communications + Products Admin | 2026-03-10 | Not Started | Messaging matches ordering/payment process |
| Search/Sort/Categories | UI state + `products` | Products Admin | 2026-03-10 | Not Started | Filters return expected items |
| Product Grid + Pagination | `products` | Products Admin | 2026-03-08 | Not Started | Name/price/stock/category/image display correctly |

---

## Weekly Operating Checklist

- Check broken links on Hero/CTA/Services cards.
- Verify newly published services have `form_link` and active status.
- Verify products with low/zero stock are correctly labeled.
- Confirm contact channels (email/phone/social) still active.

## Monthly Operating Checklist

- Refresh homepage hero copy and primary CTA campaign.
- Refresh activities with newest program cards and images.
- Review impact stats and archive outdated metrics.
- Review footer resources and legal links.

## Publishing Workflow

1. Draft update in relevant source table/content entry.
2. Mark status `In Review` and assign reviewer.
3. Validate with QA acceptance criteria above.
4. Mark `Approved`.
5. Publish and set next cadence date.
