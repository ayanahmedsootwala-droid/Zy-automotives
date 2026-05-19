-- Add deposit_amount and streaming_url to auctions
ALTER TABLE auctions 
  ADD COLUMN deposit_amount numeric DEFAULT 0,
  ADD COLUMN streaming_url text;

-- Auction deposits table
CREATE TABLE auction_deposits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id uuid NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
  bidder_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount numeric NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','refunded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (auction_id, bidder_id)
);

ALTER TABLE auction_deposits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_all_deposits" ON auction_deposits
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "bidder_insert_deposit" ON auction_deposits
  FOR INSERT TO authenticated
  WITH CHECK (bidder_id = auth.uid());

CREATE POLICY "bidder_select_deposit" ON auction_deposits
  FOR SELECT TO authenticated
  USING (bidder_id = auth.uid());

ALTER PUBLICATION supabase_realtime ADD TABLE auction_deposits;