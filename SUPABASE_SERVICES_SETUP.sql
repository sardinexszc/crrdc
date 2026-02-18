-- ============================================================================
-- SERVICES OFFERED MODULE - SQL SETUP SCRIPT FOR SUPABASE
-- ============================================================================
-- Copy and paste this entire script into Supabase SQL Editor and run it.
-- This will create the services table, RLS policies, and indexes.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. CREATE SERVICES TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.services (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  title character varying NOT NULL,
  description text,
  category character varying,
  icon_url text,
  image_url text,
  form_link text NOT NULL,
  is_active boolean DEFAULT true,
  display_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT services_pkey PRIMARY KEY (id)
);

-- ----------------------------------------------------------------------------
-- 2. ENABLE ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 3. CREATE RLS POLICIES
-- ----------------------------------------------------------------------------

-- Policy 1: Allow public users to view only active services
CREATE POLICY "Allow public read access to active services"
ON public.services
FOR SELECT
TO public
USING (is_active = true);

-- Policy 2: Allow authenticated users full CRUD access to all services
CREATE POLICY "Allow authenticated users full access to services"
ON public.services
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- ----------------------------------------------------------------------------
-- 4. CREATE INDEXES FOR PERFORMANCE
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_services_is_active ON public.services(is_active);
CREATE INDEX IF NOT EXISTS idx_services_display_order ON public.services(display_order);
CREATE INDEX IF NOT EXISTS idx_services_category ON public.services(category);

-- ----------------------------------------------------------------------------
-- 5. OPTIONAL: INSERT SAMPLE DATA (Comment out if not needed)
-- ----------------------------------------------------------------------------
-- Uncomment the lines below to insert sample services for testing

/*
INSERT INTO public.services (title, description, category, form_link, is_active, display_order, image_url) VALUES
('Soil Analysis Service', 'Comprehensive soil testing for pH levels, nutrient content, and soil composition. Get detailed reports for better crop management.', 'analysis', 'https://forms.google.com/your-soil-analysis-form', true, 1, 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=800'),
('Research Consulting', 'Expert research advisory services for agricultural studies, data analysis, and project planning.', 'consulting', 'https://forms.google.com/your-consulting-form', true, 2, 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800'),
('Agricultural Training', 'Hands-on training programs for farmers on modern agricultural techniques, pest management, and sustainable farming.', 'training', 'https://forms.google.com/your-training-form', true, 3, 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=800'),
('Seed Quality Testing', 'Professional seed viability and quality testing services to ensure optimal germination rates.', 'analysis', 'https://forms.google.com/your-seed-testing-form', true, 4, 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800'),
('Crop Disease Diagnosis', 'Expert diagnosis and treatment recommendations for various crop diseases and pest infestations.', 'research', 'https://forms.google.com/your-diagnosis-form', true, 5, 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=800');
*/

-- ----------------------------------------------------------------------------
-- SETUP COMPLETE!
-- ----------------------------------------------------------------------------
-- The services table is now ready to use.
-- 
-- Next steps:
-- 1. Navigate to /services-management in your admin panel
-- 2. Add your services with Google Form links
-- 3. View them on the public /services page
-- 
-- For more information, see SERVICES_MODULE_DOCUMENTATION.md
-- ============================================================================
