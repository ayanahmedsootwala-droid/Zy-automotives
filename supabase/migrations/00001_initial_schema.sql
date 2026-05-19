
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- User roles enum
CREATE TYPE public.user_role AS ENUM ('user', 'admin');

-- Car status enum
CREATE TYPE public.car_status AS ENUM ('active', 'sold', 'reserved', 'pending', 'rejected', 'draft');

-- Listing source enum
CREATE TYPE public.listing_source AS ENUM ('admin', 'user');

-- Fuel type enum
CREATE TYPE public.fuel_type AS ENUM ('petrol', 'diesel', 'hybrid', 'electric', 'cng', 'lpg');

-- Transmission enum
CREATE TYPE public.transmission_type AS ENUM ('automatic', 'manual', 'cvt', 'dct');

-- Body type enum
CREATE TYPE public.body_type AS ENUM ('suv', 'sedan', 'coupe', 'hatchback', 'pickup', 'crossover', 'minivan', 'convertible', 'wagon');

-- Assembly type enum
CREATE TYPE public.assembly_type AS ENUM ('local', 'imported');

-- Condition enum
CREATE TYPE public.car_condition AS ENUM ('new', 'used', 'certified');

-- Blog post status enum
CREATE TYPE public.blog_status AS ENUM ('draft', 'published', 'scheduled');

-- Inquiry status enum
CREATE TYPE public.inquiry_status AS ENUM ('pending', 'replied', 'closed');

-- =========================================
-- PROFILES TABLE
-- =========================================
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  phone text,
  full_name text,
  avatar_url text,
  role public.user_role NOT NULL DEFAULT 'user',
  is_banned boolean NOT NULL DEFAULT false,
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Auto-sync new users
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, phone, role)
  VALUES (NEW.id, NEW.email, NEW.phone, 'user'::public.user_role);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Helper to get user role
CREATE OR REPLACE FUNCTION get_user_role(uid uuid)
RETURNS user_role
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM profiles WHERE id = uid;
$$;

CREATE POLICY "Admins have full access to profiles" ON profiles
  FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'admin'::user_role);

CREATE POLICY "Users can view their own profile" ON profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id)
  WITH CHECK (role IS NOT DISTINCT FROM get_user_role(auth.uid()));

CREATE VIEW public_profiles AS
  SELECT id, full_name, avatar_url, role, is_verified FROM profiles;

-- =========================================
-- CAR BRANDS TABLE
-- =========================================
CREATE TABLE public.car_brands (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL UNIQUE,
  logo_url text,
  is_featured boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.car_brands ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read brands" ON car_brands FOR SELECT USING (true);
CREATE POLICY "Admin manage brands" ON car_brands FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'admin');

