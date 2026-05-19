-- Dealership team members table
CREATE TABLE dealership_team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dealer_id uuid NOT NULL REFERENCES dealer_profiles(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'staff' CHECK (role IN ('owner','manager','sales','staff')),
  permissions jsonb NOT NULL DEFAULT '{
    "view_listings": true,
    "edit_listings": false,
    "delete_listings": false,
    "view_inquiries": true,
    "respond_inquiries": false,
    "view_analytics": false,
    "manage_team": false
  }'::jsonb,
  invited_by uuid REFERENCES profiles(id),
  joined_at timestamptz DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (dealer_id, profile_id)
);

ALTER TABLE dealership_team_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_all_team" ON dealership_team_members
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "dealer_view_own_team" ON dealership_team_members
  FOR SELECT TO authenticated
  USING (
    dealer_id IN (
      SELECT dealer_id FROM dealership_team_members
      WHERE profile_id = auth.uid() AND role IN ('owner','manager')
    )
  );

CREATE POLICY "member_view_self" ON dealership_team_members
  FOR SELECT TO authenticated
  USING (profile_id = auth.uid());

-- Dealership performance metrics (monthly snapshots)
CREATE TABLE dealership_performance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dealer_id uuid NOT NULL REFERENCES dealer_profiles(id) ON DELETE CASCADE,
  month date NOT NULL,
  total_listings int NOT NULL DEFAULT 0,
  active_listings int NOT NULL DEFAULT 0,
  sold_listings int NOT NULL DEFAULT 0,
  total_inquiries int NOT NULL DEFAULT 0,
  avg_response_time_hours numeric,
  total_revenue numeric DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (dealer_id, month)
);

ALTER TABLE dealership_performance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_all_perf" ON dealership_performance
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "dealer_view_own_perf" ON dealership_performance
  FOR SELECT TO authenticated
  USING (
    dealer_id IN (
      SELECT dealer_id FROM dealership_team_members WHERE profile_id = auth.uid()
    )
  );