/**
 * useHomeSections — fetches homepage_sections from Supabase once,
 * caches the result, and exposes helpers for visibility checks + sort order.
 */
import { useState, useEffect } from 'react';
import { supabase } from '@/db/supabase';
import type { HomepageSection } from '@/types/types';

// Canonical section IDs that must match the homepage_sections table
export const SECTION_IDS = [
  'hero',
  'featured',
  'brands',
  'body_types',
  'recently_viewed',
  'latest',
  'why_us',
  'blog',
  'sell_cta',
  'compare_cta',
  'mobile_app',
] as const;

export type SectionId = typeof SECTION_IDS[number];

// Default config (all visible, natural sort order) used before DB responds
const DEFAULT_SECTIONS: HomepageSection[] = SECTION_IDS.map((id, i) => ({
  id,
  label: id.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
  is_visible: true,
  sort_order: i,
  created_at: '',
  updated_at: '',
}));

let cache: HomepageSection[] | null = null;
const listeners: Set<(s: HomepageSection[]) => void> = new Set();

async function load() {
  const { data } = await supabase
    .from('homepage_sections')
    .select('*')
    .order('sort_order');
  if (data && Array.isArray(data) && data.length > 0) {
    // Merge with defaults so any missing sections still appear
    const fromDb = new Map(data.map((s: HomepageSection) => [s.id, s]));
    cache = SECTION_IDS.map((id, i) => fromDb.get(id) ?? DEFAULT_SECTIONS[i]);
  } else {
    cache = DEFAULT_SECTIONS;
  }
  listeners.forEach(fn => fn(cache!));
}

export function useHomeSections() {
  const [sections, setSections] = useState<HomepageSection[]>(cache ?? DEFAULT_SECTIONS);

  useEffect(() => {
    listeners.add(setSections);
    if (!cache) load();
    else setSections(cache);
    return () => { listeners.delete(setSections); };
  }, []);

  /** Returns true if the given section should be rendered */
  const isVisible = (id: SectionId): boolean => {
    const s = sections.find(x => x.id === id);
    return s ? s.is_visible : true;
  };

  /** Returns sections sorted by sort_order, only visible ones */
  const visibleOrdered = sections
    .filter(s => s.is_visible)
    .sort((a, b) => a.sort_order - b.sort_order);

  return { sections, isVisible, visibleOrdered };
}

export function invalidateHomeSections() {
  cache = null;
  load();
}
