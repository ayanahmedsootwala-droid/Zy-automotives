
-- 1. Carousel brands table for admin-managed homepage brand carousel
CREATE TABLE carousel_brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  logo_url text,
  link_url text,
  sort_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE carousel_brands ENABLE ROW LEVEL SECURITY;

CREATE POLICY "carousel_brands_public_read" ON carousel_brands
  FOR SELECT USING (true);

CREATE POLICY "carousel_brands_admin_all" ON carousel_brands
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 2. Add hero_image_url to site_settings (value is jsonb so use a json string)
INSERT INTO site_settings (key, value) VALUES ('hero_image_url', '"https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1920&q=80"')
ON CONFLICT (key) DO NOTHING;

-- 3. Seed carousel_brands with popular brands for Pakistan market
INSERT INTO carousel_brands (name, logo_url, link_url, sort_order, is_active) VALUES
('Toyota',     'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e7/Toyota.svg/200px-Toyota.svg.png',                                                                  '/inventory?brand=Toyota', 1,  true),
('Honda',      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Honda_Logo.svg/200px-Honda_Logo.svg.png',                                                         '/inventory?brand=Honda', 2,  true),
('Suzuki',     'https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Suzuki_logo_2.svg/200px-Suzuki_logo_2.svg.png',                                                   '/inventory?brand=Suzuki', 3,  true),
('KIA',        'https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/Kia-logo.svg/200px-Kia-logo.svg.png',                                                             '/inventory?brand=KIA', 4,  true),
('Hyundai',    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Hyundai_Motor_Company_logo.svg/200px-Hyundai_Motor_Company_logo.svg.png',                         '/inventory?brand=Hyundai', 5,  true),
('MG',         'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/MG_Motor_logo.svg/200px-MG_Motor_logo.svg.png',                                                   '/inventory?brand=MG', 6,  true),
('Changan',    'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Changan_Automobile_Logo.svg/200px-Changan_Automobile_Logo.svg.png',                               '/inventory?brand=Changan', 7,  true),
('Haval',      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/72/Haval_logo.svg/200px-Haval_logo.svg.png',                                                         '/inventory?brand=Haval', 8,  true),
('BMW',        'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/BMW.svg/200px-BMW.svg.png',                                                                       '/inventory?brand=BMW', 9,  true),
('Mercedes-Benz','https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Mercedes-Logo.svg/200px-Mercedes-Logo.svg.png',                                                '/inventory?brand=Mercedes-Benz', 10, true),
('Audi',       'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/Audi-Logo_2016.svg/200px-Audi-Logo_2016.svg.png',                                                 '/inventory?brand=Audi', 11, true),
('Nissan',     'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Nissan_2020_logo.svg/200px-Nissan_2020_logo.svg.png',                                             '/inventory?brand=Nissan', 12, true),
('BYD',        'https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/BYD_logo_2023.svg/200px-BYD_logo_2023.svg.png',                                                   '/inventory?brand=BYD', 13, true),
('Chery',      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/38/Chery_logo_2020.svg/200px-Chery_logo_2020.svg.png',                                               '/inventory?brand=Chery', 14, true),
('Proton',     'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/Proton_Holdings_Logo.svg/200px-Proton_Holdings_Logo.svg.png',                                     '/inventory?brand=Proton', 15, true),
('Geely',      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/Geely_logo_%282014%29.svg/200px-Geely_logo_%282014%29.svg.png',                                   '/inventory?brand=Geely', 16, true);
