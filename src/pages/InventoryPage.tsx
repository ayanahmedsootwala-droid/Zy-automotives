import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Filter, Grid, List, SlidersHorizontal, X, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import CarCard, { formatPrice } from '@/components/cars/CarCard';
import Header from '@/components/layouts/Header';
import Footer from '@/components/layouts/Footer';
import WhatsAppButton from '@/components/layouts/WhatsAppButton';
import { supabase } from '@/db/supabase';
import type { Car, CarBrand, CarModel, CarVariant, CarFilters, SortOption } from '@/types/types';

const CITIES = ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala'];
const COLORS = ['White', 'Black', 'Silver', 'Grey', 'Blue', 'Red', 'Brown', 'Green', 'Beige', 'Gold', 'Orange', 'Yellow', 'Purple', 'Maroon'];
const BODY_TYPES = ['suv', 'sedan', 'coupe', 'hatchback', 'pickup', 'crossover', 'minivan', 'wagon', 'convertible'];
const FUEL_TYPES = ['petrol', 'diesel', 'hybrid', 'electric', 'cng', 'lpg'];
const TRANSMISSIONS = ['automatic', 'manual', 'cvt', 'dct'];
const PAGE_SIZE = 12;

const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'latest', label: 'Latest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'most_viewed', label: 'Most Viewed' },
  { value: 'oldest', label: 'Oldest First' },
];

