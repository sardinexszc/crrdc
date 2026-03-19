-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.about_section (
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
CREATE TABLE public.activities (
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
CREATE TABLE public.activity_logs (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  action character varying NOT NULL,
  table_name character varying,
  record_id uuid,
  details jsonb,
  ip_address character varying,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT activity_logs_pkey PRIMARY KEY (id),
  CONSTRAINT activity_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id)
);
CREATE TABLE public.contact_section (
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
CREATE TABLE public.cta_section (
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
CREATE TABLE public.hero_section (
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
CREATE TABLE public.impact_section (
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
CREATE TABLE public.mission_vision (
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
CREATE TABLE public.order_items (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  order_id uuid,
  product_id uuid,
  product_name character varying NOT NULL,
  quantity integer NOT NULL,
  price numeric NOT NULL,
  subtotal numeric NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT order_items_pkey PRIMARY KEY (id),
  CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id),
  CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id)
);
CREATE TABLE public.orders (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  order_number character varying NOT NULL UNIQUE,
  customer_name character varying NOT NULL,
  customer_email character varying NOT NULL,
  customer_phone character varying,
  total_amount numeric NOT NULL,
  status character varying DEFAULT 'pending'::character varying,
  notes text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT orders_pkey PRIMARY KEY (id)
);
CREATE TABLE public.products (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  name character varying NOT NULL,
  description text,
  category character varying NOT NULL,
  price numeric NOT NULL,
  stock integer DEFAULT 0,
  image_url text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT products_pkey PRIMARY KEY (id)
);
CREATE TABLE public.system_backups (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  backup_name character varying NOT NULL,
  backup_type character varying,
  backup_size_mb numeric,
  backup_url text,
  status character varying DEFAULT 'completed'::character varying,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT system_backups_pkey PRIMARY KEY (id),
  CONSTRAINT system_backups_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id)
);
CREATE TABLE public.team_members (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  full_name character varying NOT NULL,
  position character varying NOT NULL,
  department character varying,
  email character varying,
  phone character varying,
  status character varying DEFAULT 'active'::character varying,
  qualifications text,
  bio text,
  avatar_url text,
  display_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  office_location text,
  CONSTRAINT team_members_pkey PRIMARY KEY (id)
);
CREATE TABLE public.user_settings (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  timezone character varying DEFAULT 'Asia/Manila'::character varying,
  language character varying DEFAULT 'en'::character varying,
  date_format character varying DEFAULT 'MM/DD/YYYY'::character varying,
  email_notifications boolean DEFAULT true,
  order_notifications boolean DEFAULT true,
  product_notifications boolean DEFAULT false,
  two_factor_enabled boolean DEFAULT false,
  auto_backup_enabled boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT user_settings_pkey PRIMARY KEY (id),
  CONSTRAINT user_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id)
);
CREATE TABLE public.users (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  email character varying NOT NULL UNIQUE,
  full_name character varying NOT NULL,
  phone character varying,
  role character varying DEFAULT 'user'::character varying,
  avatar_url text,
  is_active boolean DEFAULT true,
  last_login timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT users_pkey PRIMARY KEY (id)
);
CREATE TABLE public.documents (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  document_name character varying NOT NULL,
  document_type character varying NOT NULL,
  category character varying NOT NULL,
  status character varying DEFAULT 'pending'::character varying,
  file_link text,
  submitted_by character varying,
  uploader_info jsonb NOT NULL,
  notes text,
  hash character varying NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT documents_pkey PRIMARY KEY (id)
);
CREATE INDEX documents_category_idx ON public.documents(category);
CREATE INDEX documents_status_idx ON public.documents(status);
CREATE INDEX documents_hash_idx ON public.documents(hash);
CREATE INDEX documents_created_at_idx ON public.documents(created_at);

CREATE TABLE public.projects (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  project_title character varying NOT NULL,
  project_summary text,
  project_leader character varying NOT NULL,
  project_staff jsonb DEFAULT '[]'::jsonb,
  project_status character varying NOT NULL,
  funding_agency_name character varying NOT NULL,
  agency_status character varying NOT NULL,
  funding_amount numeric DEFAULT 0,
  terminal_report_status character varying DEFAULT 'not submitted'::character varying,
  publication jsonb DEFAULT '{"is_published":false}'::jsonb,
  ip_status character varying DEFAULT 'submitted application'::character varying,
  ip_category character varying DEFAULT 'patent'::character varying,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT projects_pkey PRIMARY KEY (id)
);
CREATE INDEX projects_project_status_idx ON public.projects(project_status);
CREATE INDEX projects_agency_status_idx ON public.projects(agency_status);
CREATE INDEX projects_ip_status_idx ON public.projects(ip_status);
CREATE INDEX projects_created_at_idx ON public.projects(created_at);