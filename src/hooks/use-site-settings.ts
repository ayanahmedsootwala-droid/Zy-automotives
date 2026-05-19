import { useState, useEffect } from 'react';
import { supabase } from '@/db/supabase';
import type { SiteSettings } from '@/types/types';

const DEFAULT_SETTINGS: SiteSettings = {
  contact_phone: '+92 300 000 0000',
  contact_email: 'info@xyzautomobiles.com',
  contact_address: 'Lahore, Pakistan',
  whatsapp_number: '+923000000000',
  facebook_url: '#',
  instagram_url: '#',
  twitter_url: '#',
  youtube_url: '#',
  hero_title: 'Find Your Perfect Drive',
  hero_subtitle: 'Browse verified vehicles from trusted dealers and private sellers across Pakistan.',
  hero_image_url: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1920&q=80',
  hero_cta_primary: 'Browse Cars',
  hero_cta_secondary: 'Sell Your Car',
  meta_title: 'XYZ Automobiles — Pakistan\'s Premium Car Marketplace',
  meta_description: 'Find, compare and buy cars in Pakistan. XYZ Automobiles — trusted automotive marketplace.',
  feature_wishlist: 'true',
  feature_compare: 'true',
  feature_recently_viewed: 'true',
  feature_blog_section: 'true',
  feature_sell_cta: 'true',
  feature_auctions: 'true',
  theme_primary_color: '',
  theme_secondary_color: '#6B7280',
  theme_accent_color: '#111827',
  theme_font_family: 'Montserrat',
  theme_border_radius: '8',
  theme_button_shape: 'rounded',
  theme_default_mode: 'light',
  brand_name: 'XYZ Automobiles',
  brand_logo_url: '',
  brand_favicon_url: '',
  feature_source_download: 'true',
  source_download_url: 'https://jizwpepyxupanrmldvtx.supabase.co/storage/v1/object/public/brand-assets/source/xyz-automobiles-v41.zip',
  github_repo_url: '',
  github_branch: 'main',
};

let cachedSettings: SiteSettings | null = null;
const listeners: Set<(s: SiteSettings) => void> = new Set();

async function loadSettings() {
  const { data } = await supabase.from('site_settings').select('key, value');
  if (data) {
    const map: Partial<SiteSettings> = {};
    data.forEach((row: { key: string; value: unknown }) => {
      // JSONB strings come back as JS strings after client parsing
      const val = typeof row.value === 'string' ? row.value : '';
      (map as Record<string, string>)[row.key] = val;
    });
    cachedSettings = { ...DEFAULT_SETTINGS, ...map };
    listeners.forEach(fn => fn(cachedSettings!));
  }
}

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings>(cachedSettings ?? DEFAULT_SETTINGS);

  useEffect(() => {
    listeners.add(setSettings);
    if (!cachedSettings) loadSettings();
    else setSettings(cachedSettings);
    return () => { listeners.delete(setSettings); };
  }, []);

  return settings;
}

export function invalidateSiteSettings() {
  cachedSettings = null;
  loadSettings();
}
