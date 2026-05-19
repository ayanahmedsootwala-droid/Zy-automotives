
-- Brand settings keys
INSERT INTO site_settings (key, value) VALUES
  ('brand_name', '"XYZ Automobiles"'),
  ('brand_logo_url', '""'),
  ('brand_favicon_url', '""'),
  ('hero_cta_primary', '"Browse Cars"'),
  ('hero_cta_secondary', '"Sell Your Car"')
ON CONFLICT (key) DO NOTHING;

-- SEO settings table
CREATE TABLE seo_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_key text NOT NULL UNIQUE,
  meta_title text,
  meta_description text,
  meta_keywords text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE seo_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read seo settings" ON seo_settings FOR SELECT USING (true);
CREATE POLICY "Admins manage seo settings" ON seo_settings FOR ALL USING (get_user_role(auth.uid()) = 'admin');

INSERT INTO seo_settings (page_key, meta_title, meta_description, meta_keywords) VALUES
  ('home', 'XYZ Automobiles — Pakistan''s Premium Car Marketplace', 'Find, compare and buy cars in Pakistan. Verified vehicles from trusted dealers.', 'cars, buy car, sell car, Pakistan, automotive'),
  ('inventory', 'Browse Cars — XYZ Automobiles', 'Search and filter thousands of verified car listings across Pakistan.', 'car listings, buy car, used cars, new cars'),
  ('car_detail', 'Car Details — XYZ Automobiles', 'Detailed specifications and photos for this vehicle listing.', 'car details, car specs, buy car'),
  ('blog', 'Blog & News — XYZ Automobiles', 'Latest automotive news, tips and guides from XYZ Automobiles.', 'car news, automotive blog, car tips')
ON CONFLICT (page_key) DO NOTHING;

-- Storage bucket for brand assets
INSERT INTO storage.buckets (id, name, public)
VALUES ('brand-assets', 'brand-assets', true)
ON CONFLICT (id) DO NOTHING;
