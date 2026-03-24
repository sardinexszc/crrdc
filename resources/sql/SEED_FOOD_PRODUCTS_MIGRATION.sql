-- ============================================================================
-- MIGRATION: Seed Inventory & Food Products Tables
-- Run this in your Supabase SQL Editor
-- ============================================================================

-- ============================================================================
-- TABLE: seeds
-- Managed by: marvin_estimada@clsu.edu.ph
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.seeds (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  name character varying NOT NULL,
  category character varying NOT NULL,
  -- Rice pricing columns (used for non-vegetable categories)
  price_per_kg numeric(10,2),
  price_per_half_cavan numeric(10,2),
  price_per_cavan numeric(10,2),
  -- Vegetable seed pricing columns
  price_per_unit numeric(10,2),
  unit_label character varying,
  -- Inventory
  stock integer NOT NULL DEFAULT 0,
  -- Visibility
  is_for_sale boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  -- Audit
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT seeds_pkey PRIMARY KEY (id)
);

-- ============================================================================
-- TABLE: food_products
-- Managed by: villaviza21252@clsu.edu.ph
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.food_products (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  name character varying NOT NULL,
  category character varying NOT NULL,
  price numeric(10,2) NOT NULL DEFAULT 0,
  stock integer NOT NULL DEFAULT 0,
  is_for_sale boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT food_products_pkey PRIMARY KEY (id)
);

-- ============================================================================
-- ROW LEVEL SECURITY: seeds
-- ============================================================================

ALTER TABLE public.seeds ENABLE ROW LEVEL SECURITY;

-- Public can read for-sale, active seeds (for public shop)
CREATE POLICY "Public can view for-sale seeds"
  ON public.seeds
  FOR SELECT
  USING (is_for_sale = true AND is_active = true);

-- Authenticated users can read all seeds (for admin/manager views)
CREATE POLICY "Authenticated can view all seeds"
  ON public.seeds
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Authenticated users can insert/update/delete seeds
CREATE POLICY "Authenticated can insert seeds"
  ON public.seeds
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated can update seeds"
  ON public.seeds
  FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated can delete seeds"
  ON public.seeds
  FOR DELETE
  USING (auth.role() = 'authenticated');

-- ============================================================================
-- ROW LEVEL SECURITY: food_products
-- ============================================================================

ALTER TABLE public.food_products ENABLE ROW LEVEL SECURITY;

-- Public can read for-sale, active food products (for public shop)
CREATE POLICY "Public can view for-sale food products"
  ON public.food_products
  FOR SELECT
  USING (is_for_sale = true AND is_active = true);

-- Authenticated users can read all food products
CREATE POLICY "Authenticated can view all food products"
  ON public.food_products
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Authenticated users can insert/update/delete food products
CREATE POLICY "Authenticated can insert food products"
  ON public.food_products
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated can update food products"
  ON public.food_products
  FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated can delete food products"
  ON public.food_products
  FOR DELETE
  USING (auth.role() = 'authenticated');

-- ============================================================================
-- AUTO-UPDATE updated_at TRIGGER
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER seeds_updated_at
  BEFORE UPDATE ON public.seeds
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER food_products_updated_at
  BEFORE UPDATE ON public.food_products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