function FilterPanel({
  brands, filters, setFilters, onReset
}: {
  brands: CarBrand[];
  filters: CarFilters;
  setFilters: (f: CarFilters) => void;
  onReset: () => void;
}) {
  const update = (patch: Partial<CarFilters>) => setFilters({ ...filters, ...patch });
  const years = Array.from({ length: 26 }, (_, i) => 2025 - i);

  const [models, setModels] = useState<CarModel[]>([]);
  const [variants, setVariants] = useState<CarVariant[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [loadingVariants, setLoadingVariants] = useState(false);

  // Load models when brand changes
  useEffect(() => {
    if (!filters.brand_id) { setModels([]); setVariants([]); return; }
    setLoadingModels(true);
    supabase.from('car_models').select('*').eq('brand_id', filters.brand_id).order('name')
      .then(({ data }) => { setModels(data || []); setLoadingModels(false); });
  }, [filters.brand_id]);

  // Load variants when model changes
  useEffect(() => {
    if (!filters.model_id) { setVariants([]); return; }
    setLoadingVariants(true);
    supabase.from('car_variants').select('*').eq('model_id', filters.model_id).order('name')
      .then(({ data }) => { setVariants(data || []); setLoadingVariants(false); });
  }, [filters.model_id]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">Filters</h3>
        <Button variant="ghost" size="sm" onClick={onReset} className="text-xs text-muted-foreground h-7">
          Clear All
        </Button>
      </div>

      <Separator />

      {/* Make (Brand) */}
      <div>
        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">Make</Label>
        <Select
          value={filters.brand_id || 'all'}
          onValueChange={v => update({ brand_id: v === 'all' ? undefined : v, model_id: undefined, variant_id: undefined })}
        >
          <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="All Makes" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Makes</SelectItem>
            {brands.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Model — shown only when brand is selected */}
      {filters.brand_id && (
        <div>
          <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">Model</Label>
          <Select
            value={filters.model_id || 'all'}
            onValueChange={v => update({ model_id: v === 'all' ? undefined : v, variant_id: undefined })}
            disabled={loadingModels || models.length === 0}
          >
            <SelectTrigger className="h-9 text-sm">
              <SelectValue placeholder={loadingModels ? 'Loading…' : 'All Models'} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Models</SelectItem>
              {models.map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Variant — shown only when model is selected */}
      {filters.model_id && (
        <div>
          <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">Variant</Label>
          <Select
            value={filters.variant_id || 'all'}
            onValueChange={v => update({ variant_id: v === 'all' ? undefined : v })}
            disabled={loadingVariants || variants.length === 0}
          >
            <SelectTrigger className="h-9 text-sm">
              <SelectValue placeholder={loadingVariants ? 'Loading…' : 'All Variants'} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Variants</SelectItem>
              {variants.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Price Range */}
      <div>
        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">Price Range</Label>
        <div className="space-y-3">
          <Slider
            min={0} max={50000000} step={100000}
            value={[filters.min_price || 0, filters.max_price || 50000000]}
            onValueChange={([min, max]) => update({ min_price: min || undefined, max_price: max >= 50000000 ? undefined : max })}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{filters.min_price ? formatPrice(filters.min_price) : 'Min'}</span>
            <span>{filters.max_price ? formatPrice(filters.max_price) : 'Max'}</span>
          </div>
        </div>
      </div>

      {/* Year */}
      <div>
        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">Year</Label>
        <div className="grid grid-cols-2 gap-2">
          <Select value={String(filters.min_year || 'all')} onValueChange={v => update({ min_year: v === 'all' ? undefined : parseInt(v) })}>
            <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="From" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any</SelectItem>
              {years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={String(filters.max_year || 'all')} onValueChange={v => update({ max_year: v === 'all' ? undefined : parseInt(v) })}>
            <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="To" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any</SelectItem>
              {years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Mileage */}
      <div>
        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">Max Mileage (km)</Label>
        <div className="space-y-3">
          <Slider
            min={0} max={300000} step={5000}
            value={[filters.max_mileage || 300000]}
            onValueChange={([val]) => update({ max_mileage: val >= 300000 ? undefined : val })}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>0 km</span>
            <span>{filters.max_mileage ? `${filters.max_mileage.toLocaleString()} km` : 'Any'}</span>
          </div>
        </div>
      </div>

      {/* Body Type */}
      <div>
        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">Body Type</Label>
        <div className="grid grid-cols-2 gap-1.5">
          {BODY_TYPES.map(bt => (
            <button
              key={bt}
              onClick={() => update({ body_type: filters.body_type === bt ? undefined : bt as any })}
              className={`text-xs px-2 py-1.5 rounded-md border capitalize transition-colors text-left ${
                filters.body_type === bt
                  ? 'border-primary bg-primary/10 text-primary font-medium'
                  : 'border-border hover:border-primary/40 text-muted-foreground'
              }`}
            >
              {bt}
            </button>
          ))}
        </div>
      </div>

      {/* Fuel Type */}
      <div>
        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">Fuel Type</Label>
        <div className="space-y-2">
          {FUEL_TYPES.map(ft => (
            <div key={ft} className="flex items-center gap-2 min-h-8">
              <Checkbox
                id={`ft-${ft}`}
                checked={filters.fuel_type === ft}
                onCheckedChange={c => update({ fuel_type: c ? ft as any : undefined })}
              />
              <Label htmlFor={`ft-${ft}`} className="text-sm font-normal capitalize cursor-pointer">{ft}</Label>
            </div>
          ))}
        </div>
      </div>

      {/* Transmission */}
      <div>
        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">Transmission</Label>
        <div className="space-y-2">
          {TRANSMISSIONS.map(tr => (
            <div key={tr} className="flex items-center gap-2 min-h-8">
              <Checkbox
                id={`tr-${tr}`}
                checked={filters.transmission === tr}
                onCheckedChange={c => update({ transmission: c ? tr as any : undefined })}
              />
              <Label htmlFor={`tr-${tr}`} className="text-sm font-normal capitalize cursor-pointer">{tr}</Label>
            </div>
          ))}
        </div>
      </div>

      {/* Color */}
      <div>
        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">Color</Label>
        <Select value={filters.color || 'all'} onValueChange={v => update({ color: v === 'all' ? undefined : v })}>
          <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Any Color" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any Color</SelectItem>
            {COLORS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* City */}
      <div>
        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">City</Label>
        <Select value={filters.registration_city || 'all'} onValueChange={v => update({ registration_city: v === 'all' ? undefined : v })}>
          <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="All Cities" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Cities</SelectItem>
            {CITIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Condition */}
      <div>
        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">Condition</Label>
        <div className="grid grid-cols-2 gap-1.5">
          {['new', 'used'].map(cond => (
            <button
              key={cond}
              onClick={() => update({ condition: filters.condition === cond ? undefined : cond as any })}
              className={`text-xs px-2 py-1.5 rounded-md border capitalize transition-colors ${
                filters.condition === cond
                  ? 'border-primary bg-primary/10 text-primary font-medium'
                  : 'border-border hover:border-primary/40 text-muted-foreground'
              }`}
            >
              {cond}
            </button>
          ))}
        </div>
      </div>

      {/* Assembly */}
      <div>
        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">Assembly</Label>
        <div className="space-y-2">
          {['local', 'imported'].map(a => (
            <div key={a} className="flex items-center gap-2 min-h-8">
              <Checkbox
                id={`asm-${a}`}
                checked={filters.assembly === a}
                onCheckedChange={c => update({ assembly: c ? a as any : undefined })}
              />
              <Label htmlFor={`asm-${a}`} className="text-sm font-normal capitalize cursor-pointer">{a}</Label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function InventoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [cars, setCars] = useState<Car[]>([]);
  const [brands, setBrands] = useState<CarBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sort, setSort] = useState<SortOption>('latest');
  const [wishlistedIds, setWishlistedIds] = useState<Set<string>>(new Set());
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');

  const [filters, setFilters] = useState<CarFilters>({
    brand_id: searchParams.get('brand_id') || undefined,
    body_type: searchParams.get('body_type') as any || undefined,
    registration_city: searchParams.get('city') || undefined,
    min_year: searchParams.get('min_year') ? parseInt(searchParams.get('min_year')!) : undefined,
    max_year: searchParams.get('max_year') ? parseInt(searchParams.get('max_year')!) : undefined,
    search: searchParams.get('search') || undefined,
    is_certified: searchParams.get('is_certified') === 'true' ? true : undefined,
  });

  useEffect(() => {
    supabase.from('car_brands').select('*').order('sort_order').then(({ data }) => { if (data) setBrands(data); });
  }, []);

  const fetchCars = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('cars')
      .select('*, car_brands!brand_id(*), car_models!model_id(*)', { count: 'exact' })
      .eq('status', 'active');

    if (filters.brand_id) query = query.eq('brand_id', filters.brand_id);
    if (filters.model_id) query = query.eq('model_id', filters.model_id);
    if (filters.body_type) query = query.eq('body_type', filters.body_type);
    if (filters.fuel_type) query = query.eq('fuel_type', filters.fuel_type);
    if (filters.transmission) query = query.eq('transmission', filters.transmission);
    if (filters.assembly) query = query.eq('assembly', filters.assembly);
    if (filters.condition) query = query.eq('condition', filters.condition);
    if (filters.color) query = query.ilike('color', filters.color);
    if (filters.registration_city) query = query.eq('registration_city', filters.registration_city);
    if (filters.is_certified) query = query.eq('is_certified', true);
    if (filters.min_price) query = query.gte('price', filters.min_price);
    if (filters.max_price) query = query.lte('price', filters.max_price);
    if (filters.min_year) query = query.gte('year', filters.min_year);
    if (filters.max_year) query = query.lte('year', filters.max_year);
    if (filters.max_mileage) query = query.lte('mileage', filters.max_mileage);
    if (filters.search) query = query.ilike('title', `%${filters.search}%`);

    switch (sort) {
      case 'price_asc': query = query.order('price', { ascending: true }); break;
      case 'price_desc': query = query.order('price', { ascending: false }); break;
      case 'most_viewed': query = query.order('view_count', { ascending: false }); break;
      case 'oldest': query = query.order('created_at', { ascending: true }); break;
      default: query = query.order('created_at', { ascending: false });
    }

    query = query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

    const { data, count, error } = await query;
    if (!error) {
      setCars(data as Car[] || []);
      setTotalCount(count || 0);
    }
    setLoading(false);
  }, [filters, sort, page]);

  useEffect(() => { fetchCars(); }, [fetchCars]);

  const resetFilters = () => {
    setFilters({});
    setPage(1);
    setSearchParams({});
  };

  const activeFilterCount = useMemo(() => Object.values(filters).filter(v => v !== undefined).length, [filters]);
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const handleSearch = () => {
    setFilters(f => ({ ...f, search: searchInput || undefined }));
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-background font-montserrat">
      <Header />

      <div className="pt-16">
        {/* Page Hero Header */}
        <div className="bg-foreground relative overflow-hidden">
          <div className="absolute inset-0 grid-pattern-dark opacity-40 pointer-events-none" />
          <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 80% 50%, rgba(139,20,30,0.14) 0%, transparent 60%)' }} />
          <div className="relative container mx-auto px-4 md:px-6 py-12 md:py-14">
            <div className="flex items-center gap-2 mb-2">
              <div className="h-px w-5 bg-primary" />
              <span className="text-primary text-xs font-semibold tracking-widest uppercase">Browse All Vehicles</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-1.5 text-balance">Car Inventory</h1>
            <p className="text-white/50 text-sm mb-6">
              {totalCount > 0 ? `${totalCount.toLocaleString()} verified vehicles available` : 'Loading inventory…'}
            </p>
            {/* Inline search */}
            <div className="flex gap-2 max-w-lg">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 pointer-events-none" />
                <Input
                  placeholder="Search make, model, keyword…"
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/40 h-10 text-sm pl-9"
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                />
              </div>
              <Button size="sm" onClick={handleSearch} className="h-10 px-5 btn-3d shrink-0">Search</Button>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 md:px-6 py-6">
          <div className="flex gap-6">
            {/* Desktop Filter Sidebar */}
            <aside className="hidden lg:block w-64 shrink-0">
              <div className="sticky top-24">
                <ScrollArea className="h-[calc(100vh-8rem)] pr-4">
                  <FilterPanel brands={brands} filters={filters} setFilters={(f) => { setFilters(f); setPage(1); }} onReset={resetFilters} />
                </ScrollArea>
              </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 min-w-0">
              {/* Toolbar */}
              <div className="flex items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-2 flex-wrap min-w-0">
                  {/* Mobile Filter Button */}
                  <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
                    <SheetTrigger asChild>
                      <Button variant="outline" size="sm" className="lg:hidden gap-2 h-9">
                        <SlidersHorizontal className="w-4 h-4" />
                        Filters
                        {activeFilterCount > 0 && (
                          <span className="bg-primary text-primary-foreground text-xs rounded-full w-4 h-4 flex items-center justify-center font-semibold">
                            {activeFilterCount}
                          </span>
                        )}
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-80 p-0">
                      <ScrollArea className="h-full p-6">
                        <FilterPanel brands={brands} filters={filters} setFilters={(f) => { setFilters(f); setPage(1); setFilterSheetOpen(false); }} onReset={resetFilters} />
                      </ScrollArea>
                    </SheetContent>
                  </Sheet>

                  <span className="text-sm text-muted-foreground font-medium">
                    {loading ? 'Loading…' : `${totalCount.toLocaleString()} result${totalCount !== 1 ? 's' : ''}`}
                  </span>
                  {activeFilterCount > 0 && (
                    <button
                      onClick={resetFilters}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground border border-border rounded-full px-2.5 py-0.5 transition-colors"
                    >
                      <X className="w-3 h-3" /> Clear all
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Select value={sort} onValueChange={v => { setSort(v as SortOption); setPage(1); }}>
                    <SelectTrigger className="h-9 text-sm w-36 md:w-44">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {sortOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <div className="flex border border-border rounded-lg overflow-hidden">
                    <button
                      onClick={() => setViewMode('grid')}
                      aria-label="Grid view"
                      className={`p-2.5 transition-colors ${viewMode === 'grid' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-muted-foreground'}`}
                    >
                      <Grid className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      aria-label="List view"
                      className={`p-2.5 transition-colors ${viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-muted-foreground'}`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Active filter chips */}
              {(filters.brand_id || filters.body_type || filters.fuel_type || filters.transmission || filters.registration_city || filters.min_year || filters.max_year || filters.is_certified || filters.assembly) && (
                <div className="flex gap-2 flex-wrap mb-5">
                  {filters.registration_city && (
                    <Badge variant="secondary" className="gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-normal">
                      {filters.registration_city}
                      <button onClick={() => { setFilters(f => ({ ...f, registration_city: undefined })); setPage(1); }} className="hover:text-destructive transition-colors"><X className="w-3 h-3" /></button>
                    </Badge>
                  )}
                  {filters.body_type && (
                    <Badge variant="secondary" className="gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-normal capitalize">
                      {filters.body_type}
                      <button onClick={() => { setFilters(f => ({ ...f, body_type: undefined })); setPage(1); }} className="hover:text-destructive transition-colors"><X className="w-3 h-3" /></button>
                    </Badge>
                  )}
                  {filters.fuel_type && (
                    <Badge variant="secondary" className="gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-normal capitalize">
                      {filters.fuel_type}
                      <button onClick={() => { setFilters(f => ({ ...f, fuel_type: undefined })); setPage(1); }} className="hover:text-destructive transition-colors"><X className="w-3 h-3" /></button>
                    </Badge>
                  )}
                  {filters.transmission && (
                    <Badge variant="secondary" className="gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-normal capitalize">
                      {filters.transmission}
                      <button onClick={() => { setFilters(f => ({ ...f, transmission: undefined })); setPage(1); }} className="hover:text-destructive transition-colors"><X className="w-3 h-3" /></button>
                    </Badge>
                  )}
                  {filters.assembly && (
                    <Badge variant="secondary" className="gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-normal capitalize">
                      {filters.assembly}
                      <button onClick={() => { setFilters(f => ({ ...f, assembly: undefined })); setPage(1); }} className="hover:text-destructive transition-colors"><X className="w-3 h-3" /></button>
                    </Badge>
                  )}
                  {(filters.min_year || filters.max_year) && (
                    <Badge variant="secondary" className="gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-normal">
                      {filters.min_year || '—'} – {filters.max_year || '—'}
                      <button onClick={() => { setFilters(f => ({ ...f, min_year: undefined, max_year: undefined })); setPage(1); }} className="hover:text-destructive transition-colors"><X className="w-3 h-3" /></button>
                    </Badge>
                  )}
                  {filters.is_certified && (
                    <Badge variant="secondary" className="gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-normal">
                      Certified Only
                      <button onClick={() => { setFilters(f => ({ ...f, is_certified: undefined })); setPage(1); }} className="hover:text-destructive transition-colors"><X className="w-3 h-3" /></button>
                    </Badge>
                  )}
                </div>
              )}

              {/* Cars Grid / List */}
              {loading ? (
                <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5' : 'space-y-3'}>
                  {Array.from({ length: PAGE_SIZE }).map((_, i) => (
                    <div key={i} className="border border-border rounded-xl overflow-hidden bg-card">
                      <Skeleton className="aspect-[4/3] w-full bg-muted" />
                      <div className="p-4 space-y-3">
                        <Skeleton className="h-4 w-2/3 bg-muted" />
                        <Skeleton className="h-5 w-1/2 bg-muted" />
                        <div className="flex gap-2">
                          <Skeleton className="h-3 w-16 bg-muted rounded-full" />
                          <Skeleton className="h-3 w-16 bg-muted rounded-full" />
                          <Skeleton className="h-3 w-16 bg-muted rounded-full" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : cars.length === 0 ? (
                <div className="text-center py-24 px-4">
                  <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-5">
                    <Filter className="w-7 h-7 text-muted-foreground" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">No vehicles found</h3>
                  <p className="text-muted-foreground text-sm mb-6 max-w-xs mx-auto text-pretty">
                    No listings match your current filters. Try widening your search criteria.
                  </p>
                  <Button onClick={resetFilters} className="gap-2">
                    <X className="w-4 h-4" /> Clear All Filters
                  </Button>
                </div>
              ) : (
                <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5' : 'space-y-3'}>
                  {cars.map(car => (
                    <CarCard
                      key={car.id}
                      car={car}
                      variant={viewMode}
                      isWishlisted={wishlistedIds.has(car.id)}
                      onWishlistChange={(id, added) => setWishlistedIds(prev => {
                        const next = new Set(prev);
                        added ? next.add(id) : next.delete(id);
                        return next;
                      })}
                    />
                  ))}
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-1.5 mt-10 flex-wrap">
                  <Button
                    variant="outline" size="sm"
                    disabled={page === 1}
                    onClick={() => setPage(p => p - 1)}
                    className="h-9 w-9 p-0"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>

                  {(() => {
                    const pages: (number | '…')[] = [];
                    if (totalPages <= 7) {
                      for (let i = 1; i <= totalPages; i++) pages.push(i);
                    } else {
                      pages.push(1);
                      if (page > 3) pages.push('…');
                      const start = Math.max(2, page - 1);
                      const end = Math.min(totalPages - 1, page + 1);
                      for (let i = start; i <= end; i++) pages.push(i);
                      if (page < totalPages - 2) pages.push('…');
                      pages.push(totalPages);
                    }
                    return pages.map((p, i) =>
                      p === '…' ? (
                        <span key={`ellipsis-${i}`} className="w-9 h-9 flex items-center justify-center text-muted-foreground text-sm select-none">…</span>
                      ) : (
                        <Button
                          key={p}
                          variant={page === p ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setPage(p as number)}
                          className="w-9 h-9 p-0 text-sm"
                        >
                          {p}
                        </Button>
                      )
                    );
                  })()}

                  <Button
                    variant="outline" size="sm"
                    disabled={page === totalPages}
                    onClick={() => setPage(p => p + 1)}
                    className="h-9 w-9 p-0"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
