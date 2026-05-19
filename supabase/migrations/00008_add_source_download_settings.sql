
INSERT INTO site_settings (key, value)
VALUES
  ('feature_source_download', '"true"'::jsonb),
  ('source_download_url', '""'::jsonb)
ON CONFLICT (key) DO NOTHING;
