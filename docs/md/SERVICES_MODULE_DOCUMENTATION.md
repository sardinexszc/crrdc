# Services Offered Module - Documentation

## Overview
The Services Offered module allows the research center to manage and display services offered to the public. Each service can be linked to a Google Form for applications or inquiries.

## Database Schema

### Table: `services`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | UUID | Yes | Primary key, auto-generated |
| `title` | VARCHAR | Yes | Service name/title |
| `description` | TEXT | No | Detailed description of the service |
| `category` | VARCHAR | No | Service category (research, consulting, training, analysis, other) |
| `icon_url` | TEXT | No | URL to service icon (optional) |
| `image_url` | TEXT | No | URL to service image for display |
| `form_link` | TEXT | Yes | Google Form link for service applications |
| `is_active` | BOOLEAN | Yes | Whether the service is currently available (default: true) |
| `display_order` | INTEGER | Yes | Order for displaying services (default: 0) |
| `created_at` | TIMESTAMP | Yes | Record creation timestamp |
| `updated_at` | TIMESTAMP | Yes | Last update timestamp |

### Recommended Categories
- **Research**: Research-related services
- **Consulting**: Consulting and advisory services
- **Training**: Training and workshop services
- **Analysis**: Laboratory and analytical services
- **Other**: Miscellaneous services

## Features

### Authenticated Admin Panel (`/services-management`)

**CRUD Operations:**
- ✅ Create new services with all required fields
- ✅ Edit existing services
- ✅ Delete services with confirmation dialog
- ✅ Toggle active/inactive status (soft activation)

**Filtering & Search:**
- ✅ Search by service title and description
- ✅ Filter by category
- ✅ Category counts displayed

**Display Features:**
- ✅ Paginated table view (10 items per page)
- ✅ Service image preview
- ✅ Direct link to Google Form
- ✅ Display order indicator
- ✅ Status badge (Active/Inactive)

**Form Validation:**
- Service title is required
- Category is required
- Google Form link is required and must be a valid URL
- All other fields are optional

### Public Display (`/services`)

**Features:**
- ✅ Display all active services only
- ✅ Services ordered by `display_order` field
- ✅ Category filter buttons
- ✅ Clickable service cards that open Google Form in new tab
- ✅ Responsive grid layout (1 column mobile, 2 tablet, 3 desktop)
- ✅ Image display with fallback gradient
- ✅ Category badge on each card
- ✅ Hover effects and animations

**User Experience:**
- Clean, modern card design
- Visual feedback on hover
- External link indicators
- Fast loading with optimized queries

## Usage Guide

### Adding a New Service

1. Navigate to **Services Offered** in the admin sidebar
2. Click **Add Service** button
3. Fill in the required fields:
   - **Service Title**: Name of the service (e.g., "Soil Analysis Service")
   - **Description**: Brief explanation of what the service offers
   - **Category**: Select from predefined categories
   - **Google Form Link**: Paste the full URL of your Google Form
   - **Display Order**: Number to control the order (lower numbers appear first)
   - **Image URL**: (Optional) URL to service image
   - **Icon URL**: (Optional) URL to service icon
4. Click **Add Service**

### Editing a Service

1. Click the **Edit** (pencil) icon next to the service
2. Modify the fields as needed
3. Click **Update Service**

### Activating/Deactivating a Service

- Click on the **Active/Inactive** status badge to toggle
- Inactive services will not appear on the public page
- This allows you to temporarily hide services without deleting them

### Deleting a Service

1. Click the **Delete** (trash) icon
2. Confirm the deletion in the dialog
3. The service will be permanently removed

## Google Form Integration

### Setting Up Google Forms

1. Create a Google Form for your service
2. Configure the form with relevant questions
3. Set up form responses to go to a Google Sheet or email
4. Get the shareable link from Google Forms
5. Paste the link into the **Form Link** field in the service form

### Best Practices

- Use consistent form structures across similar services
- Include fields for:
  - Applicant name and contact information
  - Service request details
  - Preferred dates/times
  - Any specific requirements
- Enable email notifications for new responses
- Test the form before adding to the services module

## Security & Access Control

### Row Level Security (RLS)

The services table has RLS policies configured:

1. **Public Read Access**: Anyone can view active services (`is_active = true`)
2. **Authenticated Full Access**: Logged-in admins can create, read, update, and delete all services

### Recommendations

- Regularly review active services
- Archive or delete outdated services
- Monitor form responses to ensure they're reaching the right team
- Keep service descriptions up-to-date

## Technical Implementation

### Files Created/Modified

1. **Database Schema**: `SERVICES_TABLE.sql`
2. **Admin CRUD Page**: `app/(authenticated)/services-management/page.tsx`
3. **Public Display Page**: `app/(public)/services/page.tsx`
4. **Sidebar Navigation**: `app/(authenticated)/components/common/sidebar.tsx` (modified)

### Dependencies

All dependencies are already included in the project:
- `@supabase/supabase-js` for database operations
- `lucide-react` for icons
- Existing UI components (Pagination, ToastContainer, ConfirmDialog)

## Customization Options

### Adding New Categories

To add new service categories, edit the `categories` array in:
- `app/(authenticated)/services-management/page.tsx` (line ~40)

Example:
```typescript
const categories = ["all", "research", "consulting", "training", "analysis", "testing", "other"];
```

### Styling

The module uses the existing design system with:
- Primary color: `#1e6508` (green)
- Secondary color: `#fbd502` (yellow)
- Tailwind CSS utility classes
- Consistent animations and transitions

### Modifying Display

To change the number of items per page:
- Edit `itemsPerPage` constant in the services management page
- Default is 10 items per page

To change the grid layout on public page:
- Modify the grid classes in `app/(public)/services/page.tsx`
- Current: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`

## Troubleshooting

### Services Not Showing on Public Page

1. Verify the service is marked as **Active**
2. Check that `is_active = true` in the database
3. Ensure the service was saved successfully
4. Clear browser cache

### Form Links Not Working

1. Verify the Google Form link is correct and publicly accessible
2. Ensure the link includes `https://`
3. Test the link in a private/incognito window
4. Check Google Form sharing settings

### Database Errors

1. Ensure the `services` table has been created using `SERVICES_TABLE.sql`
2. Verify RLS policies are enabled
3. Check Supabase connection settings
4. Review browser console for specific error messages

## Future Enhancements

Potential improvements for future versions:
- File upload for service images instead of URLs
- Email notifications when forms are submitted
- Service analytics (views, applications)
- Multi-language support
- Service ratings and reviews
- Embedded forms instead of external links
- Service categories with icons
- Advanced filtering (price range, availability)
