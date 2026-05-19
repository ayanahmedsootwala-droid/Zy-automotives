import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, CheckCircle, ArrowRight, ArrowLeft, Car } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AIDescriptionGenerator from '@/components/ai/AIDescriptionGenerator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import Header from '@/components/layouts/Header';
import Footer from '@/components/layouts/Footer';
import OtherSelect from '@/components/common/OtherSelect';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { formatPakistaniUnit } from '@/lib/format-pkr';

const CITIES = ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala'];
const COLORS = ['White', 'Black', 'Silver', 'Grey', 'Blue', 'Red', 'Brown', 'Green', 'Beige', 'Gold'];
const CAR_FEATURES = [
  'Power Steering', 'Power Windows', 'Air Conditioning', 'Central Locking',
  'Sunroof', 'Leather Seats', 'Heated Seats', 'Navigation System',
  'Backup Camera', 'Bluetooth', 'Cruise Control', 'Alloy Wheels',
  'ABS Brakes', 'Air Bags', 'Push Start', 'Keyless Entry',
  'Android Auto', 'Apple CarPlay', 'Wireless Charging', 'USB Ports',
  'Parking Sensors', 'Lane Assist', 'Blind Spot Monitor', 'LED Headlights',
  'Fog Lights', 'Tinted Windows', 'Panoramic Roof', 'Sport Mode',
  'Paddle Shifters', 'Turbo Charged', 'Power Mirrors', 'Dual-Zone Climate Control',
];
const YEARS = Array.from({ length: 25 }, (_, i) => (2025 - i).toString());

const steps = [
  { label: 'Vehicle Info', desc: 'Basic details' },
  { label: 'Specifications', desc: 'Engine & features' },
  { label: 'Photos', desc: 'Upload images' },
  { label: 'Review', desc: 'Submit listing' },
];

