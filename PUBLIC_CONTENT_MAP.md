# CRRDC Public Website Content Map

This map is based on the current public routes and section components already implemented in the app.

## 1) Global Content (All Public Pages)

### Header / Navigation
- Route coverage: `/`, `/services`, `/products`
- Purpose: primary discovery and conversion entry points
- Current nav links: Home, About, Mission, Impact, Activities, Services, Contact, Products
- Global contact snippets shown in top bar:
  - Email: `researchoffice@clsu.edu.ph`
  - Phone: `+63 9537 267 511`
- Recommended owner: Communications + Web Admin
- Update cadence: quarterly or when contact/service links change

### Footer
- Route coverage: `/`, `/services`, `/products`
- Purpose: trust, utility links, organizational info, partner identity
- Core blocks:
  - Organization summary + address + phone + email
  - Quick links
  - External resources (CLSU, blog, FAQs)
  - Partner logos
  - Legal links (Privacy, Terms, Sitemap)
- Recommended owner: Communications
- Update cadence: quarterly (or immediately if contact/legal links change)

---

## 2) Homepage (`/`) Content Map

Page objective: communicate CRRDC value proposition, establish trust, show impact, and drive inquiries/engagement.

### Section A: Hero
- Component intent: primary message + 2 CTAs
- Data source: `hero_section` (active single record)
- Required fields:
  - `main_heading`
  - `subtitle`
  - `primary_button_text`, `primary_button_link`
  - `secondary_button_text`, `secondary_button_link`
- CTA target examples:
  - Internal anchors (`#mission`, `#contact`)
  - Specific pages (`/services`, `/products`)
- Update cadence: monthly

### Section B: About
- Component intent: institutional credibility + history + quick stats
- Data source: `about_section` (active single record)
- Required fields:
  - `section_title`
  - `first_paragraph`, `second_paragraph`
  - `stat1_number`, `stat1_label`
  - `stat2_number`, `stat2_label`
  - `stat3_number`, `stat3_label`
  - `logo_image_url`
- Content rule: stats should be evidence-backed and timestamped by reporting period
- Update cadence: quarterly

### Section C: Mission / Program Components
- Component intent: mission-vision clarity + institutional capability snapshot
- Data source: `mission_vision` (active single record)
- Required fields:
  - `section_title`
  - `mission_statement`
  - `vision_statement`
  - `divisions` (array)
  - `rd_facilities` (array)
- Update cadence: semi-annual (or when org structure changes)

### Section D: Impact
- Component intent: outcomes and social proof
- Data source: `impact_section` (active single record)
- Required fields:
  - `section_title`, `section_description`
  - `impact_cards` (array of: `icon`, `title`, `description`, `highlight`, `stat`)
  - `stats_section`:
    - `title`, `description`
    - `button_text`, `button_link`
    - `stats` (array of `value`, `label`)
- Content rule: include measurable, date-scoped claims only
- Update cadence: monthly or per reporting cycle

### Section E: Activities
- Intended component intent: showcase core programs and participation opportunities
- Data source currently fetched: `activities` (active, ordered)
- Expected fields per card:
  - `category_tag`
  - `card_title`
  - `description`
  - `image_url`
  - `learn_more_link`
  - `display_order`
- Update cadence: monthly
- **Implementation note:** current component path exists but returns `null`, so this section is not rendering despite data fetch. Keep this in content QA checklist until the render block is restored.

### Section F: CTA Band
- Component intent: mid-to-late funnel conversion actions
- Data source: `cta_section` (active single record)
- Required fields:
  - `main_heading`, `description`
  - `button1_text`, `button1_link`
  - `button2_text`, `button2_link`
  - `button3_text`, `button3_link`
- Recommended CTA mapping:
  - Button 1: Donations / Funding support
  - Button 2: Volunteer / Student engagement
  - Button 3: Partnership / Institutional collaboration
- Update cadence: monthly

### Section G: Contact
- Component intent: direct inquiry, institution contact, location trust signals
- Data source: `contact_section` (active single record)
- Required fields:
  - `section_title`, `description`
  - `address_title`, `full_address`
  - `phone_label`, `phone_number`
  - `email_address`
  - `facebook_url`, `twitter_url`, `instagram_url`, `linkedin_url`, `youtube_url`
  - `map_embed_url`
- Operational dependency:
  - Contact form submission via EmailJS env keys
- Update cadence: quarterly; immediate for contact-channel changes

---

## 3) Services Page (`/services`) Content Map

Page objective: list active service offerings and drive form submissions.

### Section A: Services Hero
- Content blocks:
  - Page title
  - Intro description with expectation to apply via external form
- Update cadence: semi-annual (or messaging refresh)

### Section B: Category Filter
- Data source: derived from active service records
- Field dependency: `services.category`
- Content governance: standardize category taxonomy (e.g., avoid near-duplicates)
- Update cadence: as needed when new service categories are introduced

### Section C: Services Grid Cards
- Data source: `services` table (`is_active = true`, ordered)
- Required fields per service:
  - `title`
  - `description`
  - `category`
  - `image_url` (optional but recommended)
  - `form_link` (required for conversion)
  - `display_order`
- CTA behavior:
  - Card click and “Apply Now” both route to `form_link`
- Update cadence: monthly (or each service cycle)

---

## 4) Products Page (`/products`) Content Map

Page objective: present product catalog and support browse/filter/add-to-cart behavior.

### Section A: Products Hero
- Current copy blocks:
  - Products value statement
  - Transaction/pickup expectation statement
- Recommended owner: Sales/Admin + Communications
- Update cadence: quarterly

### Section B: Product Discovery Controls
- Functional blocks:
  - Search input
  - Sort dropdown (name/price/newest)
  - Category chips (all + predefined categories)
- Category list currently expected:
  - `seeds`, `rice`, `unhulled_rice`, `token`, `produce`
- Governance rule: DB product categories should follow this taxonomy or UI mapping must be updated.

### Section C: Product Grid + Pagination
- Data source: `products` table (`is_active = true`)
- Required fields per product:
  - `name`
  - `description`
  - `category`
  - `price`
  - `stock`
  - `image_url` (optional but recommended)
  - `created_at`
- Card content requirements:
  - Name, short description, price, stock status, category badge
  - Add-to-cart button
- Update cadence: weekly for stock-sensitive catalogs

---

## 5) Editorial Calendar (Suggested Minimum)

- Weekly:
  - Products stock and featured items
  - Services availability / links sanity check
- Monthly:
  - Hero, impact highlights, CTA campaigns
  - Activities cards refresh
- Quarterly:
  - About stats and institutional profile
  - Contact details + footer legal/resource link check
- Per event/reporting period:
  - Impact metrics with source references

---

## 6) Content QA Checklist (Before Publishing)

- Every CTA link resolves to a valid page/form.
- Every metric includes period and source owner.
- Category labels are consistent (`services` and `products`).
- Contact page form environment keys are configured.
- Social/media links are live (no placeholder `#` in production).
- Activities section is rendering (not null) before campaign launch.