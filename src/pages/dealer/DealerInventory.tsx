import React, { useEffect, useState, useRef } from 'react';
import { Plus, Edit2, Trash2, Search, Image as ImageIcon, Upload, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import OtherSelect from '@/components/common/OtherSelect';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { formatPrice } from '@/components/cars/CarCard';
import type { Car } from '@/types/types';

const CITIES = ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala'];
const COLORS = ['White', 'Black', 'Silver', 'Grey', 'Blue', 'Red', 'Brown', 'Green', 'Beige', 'Gold', 'Pearl White', 'Champagne'];
const YEARS = Array.from({ length: 26 }, (_, i) => String(2025 - i));
const FEATURES_LIST = ['ABS', 'Air Bags', 'Alloy Wheels', 'GPS Navigation', 'Sunroof', 'Leather Seats', 'Backup Camera', 'Cruise Control', 'Keyless Entry', 'Push Start Button', 'Heated Seats', 'Android Auto', 'Apple CarPlay', 'Parking Sensors', 'Fog Lights', 'Power Windows', 'Power Steering', 'Central Locking', 'Climate Control', 'Bluetooth', 'USB Port'];

const EMPTY_FORM = {
  title: '', brand_id: '', model_id: '', variant: '', year: '2023',
  condition: 'used', body_type: 'sedan', fuel_type: 'petrol', transmission: 'automatic',
  assembly: 'local', mileage: '', engine_size: '', color: '', registration_city: '',
  price: '', is_negotiable: false, is_certified: false,
  description: '', features: [] as string[], images: [] as string[], status: 'active',
};

type FormData = typeof EMPTY_FORM;

const STATUS_BADGE: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  sold: 'bg-blue-100 text-blue-700',
  reserved: 'bg-amber-100 text-amber-700',
  pending: 'bg-orange-100 text-orange-700',
  draft: 'bg-gray-100 text-gray-600',
};

