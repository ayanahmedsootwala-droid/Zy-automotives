import React, { useState, useEffect } from 'react';
/**
 * AdminSEOSettings — per-page meta title, description, keywords.
 */
import { Save, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';

interface SEOEntry {
  id?: string;
  page_key: string;
  meta_title: string;
  meta_description: string;
  meta_keywords: string;
}

const PAGES = [
  { key: 'home', label: 'Homepage' },
  { key: 'inventory', label: 'Inventory / Browse Cars' },
  { key: 'car_detail', label: 'Car Detail Page' },
  { key: 'blog', label: 'Blog & News' },
  { key: 'sell', label: 'Sell Your Car' },
  { key: 'contact', label: 'Contact' },
];

const EMPTY: SEOEntry = { page_key: 'home', meta_title: '', meta_description: '', meta_keywords: '' };

export default function AdminSEOSettings() {
  const [all, setAll] = useState<SEOEntry[]>([]);
  const [selected, setSelected] = useState<string>('home');
  const [form, setForm] = useState<SEOEntry>(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data } = await supabase.from('seo_settings').select('*');
    if (data) setAll(data as SEOEntry[]);
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    const entry = all.find(x => x.page_key === selected);
    setForm(entry ? { ...entry } : { ...EMPTY, page_key: selected });
  }, [selected, all]);

  const handleSave = async () => {
    setSaving(true);
    const { error } = await supabase.from('seo_settings').upsert(
      { ...form, updated_at: new Date().toISOString() },
      { onConflict: 'page_key' }
    );
    setSaving(false);
    if (error) { toast.error('Failed to save'); } else {
      toast.success('SEO settings saved');
      load();
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">SEO Settings</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Manage meta title, description, and keywords for each page.</p>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <Globe className="w-4 h-4 text-primary" /> Page SEO
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <Label>Select Page</Label>
            <Select value={selected} onValueChange={setSelected}>
              <SelectTrigger className="max-w-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGES.map(p => (
                  <SelectItem key={p.key} value={p.key}>{p.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Meta Title</Label>
            <Input
              value={form.meta_title}
              onChange={e => setForm(f => ({ ...f, meta_title: e.target.value }))}
              placeholder="Page title for search engines"
              maxLength={70}
            />
            <p className="text-xs text-muted-foreground">{form.meta_title.length}/70 chars recommended</p>
          </div>

          <div className="space-y-1.5">
            <Label>Meta Description</Label>
            <Textarea
              value={form.meta_description}
              onChange={e => setForm(f => ({ ...f, meta_description: e.target.value }))}
              placeholder="Short description shown in search results"
              rows={3}
              maxLength={160}
            />
            <p className="text-xs text-muted-foreground">{form.meta_description.length}/160 chars recommended</p>
          </div>

          <div className="space-y-1.5">
            <Label>Meta Keywords</Label>
            <Input
              value={form.meta_keywords}
              onChange={e => setForm(f => ({ ...f, meta_keywords: e.target.value }))}
              placeholder="e.g. cars, buy car, Pakistan, automotive"
            />
            <p className="text-xs text-muted-foreground">Comma-separated keywords</p>
          </div>

          <Button onClick={handleSave} disabled={saving} className="gap-2">
            <Save className="w-4 h-4" />
            {saving ? 'Saving…' : 'Save SEO Settings'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
