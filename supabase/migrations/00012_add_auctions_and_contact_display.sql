
-- ── contact_display on cars ────────────────────────────────────
ALTER TABLE cars
  ADD COLUMN contact_display text NOT NULL DEFAULT 'admin'
  CHECK (contact_display IN ('admin', 'dealer_owner'));

-- ── auctions ──────────────────────────────────────────────────
CREATE TYPE auction_status AS ENUM ('draft', 'scheduled', 'active', 'ended', 'cancelled');

CREATE TABLE auctions (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  car_id          uuid REFERENCES cars(id) ON DELETE SET NULL,
  title           text NOT NULL,
  description     text,
  images          text[] NOT NULL DEFAULT '{}',
  start_price     numeric(12,2) NOT NULL CHECK (start_price >= 0),
  reserve_price   numeric(12,2) CHECK (reserve_price IS NULL OR reserve_price >= start_price),
  current_bid     numeric(12,2),
  bid_increment   numeric(12,2) NOT NULL DEFAULT 1000 CHECK (bid_increment > 0),
  start_at        timestamptz NOT NULL,
  end_at          timestamptz NOT NULL CHECK (end_at > start_at),
  status          auction_status NOT NULL DEFAULT 'draft',
  winner_id       uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  winning_bid     numeric(12,2),
  created_by      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  -- car snapshot fields (used when car_id is NULL or for display)
  year            int,
  make            text,
  model           text,
  mileage         int,
  fuel_type       text,
  transmission    text,
  body_type       text,
  engine_size     text,
  color           text,
  registration_city text,
  assembly        text,
  condition       text,
  features        text[] DEFAULT '{}'
);

-- ── auction_bids ───────────────────────────────────────────────
CREATE TABLE auction_bids (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id    uuid NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
  bidder_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount        numeric(12,2) NOT NULL CHECK (amount > 0),
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ── auction_watchlist ──────────────────────────────────────────
CREATE TABLE auction_watchlist (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id    uuid NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (auction_id, user_id)
);

-- ── indexes ────────────────────────────────────────────────────
CREATE INDEX ON auctions(status);
CREATE INDEX ON auctions(end_at);
CREATE INDEX ON auction_bids(auction_id, created_at DESC);
CREATE INDEX ON auction_bids(bidder_id);
CREATE INDEX ON auction_watchlist(user_id);

-- ── auto-update updated_at ────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER auctions_updated_at
  BEFORE UPDATE ON auctions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── realtime ──────────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE auctions;
ALTER PUBLICATION supabase_realtime ADD TABLE auction_bids;

-- ── RLS ───────────────────────────────────────────────────────
ALTER TABLE auctions ENABLE ROW LEVEL SECURITY;
ALTER TABLE auction_bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE auction_watchlist ENABLE ROW LEVEL SECURITY;

-- Helper: is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Helper: can bid (auction active, not ended)
CREATE OR REPLACE FUNCTION can_bid_auction(p_auction_id uuid, p_amount numeric)
RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM auctions
    WHERE id = p_auction_id
      AND status = 'active'
      AND end_at > now()
      AND (current_bid IS NULL AND p_amount >= start_price
           OR current_bid IS NOT NULL AND p_amount >= current_bid + bid_increment)
  );
$$;

-- Auctions: public read for active/ended; admin full
CREATE POLICY "auctions_public_read" ON auctions
  FOR SELECT USING (status IN ('active', 'scheduled', 'ended'));

CREATE POLICY "auctions_admin_all" ON auctions
  FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Bids: public read; authenticated users insert if valid
CREATE POLICY "bids_public_read" ON auction_bids
  FOR SELECT USING (true);

CREATE POLICY "bids_insert_authenticated" ON auction_bids
  FOR INSERT TO authenticated
  WITH CHECK (
    bidder_id = auth.uid()
    AND can_bid_auction(auction_id, amount)
  );

-- Watchlist: user manages own
CREATE POLICY "watchlist_own" ON auction_watchlist
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ── place_bid RPC (atomic bid + update current_bid) ──────────
CREATE OR REPLACE FUNCTION place_bid(p_auction_id uuid, p_amount numeric)
RETURNS auction_bids LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_auction auctions;
  v_bid     auction_bids;
BEGIN
  -- Lock the auction row
  SELECT * INTO v_auction FROM auctions WHERE id = p_auction_id FOR UPDATE;

  IF v_auction.status != 'active' THEN
    RAISE EXCEPTION 'Auction is not active';
  END IF;
  IF v_auction.end_at <= now() THEN
    RAISE EXCEPTION 'Auction has ended';
  END IF;
  IF v_auction.current_bid IS NOT NULL AND p_amount < v_auction.current_bid + v_auction.bid_increment THEN
    RAISE EXCEPTION 'Bid too low. Minimum is %', v_auction.current_bid + v_auction.bid_increment;
  END IF;
  IF v_auction.current_bid IS NULL AND p_amount < v_auction.start_price THEN
    RAISE EXCEPTION 'Bid below starting price of %', v_auction.start_price;
  END IF;

  INSERT INTO auction_bids (auction_id, bidder_id, amount)
  VALUES (p_auction_id, auth.uid(), p_amount)
  RETURNING * INTO v_bid;

  UPDATE auctions SET current_bid = p_amount WHERE id = p_auction_id;

  RETURN v_bid;
END;
$$;

GRANT EXECUTE ON FUNCTION place_bid(uuid, numeric) TO authenticated;