export default function SellCarPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Cascading dropdown data
  const [brands, setBrands] = useState<Array<{ id: string; name: string }>>([]);
  const [models, setModels] = useState<Array<{ id: string; name: string }>>([]);
  const [variants, setVariants] = useState<Array<{ id: string; name: string }>>([]);

  const [form, setForm] = useState({
    brand_id: '', model_id: '', variant_id: '',
    brand_name: '', model_name: '', variant_name: '',
    year: '2020', price: '', is_negotiable: false,
    mileage: '', fuel_type: 'petrol', transmission: 'automatic',
    body_type: 'sedan', engine_size: '', color: 'White',
    registration_city: 'Lahore', assembly: 'local', condition: 'used',
    description: '', features: [] as string[],
    images: [] as string[],
    title: '',
  });

  const update = (patch: Partial<typeof form>) => setForm(f => ({ ...f, ...patch }));
  const toggleFeature = (f: string) => update({
    features: form.features.includes(f) ? form.features.filter(x => x !== f) : [...form.features, f]
  });

  // Load brands on mount
  useEffect(() => {
    supabase.from('car_brands').select('id, name').order('sort_order').then(({ data }) => {
      if (data) setBrands(data);
    });
  }, []);

  // Load models when brand changes
  useEffect(() => {
    if (!form.brand_id) { setModels([]); setVariants([]); return; }
    supabase.from('car_models').select('id, name').eq('brand_id', form.brand_id).order('name')
      .then(({ data }) => { if (data) setModels(data); });
    update({ model_id: '', model_name: '', variant_id: '', variant_name: '' });
  }, [form.brand_id]);

  // Load variants when model changes
  useEffect(() => {
    if (!form.model_id) { setVariants([]); return; }
    supabase.from('car_variants').select('id, name').eq('model_id', form.model_id).order('name')
      .then(({ data }) => { if (data) setVariants(data); });
    update({ variant_id: '', variant_name: '' });
  }, [form.model_id]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const urls: string[] = [];
    for (const file of files.slice(0, 10)) {
      if (file.size > 5 * 1024 * 1024) { toast.error(`${file.name} exceeds 5MB`); continue; }
      const ext = file.name.split('.').pop();
      const path = `cars/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from('car-images').upload(path, file, { contentType: file.type });
      if (!error) {
        const { data } = supabase.storage.from('car-images').getPublicUrl(path);
        urls.push(data.publicUrl);
      }
    }
    if (urls.length > 0) { update({ images: [...form.images, ...urls] }); toast.success(`${urls.length} image(s) uploaded`); }
  };

  const handleSubmit = async () => {
    if (!user) { toast.error('Please sign in to list your car'); navigate('/auth'); return; }
    setSubmitting(true);

    const title = form.title || [form.year, form.brand_name, form.model_name, form.variant_name].filter(Boolean).join(' ').trim();

    const { error } = await supabase.from('cars').insert({
      title: title || 'Untitled',
      brand_id: form.brand_id || null,
      model_id: form.model_id || null,
      variant_id: form.variant_id || null,
      year: parseInt(form.year),
      price: parseFloat(form.price.replace(/,/g, '')) || 0,
      is_negotiable: form.is_negotiable,
      mileage: parseInt(form.mileage) || 0,
      fuel_type: form.fuel_type,
      transmission: form.transmission,
      body_type: form.body_type,
      engine_size: form.engine_size || null,
      color: form.color || null,
      registration_city: form.registration_city || null,
      assembly: form.assembly,
      condition: form.condition,
      description: form.description || null,
      features: form.features,
      images: form.images,
      status: 'pending',
      source: 'user',
      seller_id: user.id,
    });

    setSubmitting(false);
    if (error) { toast.error('Failed to submit listing: ' + error.message); return; }
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center px-4 py-20">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 bg-success/15 rounded-full flex items-center justify-center mx-auto mb-5">
              <CheckCircle className="w-8 h-8 text-success" />
            </div>
            <h1 className="text-2xl font-bold mb-3">Listing Submitted!</h1>
            <p className="text-muted-foreground mb-6">
              Your car listing is under review. Our team will verify it and publish within 24–48 hours.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button onClick={() => navigate('/inventory')}>Browse Listings</Button>
              <Button variant="outline" onClick={() => { setSubmitted(false); setStep(0); }}>List Another Car</Button>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <div className="flex-1 py-10 px-4">
        <div className="max-w-2xl mx-auto">

          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                <Car className="w-5 h-5 text-primary" />
              </div>
              <h1 className="text-2xl font-bold">Sell Your Car</h1>
            </div>
            <p className="text-sm text-muted-foreground">Fill in the details below to list your vehicle on ZY Automobiles.</p>
          </div>

          {/* Step Indicators */}
          <div className="flex items-center justify-between mb-8">
            {steps.map((s, i) => (
              <div key={s.label} className="flex items-center flex-1">
                <div className="flex flex-col items-center gap-1 shrink-0">
                  <div className={cn(
                    'w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-semibold transition-all',
                    i < step ? 'bg-primary border-primary text-primary-foreground' :
                    i === step ? 'border-primary text-primary' : 'border-border text-muted-foreground'
                  )}>
                    {i < step ? <CheckCircle className="w-4 h-4" /> : i + 1}
                  </div>
                  <div className="hidden md:block text-center">
                    <div className={cn('text-xs font-medium', i === step ? 'text-foreground' : 'text-muted-foreground')}>{s.label}</div>
                    <div className="text-xs text-muted-foreground">{s.desc}</div>
                  </div>
                  <div className="block md:hidden text-[10px] font-medium text-center whitespace-nowrap max-w-[60px] truncate text-muted-foreground">{s.label}</div>
                </div>
                {i < steps.length - 1 && (
                  <div className={cn('flex-1 h-px mx-2', i < step ? 'bg-primary' : 'bg-border')} />
                )}
              </div>
            ))}
          </div>

          <Card className="border border-border shadow-card">
            <CardContent className="p-6 md:p-8">

              {/* Step 0: Vehicle Info — cascading Make → Model → Variant */}
              {step === 0 && (
                <div className="space-y-5">
                  <h2 className="font-semibold text-lg">Vehicle Information</h2>

                  {/* Cascading: Make → Model → Variant */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label className="text-sm font-normal">Make *</Label>
                      <Select
                        value={form.brand_id}
                        onValueChange={v => {
                          const b = brands.find(x => x.id === v);
                          update({ brand_id: v, brand_name: b?.name || '' });
                        }}
                      >
                        <SelectTrigger className="mt-1"><SelectValue placeholder="Select make" /></SelectTrigger>
                        <SelectContent>
                          {brands.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-sm font-normal">Model *</Label>
                      <Select
                        value={form.model_id}
                        onValueChange={v => {
                          const m = models.find(x => x.id === v);
                          update({ model_id: v, model_name: m?.name || '' });
                        }}
                        disabled={!form.brand_id}
                      >
                        <SelectTrigger className="mt-1 disabled:opacity-50">
                          <SelectValue placeholder={form.brand_id ? 'Select model' : 'Select make first'} />
                        </SelectTrigger>
                        <SelectContent>
                          {models.length === 0
                            ? <SelectItem value="none" disabled>Select a make first</SelectItem>
                            : models.map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)
                          }
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-sm font-normal">Variant</Label>
                      <Select
                        value={form.variant_id}
                        onValueChange={v => {
                          const vr = variants.find(x => x.id === v);
                          update({ variant_id: v, variant_name: vr?.name || '' });
                        }}
                        disabled={!form.model_id}
                      >
                        <SelectTrigger className="mt-1 disabled:opacity-50">
                          <SelectValue placeholder={form.model_id ? 'Select variant' : 'Select model first'} />
                        </SelectTrigger>
                        <SelectContent>
                          {variants.length === 0
                            ? <SelectItem value="none" disabled>Select a model first</SelectItem>
                            : variants.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)
                          }
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-normal">Year *</Label>
                      <Select value={form.year} onValueChange={v => update({ year: v })}>
                        <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>{YEARS.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-sm font-normal">Price (PKR) *</Label>
                      <Input className="mt-1" placeholder="e.g. 3500000" value={form.price} onChange={e => update({ price: e.target.value })} />
                      {form.price && (
                        <p className="text-[10px] text-muted-foreground mt-1 px-1">≈ {formatPakistaniUnit(form.price)}</p>
                      )}
                    </div>
                    <div>
                      <Label className="text-sm font-normal">Mileage (km) *</Label>
                      <Input className="mt-1" type="number" placeholder="e.g. 45000" value={form.mileage} onChange={e => update({ mileage: e.target.value })} />
                      {form.mileage && (
                        <p className="text-[10px] text-muted-foreground mt-1 px-1">
                          ≈ {Number(form.mileage).toLocaleString()} km
                        </p>
                      )}
                    </div>
                    <div>
                      <Label className="text-sm font-normal">Registered City</Label>
                      <div className="mt-1">
                        <OtherSelect
                          options={CITIES}
                          value={form.registration_city}
                          onChange={v => update({ registration_city: v })}
                          placeholder="Select city"
                          otherPlaceholder="Enter city name…"
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="text-sm font-normal">Condition</Label>
                      <Select value={form.condition} onValueChange={v => update({ condition: v })}>
                        <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="used">Used</SelectItem>
                          <SelectItem value="new">New</SelectItem>
                          <SelectItem value="certified">Certified</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-sm font-normal">Assembly</Label>
                      <Select value={form.assembly} onValueChange={v => update({ assembly: v })}>
                        <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="local">Local</SelectItem>
                          <SelectItem value="imported">Imported</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Checkbox id="negotiable" checked={form.is_negotiable} onCheckedChange={c => update({ is_negotiable: !!c })} />
                    <Label htmlFor="negotiable" className="text-sm font-normal cursor-pointer">Price is negotiable</Label>
                  </div>

                  <div>
                    <Label className="text-sm font-normal">Custom Title <span className="text-muted-foreground">(optional — auto-generated if empty)</span></Label>
                    <Input className="mt-1" placeholder={[form.year, form.brand_name, form.model_name, form.variant_name].filter(Boolean).join(' ') || 'e.g. 2021 Toyota Corolla Altis'} value={form.title} onChange={e => update({ title: e.target.value })} />
                  </div>
                </div>
              )}

              {/* Step 1: Specifications */}
              {step === 1 && (
                <div className="space-y-5">
                  <h2 className="font-semibold text-lg">Specifications</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-normal">Fuel Type</Label>
                      <Select value={form.fuel_type} onValueChange={v => update({ fuel_type: v })}>
                        <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {['petrol','diesel','hybrid','electric','cng','lpg'].map(f => <SelectItem key={f} value={f} className="capitalize">{f.toUpperCase()}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-sm font-normal">Transmission</Label>
                      <Select value={form.transmission} onValueChange={v => update({ transmission: v })}>
                        <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {['automatic','manual','cvt','dct'].map(t => <SelectItem key={t} value={t} className="capitalize">{t.toUpperCase()}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-sm font-normal">Body Type</Label>
                      <Select value={form.body_type} onValueChange={v => update({ body_type: v })}>
                        <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {['sedan','suv','hatchback','coupe','pickup','crossover','minivan','wagon','convertible'].map(t => (
                            <SelectItem key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-sm font-normal">Engine Capacity</Label>
                      <Input className="mt-1" placeholder="e.g. 1800cc" value={form.engine_size} onChange={e => update({ engine_size: e.target.value })} />
                    </div>
                    <div>
                      <Label className="text-sm font-normal">Exterior Color</Label>
                      <div className="mt-1">
                        <OtherSelect
                          options={COLORS}
                          value={form.color}
                          onChange={v => update({ color: v })}
                          placeholder="Select color"
                          otherPlaceholder="Enter color name…"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Features */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <Label className="text-sm font-normal">Features</Label>
                      <span className="text-xs text-muted-foreground">{form.features.length} selected</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CAR_FEATURES.map(f => (
                        <div key={f} className="flex items-center gap-2 min-h-8">
                          <Checkbox id={`f-${f}`} checked={form.features.includes(f)} onCheckedChange={() => toggleFeature(f)} />
                          <Label htmlFor={`f-${f}`} className="text-xs font-normal cursor-pointer leading-tight">{f}</Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-normal">Description</Label>
                    <Textarea className="mt-1" rows={4} placeholder="Describe the car's condition, service history, any modifications..." value={form.description} onChange={e => update({ description: e.target.value })} />
                  </div>

                  <AIDescriptionGenerator
                    spec={{
                      make: form.brand_name,
                      model: form.model_name,
                      year: form.year,
                      mileage: form.mileage,
                      price: form.price,
                      condition: form.condition,
                      fuel_type: form.fuel_type,
                      transmission: form.transmission,
                      body_type: form.body_type,
                      color: form.color,
                      registration_city: form.registration_city,
                    }}
                    onInsert={(text) => update({ description: text })}
                  />
                </div>
              )}

              {/* Step 2: Photos */}
              {step === 2 && (
                <div className="space-y-4">
                  <h2 className="font-semibold text-lg">Upload Photos</h2>
                  <p className="text-sm text-muted-foreground">Clear photos increase your chances of a quick sale. Max 10 photos, 5MB each.</p>
                  <label className="block w-full border-2 border-dashed border-border hover:border-primary/50 rounded-xl p-8 text-center cursor-pointer transition-colors hover:bg-primary/3">
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} />
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                      <Upload className="w-6 h-6 text-primary" />
                    </div>
                    <p className="text-sm font-medium">Click to upload photos</p>
                    <p className="text-xs text-muted-foreground mt-1">JPG, PNG, WebP — max 5MB each</p>
                  </label>
                  {form.images.length > 0 && (
                    <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                      {form.images.map((url, idx) => (
                        <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-border group">
                          <img src={url} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                          {idx === 0 && (
                            <div className="absolute bottom-0 inset-x-0 bg-primary/80 text-primary-foreground text-xs text-center py-0.5 font-medium">Cover</div>
                          )}
                          <button
                            type="button"
                            onClick={() => update({ images: form.images.filter((_, i) => i !== idx) })}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-foreground/70 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {form.features.length > 0 && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-2">Selected features:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {form.features.map(f => <Badge key={f} variant="secondary" className="text-xs">{f}</Badge>)}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Step 3: Review */}
              {step === 3 && (
                <div className="space-y-5">
                  <h2 className="font-semibold text-lg">Review & Submit</h2>
                  <div className="bg-secondary/50 rounded-xl p-5 space-y-3 text-sm">
                    {[
                      ['Make', form.brand_name],
                      ['Model', form.model_name],
                      ['Variant', form.variant_name],
                      ['Year', form.year],
                      ['Price', `PKR ${parseFloat(form.price || '0').toLocaleString()}`],
                      ['Mileage', `${parseInt(form.mileage || '0').toLocaleString()} km`],
                      ['Fuel', form.fuel_type],
                      ['Transmission', form.transmission],
                      ['City', form.registration_city],
                      ['Photos', `${form.images.length} uploaded`],
                    ].filter(([, v]) => v).map(([l, v]) => (
                      <div key={l} className="flex justify-between">
                        <span className="text-muted-foreground">{l}</span>
                        <span className="font-medium capitalize">{v}</span>
                      </div>
                    ))}
                  </div>
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 text-sm text-muted-foreground">
                    By submitting, your listing will be reviewed by our team within 24–48 hours. You'll be notified once it goes live.
                  </div>
                </div>
              )}

              <Separator className="my-6" />
              <div className="flex justify-between">
                <Button variant="outline" onClick={() => step > 0 ? setStep(s => s - 1) : navigate('/')} className="gap-2">
                  <ArrowLeft className="w-4 h-4" /> {step === 0 ? 'Cancel' : 'Back'}
                </Button>
                {step < 3 ? (
                  <Button onClick={() => setStep(s => s + 1)} className="gap-2">
                    Next <ArrowRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button onClick={handleSubmit} disabled={submitting} className="gap-2">
                    {submitting ? 'Submitting...' : 'Submit Listing'}
                    <CheckCircle className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <Footer />
    </div>
  );
}
