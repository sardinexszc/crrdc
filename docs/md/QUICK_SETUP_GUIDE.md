# Quick Setup Guide - Services Module

## Step 1: Create Database Table in Supabase

1. **Open Supabase Dashboard**
   - Go to your project at https://supabase.com/dashboard

2. **Navigate to SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Copy and Run SQL Script**
   - Open the file: `SUPABASE_SERVICES_SETUP.sql`
   - Copy the ENTIRE contents (all 82 lines)
   - Paste into the SQL Editor
   - Click **"Run"** button (or press Ctrl+Enter / Cmd+Enter)

4. **Verify Success**
   - You should see: "Success. No rows returned"
   - Go to "Table Editor" → You should see "services" table

## Step 2: Access Admin Panel

1. **Log in to your admin account**
   - Navigate to your app and log in

2. **Go to Services Management**
   - Click "Services Offered" in the sidebar
   - You should see an empty services list

## Step 3: Add Your First Service

1. **Click "Add Service" button**

2. **Fill in the form:**
   - **Service Title*** (required): e.g., "Soil Analysis Service"
   - **Description**: Brief explanation of the service
   - **Category*** (required): Select from dropdown (research/consulting/training/analysis/other)
   - **Google Form Link*** (required): Paste your Google Form URL
     - Example: `https://forms.google.com/your-form-id`
   - **Display Order**: 0 (lower numbers appear first)
   - **Image URL** (optional): URL to service image
   - **Icon URL** (optional): URL to service icon

3. **Click "Add Service"**

4. **Service will appear in the table**
   - Status will be "Active" by default
   - You can toggle it to "Inactive" to hide it from public

## Step 4: View on Public Page

1. **Navigate to `/services` on your public site**
   - You should see your service displayed as a card

2. **Click on the service card**
   - It will open your Google Form in a new tab

## Common Google Form URLs

Your Google Form link should look like one of these:
- `https://forms.google.com/forms/d/e/FORM_ID/viewform`
- `https://docs.google.com/forms/d/FORM_ID/viewform`

## Troubleshooting

### Table already exists error
- The script uses `IF NOT EXISTS`, so it's safe to run multiple times
- If you see this error, the table is already created - you're good to go!

### Can't see services on public page
- Make sure the service is marked as "Active" (green badge)
- Check that you're viewing `/services` (not `/services-management`)
- Clear your browser cache

### Form link not working
- Ensure the Google Form is set to accept responses
- Check sharing settings: Form should be "Anyone with the link can respond"
- Test the link in a private/incognito window

### RLS Policy Issues
- The script creates policies automatically
- Public users can only VIEW active services
- Authenticated admins can CREATE, READ, UPDATE, DELETE all services

## Next Steps

1. **Create Google Forms for each service**
   - Go to https://forms.google.com
   - Create a form for each service
   - Get the shareable link
   - Paste it into the service form

2. **Add images to services**
   - Use your own hosted images
   - Or use free stock photos from Unsplash
   - Image should be at least 800x600px

3. **Organize with categories**
   - Use categories to group similar services
   - Public page has category filters

4. **Set display order**
   - Lower numbers appear first (0, 1, 2, 3...)
   - Reorder anytime by editing services

## Sample Categories

- **research**: Research-related services
- **consulting**: Advisory and consulting services
- **training**: Training programs and workshops
- **analysis**: Laboratory and testing services
- **other**: Miscellaneous services

## Need Help?

See the complete documentation in `SERVICES_MODULE_DOCUMENTATION.md`
