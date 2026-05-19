import React, { useState, useEffect, useRef } from 'react';
import { Plus, Edit2, Trash2, GripVertical, Eye, EyeOff, ImagePlus, X, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { CarouselBrand } from '@/types/types';

interface BrandForm {
  name: string;
  logo_url: string;
  link_url: string;
  sort_order: string;
  is_active: boolean;
}

const EMPTY_FORM: BrandForm = { name: '', logo_url: '', link_url: '', sort_order: '0', is_active: true };

export default function AdminCarousel() {
  const [brands, setBrands] = useState<CarouselBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CarouselBrand | null>(null);
  const [form, setForm] = useState<BrandForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoFileRef = useRef<HTMLInputElement>(null);

  const fetchBrands = async () => {
    setLoading(true);
    const { data } = await supabase.from('carousel_brands').select('*').order('sort_order').order('name');
    if (data) setBrands(data as CarouselBrand[]);
    setLoading(false);
  };

  useEffect(() => { fetchBrands(); }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, sort_order: String((brands.length > 0 ? Math.max(...brands.map(b => b.sort_order)) + 1 : 1)) });
    setDialogOpen(true);
  };

  const openEdit = (brand: CarouselBrand) => {
    setEditing(brand);
    setForm({
      name: brand.name,
      logo_url: brand.logo_url || '',
      link_url: brand.link_url || '',
      sort_order: String(brand.sort_order),
      is_active: brand.is_active,
    });
    setDialogOpen(true);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('Logo must be under 2MB'); return; }
    setUploadingLogo(true);
    const ext = file.name.split('.').pop();
    const path = `carousel-logos/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from('car-images').upload(path, file, { contentType: file.type });
    if (error) { toast.error('Upload failed: ' + error.message); setUploadingLogo(false); return; }
    const { data: urlData } = supabase.storage.from('car-images').getPublicUrl(path);
    setForm(f => ({ ...f, logo_url: urlData.publicUrl }));
    setUploadingLogo(false);
    toast.success('Logo uploaded');
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Brand name is required'); return; }
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      logo_url: form.logo_url || null,
      link_url: form.link_url || null,
      sort_order: parseInt(form.sort_order) || 0,
      is_active: form.is_active,
      updated_at: new Date().toISOString(),
    };

    let error;
    if (editing) {
      ({ error } = await supabase.from('carousel_brands').update(payload).eq('id', editing.id));
    } else {
      ({ error } = await supabase.from('carousel_brands').insert(payload));
    }
    setSaving(false);
    if (error) { toast.error('Failed: ' + error.message); return; }
    toast.success(editing ? 'Brand updated' : 'Brand added to carousel');
    setDialogOpen(false);
    fetchBrands();
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Remove "${name}" from the carousel?`)) return;
    const { error } = await supabase.from('carousel_brands').delete().eq('id', id);
    if (error) { toast.error('Failed: ' + error.message); return; }
    setBrands(b => b.filter(x => x.id !== id));
    toast.success('Brand removed from carousel');
  };

  const handleToggleActive = async (id: string, active: boolean) => {
    await supabase.from('carousel_brands').update({ is_active: active, updated_at: new Date().toISOString() }).eq('id', id);
    setBrands(b => b.map(x => x.id === id ? { ...x, is_active: active } : x));
    toast.success(active ? 'Brand shown in carousel' : 'Brand hidden from carousel');
  };

  const handleOrderChange = async (id: string, newOrder: number) => {
    await supabase.from('carousel_brands').update({ sort_order: newOrder, updated_at: new Date().toISOString() }).eq('id', id);
    setBrands(b => b.map(x => x.id === id ? { ...x, sort_order: newOrder } : x).sort((a, c) => a.sort_order - c.sort_order));
  };

  const activeCount = brands.filter(b => b.is_active).length;

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center gap-4">
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold">Homepage Brand Carousel</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage brand logos shown on the homepage.
            <Badge variant="secondary" className="ml-2 text-xs">{activeCount} active</Badge>
          </p>
        </div>
        <Button onClick={openAdd} className="gap-1.5 h-9 shrink-0">
          <Plus className="w-3.5 h-3.5" /> Add Brand
        </Button>
      </div>

      {/* Preview note */}
      <div className="bg-primary/5 border border-primary/20 rounded-lg px-4 py-3 flex items-center gap-3 text-sm">
        <Eye className="w-4 h-4 text-primary shrink-0" />
        <span>Changes are reflected <strong>instantly</strong> on the live homepage carousel.</span>
      </div>

      {/* Brand grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
        </div>
      ) : brands.length === 0 ? (
        <div className="py-20 text-center border border-dashed border-border rounded-xl">
          <ImagePlus className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="font-medium text-sm mb-1">No brands in carousel</p>
          <p className="text-xs text-muted-foreground mb-4">Add your first brand to display on the homepage</p>
          <Button onClick={openAdd} size="sm">Add Brand</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {brands.map(brand => (
            <Card key={brand.id} className={cn('border border-border transition-all', !brand.is_active && 'opacity-50')}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <GripVertical className="w-4 h-4 text-muted-foreground shrink-0 cursor-grab" />
                  {/* Logo */}
                  <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center overflow-hidden shrink-0 border border-border">
                    {brand.logo_url ? (
                      <img
                        src={brand.logo_url}
                        alt={brand.name}
                        className="w-10 h-10 object-contain"
                        onError={e => { (e.target as HTMLImageElement).src = ''; }}
                      />
                    ) : (
                      <span className="text-lg font-bold text-muted-foreground">{brand.name[0]}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{brand.name}</p>
                    {brand.link_url && (
                      <p className="text-xs text-muted-foreground truncate">{brand.link_url}</p>
                    )}
                    <p className="text-xs text-muted-foreground">Order: {brand.sort_order}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={brand.is_active}
                      onCheckedChange={v => handleToggleActive(brand.id, v)}
                      className="scale-75"
                    />
                    <span className="text-xs text-muted-foreground">{brand.is_active ? 'Visible' : 'Hidden'}</span>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => openEdit(brand)}>
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive" onClick={() => handleDelete(brand.id, brand.name)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Brand' : 'Add Brand to Carousel'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-5 py-2">

            {/* Logo Preview */}
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-xl border border-border bg-muted flex items-center justify-center overflow-hidden shrink-0">
                {form.logo_url ? (
                  <img src={form.logo_url} alt="Logo" className="w-16 h-16 object-contain" />
                ) : (
                  <ImagePlus className="w-7 h-7 text-muted-foreground" />
                )}
              </div>
              <div className="flex-1 space-y-2">
                <input ref={logoFileRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                <Button variant="outline" size="sm" className="w-full gap-1.5" onClick={() => logoFileRef.current?.click()} disabled={uploadingLogo}>
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                </Button>
                <p className="text-xs text-muted-foreground">PNG/SVG/WebP, max 2MB</p>
              </div>
            </div>

            <div>
              <Label className="text-sm font-normal">Logo URL</Label>
              <div className="flex gap-2 mt-1.5">
                <Input
                  value={form.logo_url}
                  onChange={e => setForm(f => ({ ...f, logo_url: e.target.value }))}
                  placeholder="https://..."
                  className="flex-1"
                />
                {form.logo_url && (
                  <Button variant="ghost" size="sm" className="h-9 w-9 p-0 shrink-0" onClick={() => setForm(f => ({ ...f, logo_url: '' }))}>
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>

            <div>
              <Label className="text-sm font-normal">Brand Name *</Label>
              <Input className="mt-1.5" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Toyota" />
            </div>

            <div>
              <Label className="text-sm font-normal">Link URL</Label>
              <Input className="mt-1.5" value={form.link_url} onChange={e => setForm(f => ({ ...f, link_url: e.target.value }))} placeholder="/inventory?brand=Toyota" />
              <p className="text-xs text-muted-foreground mt-1">Where clicking the logo takes users</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-normal">Display Order</Label>
                <Input className="mt-1.5" type="number" value={form.sort_order} onChange={e => setForm(f => ({ ...f, sort_order: e.target.value }))} />
              </div>
              <div className="flex flex-col justify-end">
                <div className="flex items-center gap-2 h-9">
                  <Switch checked={form.is_active} onCheckedChange={v => setForm(f => ({ ...f, is_active: v }))} />
                  <Label className="text-sm font-normal cursor-pointer">{form.is_active ? 'Visible' : 'Hidden'}</Label>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-1">
              <Button onClick={handleSave} disabled={saving} className="flex-1">
                {saving ? 'Saving...' : editing ? 'Update Brand' : 'Add to Carousel'}
              </Button>
              <Button variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">Cancel</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Order management helper */}
      {brands.length > 0 && (
        <Card className="border border-border">
          <CardContent className="p-4">
            <p className="text-sm font-medium mb-3">Quick Order Adjustment</p>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {brands.map(brand => (
                <div key={brand.id} className="flex items-center gap-3">
                  <span className="text-sm flex-1 min-w-0 truncate">{brand.name}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Input
                      type="number"
                      defaultValue={brand.sort_order}
                      className="h-7 w-16 text-xs text-center px-2"
                      onBlur={e => {
                        const val = parseInt(e.target.value);
                        if (!isNaN(val) && val !== brand.sort_order) handleOrderChange(brand.id, val);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
