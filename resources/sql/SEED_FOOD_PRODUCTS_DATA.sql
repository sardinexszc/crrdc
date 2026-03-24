-- ============================================================================
-- SEED DATA: Initial for-sale seeds and food products
-- Run AFTER SEED_FOOD_PRODUCTS_MIGRATION.sql
-- ============================================================================

-- ============================================================================
-- SEEDS — White Aromatic Rice
-- ============================================================================
INSERT INTO public.seeds (name, category, price_per_kg, price_per_half_cavan, price_per_cavan, stock, is_for_sale) VALUES
  ('CLS-1 (New)',     'white_aromatic', 55.00, 1375.00, 2750.00, 0, true),
  ('CLS-1 (Old)',     'white_aromatic', 52.00, 1300.00, 2600.00, 0, true),
  ('CL-1',           'white_aromatic', 55.00, 1375.00, 2750.00, 0, true),
  ('E9',             'white_aromatic', 53.00, 1325.00, 2650.00, 0, true),
  ('JM-2 (New)',     'white_aromatic', 52.00, 1300.00, 2600.00, 0, true),
  ('JM-2 (Old)',     'white_aromatic', 50.00, 1250.00, 2500.00, 0, true),
  ('Mixed white',    'white_aromatic', 45.00, 1125.00, 2250.00, 0, true);

-- ============================================================================
-- SEEDS — Pigmented Rice
-- ============================================================================
INSERT INTO public.seeds (name, category, price_per_kg, price_per_half_cavan, price_per_cavan, stock, is_for_sale) VALUES
  ('CLS-2',                        'pigmented', 55.00, 1375.00, 2750.00, 0, true),
  ('Mixed pigmented (New)',         'pigmented', 45.00, 1125.00, 2250.00, 0, true),
  ('Mixed pigmented (Old)',         'pigmented', 40.00, 1000.00, 2000.00, 0, true),
  ('Mixed white and pigmented',     'pigmented', 40.00, 1000.00, 2000.00, 0, true);

-- ============================================================================
-- SEEDS — Glutinous Rice
-- ============================================================================
INSERT INTO public.seeds (name, category, price_per_kg, price_per_half_cavan, price_per_cavan, stock, is_for_sale) VALUES
  ('Red (pigmented glutinous)', 'glutinous', 55.00, 1375.00, 2750.00, 0, true);

-- ============================================================================
-- SEEDS — Inbred Rice
-- ============================================================================
INSERT INTO public.seeds (name, category, price_per_kg, price_per_half_cavan, price_per_cavan, unit_label, stock, is_for_sale) VALUES
  ('222 Rice (New)',  'inbred', 50.00,   1250.00, 2500.00,  NULL,          0, true),
  ('222 Rice (Old)',  'inbred', 47.00,   1175.00, 2350.00,  NULL,          0, true),
  ('Darak',          'inbred',  8.00,    200.00,   400.00,  NULL,          0, true),
  ('Palay seeds',    'inbred', 40.00,    800.00,  1600.00,  '1600/40kg',   0, true),
  ('Dehulled rice',  'inbred', 62.50,   1562.50, 3125.00,  NULL,          0, true),
  ('Palay (rice paddy)', 'inbred', 25.00, 625.00, 1250.00, NULL,          0, true);

-- ============================================================================
-- SEEDS — Vegetable Seeds (per sachet or per kg)
-- ============================================================================
INSERT INTO public.seeds (name, category, price_per_unit, unit_label, stock, is_for_sale) VALUES
  ('Eggplant (Long purple)',       'vegetable', 15.00,  'per sachet (4g)',  0, true),
  ('Eggplant (Nueva Ecija green)', 'vegetable', 15.00,  'per sachet (4g)',  0, true),
  ('Hot pepper (Inokra)',          'vegetable', 15.00,  'per sachet (4g)',  0, true),
  ('Tomato',                       'vegetable', 15.00,  'per sachet (4g)',  0, true),
  ('Okra (Native white)',          'vegetable', 15.00,  'per sachet (10g)', 0, true),
  ('Okra (Smooth green)',          'vegetable', 15.00,  'per sachet (10g)', 0, true),
  ('Patola (Native)',              'vegetable', 15.00,  'per sachet (10g)', 0, true),
  ('Squash (San Leonardo)',        'vegetable', 15.00,  'per sachet (10g)', 0, true),
  ('Stringbeans (6009)',           'vegetable', 15.00,  'per sachet (10g)', 0, true),
  ('Upo (Tambuli)',                'vegetable', 15.00,  'per sachet (10g)', 0, true),
  ('Sigarilyas',                   'vegetable', 15.00,  'per sachet (10g)', 0, true),
  ('Corn (Sweet)',                 'vegetable', 120.00, 'per kg',           0, true),
  ('Corn (Cachupo)',               'vegetable', 120.00, 'per kg',           0, true),
  ('Peanut (Unshelled)',           'vegetable', 80.00,  'per kg',           0, true),
  ('Red rice (Milled)',            'vegetable', 55.00,  'per kg',           0, true),
  ('New soybean',                  'vegetable', 70.00,  'per kg',           0, true),
  ('Sunflower CLSF1',              'vegetable', 25.00,  'per 100g',         0, true),
  ('Mungbean',                     'vegetable', 70.00,  'per kg',           0, true),
  ('Peanut',                       'vegetable', 80.00,  'per kg',           0, true);

-- ============================================================================
-- FOOD PRODUCTS
-- ============================================================================
INSERT INTO public.food_products (name, category, price, stock, is_for_sale) VALUES
  ('Spried rice RTE',               'ready_to_eat_rice', 45.00,  0, true),
  ('Arroz Valenciana RTE',          'ready_to_eat_rice', 25.00,  0, true),
  ('Instant champorado',            'instant_meal',      60.00,  0, true),
  ('Sprice chips',                  'snack',             25.00,  0, true),
  ('Brown rice muffins',            'baked_good',        15.00,  0, true),
  ('Brown rice biscuit',            'baked_good',        80.00,  0, true),
  ('Rice wine sprouted 375ml',      'beverage',         200.00,  0, true),
  ('Rice wine pineapple 375ml',     'beverage',         200.00,  0, true),
  ('Rice wine pomelo 375ml',        'beverage',         200.00,  0, true),
  ('Rice wine passion fruit 375ml', 'beverage',         200.00,  0, true),
  ('Nutribar nutty',                'snack_bar',         35.00,  0, true),
  ('Nutribar fruity',               'snack_bar',         35.00,  0, true),
  ('Rice crunch',                   'snack',             55.00,  0, true);
