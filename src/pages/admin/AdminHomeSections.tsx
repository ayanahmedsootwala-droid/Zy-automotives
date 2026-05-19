import React, { useEffect, useState, useCallback } from 'react';
import { GripVertical, Eye, EyeOff, Save, RotateCcw, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import type { HomepageSection } from '@/types/types';

// Human-readable descriptions for each section
const SECTION_DESC: Record<string, string> = {
  hero:            'Full-screen hero banner with search, headline, and background image',
  featured:        'Hand-picked featured vehicle listings from verified dealers',
  brands:          'Horizontal scrollable brand logos carousel linking to brand inventory',
  body_types:      'Grid of body-type icons (SUV, Sedan, Hatchback…) for quick browsing',
  recently_viewed: 'Cars the visitor recently browsed — stored locally, shown when available',
  latest:          'Most recently added active listings across all conditions',
  why_us:          'Trust-building section highlighting ZY Automobiles key benefits',
  blog:            'Latest published blog posts — only shown when articles exist',
  sell_cta:        'Call-to-action banner encouraging users to list their own vehicle',
  compare_cta:     'Prompt to use the side-by-side car comparison tool',
  mobile_app:      'Banner promoting the ZY Automobiles mobile application',
};

export default function AdminHomeSections() {
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  const fetchSections = useCallback(async () => {
    const { data } = await supabase.from('homepage_sections').select('*').order('sort_order');
    setSections(Array.isArray(data) ? data as HomepageSection[] : []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchSections(); }, [fetchSections]);

  const toggleVisible = (id: string) =>
    setSections(prev => prev.map(s => s.id === id ? { ...s, is_visible: !s.is_visible } : s));

  const handleDragStart = (id: string) => setDragId(id);
  const handleDragOver = (e: React.DragEvent, idx: number) => { e.preventDefault(); setOverIdx(idx); };
  const handleDrop = (targetIdx: number) => {
    if (!dragId) return;
    const srcIdx = sections.findIndex(s => s.id === dragId);
    if (srcIdx === targetIdx) { setDragId(null); setOverIdx(null); return; }
    const updated = [...sections];
    const [item] = updated.splice(srcIdx, 1);
    updated.splice(targetIdx, 0, item);
    setSections(updated.map((s, i) => ({ ...s, sort_order: i })));
    setDragId(null); setOverIdx(null);
  };
  const handleDragEnd = () => { setDragId(null); setOverIdx(null); };

  const save = async () => {
    setSaving(true);
    const updates = sections.map(s => ({
      id: s.id,
      label: s.label,
      is_visible: s.is_visible,
      sort_order: s.sort_order,
      updated_at: new Date().toISOString(),
    }));
    const { error } = await supabase.from('homepage_sections').upsert(updates, { onConflict: 'id' });
    setSaving(false);
    if (error) { toast.error('Failed to save sections'); return; }
    toast.success('Homepage sections saved — changes are live');
  };

  const reset = async () => { setLoading(true); await fetchSections(); toast.success('Reloaded from database'); };

  const visibleCount = sections.filter(s => s.is_visible).length;

  return (
    <TooltipProvider>
      <div className="space-y-5 max-w-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-balance">Homepage Sections</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Drag to reorder · toggle to show or hide · {visibleCount} of {sections.length} visible
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button variant="outline" size="sm" onClick={reset}>
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Reset
            </Button>
            <Button size="sm" onClick={save} disabled={saving}>
              <Save className="w-3.5 h-3.5 mr-1.5" />
              {saving ? 'Saving…' : 'Save Order'}
            </Button>
          </div>
        </div>

        {/* Section list */}
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-16 bg-muted rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {sections.map((section, idx) => (
              <div
                key={section.id}
                draggable
                onDragStart={() => handleDragStart(section.id)}
                onDragOver={e => handleDragOver(e, idx)}
                onDrop={() => handleDrop(idx)}
                onDragEnd={handleDragEnd}
                className={`transition-all ${overIdx === idx ? 'scale-[1.01] ring-2 ring-primary/20' : ''} ${dragId === section.id ? 'opacity-40' : ''}`}
              >
                <Card className={`transition-opacity ${!section.is_visible ? 'opacity-50' : ''}`}>
                  <CardContent className="p-3 flex items-center gap-3">
                    {/* Drag handle */}
                    <GripVertical className="w-4 h-4 text-muted-foreground cursor-grab active:cursor-grabbing shrink-0" />

                    {/* Position badge */}
                    <div className="w-6 h-6 rounded bg-muted flex items-center justify-center text-[11px] font-bold text-muted-foreground shrink-0">
                      {idx + 1}
                    </div>

                    {/* Label + description */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{section.label}</p>
                        {!section.is_visible && (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 shrink-0">Hidden</Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5 text-pretty">
                        {SECTION_DESC[section.id] ?? section.id}
                      </p>
                    </div>

                    {/* Info tooltip */}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button className="shrink-0 text-muted-foreground/50 hover:text-muted-foreground transition-colors">
                          <Info className="w-3.5 h-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="left" className="max-w-xs text-xs">
                        <p className="font-mono text-[10px] text-muted-foreground mb-1">id: {section.id}</p>
                        {SECTION_DESC[section.id] ?? 'No description available'}
                      </TooltipContent>
                    </Tooltip>

                    {/* Visibility toggle */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {section.is_visible
                        ? <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                        : <EyeOff className="w-3.5 h-3.5 text-muted-foreground/40" />
                      }
                      <Switch
                        checked={section.is_visible}
                        onCheckedChange={() => toggleVisible(section.id)}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Changes take effect immediately after saving. The homepage renders sections in the order shown above.
        </p>
      </div>
    </TooltipProvider>
  );
}
