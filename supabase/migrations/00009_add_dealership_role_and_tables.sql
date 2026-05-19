
-- 1. Add 'dealership' to user_role enum
ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'dealership';

-- 2. dealer_profiles: extra info for dealership users
CREATE TABLE public.dealer_profiles (
  id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  dealership_name text NOT NULL DEFAULT '',
  logo_url text,
  address text,
  city text,
  phone text,
  description text,
  is_suspended boolean NOT NULL DEFAULT false,
  suspended_at timestamptz,
  suspended_by uuid REFERENCES public.profiles(id),
  suspension_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dealer_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dealers view own profile" ON dealer_profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "Dealers update own profile" ON dealer_profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "Admins manage dealer profiles" ON dealer_profiles FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'admin');

-- 3. dealer_leads: customer inquiries assigned to dealership
CREATE TABLE public.dealer_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dealer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  car_id uuid REFERENCES public.cars(id) ON DELETE SET NULL,
  customer_name text NOT NULL DEFAULT '',
  customer_email text,
  customer_phone text,
  source text NOT NULL DEFAULT 'inquiry',
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','qualified','converted','lost')),
  assigned_to uuid REFERENCES public.profiles(id),
  notes text,
  next_followup_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dealer_leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dealers view own leads" ON dealer_leads FOR SELECT TO authenticated USING (dealer_id = auth.uid());
CREATE POLICY "Dealers manage own leads" ON dealer_leads FOR ALL TO authenticated USING (dealer_id = auth.uid());
CREATE POLICY "Admins view all leads" ON dealer_leads FOR SELECT TO authenticated USING (get_user_role(auth.uid()) = 'admin');

-- 4. dealer_lead_notes: communication history per lead
CREATE TABLE public.dealer_lead_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.dealer_leads(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dealer_lead_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dealers access own lead notes" ON dealer_lead_notes FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM dealer_leads WHERE dealer_leads.id = lead_id AND dealer_leads.dealer_id = auth.uid()));

-- 5. dealer_tasks: follow-up tasks
CREATE TABLE public.dealer_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dealer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lead_id uuid REFERENCES public.dealer_leads(id) ON DELETE SET NULL,
  assigned_to uuid REFERENCES public.profiles(id),
  title text NOT NULL,
  description text,
  due_at timestamptz,
  is_completed boolean NOT NULL DEFAULT false,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dealer_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dealers manage own tasks" ON dealer_tasks FOR ALL TO authenticated USING (dealer_id = auth.uid());

-- 6. dealer_quotes: price quotes
CREATE TABLE public.dealer_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dealer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lead_id uuid REFERENCES public.dealer_leads(id) ON DELETE SET NULL,
  car_id uuid REFERENCES public.cars(id) ON DELETE SET NULL,
  customer_name text NOT NULL DEFAULT '',
  listed_price numeric NOT NULL DEFAULT 0,
  offered_price numeric NOT NULL DEFAULT 0,
  valid_until date,
  notes text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','accepted','rejected','expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dealer_quotes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dealers manage own quotes" ON dealer_quotes FOR ALL TO authenticated USING (dealer_id = auth.uid());

-- 7. dealer_sales: completed transactions
CREATE TABLE public.dealer_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dealer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  car_id uuid REFERENCES public.cars(id) ON DELETE SET NULL,
  lead_id uuid REFERENCES public.dealer_leads(id) ON DELETE SET NULL,
  customer_name text NOT NULL DEFAULT '',
  customer_email text,
  customer_phone text,
  sale_price numeric NOT NULL DEFAULT 0,
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending','partial','paid')),
  sale_date date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dealer_sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dealers manage own sales" ON dealer_sales FOR ALL TO authenticated USING (dealer_id = auth.uid());
CREATE POLICY "Admins view all sales" ON dealer_sales FOR SELECT TO authenticated USING (get_user_role(auth.uid()) = 'admin');

-- 8. dealer_documents: uploaded docs
CREATE TABLE public.dealer_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dealer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sale_id uuid REFERENCES public.dealer_sales(id) ON DELETE SET NULL,
  name text NOT NULL,
  file_url text NOT NULL,
  file_type text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dealer_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dealers manage own documents" ON dealer_documents FOR ALL TO authenticated USING (dealer_id = auth.uid());

-- 9. dealer_messages: internal messaging
CREATE TABLE public.dealer_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dealer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id),
  recipient_id uuid NOT NULL REFERENCES public.profiles(id),
  subject text,
  content text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dealer_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users access own messages" ON dealer_messages FOR ALL TO authenticated
  USING (sender_id = auth.uid() OR recipient_id = auth.uid());

-- 10. dealer_appointments: scheduling
CREATE TABLE public.dealer_appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dealer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lead_id uuid REFERENCES public.dealer_leads(id) ON DELETE SET NULL,
  car_id uuid REFERENCES public.cars(id) ON DELETE SET NULL,
  customer_name text NOT NULL DEFAULT '',
  customer_phone text,
  type text NOT NULL DEFAULT 'test_drive' CHECK (type IN ('test_drive','inspection','meeting','other')),
  scheduled_at timestamptz NOT NULL,
  notes text,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dealer_appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dealers manage own appointments" ON dealer_appointments FOR ALL TO authenticated USING (dealer_id = auth.uid());

-- 11. dealer_activity_log: audit trail
CREATE TABLE public.dealer_activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dealer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  action text NOT NULL,
  entity_type text,
  entity_id text,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dealer_activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dealers view own activity" ON dealer_activity_log FOR SELECT TO authenticated USING (dealer_id = auth.uid());
CREATE POLICY "Dealers insert own activity" ON dealer_activity_log FOR INSERT TO authenticated WITH CHECK (dealer_id = auth.uid());
CREATE POLICY "Admins view all activity" ON dealer_activity_log FOR SELECT TO authenticated USING (get_user_role(auth.uid()) = 'admin');

-- 12. dealer_role_audit: track admin role assignments
CREATE TABLE public.dealer_role_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES public.profiles(id),
  target_user_id uuid NOT NULL REFERENCES public.profiles(id),
  action text NOT NULL CHECK (action IN ('assign','revoke','suspend','reactivate')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dealer_role_audit ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage role audit" ON dealer_role_audit FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'admin');

-- 13. homepage_sections: section order/visibility
CREATE TABLE public.homepage_sections (
  id text PRIMARY KEY,
  label text NOT NULL,
  is_visible boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.homepage_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read sections" ON homepage_sections FOR SELECT USING (true);
CREATE POLICY "Admins manage sections" ON homepage_sections FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'admin');

INSERT INTO public.homepage_sections (id, label, is_visible, sort_order) VALUES
  ('hero', 'Hero / Search', true, 0),
  ('featured_cars', 'Featured Cars', true, 1),
  ('latest_listings', 'Latest Listings', true, 2),
  ('browse_brand', 'Browse By Brand', true, 3),
  ('browse_body', 'Browse By Body Type', true, 4),
  ('why_choose', 'Why Choose ZY', true, 5),
  ('recently_viewed', 'Recently Viewed Cars', true, 6),
  ('blog', 'Blog / News', true, 7),
  ('mobile_app', 'Mobile App Promotion', true, 8),
  ('sell_cta', 'Sell Your Car CTA', true, 9);

-- 14. Add theme/section settings keys to site_settings
INSERT INTO public.site_settings (key, value)
VALUES
  ('theme_font_family', '"Inter"'),
  ('theme_border_radius', '"8"'),
  ('theme_button_shape', '"rounded"'),
  ('theme_default_mode', '"light"'),
  ('theme_secondary_color', '"#6B7280"'),
  ('theme_accent_color', '"#111827"')
ON CONFLICT (key) DO NOTHING;

-- 15. Enable realtime for dealer_leads, dealer_tasks, dealer_messages, dealer_appointments
ALTER PUBLICATION supabase_realtime ADD TABLE dealer_leads;
ALTER PUBLICATION supabase_realtime ADD TABLE dealer_tasks;
ALTER PUBLICATION supabase_realtime ADD TABLE dealer_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE dealer_appointments;
