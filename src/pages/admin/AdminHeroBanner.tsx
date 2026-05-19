/**
 * AdminHeroBanner — manage the homepage hero section image, headline, and CTA text.
 */
import React, { useState, useEffect, useRef } from 'react';
import { Upload, Save, Image as ImageIcon, Type } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { invalidateSiteSettings } from '@/hooks/use-site-settings';

interface HeroData {
  hero_title: string;
  hero_subtitle: string;
  hero_image_url: string;
  hero_cta_primary: string;
  hero_cta_secondary: string;
}

const DEFAULTS: HeroData = {
  hero_title: 'Find Your Perfect Drive',
  hero_subtitle: 'Browse verified vehicles from trusted dealers and private sellers across Pakistan.',
  hero_image_url: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1920&q=80',
  hero_cta_primary: 'Browse Cars',
  hero_cta_secondary: 'Sell Your Car',
};

const KEYS = Object.keys(DEFAULTS) as (keyof HeroData)[];

export default function AdminHeroBanner() {
  const [data, setData] = useState<HeroData>(DEFAULTS);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const load = async () => {
      const { data: rows } = await supabase
        .from('site_settings')
        .select('key,value')
        .in('key', KEYS);
      if (rows) {
        const map: Partial<HeroData> = {};
        rows.forEach((r: { key: string; value: string }) => {
          if (KEYS.includes(r.key as keyof HeroData)) {
            (map as Record<string, string>)[r.key] = typeof r.value === 'string' ? r.value : '';
          }
        });
        setData(d => ({ ...d, ...map }));
      }
    };
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const upserts = KEYS.map(k =>
      supabase.from('site_settings').upsert({ key: k, value: JSON.stringify(data[k]) }, { onConflict: 'key' })
    );
    await Promise.all(upserts);
    invalidateSiteSettings();
    setSaving(false);
    toast.success('Hero banner settings saved');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please upload an image file'); return; }
    setUploading(true);
    try {
      const path = `hero-${Date.now()}.${file.name.split('.').pop()}`;
      const { error } = await supabase.storage.from('brand-assets').upload(path, file, { upsert: true });
      if (error) throw error;
      const { data: urlData } = supabase.storage.from('brand-assets').getPublicUrl(path);
      setData(d => ({ ...d, hero_image_url: urlData.publicUrl }));
      toast.success('Image uploaded');
    } catch { toast.error('Upload failed'); }
    setUploading(false);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Hero Banner</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Customize the homepage hero section — background image, headline, and CTA buttons.</p>
      </div>

      {/* Image */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-primary" /> Background Image
          </CardTitle>
          <CardDescription>Recommended: 1920×1080px, high-quality JPEG or WebP.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {data.hero_image_url && (
            <div className="aspect-video w-full rounded-lg overflow-hidden border border-border bg-muted">
              <img src={data.hero_image_url} alt="Hero preview" className="w-full h-full object-cover" />
            </div>
          )}
          <div className="flex gap-3 flex-wrap items-end">
            <div className="flex-1 min-w-0 space-y-1.5">
              <Label>Image URL</Label>
              <Input
                value={data.hero_image_url}
                onChange={e => setData(d => ({ ...d, hero_image_url: e.target.value }))}
                placeholder="https://…"
              />
            </div>
            <div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading} className="gap-2">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading…' : 'Upload'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Text */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <Type className="w-4 h-4 text-primary" /> Hero Text & CTAs
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Headline</Label>
            <Input
              value={data.hero_title}
              onChange={e => setData(d => ({ ...d, hero_title: e.target.value }))}
              placeholder="Find Your Perfect Drive"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Subtitle / Description</Label>
            <Textarea
              value={data.hero_subtitle}
              onChange={e => setData(d => ({ ...d, hero_subtitle: e.target.value }))}
              rows={2}
              placeholder="Browse verified vehicles…"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Primary CTA</Label>
              <Input
                value={data.hero_cta_primary}
                onChange={e => setData(d => ({ ...d, hero_cta_primary: e.target.value }))}
                placeholder="Browse Cars"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Secondary CTA</Label>
              <Input
                value={data.hero_cta_secondary}
                onChange={e => setData(d => ({ ...d, hero_cta_secondary: e.target.value }))}
                placeholder="Sell Your Car"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />
      <Button onClick={handleSave} disabled={saving} className="gap-2">
        <Save className="w-4 h-4" />
        {saving ? 'Saving…' : 'Save Hero Settings'}
      </Button>
    </div>
  );
}