-- =========================================
-- CAR MODELS TABLE
-- =========================================
CREATE TABLE public.car_models (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  brand_id uuid NOT NULL REFERENCES public.car_brands(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.car_models ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read models" ON car_models FOR SELECT USING (true);
CREATE POLICY "Admin manage models" ON car_models FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'admin');

-- =========================================
-- CARS TABLE
-- =========================================
CREATE TABLE public.cars (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  brand_id uuid REFERENCES public.car_brands(id) ON DELETE SET NULL,
  model_id uuid REFERENCES public.car_models(id) ON DELETE SET NULL,
  variant text,
  year int NOT NULL,
  price numeric(12,2) NOT NULL,
  is_negotiable boolean NOT NULL DEFAULT false,
  mileage int NOT NULL DEFAULT 0,
  fuel_type public.fuel_type NOT NULL DEFAULT 'petrol',
  transmission public.transmission_type NOT NULL DEFAULT 'automatic',
  body_type public.body_type NOT NULL DEFAULT 'sedan',
  engine_size text,
  color text,
  registration_city text,
  assembly public.assembly_type NOT NULL DEFAULT 'local',
  condition public.car_condition NOT NULL DEFAULT 'used',
  vin text,
  description text,
  features text[],
  images text[] NOT NULL DEFAULT '{}',
  video_url text,
  status public.car_status NOT NULL DEFAULT 'pending',
  source public.listing_source NOT NULL DEFAULT 'admin',
  seller_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_featured boolean NOT NULL DEFAULT false,
  is_certified boolean NOT NULL DEFAULT false,
  is_dealer boolean NOT NULL DEFAULT false,
  view_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.cars ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION can_view_car(car_status public.car_status, seller_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER SET search_path = public
AS $$
  SELECT car_status = 'active' 
    OR get_user_role(auth.uid()) = 'admin'
    OR seller_id = auth.uid();
$$;

CREATE POLICY "Public can view active cars" ON cars
  FOR SELECT USING (can_view_car(status, seller_id));

CREATE POLICY "Admin full access to cars" ON cars
  FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'admin');

CREATE POLICY "Sellers can insert own cars" ON cars
  FOR INSERT TO authenticated
  WITH CHECK (seller_id = auth.uid());

CREATE POLICY "Sellers can update own pending cars" ON cars
  FOR UPDATE TO authenticated
  USING (seller_id = auth.uid() AND status IN ('pending', 'draft', 'rejected'));

-- =========================================
-- WISHLISTS TABLE
-- =========================================
CREATE TABLE public.wishlists (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  car_id uuid NOT NULL REFERENCES public.cars(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, car_id)
);

ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own wishlist" ON wishlists
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- =========================================
-- INQUIRIES TABLE
-- =========================================
CREATE TABLE public.inquiries (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  car_id uuid NOT NULL REFERENCES public.cars(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  sender_name text NOT NULL,
  sender_email text NOT NULL,
  sender_phone text,
  message text NOT NULL,
  inquiry_type text NOT NULL DEFAULT 'general',
  status public.inquiry_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can submit inquiry" ON inquiries
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Users view own inquiries" ON inquiries
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admin full access to inquiries" ON inquiries
  FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'admin');

-- =========================================
-- BLOG POSTS TABLE
-- =========================================
CREATE TABLE public.blog_posts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  excerpt text,
  content text NOT NULL,
  cover_image text,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status public.blog_status NOT NULL DEFAULT 'draft',
  tags text[],
  meta_title text,
  meta_description text,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read published blogs" ON blog_posts
  FOR SELECT USING (status = 'published');
CREATE POLICY "Admin full access to blogs" ON blog_posts
  FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'admin');

-- =========================================
-- TESTIMONIALS TABLE
-- =========================================
CREATE TABLE public.testimonials (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  role text,
  content text NOT NULL,
  rating int NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  avatar_url text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read active testimonials" ON testimonials
  FOR SELECT USING (is_active = true);
CREATE POLICY "Admin manage testimonials" ON testimonials
  FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'admin');

-- =========================================
-- COMPARE CARS (session-based, stored client-side reference)
-- =========================================

-- =========================================
-- SAVED SEARCHES TABLE
-- =========================================
CREATE TABLE public.saved_searches (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text,
  filters jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.saved_searches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own saved searches" ON saved_searches
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- =========================================
-- SITE SETTINGS (CMS)
-- =========================================
CREATE TABLE public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read site settings" ON site_settings FOR SELECT USING (true);
CREATE POLICY "Admin manage site settings" ON site_settings
  FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'admin');

-- =========================================
-- ENABLE REALTIME
-- =========================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.cars;
ALTER PUBLICATION supabase_realtime ADD TABLE public.inquiries;

-- =========================================
-- INDEXES FOR PERFORMANCE
-- =========================================
CREATE INDEX idx_cars_status ON cars(status);
CREATE INDEX idx_cars_brand_id ON cars(brand_id);
CREATE INDEX idx_cars_body_type ON cars(body_type);
CREATE INDEX idx_cars_price ON cars(price);
CREATE INDEX idx_cars_year ON cars(year);
CREATE INDEX idx_cars_is_featured ON cars(is_featured);
CREATE INDEX idx_cars_created_at ON cars(created_at DESC);
CREATE INDEX idx_wishlists_user_id ON wishlists(user_id);
CREATE INDEX idx_inquiries_car_id ON inquiries(car_id);
CREATE INDEX idx_blog_posts_status ON blog_posts(status);
CREATE INDEX idx_blog_posts_slug ON blog_posts(slug);
