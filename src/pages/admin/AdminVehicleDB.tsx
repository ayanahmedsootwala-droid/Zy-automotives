import React, { useState, useEffect, useRef } from 'react';
import {
  Plus, Edit2, Trash2, ChevronRight, ChevronDown,
  Upload, FileJson, CheckCircle, AlertCircle, Search, X,
  CheckSquare, Square
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface Brand { id: string; name: string; logo_url: string | null; sort_order: number; }
interface Model { id: string; brand_id: string; name: string; }
interface Variant { id: string; model_id: string; name: string; }

// ─────────────────────────────────────────────
// Makes (Brands) Tab
// ─────────────────────────────────────────────
function MakesTab() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [form, setForm] = useState({ name: '', logo_url: '', sort_order: '0' });
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [models, setModels] = useState<Record<string, Model[]>>({});
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);

  const fetchBrands = async () => {
    setLoading(true);
    const { data } = await supabase.from('car_brands').select('id, name, logo_url, sort_order').order('name');
    if (data) setBrands(data);
    setLoading(false);
  };

  useEffect(() => { fetchBrands(); }, []);

  const openAdd = () => { setEditing(null); setForm({ name: '', logo_url: '', sort_order: '0' }); setDialogOpen(true); };
  const openEdit = (b: Brand) => { setEditing(b); setForm({ name: b.name, logo_url: b.logo_url || '', sort_order: String(b.sort_order) }); setDialogOpen(true); };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Name is required'); return; }
    setSaving(true);
    const payload = { name: form.name.trim(), logo_url: form.logo_url || null, sort_order: parseInt(form.sort_order) || 0 };
    let error;
    if (editing) {
      ({ error } = await supabase.from('car_brands').update(payload).eq('id', editing.id));
    } else {
      ({ error } = await supabase.from('car_brands').insert(payload));
    }
    setSaving(false);
    if (error) { toast.error('Failed: ' + error.message); return; }
    toast.success(editing ? 'Brand updated' : 'Brand added');
    setDialogOpen(false);
    fetchBrands();
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}" and all its models/variants?`)) return;
    const { error } = await supabase.from('car_brands').delete().eq('id', id);
    if (error) { toast.error('Failed: ' + error.message); return; }
    toast.success('Brand deleted');
    fetchBrands();
  };

  const toggleSelect = (id: string) => setSelected(prev => {
    const n = new Set(prev);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });
  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(b => b.id)));
  };
  const handleBulkDelete = async () => {
    const ids = Array.from(selected);
    const { error } = await supabase.from('car_brands').delete().in('id', ids);
    if (error) { toast.error('Bulk delete failed: ' + error.message); } else {
      toast.success(`${ids.length} make${ids.length !== 1 ? 's' : ''} deleted`);
      setSelected(new Set());
      fetchBrands();
    }
    setBulkDeleteConfirm(false);
  };

  const toggleExpand = async (id: string) => {
    if (expandedId === id) { setExpandedId(null); return; }
    setExpandedId(id);
    if (!models[id]) {
      const { data } = await supabase.from('car_models').select('id, brand_id, name').eq('brand_id', id).order('name');
      if (data) setModels(m => ({ ...m, [id]: data }));
    }
  };

  const filtered = brands.filter(b => b.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input placeholder="Search makes..." className="pl-9 h-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {selected.size > 0 && (
            <Button size="sm" variant="outline" onClick={() => setBulkDeleteConfirm(true)} className="h-9 gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/5">
              <Trash2 className="w-3.5 h-3.5" /> Delete ({selected.size})
            </Button>
          )}
          <Button size="sm" onClick={openAdd} className="gap-1.5 h-9">
            <Plus className="w-3.5 h-3.5" /> Add Make
          </Button>
        </div>
      </div>

      <Card className="border border-border">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">No makes found</div>
          ) : (
            <div className="divide-y divide-border">
              {/* Select-all row */}
              <div className="flex items-center gap-3 px-4 py-2 bg-muted/30">
                <button onClick={toggleAll} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors">
                  {selected.size === filtered.length && filtered.length > 0
                    ? <CheckSquare className="w-4 h-4 text-primary" />
                    : <Square className="w-4 h-4" />
                  }
                  {selected.size > 0 ? `${selected.size} selected` : 'Select all'}
                </button>
              </div>
              {filtered.map(brand => (
                <div key={brand.id} className={cn(selected.has(brand.id) && 'bg-primary/3')}>
                  <div className="flex items-center gap-3 px-4 py-3 hover:bg-muted/40 transition-colors">
                    <button onClick={() => toggleSelect(brand.id)} className="shrink-0">
                      {selected.has(brand.id)
                        ? <CheckSquare className="w-4 h-4 text-primary" />
                        : <Square className="w-4 h-4 text-muted-foreground hover:text-foreground transition-colors" />
                      }
                    </button>
                    <button onClick={() => toggleExpand(brand.id)} className="text-muted-foreground hover:text-foreground transition-colors shrink-0">
                      {expandedId === brand.id ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </button>
                    {brand.logo_url ? (
                      <img src={brand.logo_url} alt={brand.name} className="w-8 h-8 object-contain shrink-0" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    ) : (
                      <div className="w-8 h-8 rounded bg-muted flex items-center justify-center shrink-0 text-xs font-bold text-muted-foreground">{brand.name[0]}</div>
                    )}
                    <span className="flex-1 min-w-0 font-medium text-sm truncate">{brand.name}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => openEdit(brand)}>
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive" onClick={() => handleDelete(brand.id, brand.name)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                  {expandedId === brand.id && (
                    <div className="bg-muted/30 px-4 py-2 border-t border-border/50">
                      {models[brand.id] === undefined ? (
                        <Skeleton className="h-6 w-32 mt-1" />
                      ) : models[brand.id].length === 0 ? (
                        <p className="text-xs text-muted-foreground py-1">No models — add via Models tab</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 py-1">
                          {models[brand.id].map(m => (
                            <Badge key={m.id} variant="secondary" className="text-xs">{m.name}</Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bulk delete confirm */}
      <AlertDialog open={bulkDeleteConfirm} onOpenChange={setBulkDeleteConfirm}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selected.size} Make{selected.size !== 1 ? 's' : ''}?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete the selected makes and all their models and variants. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete All</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <DialogHeader><DialogTitle>{editing ? 'Edit Make' : 'Add Make'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="text-sm font-normal">Name *</Label>
              <Input className="mt-1.5" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Toyota" />
            </div>
            <div>
              <Label className="text-sm font-normal">Logo URL</Label>
              <Input className="mt-1.5" value={form.logo_url} onChange={e => setForm(f => ({ ...f, logo_url: e.target.value }))} placeholder="https://..." />
            </div>
            <div>
              <Label className="text-sm font-normal">Sort Order</Label>
              <Input className="mt-1.5" type="number" value={form.sort_order} onChange={e => setForm(f => ({ ...f, sort_order: e.target.value }))} />
            </div>
            <div className="flex gap-3 pt-1">
              <Button onClick={handleSave} disabled={saving} className="flex-1">{saving ? 'Saving...' : editing ? 'Update' : 'Add Make'}</Button>
              <Button variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">Cancel</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─────────────────────────────────────────────
// Models Tab
// ─────────────────────────────────────────────
function ModelsTab() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [selectedBrand, setSelectedBrand] = useState('');
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Model | null>(null);
  const [form, setForm] = useState({ name: '', brand_id: '' });
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);

  useEffect(() => {
    supabase.from('car_brands').select('id, name, logo_url, sort_order').order('name').then(({ data }) => {
      if (data) setBrands(data);
    });
  }, []);

  const fetchModels = async (brandId?: string) => {
    const bid = brandId ?? selectedBrand;
    if (!bid) return;
    setLoading(true);
    const { data } = await supabase.from('car_models').select('id, brand_id, name').eq('brand_id', bid).order('name');
    if (data) setModels(data);
    setLoading(false);
  };

  useEffect(() => { if (selectedBrand) fetchModels(); }, [selectedBrand]);

  const openAdd = () => { setEditing(null); setForm({ name: '', brand_id: selectedBrand }); setDialogOpen(true); };
  const openEdit = (m: Model) => { setEditing(m); setForm({ name: m.name, brand_id: m.brand_id }); setDialogOpen(true); };

  const handleSave = async () => {
    if (!form.name.trim() || !form.brand_id) { toast.error('Name and brand are required'); return; }
    setSaving(true);
    const payload = { name: form.name.trim(), brand_id: form.brand_id };
    let error;
    if (editing) {
      ({ error } = await supabase.from('car_models').update(payload).eq('id', editing.id));
    } else {
      ({ error } = await supabase.from('car_models').insert(payload));
    }
    setSaving(false);
    if (error) { toast.error('Failed: ' + error.message); return; }
    toast.success(editing ? 'Model updated' : 'Model added');
    setDialogOpen(false);
    fetchModels();
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}" and all its variants?`)) return;
    const { error } = await supabase.from('car_models').delete().eq('id', id);
    if (error) { toast.error('Failed: ' + error.message); return; }
    toast.success('Model deleted');
    setModels(m => m.filter(x => x.id !== id));
  };

  const toggleSelect = (id: string) => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(m => m.id)));
  };
  const handleBulkDelete = async () => {
    const ids = Array.from(selected);
    const { error } = await supabase.from('car_models').delete().in('id', ids);
    if (error) { toast.error('Bulk delete failed'); } else {
      toast.success(`${ids.length} model${ids.length !== 1 ? 's' : ''} deleted`);
      setSelected(new Set());
      fetchModels();
    }
    setBulkDeleteConfirm(false);
  };
  const filtered = models.filter(m => m.name.toLowerCase().includes(search.toLowerCase()));
  const selectedBrandObj = brands.find(b => b.id === selectedBrand);

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-3 md:items-center">
        <select
          className="h-9 rounded-md border border-input bg-background px-3 text-sm flex-1 max-w-xs"
          value={selectedBrand}
          onChange={e => { setSelectedBrand(e.target.value); setSearch(''); }}
        >
          <option value="">Select a make...</option>
          {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        {selectedBrand && (
          <>
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input placeholder="Search models..." className="pl-9 h-9" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
              <div className="flex gap-2 shrink-0">
              {selected.size > 0 && (
                <Button size="sm" variant="outline" onClick={() => setBulkDeleteConfirm(true)} className="h-9 gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/5">
                  <Trash2 className="w-3.5 h-3.5" /> Delete ({selected.size})
                </Button>
              )}
              <Button size="sm" onClick={openAdd} className="gap-1.5 h-9">
                <Plus className="w-3.5 h-3.5" /> Add Model
              </Button>
            </div>
          </>
        )}
      </div>

      {!selectedBrand ? (
        <div className="py-12 text-center text-sm text-muted-foreground border border-dashed border-border rounded-lg">
          Select a make to manage its models
        </div>
      ) : (
        <Card className="border border-border">
          <CardHeader className="pb-3 pt-4 px-4">
            <CardTitle className="text-sm">
              {selectedBrandObj?.name} Models
              <Badge variant="secondary" className="ml-2 text-xs">{filtered.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-4 space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : filtered.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No models found</div>
            ) : (
              <div className="divide-y divide-border">
                <div className="flex items-center gap-3 px-4 py-2 bg-muted/30">
                  <button onClick={toggleAll} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors">
                    {selected.size === filtered.length && filtered.length > 0 ? <CheckSquare className="w-4 h-4 text-primary" /> : <Square className="w-4 h-4" />}
                    {selected.size > 0 ? `${selected.size} selected` : 'Select all'}
                  </button>
                </div>
                {filtered.map(model => (
                  <div key={model.id} className={cn('flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40 transition-colors', selected.has(model.id) && 'bg-primary/3')}>
                    <button onClick={() => toggleSelect(model.id)} className="shrink-0">
                      {selected.has(model.id) ? <CheckSquare className="w-4 h-4 text-primary" /> : <Square className="w-4 h-4 text-muted-foreground hover:text-foreground transition-colors" />}
                    </button>
                    <span className="flex-1 text-sm">{model.name}</span>
                    <div className="flex gap-1 shrink-0">
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => openEdit(model)}>
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive" onClick={() => handleDelete(model.id, model.name)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <AlertDialog open={bulkDeleteConfirm} onOpenChange={setBulkDeleteConfirm}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selected.size} Model{selected.size !== 1 ? 's' : ''}?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete the selected models and all their variants.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete All</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <DialogHeader><DialogTitle>{editing ? 'Edit Model' : 'Add Model'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="text-sm font-normal">Make</Label>
              <select
                className="mt-1.5 w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={form.brand_id}
                onChange={e => setForm(f => ({ ...f, brand_id: e.target.value }))}
              >
                <option value="">Select make</option>
                {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-sm font-normal">Model Name *</Label>
              <Input className="mt-1.5" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Corolla" />
            </div>
            <div className="flex gap-3 pt-1">
              <Button onClick={handleSave} disabled={saving} className="flex-1">{saving ? 'Saving...' : editing ? 'Update' : 'Add Model'}</Button>
              <Button variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">Cancel</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─────────────────────────────────────────────
// Variants Tab
// ─────────────────────────────────────────────
function VariantsTab() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Variant | null>(null);
  const [form, setForm] = useState({ name: '', model_id: '' });
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);

  const toggleSelect = (id: string) => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll = () => {
    if (selected.size === variants.length) setSelected(new Set());
    else setSelected(new Set(variants.map(v => v.id)));
  };
  const handleBulkDelete = async () => {
    const ids = Array.from(selected);
    const { error } = await supabase.from('car_variants').delete().in('id', ids);
    if (error) { toast.error('Bulk delete failed'); } else {
      toast.success(`${ids.length} variant${ids.length !== 1 ? 's' : ''} deleted`);
      setSelected(new Set());
      setVariants(v => v.filter(x => !ids.includes(x.id)));
    }
    setBulkDeleteConfirm(false);
  };

  useEffect(() => {
    supabase.from('car_brands').select('id, name, logo_url, sort_order').order('name').then(({ data }) => { if (data) setBrands(data); });
  }, []);

  useEffect(() => {
    if (!selectedBrand) { setModels([]); setSelectedModel(''); return; }
    supabase.from('car_models').select('id, brand_id, name').eq('brand_id', selectedBrand).order('name').then(({ data }) => { if (data) setModels(data); });
  }, [selectedBrand]);

  useEffect(() => {
    if (!selectedModel) { setVariants([]); return; }
    setLoading(true);
    supabase.from('car_variants').select('id, model_id, name').eq('model_id', selectedModel).order('name').then(({ data }) => {
      if (data) setVariants(data);
      setLoading(false);
    });
  }, [selectedModel]);

  const openAdd = () => { setEditing(null); setForm({ name: '', model_id: selectedModel }); setDialogOpen(true); };
  const openEdit = (v: Variant) => { setEditing(v); setForm({ name: v.name, model_id: v.model_id }); setDialogOpen(true); };

  const handleSave = async () => {
    if (!form.name.trim() || !form.model_id) { toast.error('Name and model are required'); return; }
    setSaving(true);
    const payload = { name: form.name.trim(), model_id: form.model_id };
    let error;
    if (editing) {
      ({ error } = await supabase.from('car_variants').update(payload).eq('id', editing.id));
    } else {
      ({ error } = await supabase.from('car_variants').insert(payload));
    }
    setSaving(false);
    if (error) { toast.error('Failed: ' + error.message); return; }
    toast.success(editing ? 'Variant updated' : 'Variant added');
    setDialogOpen(false);
    if (selectedModel) {
      const { data } = await supabase.from('car_variants').select('id, model_id, name').eq('model_id', selectedModel).order('name');
      if (data) setVariants(data);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete variant "${name}"?`)) return;
    const { error } = await supabase.from('car_variants').delete().eq('id', id);
    if (error) { toast.error('Failed: ' + error.message); return; }
    setVariants(v => v.filter(x => x.id !== id));
    toast.success('Variant deleted');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-3 md:items-center flex-wrap">
        <select
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          value={selectedBrand}
          onChange={e => { setSelectedBrand(e.target.value); setSelectedModel(''); }}
        >
          <option value="">Select make...</option>
          {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          value={selectedModel}
          onChange={e => setSelectedModel(e.target.value)}
          disabled={!selectedBrand}
        >
          <option value="">Select model...</option>
          {models.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        {selectedModel && (
          <div className="flex gap-2 shrink-0">
            {selected.size > 0 && (
              <Button size="sm" variant="outline" onClick={() => setBulkDeleteConfirm(true)} className="h-9 gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/5">
                <Trash2 className="w-3.5 h-3.5" /> Delete ({selected.size})
              </Button>
            )}
            <Button size="sm" onClick={openAdd} className="gap-1.5 h-9">
              <Plus className="w-3.5 h-3.5" /> Add Variant
            </Button>
          </div>
        )}
      </div>

      {!selectedModel ? (
        <div className="py-12 text-center text-sm text-muted-foreground border border-dashed border-border rounded-lg">
          Select a make and model to manage variants
        </div>
      ) : (
        <Card className="border border-border">
          <CardContent className="p-0">
            {loading ? (
              <div className="p-4 space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : variants.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No variants yet</div>
            ) : (
              <div className="divide-y divide-border">
                <div className="flex items-center gap-3 px-4 py-2 bg-muted/30">
                  <button onClick={toggleAll} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors">
                    {selected.size === variants.length && variants.length > 0 ? <CheckSquare className="w-4 h-4 text-primary" /> : <Square className="w-4 h-4" />}
                    {selected.size > 0 ? `${selected.size} selected` : 'Select all'}
                  </button>
                </div>
                {variants.map(v => (
                  <div key={v.id} className={cn('flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40 transition-colors', selected.has(v.id) && 'bg-primary/3')}>
                    <button onClick={() => toggleSelect(v.id)} className="shrink-0">
                      {selected.has(v.id) ? <CheckSquare className="w-4 h-4 text-primary" /> : <Square className="w-4 h-4 text-muted-foreground hover:text-foreground transition-colors" />}
                    </button>
                    <span className="flex-1 text-sm">{v.name}</span>
                    <div className="flex gap-1 shrink-0">
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => openEdit(v)}>
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive" onClick={() => handleDelete(v.id, v.name)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <AlertDialog open={bulkDeleteConfirm} onOpenChange={setBulkDeleteConfirm}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selected.size} Variant{selected.size !== 1 ? 's' : ''}?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete the selected variants.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete All</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <DialogHeader><DialogTitle>{editing ? 'Edit Variant' : 'Add Variant'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="text-sm font-normal">Variant Name *</Label>
              <Input className="mt-1.5" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. GLi 1.3" />
            </div>
            <div className="flex gap-3 pt-1">
              <Button onClick={handleSave} disabled={saving} className="flex-1">{saving ? 'Saving...' : editing ? 'Update' : 'Add Variant'}</Button>
              <Button variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">Cancel</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─────────────────────────────────────────────
// JSON Import Tab
// ─────────────────────────────────────────────
interface ImportResult { makes: number; models: number; variants: number; duplicates: number; errors: string[]; }

function JsonImportTab() {
  const [jsonText, setJsonText] = useState('');
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setJsonText(ev.target?.result as string || '');
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (!jsonText.trim()) { toast.error('Paste or upload a JSON file first'); return; }
    let parsed: unknown;
    try { parsed = JSON.parse(jsonText); } catch { toast.error('Invalid JSON — please fix syntax errors'); return; }

    setImporting(true);
    const stats: ImportResult = { makes: 0, models: 0, variants: 0, duplicates: 0, errors: [] };

    // Flexible JSON normalizer — accepts any common structure:
    //  A: [{ name:"Toyota", models:[{ name:"Corolla", variants:["GLi"] }] }]
    //  B: { makes:[...], models:[{make,model}], variants:[{make,model,variant}] }
    //  C: { Toyota: { Corolla: ["GLi","Altis"] } }                (brand→model→variants object)
    //  D: { Toyota: ["Corolla","Camry"] }                         (brand→models array)
    //  E: [{ make:"Toyota", model:"Corolla", variant:"GLi" }]      (flat rows)
    //  F: [{ brand:"Toyota", models:["Corolla"] }]                 (brand/models keys)
    //  G: ["Toyota","Honda"]                                       (just brand names)
    type NormItem = { name: string; models?: Array<{ name: string; variants?: string[] }> };
    let items: NormItem[] = [];
    const p = parsed as Record<string, unknown>;

    if (Array.isArray(parsed)) {
      const arr = parsed as unknown[];
      if (arr.length === 0) { toast.error('Empty array'); setImporting(false); return; }
      const first = arr[0];
      if (typeof first === 'string') {
        // Format G: plain brand name strings
        items = (arr as string[]).map(s => ({ name: s }));
      } else if (typeof first === 'object' && first !== null) {
        const f = first as Record<string, unknown>;
        if ('make' in f && 'model' in f) {
          // Format E: flat rows {make, model, variant?}
          const brandMap: Record<string, Record<string, Set<string>>> = {};
          for (const row of arr as Record<string, unknown>[]) {
            const make = String(row.make ?? row.brand ?? '').trim();
            const model = String(row.model ?? row.name ?? '').trim();
            const variant = row.variant ? String(row.variant).trim() : '';
            if (!make) continue;
            if (!brandMap[make]) brandMap[make] = {};
            if (model) {
              if (!brandMap[make][model]) brandMap[make][model] = new Set();
              if (variant) brandMap[make][model].add(variant);
            }
          }
          items = Object.entries(brandMap).map(([name, models]) => ({
            name,
            models: Object.entries(models).map(([mname, variants]) => ({
              name: mname,
              variants: Array.from(variants),
            })),
          }));
        } else {
          // Format A / F: array of objects with name/brand + models
          items = (arr as Record<string, unknown>[]).map(row => {
            const brandName = String(row.name ?? row.brand ?? row.make ?? '').trim();
            const rawModels = row.models ?? row.variants ?? [];
            let models: NormItem['models'] = [];
            if (Array.isArray(rawModels)) {
              models = (rawModels as unknown[]).map(m => {
                if (typeof m === 'string') return { name: m, variants: [] };
                const mo = m as Record<string, unknown>;
                const mname = String(mo.name ?? mo.model ?? '').trim();
                const rawV = mo.variants ?? mo.trims ?? [];
                const variants: string[] = Array.isArray(rawV)
                  ? (rawV as unknown[]).map(v => typeof v === 'string' ? v : String((v as Record<string,unknown>).name ?? v)).filter(Boolean)
                  : [];
                return { name: mname, variants };
              }).filter(m => m.name);
            }
            return { name: brandName, models };
          }).filter(i => i.name);
        }
      } else {
        toast.error('Unrecognised array element type'); setImporting(false); return;
      }
    } else if (typeof parsed === 'object' && parsed !== null) {
      if ('makes' in p || 'brands' in p) {
        // Format B: { makes:[string[]], models:[{make,model}], variants:[{make,model,variant}] }
        const makeNames: string[] = (p.makes ?? p.brands ?? []) as string[];
        const mMap: Record<string, string[]> = {};
        const vMap: Record<string, string[]> = {};
        ((p.models ?? []) as Record<string,string>[]).forEach(m => {
          const mk = m.make ?? m.brand ?? '';
          if (!mMap[mk]) mMap[mk] = [];
          mMap[mk].push(m.model ?? m.name ?? '');
        });
        ((p.variants ?? p.trims ?? []) as Record<string,string>[]).forEach(v => {
          const key = `${v.make ?? v.brand}|${v.model ?? v.name}`;
          if (!vMap[key]) vMap[key] = [];
          vMap[key].push(v.variant ?? v.trim ?? v.name ?? '');
        });
        items = makeNames.map(name => ({
          name,
          models: (mMap[name] || []).map(mName => ({
            name: mName,
            variants: vMap[`${name}|${mName}`] || [],
          })),
        }));
      } else {
        // Format C / D: object where keys are brand names
        items = Object.entries(p).map(([brand, value]) => {
          if (Array.isArray(value)) {
            if (value.length === 0) return { name: brand, models: [] };
            if (typeof value[0] === 'string') {
              // Format D: { Toyota: ["Corolla","Camry"] }
              return { name: brand, models: (value as string[]).map(m => ({ name: m, variants: [] })) };
            }
            // array of model objects
            return {
              name: brand,
              models: (value as Record<string, unknown>[]).map(m => {
                const mname = String(m.name ?? m.model ?? '').trim();
                const rawV = m.variants ?? m.trims ?? [];
                const variants: string[] = Array.isArray(rawV)
                  ? (rawV as unknown[]).map(v => typeof v === 'string' ? v : String((v as Record<string,unknown>).name ?? v)).filter(Boolean)
                  : [];
                return { name: mname, variants };
              }).filter(m => m.name),
            };
          }
          if (typeof value === 'object' && value !== null) {
            // Format C: { Toyota: { Corolla: ["GLi","Altis"] } }
            return {
              name: brand,
              models: Object.entries(value as Record<string, unknown>).map(([mname, vars]) => ({
                name: mname,
                variants: Array.isArray(vars) ? (vars as unknown[]).map(String) : [],
              })),
            };
          }
          return { name: brand, models: [] };
        }).filter(i => i.name);
      }
    } else {
      toast.error('Unsupported JSON structure'); setImporting(false); return;
    }

    if (items.length === 0) { toast.error('No brands found in the JSON'); setImporting(false); return; }

    // Fetch existing brands
    const { data: existingBrands } = await supabase.from('car_brands').select('id, name');
    const brandMap: Record<string, string> = {};
    (existingBrands || []).forEach(b => { brandMap[b.name.toLowerCase()] = b.id; });

    for (const item of items) {
      if (!item.name?.trim()) continue;
      const brandKey = item.name.trim().toLowerCase();
      let brandId = brandMap[brandKey];

      if (!brandId) {
        const { data, error } = await supabase.from('car_brands').insert({ name: item.name.trim() }).select('id').maybeSingle();
        if (error || !data) { stats.errors.push(`Brand "${item.name}": ${error?.message}`); continue; }
        brandId = data.id;
        brandMap[brandKey] = brandId;
        stats.makes++;
      } else {
        stats.duplicates++;
      }

      if (!item.models?.length) continue;

      // Fetch existing models for this brand
      const { data: existingModels } = await supabase.from('car_models').select('id, name').eq('brand_id', brandId);
      const modelMap: Record<string, string> = {};
      (existingModels || []).forEach(m => { modelMap[m.name.toLowerCase()] = m.id; });

      for (const model of item.models) {
        if (!model.name?.trim()) continue;
        const modelKey = model.name.trim().toLowerCase();
        let modelId = modelMap[modelKey];

        if (!modelId) {
          const { data, error } = await supabase.from('car_models').insert({ name: model.name.trim(), brand_id: brandId }).select('id').maybeSingle();
          if (error || !data) { stats.errors.push(`Model "${model.name}": ${error?.message}`); continue; }
          modelId = data.id;
          modelMap[modelKey] = modelId;
          stats.models++;
        } else {
          stats.duplicates++;
        }

        if (!model.variants?.length) continue;

        const { data: existingVariants } = await supabase.from('car_variants').select('name').eq('model_id', modelId);
        const existingVarNames = new Set((existingVariants || []).map(v => v.name.toLowerCase()));

        const newVariants = model.variants
          .filter(v => typeof v === 'string' && v.trim() && !existingVarNames.has(v.trim().toLowerCase()))
          .map(v => ({ name: (v as string).trim(), model_id: modelId }));

        stats.duplicates += model.variants.length - newVariants.length;

        if (newVariants.length > 0) {
          const { error, data: inserted } = await supabase.from('car_variants').insert(newVariants).select('id');
          if (error) { stats.errors.push(`Variants for "${model.name}": ${error.message}`); }
          else { stats.variants += inserted?.length || 0; }
        }
      }
    }

    setImporting(false);
    setResult(stats);
    if (stats.errors.length === 0) toast.success(`Import complete: ${stats.makes} makes, ${stats.models} models, ${stats.variants} variants added`);
    else toast.warning(`Import done with ${stats.errors.length} error(s)`);
  };

  const SAMPLE_JSON = `[
  {
    "name": "Toyota",
    "models": [
      {
        "name": "Corolla",
        "variants": ["GLi 1.3", "XLi 1.3", "Altis 1.6", "Altis Grande 1.8"]
      },
      {
        "name": "Yaris",
        "variants": ["GLi 1.3", "ATIV 1.5", "ATIV X 1.5"]
      }
    ]
  },
  {
    "name": "Honda",
    "models": [
      {
        "name": "Civic",
        "variants": ["Oriel 1.5T", "VTi Oriel 1.8", "RS 1.5T"]
      }
    ]
  }
]`;

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="bg-secondary/50 rounded-lg p-4 border border-border text-sm space-y-2">
        <p className="font-medium">Flexible JSON Import</p>
        <p className="text-muted-foreground text-xs">Any common JSON structure is accepted. Duplicates are automatically skipped.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 pt-1">
          {[
            ['Array of brands', '[{ name, models:[{ name, variants:[] }] }]'],
            ['Brand → models object', '{ Toyota: ["Corolla","Camry"] }'],
            ['Brand → model → variants', '{ Toyota: { Corolla: ["GLi"] } }'],
            ['Flat rows', '[{ make, model, variant }]'],
            ['Separate arrays', '{ makes:[], models:[{make,model}] }'],
            ['Brand names only', '["Toyota","Honda","Suzuki"]'],
          ].map(([label, example]) => (
            <div key={label} className="text-xs">
              <span className="font-medium text-foreground">{label}</span>
              <span className="text-muted-foreground ml-1 font-mono text-[10px]">{example}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleFile} />
          <Button variant="outline" size="sm" className="gap-1.5 h-9" onClick={() => fileInputRef.current?.click()}>
            <Upload className="w-3.5 h-3.5" /> Upload JSON File
          </Button>
          <span className="text-xs text-muted-foreground">or paste below</span>
        </div>

        <Textarea
          value={jsonText}
          onChange={e => setJsonText(e.target.value)}
          placeholder={SAMPLE_JSON}
          rows={12}
          className="font-mono text-xs"
        />
      </div>

      <div className="flex gap-3">
        <Button onClick={handleImport} disabled={importing || !jsonText.trim()} className="gap-1.5">
          <FileJson className="w-4 h-4" />
          {importing ? 'Importing...' : 'Import Data'}
        </Button>
        <Button variant="outline" onClick={() => { setJsonText(SAMPLE_JSON); setResult(null); }} className="gap-1.5">
          Load Sample
        </Button>
        {jsonText && (
          <Button variant="ghost" size="sm" onClick={() => { setJsonText(''); setResult(null); }}>
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>

      {result && (
        <div className={cn('rounded-lg border p-4 space-y-3', result.errors.length > 0 ? 'border-warning/40 bg-warning/5' : 'border-success/40 bg-success/5')}>
          <div className="flex items-center gap-2">
            {result.errors.length === 0 ? (
              <CheckCircle className="w-4 h-4 text-success shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-warning shrink-0" />
            )}
            <span className="font-medium text-sm">Import Summary</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Makes Added', value: result.makes },
              { label: 'Models Added', value: result.models },
              { label: 'Variants Added', value: result.variants },
              { label: 'Duplicates Skipped', value: result.duplicates },
            ].map(({ label, value }) => (
              <div key={label} className="text-center bg-background rounded-md p-2 border border-border">
                <div className="text-lg font-bold">{value}</div>
                <div className="text-xs text-muted-foreground">{label}</div>
              </div>
            ))}
          </div>
          {result.errors.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-warning">Errors:</p>
              {result.errors.slice(0, 5).map((e, i) => <p key={i} className="text-xs text-muted-foreground">• {e}</p>)}
              {result.errors.length > 5 && <p className="text-xs text-muted-foreground">…and {result.errors.length - 5} more</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────
export default function AdminVehicleDB() {
  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Vehicle Database</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Manage Makes, Models, and Variants. Changes reflect immediately across all dropdowns.</p>
      </div>

      <Tabs defaultValue="makes">
        <TabsList className="w-full md:w-auto">
          <TabsTrigger value="makes" className="flex-1 md:flex-none">Makes</TabsTrigger>
          <TabsTrigger value="models" className="flex-1 md:flex-none">Models</TabsTrigger>
          <TabsTrigger value="variants" className="flex-1 md:flex-none">Variants</TabsTrigger>
          <TabsTrigger value="import" className="flex-1 md:flex-none">JSON Import</TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <TabsContent value="makes"><MakesTab /></TabsContent>
          <TabsContent value="models"><ModelsTab /></TabsContent>
          <TabsContent value="variants"><VariantsTab /></TabsContent>
          <TabsContent value="import"><JsonImportTab /></TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
