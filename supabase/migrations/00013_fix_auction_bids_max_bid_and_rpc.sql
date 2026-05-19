-- Add max_bid and is_auto columns for auto-bid feature
ALTER TABLE auction_bids
  ADD COLUMN IF NOT EXISTS max_bid numeric;

ALTER TABLE auction_bids
  ADD COLUMN IF NOT EXISTS is_auto boolean NOT NULL DEFAULT false;

-- Update place_bid RPC with improved error handling and max_bid support
CREATE OR REPLACE FUNCTION place_bid(
  p_auction_id uuid,
  p_bidder_id uuid,
  p_amount numeric,
  p_max_bid numeric DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_auction auctions%ROWTYPE;
  v_bid_id uuid;
BEGIN
  SELECT * INTO v_auction FROM auctions WHERE id = p_auction_id FOR UPDATE;

  IF NOT FOUND THEN RETURN jsonb_build_object('error', 'Auction not found'); END IF;
  IF v_auction.status <> 'active' THEN RETURN jsonb_build_object('error', 'Auction is not active'); END IF;
  IF now() > v_auction.end_time THEN RETURN jsonb_build_object('error', 'Auction has ended'); END IF;
  IF p_amount <= COALESCE(v_auction.current_bid, v_auction.starting_bid - 1) THEN
    RETURN jsonb_build_object('error', 'Bid must be higher than current bid');
  END IF;
  IF p_amount < v_auction.starting_bid THEN
    RETURN jsonb_build_object('error', 'Bid must be at least the starting bid');
  END IF;

  INSERT INTO auction_bids (auction_id, bidder_id, amount, max_bid, is_auto)
  VALUES (p_auction_id, p_bidder_id, p_amount, p_max_bid, false)
  RETURNING id INTO v_bid_id;

  UPDATE auctions SET current_bid = p_amount, updated_at = now() WHERE id = p_auction_id;

  RETURN jsonb_build_object('success', true, 'bid_id', v_bid_id, 'amount', p_amount);
END;
$$;