export default function DealerInventory() {
  const { user } = useAuth();
  const [cars, setCars] = useState<Car[]>([]);
  const [brands, setBrands] = useState<{ id: string; name: string }[]>([]);
  const [models, setModels] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editCar, setEditCar] = useState<Car | null>(null);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const [csvDialogOpen, setCsvDialogOpen] = useState(false);
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [csvImporting, setCsvImporting] = useState(false);

  const fetchCars = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('cars')
      .select('*, car_brands(id,name), car_models(id,name)')
      .eq('seller_id', user.id)
      .order('created_at', { ascending: false });
    setCars(Array.isArray(data) ? data as Car[] : []);
    setLoading(false);
  };

  const fetchBrands = async () => {
    const { data } = await supabase.from('car_brands').select('id,name').order('name');
    setBrands(Array.isArray(data) ? data : []);
  };

  useEffect(() => { fetchCars(); fetchBrands(); }, [user]);

  const set = (key: keyof FormData, value: unknown) => setForm(f => ({ ...f, [key]: value }));

  const onBrandChange = async (brandId: string) => {
    set('brand_id', brandId);
    set('model_id', '');
    if (brandId) {
      const { data } = await supabase.from('car_models').select('id,name').eq('brand_id', brandId).order('name');
      setModels(Array.isArray(data) ? data : []);
    } else setModels([]);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploadingImages(true);
    const urls: string[] = [];
    for (const file of files) {
      const ext = file.name.split('.').pop();
      const path = `cars/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from('car-images').upload(path, file, { contentType: file.type });
      if (!error) {
        const { data } = supabase.storage.from('car-images').getPublicUrl(path);
        urls.push(data.publicUrl);
      }
    }
    set('images', [...form.images, ...urls]);
    setUploadingImages(false);
  };

  // CSV bulk upload
  const parseCsv = (text: string): Record<string, string>[] => {
    const lines = text.trim().split('\n').filter(Boolean);
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
    return lines.slice(1).map(line => {
      const vals = line.split(',');
      return Object.fromEntries(headers.map((h, i) => [h, (vals[i] ?? '').trim()]));
    });
  };

  const handleCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const rows = parseCsv(ev.target?.result as string);
      setCsvRows(rows);
      setCsvDialogOpen(true);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCsvImport = async () => {
    if (!user || csvRows.length === 0) return;
    setCsvImporting(true);
    const toInsert = csvRows.map(r => ({
      title: r.title || [r.year, r.brand, r.model].filter(Boolean).join(' ') || 'Untitled',
      year: Number(r.year) || 2020,
      price: Number(r.price) || 0,
      mileage: Number(r.mileage) || 0,
      fuel_type: r.fuel_type || 'petrol',
      transmission: r.transmission || 'automatic',
      body_type: r.body_type || 'sedan',
      condition: r.condition || 'used',
      assembly: r.assembly || 'local',
      color: r.color || null,
      registration_city: r.city || r.registration_city || null,
      engine_size: r.engine_size || null,
      description: r.description || null,
      is_negotiable: r.is_negotiable === 'true' || r.is_negotiable === '1',
      is_certified: r.is_certified === 'true' || r.is_certified === '1',
      features: [], images: [],
      status: 'active' as const,
      seller_id: user.id, source: 'user' as const, is_dealer: true,
      is_featured: false, view_count: 0,
    }));
    const { error } = await supabase.from('cars').insert(toInsert);
    setCsvImporting(false);
    if (error) { toast.error('Import failed: ' + error.message); return; }
    toast.success(`${toInsert.length} vehicles imported`);
    setCsvDialogOpen(false);
    setCsvRows([]);
    fetchCars();
  };

  const openAdd = () => { setEditCar(null); setForm(EMPTY_FORM); setModels([]); setDialogOpen(true); };
  const openEdit = async (car: Car) => {
    setEditCar(car);
    if (car.brand_id) {
      const { data } = await supabase.from('car_models').select('id,name').eq('brand_id', car.brand_id).order('name');
      setModels(Array.isArray(data) ? data : []);
    }
    setForm({
      title: car.title, brand_id: car.brand_id ?? '', model_id: car.model_id ?? '',
      variant: car.variant ?? '', year: String(car.year),
      condition: car.condition, body_type: car.body_type, fuel_type: car.fuel_type,
      transmission: car.transmission, assembly: car.assembly,
      mileage: String(car.mileage), engine_size: car.engine_size ?? '',
      color: car.color ?? '', registration_city: car.registration_city ?? '',
      price: String(car.price), is_negotiable: car.is_negotiable, is_certified: car.is_certified,
      description: car.description ?? '', features: car.features ?? [],
      images: car.images ?? [], status: car.status,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!user) return;
    if (!form.title || !form.price) { toast.error('Title and price are required'); return; }
    setSaving(true);
    const payload = {
      title: form.title, brand_id: form.brand_id || null, model_id: form.model_id || null,
      variant: form.variant || null, year: Number(form.year), condition: form.condition,
      body_type: form.body_type, fuel_type: form.fuel_type, transmission: form.transmission,
      assembly: form.assembly, mileage: Number(form.mileage) || 0,
      engine_size: form.engine_size || null, color: form.color || null,
      registration_city: form.registration_city || null, price: Number(form.price),
      is_negotiable: form.is_negotiable, is_certified: form.is_certified,
      description: form.description || null, features: form.features,
      images: form.images, status: form.status as Car['status'],
      seller_id: user.id, source: 'user' as const, is_dealer: true,
      is_featured: false, view_count: 0,
    };
    const { error } = editCar
      ? await supabase.from('cars').update(payload).eq('id', editCar.id)
      : await supabase.from('cars').insert(payload);
    setSaving(false);
    if (error) { toast.error('Failed to save vehicle'); return; }
    toast.success(editCar ? 'Vehicle updated' : 'Vehicle listed successfully');
    setDialogOpen(false);
    fetchCars();
    // Log activity
    await supabase.from('dealer_activity_log').insert({
      dealer_id: user.id, user_id: user.id,
      action: editCar ? 'update_vehicle' : 'add_vehicle',
      entity_type: 'car', entity_id: editCar?.id,
    });
  };

  const handleDelete = async (car: Car) => {
    if (!confirm(`Delete "${car.title}"?`)) return;
    await supabase.from('cars').delete().eq('id', car.id);
    toast.success('Vehicle removed');
    fetchCars();
    if (user) await supabase.from('dealer_activity_log').insert({ dealer_id: user.id, user_id: user.id, action: 'delete_vehicle', entity_type: 'car', entity_id: car.id });
  };

  const filtered = cars.filter(c => {
    const q = search.toLowerCase();
    const matchSearch = !q || c.title.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || c.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Inventory</h1>
          <p className="text-sm text-muted-foreground">{cars.length} vehicle{cars.length !== 1 ? 's' : ''} listed</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <input ref={csvInputRef} type="file" accept=".csv" className="hidden" onChange={handleCsvFile} />
          <Button variant="outline" size="sm" onClick={() => csvInputRef.current?.click()}>
            <FileText className="w-4 h-4 mr-1.5" /> CSV Import
          </Button>
          <Button onClick={openAdd} size="sm">
            <Plus className="w-4 h-4 mr-1.5" /> Add Vehicle
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search vehicles…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="sold">Sold</SelectItem>
            <SelectItem value="reserved">Reserved</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Car list */}
      {loading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 bg-muted rounded-xl" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <ImageIcon className="w-10 h-10 text-muted-foreground/40 mb-3" />
          <p className="font-medium">No vehicles found</p>
          <p className="text-sm text-muted-foreground mt-1">Add your first vehicle to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((car) => (
            <Card key={car.id} className="overflow-hidden">
              <CardContent className="p-0">
                <div className="flex items-center gap-4 p-4">
                  <div className="w-20 h-16 rounded-lg overflow-hidden bg-muted shrink-0">
                    {car.images?.[0] ? (
                      <img src={car.images[0]} alt={car.title} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon className="w-5 h-5 text-muted-foreground/40" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2 flex-wrap">
                      <h3 className="font-medium text-sm truncate flex-1">{car.title}</h3>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium shrink-0 ${STATUS_BADGE[car.status] ?? ''}`}>
                        {car.status}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-primary mt-0.5">{formatPrice(car.price)}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{car.year} · {car.mileage?.toLocaleString()} km · {car.fuel_type}</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(car)}>
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(car)}>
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
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editCar ? 'Edit Vehicle' : 'Add New Vehicle'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label htmlFor="d-title">Title *</Label>
              <Input id="d-title" value={form.title} onChange={e => set('title', e.target.value)} placeholder="e.g. 2023 Toyota Corolla Altis" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Brand</Label>
                <Select value={form.brand_id} onValueChange={onBrandChange}>
                  <SelectTrigger><SelectValue placeholder="Select brand" /></SelectTrigger>
                  <SelectContent>
                    {brands.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Model</Label>
                <Select value={form.model_id} onValueChange={v => set('model_id', v)}>
                  <SelectTrigger><SelectValue placeholder="Select model" /></SelectTrigger>
                  <SelectContent>
                    {models.map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Variant</Label>
                <Input value={form.variant} onChange={e => set('variant', e.target.value)} placeholder="e.g. Altis X" />
              </div>
              <div>
                <Label>Year *</Label>
                <Select value={form.year} onValueChange={v => set('year', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{YEARS.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Price (PKR) *</Label>
                <Input type="number" value={form.price} onChange={e => set('price', e.target.value)} placeholder="0" />
              </div>
              <div>
                <Label>Mileage (km)</Label>
                <Input type="number" value={form.mileage} onChange={e => set('mileage', e.target.value)} placeholder="0" />
              </div>
              <div>
                <Label>Condition</Label>
                <Select value={form.condition} onValueChange={v => set('condition', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="used">Used</SelectItem>
                    <SelectItem value="certified">Certified</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Fuel Type</Label>
                <Select value={form.fuel_type} onValueChange={v => set('fuel_type', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="petrol">Petrol</SelectItem>
                    <SelectItem value="diesel">Diesel</SelectItem>
                    <SelectItem value="hybrid">Hybrid</SelectItem>
                    <SelectItem value="electric">Electric</SelectItem>
                    <SelectItem value="cng">CNG</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Transmission</Label>
                <Select value={form.transmission} onValueChange={v => set('transmission', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="automatic">Automatic</SelectItem>
                    <SelectItem value="manual">Manual</SelectItem>
                    <SelectItem value="cvt">CVT</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>City</Label>
                <div className="mt-1">
                  <OtherSelect
                    options={CITIES}
                    value={form.registration_city}
                    onChange={v => set('registration_city', v)}
                    placeholder="Select city"
                    otherPlaceholder="Enter city name…"
                  />
                </div>
              </div>
              <div>
                <Label>Color</Label>
                <div className="mt-1">
                  <OtherSelect
                    options={COLORS}
                    value={form.color}
                    onChange={v => set('color', v)}
                    placeholder="Select color"
                    otherPlaceholder="Enter color…"
                  />
                </div>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => set('status', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="sold">Sold</SelectItem>
                    <SelectItem value="reserved">Reserved</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={form.is_negotiable} onCheckedChange={v => set('is_negotiable', !!v)} />
                <span className="text-sm">Negotiable</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={form.is_certified} onCheckedChange={v => set('is_certified', !!v)} />
                <span className="text-sm">Certified</span>
              </label>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={form.description} onChange={e => set('description', e.target.value)} placeholder="Vehicle description…" rows={3} />
            </div>
            <div>
              <Label>Photos</Label>
              <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} />
              <Button variant="outline" size="sm" type="button" onClick={() => fileInputRef.current?.click()} disabled={uploadingImages}>
                <ImageIcon className="w-4 h-4 mr-1.5" />
                {uploadingImages ? 'Uploading…' : 'Upload Images'}
              </Button>
              {form.images.length > 0 && (
                <div className="flex gap-2 mt-2 flex-wrap">
                  {form.images.map((url, i) => (
                    <div key={i} className="relative w-16 h-16 rounded overflow-hidden group">
                      <img src={url} className="w-full h-full object-cover" loading="lazy" />
                      <button onClick={() => set('images', form.images.filter((_, j) => j !== i))}
                        className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Trash2 className="w-4 h-4 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : (editCar ? 'Update' : 'List Vehicle')}</Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* CSV Import Preview Dialog */}
      <Dialog open={csvDialogOpen} onOpenChange={setCsvDialogOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-3xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>CSV Import Preview</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg text-sm text-muted-foreground">
              <Upload className="w-4 h-4 shrink-0" />
              <span>{csvRows.length} vehicles found. Required columns: <code className="bg-border px-1 rounded text-xs">title, year, price, mileage, fuel_type, transmission, body_type</code></span>
            </div>
            {csvRows.length > 0 && (
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      {Object.keys(csvRows[0]).slice(0, 7).map(h => (
                        <th key={h} className="text-left px-3 py-2 font-medium whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {csvRows.slice(0, 8).map((row, i) => (
                      <tr key={i} className="border-b border-border last:border-0">
                        {Object.values(row).slice(0, 7).map((val, j) => (
                          <td key={j} className="px-3 py-2 text-muted-foreground whitespace-nowrap max-w-[120px] truncate">{val}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {csvRows.length > 8 && (
                  <p className="text-xs text-muted-foreground p-3">…and {csvRows.length - 8} more rows</p>
                )}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" onClick={() => { setCsvDialogOpen(false); setCsvRows([]); }}>Cancel</Button>
            <Button onClick={handleCsvImport} disabled={csvImporting || csvRows.length === 0}>
              {csvImporting ? 'Importing…' : `Import ${csvRows.length} Vehicles`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
