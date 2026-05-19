
CREATE TABLE car_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id uuid NOT NULL REFERENCES car_models(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_car_variants_model_id ON car_variants(model_id);

ALTER TABLE cars ADD COLUMN IF NOT EXISTS variant_id uuid REFERENCES car_variants(id) ON DELETE SET NULL;

ALTER PUBLICATION supabase_realtime ADD TABLE car_variants;
