/**
 * AdminBrandSettings — admin page to manage site name, logo, and favicon.
 * All changes are saved to site_settings and applied globally in real time.
 */
import React, { useState, useEffect, useRef } from 'react';
import { Upload, Save, RotateCcw, Globe, Image as ImageIcon, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { invalidateSiteSettings } from '@/hooks/use-site-settings';

interface BrandData {
  brand_name: string;
  brand_logo_url: string;
  brand_favicon_url: string;
}

const DEFAULTS: BrandData = {
  brand_name: 'XYZ Automobiles',
  brand_logo_url: '',
  brand_favicon_url: '',
};

async function uploadAsset(file: File, path: string): Promise<string> {
  const { error } = await supabase.storage.from('brand-assets').upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw error;
  const { data } = supabase.storage.from('brand-assets').getPublicUrl(path);
  return data.publicUrl;
}

export default function AdminBrandSettings() {
  const [data, setData] = useState<BrandData>(DEFAULTS);
  const [saving, setSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [faviconUploading, setFaviconUploading] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const faviconRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const load = async () => {
      const { data: rows } = await supabase
        .from('site_settings')
        .select('key,value')
        .in('key', ['brand_name', 'brand_logo_url', 'brand_favicon_url']);
      if (rows) {
        const map: Partial<BrandData> = {};
        rows.forEach((r: { key: string; value: string }) => {
          (map as Record<string, string>)[r.key] = typeof r.value === 'string' ? r.value : '';
        });
        setData(d => ({ ...d, ...map }));
      }
    };
    load();
  }, []);

  const upsert = async (key: string, value: string) => {
    await supabase.from('site_settings').upsert({ key, value: JSON.stringify(value) }, { onConflict: 'key' });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await Promise.all([
        upsert('brand_name', data.brand_name),
        upsert('brand_logo_url', data.brand_logo_url),
        upsert('brand_favicon_url', data.brand_favicon_url),
      ]);
      invalidateSiteSettings();
      toast.success('Brand settings saved and applied site-wide.');
    } catch {
      toast.error('Failed to save brand settings');
    }
    setSaving(false);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please upload an image file'); return; }
    setLogoUploading(true);
    try {
      const url = await uploadAsset(file, `logo-${Date.now()}.${file.name.split('.').pop()}`);
      setData(d => ({ ...d, brand_logo_url: url }));
      toast.success('Logo uploaded');
    } catch { toast.error('Logo upload failed'); }
    setLogoUploading(false);
  };

  const handleFaviconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please upload an image file (PNG/ICO/SVG)'); return; }
    setFaviconUploading(true);
    try {
      const url = await uploadAsset(file, `favicon-${Date.now()}.${file.name.split('.').pop()}`);
      setData(d => ({ ...d, brand_favicon_url: url }));
      toast.success('Favicon uploaded');
    } catch { toast.error('Favicon upload failed'); }
    setFaviconUploading(false);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Brand Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">Customize your site name, logo, and favicon. Changes apply site-wide instantly.</p>
      </div>

      {/* Site Name */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <Globe className="w-4 h-4 text-primary" /> Site / Brand Name
          </CardTitle>
          <CardDescription>Displayed in the browser title, header, footer, and emails.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="brand-name">Brand Name</Label>
            <Input
              id="brand-name"
              value={data.brand_name}
              onChange={e => setData(d => ({ ...d, brand_name: e.target.value }))}
              placeholder="XYZ Automobiles"
              className="max-w-sm"
            />
          </div>
        </CardContent>
      </Card>

      {/* Logo */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-primary" /> Site Logo
          </CardTitle>
          <CardDescription>Shown in the navigation header and footer. Recommended: transparent PNG, min 200×60px.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-6">
            {/* Preview */}
            <div className="w-48 h-20 rounded-lg border border-border bg-muted flex items-center justify-center overflow-hidden shrink-0">
              {data.brand_logo_url ? (
                <img src={data.brand_logo_url} alt="Logo preview" className="max-w-full max-h-full object-contain p-2" />
              ) : (
                <span className="text-muted-foreground text-xs">No logo yet</span>
              )}
            </div>
            <div className="space-y-2 flex-1">
              <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
              <Button
                variant="outline"
                size="sm"
                onClick={() => logoRef.current?.click()}
                disabled={logoUploading}
                className="gap-2"
              >
                <Upload className="w-3.5 h-3.5" />
                {logoUploading ? 'Uploading…' : 'Upload Logo'}
              </Button>
              <div className="space-y-1">
                <Label htmlFor="logo-url" className="text-xs text-muted-foreground">Or paste URL</Label>
                <Input
                  id="logo-url"
                  value={data.brand_logo_url}
                  onChange={e => setData(d => ({ ...d, brand_logo_url: e.target.value }))}
                  placeholder="https://…"
                  className="text-xs"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Favicon */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <Star className="w-4 h-4 text-primary" /> Favicon
          </CardTitle>
          <CardDescription>The small icon shown in browser tabs. Recommended: 32×32px PNG or ICO.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-6">
            {/* Preview */}
            <div className="w-16 h-16 rounded-lg border border-border bg-muted flex items-center justify-center overflow-hidden shrink-0">
              {data.brand_favicon_url ? (
                <img src={data.brand_favicon_url} alt="Favicon preview" className="w-8 h-8 object-contain" />
              ) : (
                <span className="text-muted-foreground text-xs text-center">None</span>
              )}
            </div>
            <div className="space-y-2 flex-1">
              <input ref={faviconRef} type="file" accept="image/png,image/x-icon,image/svg+xml" className="hidden" onChange={handleFaviconUpload} />
              <Button
                variant="outline"
                size="sm"
                onClick={() => faviconRef.current?.click()}
                disabled={faviconUploading}
                className="gap-2"
              >
                <Upload className="w-3.5 h-3.5" />
                {faviconUploading ? 'Uploading…' : 'Upload Favicon'}
              </Button>
              <div className="space-y-1">
                <Label htmlFor="fav-url" className="text-xs text-muted-foreground">Or paste URL</Label>
                <Input
                  id="fav-url"
                  value={data.brand_favicon_url}
                  onChange={e => setData(d => ({ ...d, brand_favicon_url: e.target.value }))}
                  placeholder="https://…"
                  className="text-xs"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      <div className="flex gap-3">
        <Button onClick={handleSave} disabled={saving} className="gap-2">
          <Save className="w-4 h-4" />
          {saving ? 'Saving…' : 'Save Brand Settings'}
        </Button>
        <Button
          variant="outline"
          onClick={() => setData(DEFAULTS)}
          className="gap-2"
        >
          <RotateCcw className="w-4 h-4" /> Reset to Default
        </Button>
      </div>
    </div>
  );
}
