-- Database Setup Script for CRRDC Content Management
-- Run this script in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create hero_section table
CREATE TABLE IF NOT EXISTS public.hero_section (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  main_heading text NOT NULL,
  subtitle text,
  primary_button_text character varying,
  primary_button_link character varying,
  secondary_button_text character varying,
  secondary_button_link character varying,
  stat1_number character varying,
  stat1_label character varying,
  stat2_number character varying,
  stat2_label character varying,
  background_image_url text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT hero_section_pkey PRIMARY KEY (id)
);

-- Create about_section table
CREATE TABLE IF NOT EXISTS public.about_section (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  section_title character varying NOT NULL,
  first_paragraph text,
  second_paragraph text,
  stat1_number character varying,
  stat1_label character varying,
  stat2_number character varying,
  stat2_label character varying,
  stat3_number character varying,
  stat3_label character varying,
  logo_image_url text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT about_section_pkey PRIMARY KEY (id)
);

-- Create mission_vision table
CREATE TABLE IF NOT EXISTS public.mission_vision (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  section_title character varying NOT NULL,
  mission_statement text,
  vision_statement text,
  divisions text[],
  rd_facilities text[],
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT mission_vision_pkey PRIMARY KEY (id)
);

-- Create impact_section table
CREATE TABLE IF NOT EXISTS public.impact_section (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  section_title character varying NOT NULL,
  section_description text,
  impact_cards jsonb,
  stats_section jsonb,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT impact_section_pkey PRIMARY KEY (id)
);

-- Create activities table
CREATE TABLE IF NOT EXISTS public.activities (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  category_tag character varying NOT NULL,
  card_title character varying NOT NULL,
  description text,
  image_url text,
  learn_more_link character varying,
  display_order integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT activities_pkey PRIMARY KEY (id)
);

-- Create contact_section table
CREATE TABLE IF NOT EXISTS public.contact_section (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  section_title character varying NOT NULL,
  description text,
  address_title character varying,
  full_address text,
  phone_label character varying,
  phone_number character varying,
  email_address character varying,
  facebook_url text,
  twitter_url text,
  instagram_url text,
  linkedin_url text,
  youtube_url text,
  map_embed_url text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT contact_section_pkey PRIMARY KEY (id)
);

-- Create cta_section table
CREATE TABLE IF NOT EXISTS public.cta_section (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  main_heading character varying NOT NULL,
  description text,
  button1_text character varying,
  button1_link character varying,
  button2_text character varying,
  button2_link character varying,
  button3_text character varying,
  button3_link character varying,
  background_image_url text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT cta_section_pkey PRIMARY KEY (id)
);

-- Insert default data for each section
INSERT INTO public.hero_section (
  main_heading, subtitle, primary_button_text, primary_button_link, 
  secondary_button_text, secondary_button_link, is_active
) VALUES (
  'Welcome to CRRDC', 'Leading research and development in agriculture', 
  'Learn More', '#about', 'Contact Us', '#contact', true
) ON CONFLICT DO NOTHING;

INSERT INTO public.about_section (
  section_title, first_paragraph, second_paragraph, 
  stat1_number, stat1_label, stat2_number, stat2_label, 
  stat3_number, stat3_label, is_active
) VALUES (
  'About CRRDC', 
  'The Central Luzon State University Research and Development Center (CRRDC) is committed to excellence in research and development.',
  'We focus on sustainable agriculture and innovative solutions for the farming community.',
  '25+', 'Years of Excellence', '150+', 'Dedicated Staff', '500+', 'Projects Completed', true
) ON CONFLICT DO NOTHING;

INSERT INTO public.mission_vision (
  section_title, mission_statement, vision_statement, 
  divisions, rd_facilities, is_active
) VALUES (
  'Program Components',
  'To develop packages of appropriate technologies, processes, and systems adaptive to sustainable agro-industrial production.',
  'To serve as a continuing source of appropriate technologies, knowledge, information systems, management schemes, and services highlighting the University''s uniqueness in agriculture, fisheries, and environment that meet the needs of agro-industrializing communities.',
  ARRAY['Crop Management Division', 'Farm Resources and Post-harvest Division', 'Information and Communication Division', 'Plant Breeding and Genetic Resources Division'],
  ARRAY['Agro-biological Research Laboratory', 'Biomass Bioenergy and Environmental Science Research Laboratory', 'Crop Pest and Disease Diagnostic Laboratory', 'Engineering Makerspace (e-Makerspace)', 'Food Product and Development Laboratory'],
  true
) ON CONFLICT DO NOTHING;

INSERT INTO public.impact_section (
  section_title, section_description, impact_cards, stats_section, is_active
) VALUES (
  'Our Impact',
  'Transforming lives and landscapes through sustainable action',
  '[
    {
      "icon": "tree",
      "title": "Reforestation",
      "description": "Restored 250,000 acres of degraded land through our community-led reforestation programs.",
      "highlight": "650,000+",
      "stat": "Trees Planted"
    },
    {
      "icon": "lightbulb",
      "title": "Clean Energy",
      "description": "Installed solar panels in 120 remote communities, providing clean energy to 15,000 households.",
      "highlight": "85%",
      "stat": "Reduction in Kerosene Use"
    },
    {
      "icon": "users",
      "title": "Community Training",
      "description": "Trained 3,500 farmers in sustainable agriculture techniques, increasing yields by 40% on average.",
      "highlight": "92%",
      "stat": "Adoption Rate"
    }
  ]',
  '{
    "title": "Our Progress in Numbers",
    "description": "We measure our success not just by projects completed, but by lives transformed and ecosystems restored.",
    "button_text": "Read Our Annual Report",
    "button_link": "#",
    "stats": [
      {"value": "85%", "label": "Project Success Rate"},
      {"value": "120+", "label": "Partner Communities"},
      {"value": "1.2M", "label": "Lives Impacted"},
      {"value": "15", "label": "Countries"}
    ]
  }',
  true
) ON CONFLICT DO NOTHING;

INSERT INTO public.activities (
  category_tag, card_title, description, image_url, learn_more_link, display_order, is_active
) VALUES (
  'Research', 'Agricultural Innovation', 'Leading research in sustainable farming practices', 
  '', '#', 1, true
) ON CONFLICT DO NOTHING;

INSERT INTO public.contact_section (
  section_title, description, address_title, full_address, 
  phone_label, phone_number, email_address, is_active
) VALUES (
  'Contact Us', 'Get in touch with our team', 'Main Office', 
  'Central Luzon State University, Science City of Muñoz, Nueva Ecija',
  'Phone', '+63 44 456 5241', 'crrdc@clsu.edu.ph', true
) ON CONFLICT DO NOTHING;

INSERT INTO public.cta_section (
  main_heading, description, button1_text, button1_link, is_active
) VALUES (
  'Ready to Make a Difference?', 'Join us in transforming agriculture through research and innovation.',
  'Get Started', '#contact', true
) ON CONFLICT DO NOTHING;
