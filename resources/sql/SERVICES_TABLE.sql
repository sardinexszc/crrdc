-- Services Offered Table
-- This table stores information about services offered by the research center
CREATE TABLE public.services (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  title character varying NOT NULL,
  description text,
  category character varying,
  icon_url text,
  image_url text,
  form_link text NOT NULL, -- Google Form link for the service
  is_active boolean DEFAULT true,
  display_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT services_pkey PRIMARY KEY (id)
);

-- Add RLS policies
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

-- Allow public read access to active services
CREATE POLICY "Allow public read access to active services"
ON public.services
FOR SELECT
TO public
USING (is_active = true);

-- Allow authenticated users full access
CREATE POLICY "Allow authenticated users full access to services"
ON public.services
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Create index for better query performance
CREATE INDEX idx_services_is_active ON public.services(is_active);
CREATE INDEX idx_services_display_order ON public.services(display_order);
