import React, { useState, useEffect, useRef } from 'react';
import { Image as ImageIcon, Palette, ToggleLeft, Type, Upload, X, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/db/supabase';
import { invalidateSiteSettings } from '@/hooks/use-site-settings';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type SettingsMap = Record<string, string>;

const PRESET_HERO_IMAGES = [
  { label: 'Sports Car Night', url: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1920&q=80' },
  { label: 'Modern Highway', url: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=1920&q=80' },
  { label: 'Luxury Interior', url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1920&q=80' },
  { label: 'City Night Drive', url: 'https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=1920&q=80' },
  { label: 'White SUV', url: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=1920&q=80' },
  { label: 'Red Sports Car', url: 'https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?w=1920&q=80' },
];

function useSaveKey(settings: SettingsMap, onChange: (k: string, v: string) => void) {
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const save = async (key: string, value: string) => {
    setSavingKey(key);
    const { error } = await supabase.from('site_settings').upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    setSavingKey(null);
    if (!error) {
      onChange(key, value);
      invalidateSiteSettings();
      toast.success('Saved');
    } else {
      toast.error('Failed to save');
    }
  };

  return { savingKey, save };
}

// ─── Hero Image Tab ───────────────────────────────────────────
function HeroImageTab({ settings, setSettings }: { settings: SettingsMap; setSettings: React.Dispatch<React.SetStateAction<SettingsMap>>; }) {
  const { savingKey, save } = useSaveKey(settings, (k, v) => setSettings(s => ({ ...s, [k]: v })));
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const currentHero = settings['hero_image_url'] || '';

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5MB'); return; }
    setUploading(true);
    const ext = file.name.split('.').pop();
    const path = `hero/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('car-images').upload(path, file, { contentType: file.type, upsert: true });
    if (error) { toast.error('Upload failed: ' + error.message); setUploading(false); return; }
    const { data } = supabase.storage.from('car-images').getPublicUrl(path);
    setUploading(false);
    await save('hero_image_url', data.publicUrl);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Current preview */}
      <div>
        <Label className="text-sm font-normal text-muted-foreground mb-2 block">Current Hero Background</Label>
        <div className="relative aspect-video w-full max-w-xl rounded-xl overflow-hidden border border-border bg-muted">
          {currentHero ? (
            <img src={currentHero} alt="Hero" className="w-full h-full object-cover" />
          ) : (
            <div className="flex items-center justify-center h-full text-sm text-muted-foreground gap-2">
              <ImageIcon className="w-5 h-5" /> No hero image set
            </div>
          )}
        </div>
      </div>

      {/* Upload */}
      <div>
        <Label className="text-sm font-normal mb-2 block">Upload New Hero Image</Label>
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
        <Button variant="outline" className="gap-2" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
          <Upload className="w-4 h-4" />
          {uploading ? 'Uploading...' : 'Upload Image'}
        </Button>
        <p className="text-xs text-muted-foreground mt-1.5">Recommended: 1920×1080px, JPEG/WebP, under 5MB</p>
      </div>

      {/* URL input */}
      <div>
        <Label className="text-sm font-normal mb-1.5 block">Or paste image URL</Label>
        <div className="flex gap-2 max-w-xl">
          <Input
            value={settings['hero_image_url'] || ''}
            onChange={e => setSettings(s => ({ ...s, hero_image_url: e.target.value }))}
            placeholder="https://..."
            className="flex-1"
          />
          {settings['hero_image_url'] && (
            <Button variant="ghost" size="sm" className="h-9 w-9 p-0 shrink-0" onClick={() => setSettings(s => ({ ...s, hero_image_url: '' }))}>
              <X className="w-4 h-4" />
            </Button>
          )}
          <Button
            size="sm"
            className="h-9 px-4 shrink-0"
            onClick={() => save('hero_image_url', settings['hero_image_url'] || '')}
            disabled={savingKey === 'hero_image_url'}
          >
            {savingKey === 'hero_image_url' ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </div>

      {/* Presets */}
      <div>
        <Label className="text-sm font-normal mb-2 block">Quick Presets</Label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {PRESET_HERO_IMAGES.map(preset => (
            <button
              key={preset.url}
              onClick={() => save('hero_image_url', preset.url)}
              className={cn(
                'relative aspect-video rounded-lg overflow-hidden border-2 transition-all hover:opacity-90',
                currentHero === preset.url ? 'border-primary' : 'border-border'
              )}
            >
              <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 bg-black/60 px-2 py-1">
                <span className="text-white text-xs">{preset.label}</span>
              </div>
              {currentHero === preset.url && (
                <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                  <span className="text-white text-xs">✓</span>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Feature Toggles Tab ─────────────────────────────────────
const TOGGLES = [
  { key: 'feature_wishlist', label: 'Wishlist Button', desc: 'Allow users to save cars to their wishlist' },
  { key: 'feature_compare', label: 'Compare Feature', desc: 'Show the compare bar and compare buttons' },
  { key: 'feature_recently_viewed', label: 'Recently Viewed', desc: 'Display recently viewed cars on the homepage' },
  { key: 'feature_blog_section', label: 'Blog Section', desc: 'Show the latest blog posts section on the homepage' },
  { key: 'feature_sell_cta', label: 'Sell Car CTA', desc: 'Show the "Sell Your Car" call-to-action banner' },
  { key: 'feature_auctions', label: 'Live Auctions', desc: 'Enable the auctions page and show the Auctions link in main navigation' },
  { key: 'feature_source_download', label: 'Source Code Download', desc: 'Show a source code download button in the website footer' },
];

function FeatureTogglesTab({ settings, setSettings }: { settings: SettingsMap; setSettings: React.Dispatch<React.SetStateAction<SettingsMap>>; }) {
  const { save } = useSaveKey(settings, (k, v) => setSettings(s => ({ ...s, [k]: v })));

  const handleToggle = async (key: string, val: boolean) => {
    setSettings(s => ({ ...s, [key]: String(val) }));
    await save(key, String(val));
  };

  return (
    <div className="space-y-3 max-w-2xl">
      {TOGGLES.map(({ key, label, desc }) => {
        const enabled = settings[key] !== 'false';
        return (
          <div key={key} className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-4">
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">{label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
            </div>
            <Switch checked={enabled} onCheckedChange={v => handleToggle(key, v)} />
          </div>
        );
      })}
    </div>
  );
}

// ─── Text & Labels Tab ───────────────────────────────────────
const TEXT_FIELDS = [
  { key: 'hero_title', label: 'Hero Headline', placeholder: 'Find Your Perfect Drive', type: 'text' },
  { key: 'hero_subtitle', label: 'Hero Subtext', placeholder: 'Browse verified vehicles...', type: 'text' },
  { key: 'contact_phone', label: 'Phone Number', placeholder: '+92 300 000 0000', type: 'text' },
  { key: 'contact_email', label: 'Email Address', placeholder: 'info@zyautomobiles.com', type: 'email' },
  { key: 'whatsapp_number', label: 'WhatsApp Number', placeholder: '+923000000000', type: 'text' },
  { key: 'contact_address', label: 'Office Address', placeholder: 'Lahore, Pakistan', type: 'text' },
  { key: 'facebook_url', label: 'Facebook URL', placeholder: 'https://facebook.com/...', type: 'url' },
  { key: 'instagram_url', label: 'Instagram URL', placeholder: 'https://instagram.com/...', type: 'url' },
  { key: 'twitter_url', label: 'Twitter / X URL', placeholder: 'https://twitter.com/...', type: 'url' },
  { key: 'youtube_url', label: 'YouTube URL', placeholder: 'https://youtube.com/...', type: 'url' },
  { key: 'meta_title', label: 'Meta Title (SEO)', placeholder: 'ZY Automobiles', type: 'text' },
  { key: 'meta_description', label: 'Meta Description (SEO)', placeholder: 'Find and buy verified cars in Pakistan', type: 'text' },
  { key: 'github_repo_url', label: 'GitHub Repository URL', placeholder: 'https://github.com/owner/repo', type: 'url' },
  { key: 'github_branch', label: 'GitHub Default Branch', placeholder: 'main', type: 'text' },
  { key: 'source_download_url', label: 'Source Download URL (.zip)', placeholder: 'https://…/xyz-automobiles-v41.zip', type: 'url' },
];

function TextLabelsTab({ settings, setSettings }: { settings: SettingsMap; setSettings: React.Dispatch<React.SetStateAction<SettingsMap>>; }) {
  const { savingKey, save } = useSaveKey(settings, (k, v) => setSettings(s => ({ ...s, [k]: v })));

  return (
    <div className="space-y-4 max-w-2xl">
      {TEXT_FIELDS.map(({ key, label, placeholder, type }) => (
        <div key={key}>
          <Label className="text-sm font-normal text-muted-foreground">{label}</Label>
          <div className="flex gap-2 mt-1.5">
            <Input
              type={type}
              value={settings[key] || ''}
              placeholder={placeholder}
              onChange={e => setSettings(s => ({ ...s, [key]: e.target.value }))}
              className="flex-1 h-9"
              onKeyDown={e => e.key === 'Enter' && save(key, settings[key] || '')}
            />
            <Button
              size="sm"
              className="h-9 px-4 shrink-0"
              onClick={() => save(key, settings[key] || '')}
              disabled={savingKey === key}
            >
              {savingKey === key ? '…' : 'Save'}
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Theme Tab ───────────────────────────────────────────────
const COLOR_PRESETS = [
  { name: 'Crimson Red', value: '351 73% 38%' },
  { name: 'Royal Blue', value: '221 83% 43%' },
  { name: 'Emerald', value: '158 64% 38%' },
  { name: 'Amber', value: '43 96% 43%' },
  { name: 'Purple', value: '262 75% 48%' },
  { name: 'Slate', value: '215 28% 27%' },
];

function ThemeTab({ settings, setSettings }: { settings: SettingsMap; setSettings: React.Dispatch<React.SetStateAction<SettingsMap>>; }) {
  const { save } = useSaveKey(settings, (k, v) => setSettings(s => ({ ...s, [k]: v })));

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <p className="text-sm font-medium mb-1">Primary Color Presets</p>
        <p className="text-xs text-muted-foreground mb-4">Select an accent color that updates buttons and interactive elements across the site.</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {COLOR_PRESETS.map(preset => {
            const isActive = settings['theme_primary_color'] === preset.value;
            return (
              <button
                key={preset.value}
                onClick={() => save('theme_primary_color', preset.value)}
                className={cn(
                  'flex items-center gap-3 rounded-lg border-2 p-3 text-left transition-all hover:bg-muted/40',
                  isActive ? 'border-primary bg-primary/5' : 'border-border'
                )}
              >
                <div
                  className="w-8 h-8 rounded-full shrink-0"
                  style={{ backgroundColor: `hsl(${preset.value})` }}
                />
                <div>
                  <p className="text-sm font-medium">{preset.name}</p>
                  {isActive && <p className="text-xs text-muted-foreground">Active</p>}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 bg-muted/50 rounded-lg border border-border text-sm text-muted-foreground">
        <p className="font-medium text-foreground mb-1">Note on Theme Colors</p>
        <p>Color changes require a page refresh to take full effect. The current implementation stores the preference for future theme integration.</p>
      </div>
    </div>
  );
}

// ─── Main ────────────────────────────────────────────────────
export default function AdminSettings() {
  const [settings, setSettings] = useState<SettingsMap>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('site_settings').select('key, value').then(({ data }) => {
      if (data) {
        const map: SettingsMap = {};
        data.forEach((s: { key: string; value: unknown }) => {
          // Only handle flat string values; skip complex jsonb objects
          if (typeof s.value === 'string') {
            map[s.key] = s.value;
          } else if (s.value !== null && typeof s.value !== 'object') {
            map[s.key] = String(s.value);
          }
          // Complex objects (legacy CMS keys) are intentionally skipped
        });
        setSettings(map);
      }
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="p-4 md:p-6 lg:p-8 space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
      </div>
    );
  }

  const tabProps = { settings, setSettings };

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Settings & Customization</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Control site appearance, features, and content. Changes are applied live.</p>
      </div>

      <Tabs defaultValue="hero">
        <TabsList className="w-full md:w-auto flex-wrap h-auto gap-1">
          <TabsTrigger value="hero" className="gap-1.5 flex-1 md:flex-none">
            <ImageIcon className="w-3.5 h-3.5" /> Hero Image
          </TabsTrigger>
          <TabsTrigger value="features" className="gap-1.5 flex-1 md:flex-none">
            <ToggleLeft className="w-3.5 h-3.5" /> Features
          </TabsTrigger>
          <TabsTrigger value="text" className="gap-1.5 flex-1 md:flex-none">
            <Type className="w-3.5 h-3.5" /> Text & Labels
          </TabsTrigger>
          <TabsTrigger value="theme" className="gap-1.5 flex-1 md:flex-none">
            <Palette className="w-3.5 h-3.5" /> Theme
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <TabsContent value="hero"><HeroImageTab {...tabProps} /></TabsContent>
          <TabsContent value="features"><FeatureTogglesTab {...tabProps} /></TabsContent>
          <TabsContent value="text"><TextLabelsTab {...tabProps} /></TabsContent>
          <TabsContent value="theme"><ThemeTab {...tabProps} /></TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
