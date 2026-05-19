
-- Helper: check if uid owns the car and has dealership role
CREATE OR REPLACE FUNCTION can_dealer_manage_car(car_seller_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND id = car_seller_id
      AND role = 'dealership'
  );
$$;

-- Dealers can update their own cars regardless of status (they manage active inventory)
DROP POLICY IF EXISTS "Dealers can update own cars" ON cars;
CREATE POLICY "Dealers can update own cars" ON cars
FOR UPDATE
TO authenticated
USING (can_dealer_manage_car(seller_id));

-- Dealers can delete their own cars
DROP POLICY IF EXISTS "Dealers can delete own cars" ON cars;
CREATE POLICY "Dealers can delete own cars" ON cars
FOR DELETE
TO authenticated
USING (can_dealer_manage_car(seller_id));

-- Also ensure dealers can select their own cars (including drafts/pending not yet active)
DROP POLICY IF EXISTS "Dealers can view own cars" ON cars;
CREATE POLICY "Dealers can view own cars" ON cars
FOR SELECT
TO authenticated
USING (can_dealer_manage_car(seller_id));
