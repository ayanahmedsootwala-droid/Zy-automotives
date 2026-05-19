
-- Create car-images storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'car-images',
  'car-images',
  true,
  5242880,
  ARRAY['image/jpeg','image/png','image/webp','image/gif']
);

-- Allow admins and authenticated users to upload
CREATE POLICY "Authenticated users can upload car images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'car-images');

-- Allow public to view
CREATE POLICY "Public can view car images"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'car-images');

-- Allow owners/admins to delete
CREATE POLICY "Authenticated users can delete car images"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'car-images');
