import React, { useState, useEffect, useRef, useCallback, useMemo, lazy, Suspense } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Search, ArrowRight, Shield,
  CheckCircle, GitCompare, Clock, TrendingUp,
  ChevronDown, ChevronLeft, ChevronRight,
  Camera, Lock, Wrench
} from 'lucide-react';
import AuctionTicker from '@/components/home/AuctionTicker';
const StatsSection       = lazy(() => import('@/components/home/StatsSection'));
const TestimonialsSection = lazy(() => import('@/components/home/TestimonialsSection'));
const NewsletterSection  = lazy(() => import('@/components/home/NewsletterSection'));
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import CarCard from '@/components/cars/CarCard';
import Header from '@/components/layouts/Header';
import Footer from '@/components/layouts/Footer';
import WhatsAppButton from '@/components/layouts/WhatsAppButton';
import { supabase } from '@/db/supabase';
import { useSiteSettings } from '@/hooks/use-site-settings';
import { useHomeSections, type SectionId } from '@/hooks/use-home-sections';
import type { Car, CarBrand, CarModel, BlogPost, CarouselBrand } from '@/types/types';

import { cn } from '@/lib/utils';
import BodyTypeIcon from '@/components/common/BodyTypeIcon';

const CITIES = ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala'];
const YEARS = Array.from({ length: 26 }, (_, i) => (2025 - i).toString());

const BODY_TYPES = [
  { value: 'suv', label: 'SUV' },
  { value: 'sedan', label: 'Sedan' },
  { value: 'hatchback', label: 'Hatchback' },
  { value: 'coupe', label: 'Coupe' },
  { value: 'pickup', label: 'Pickup' },
  { value: 'crossover', label: 'Crossover' },
  { value: 'minivan', label: 'Minivan' },
  { value: 'wagon', label: 'Wagon' },
  { value: 'convertible', label: 'Convertible' },
];

// Recently viewed cars from localStorage
function getRecentlyViewed(): string[] {
  try { return JSON.parse(localStorage.getItem('zy_recently_viewed') || '[]'); } catch { return []; }
}

export default function HomePage() {
  const navigate = useNavigate();
  const siteSettings = useSiteSettings();
  const { isVisible, visibleOrdered } = useHomeSections();
  const [brands, setBrands] = useState<CarBrand[]>([]);
  const [carouselBrands, setCarouselBrands] = useState<CarouselBrand[]>([]);
  const [featuredCars, setFeaturedCars] = useState<Car[]>([]);
  const [latestCars, setLatestCars] = useState<Car[]>([]);
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Car[]>([]);
  const [wishlistedIds, setWishlistedIds] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<'all' | 'new' | 'used'>('all');

  // Carousel refs
  const brandCarouselRef = useRef<HTMLDivElement>(null);
  const bodyCarouselRef = useRef<HTMLDivElement>(null);

  const scrollCarousel = useCallback((ref: React.RefObject<HTMLDivElement | null>, dir: 'left' | 'right') => {
    if (!ref.current) return;
    const amount = ref.current.clientWidth * 0.7;
    ref.current.scrollBy({ left: dir === 'right' ? amount : -amount, behavior: 'smooth' });
  }, []);

  // Search state — cascading brand → model
  const [searchBrand, setSearchBrand] = useState('all');
  const [searchModel, setSearchModel] = useState('all');
  const [searchCity, setSearchCity] = useState('all');
  const [searchYear, setSearchYear] = useState('all');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [heroModels, setHeroModels] = useState<CarModel[]>([]);

  // Split data loading into smaller, cacheable chunks
  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    const fetchBrands = async () => {
      const { data } = await supabase.from('car_brands').select('*').order('name').limit(100);
      if (isMounted && data) setBrands(data);
    };

    const fetchCarousel = async () => {
      const { data } = await supabase.from('carousel_brands').select('*')
        .eq('is_active', true).order('sort_order').order('name').limit(50);
      if (isMounted && data) setCarouselBrands(data as CarouselBrand[]);
    };

    const fetchFeatured = async () => {
      const { data } = await supabase.from('cars')
        .select('id,title,price,status,is_featured,condition,fuel_type,mileage,transmission,registration_city,images,brand_id,model_id')
        .eq('status', 'active').eq('is_featured', true).order('created_at', { ascending: false }).limit(8);
      if (isMounted && data) setFeaturedCars(data as Car[]);
    };

    const fetchLatest = async () => {
      const { data } = await supabase.from('cars')
        .select('id,title,price,status,is_featured,condition,fuel_type,mileage,transmission,registration_city,images,brand_id,model_id')
        .eq('status', 'active').order('created_at', { ascending: false }).limit(8);
      if (isMounted && data) setLatestCars(data as Car[]);
    };

    const fetchBlogs = async () => {
      const { data } = await supabase.from('blog_posts')
        .select('*').eq('status', 'published').order('published_at', { ascending: false }).limit(3);
      if (isMounted && data) setBlogs(data);
    };

    const fetchRecentlyViewed = async () => {
      const ids = getRecentlyViewed();
      if (ids.length === 0) return;
      const { data } = await supabase.from('cars')
        .select('id,title,price,status,condition,fuel_type,mileage,transmission,registration_city,images,brand_id,model_id')
        .in('id', ids).eq('status', 'active').limit(6);
      if (isMounted && data) {
        const ordered = ids.map(id => data.find(c => c.id === id)).filter(Boolean) as Car[];
        setRecentlyViewed(ordered);
      }
    };

    // Start all fetches in parallel but don't wait for all
    Promise.all([fetchBrands(), fetchCarousel(), fetchFeatured(), fetchLatest(), fetchBlogs(), fetchRecentlyViewed()])
      .catch(err => console.error('Error fetching homepage data:', err));

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  // Cascading: load models when brand changes in hero search
  useEffect(() => {
    if (searchBrand === 'all') { setHeroModels([]); setSearchModel('all'); return; }
    let isMounted = true;
    supabase.from('car_models').select('*').eq('brand_id', searchBrand).order('name')
      .then(({ data }) => { if (isMounted && data) setHeroModels(data); if (isMounted) setSearchModel('all'); });
    return () => { isMounted = false; };
  }, [searchBrand]);

  const handleSearch = useCallback(() => {
    const params = new URLSearchParams();
    if (searchBrand !== 'all') params.set('brand_id', searchBrand);
    if (searchModel !== 'all') params.set('model_id', searchModel);
    if (searchCity !== 'all') params.set('city', searchCity);
    if (searchYear !== 'all') params.set('min_year', searchYear);
    if (searchKeyword) params.set('search', searchKeyword);
    if (activeTab !== 'all') params.set('condition', activeTab);
    navigate(`/inventory?${params.toString()}`);
  }, [searchBrand, searchModel, searchCity, searchYear, searchKeyword, activeTab, navigate]);

  const displayedCars = useMemo(() =>
    activeTab === 'all' ? featuredCars : activeTab === 'new'
      ? latestCars.filter(c => c.condition === 'new')
      : latestCars.filter(c => c.condition !== 'new'),
  [activeTab, featuredCars, latestCars]);

  // Sorted brands for hero dropdown (alphabetical, "Other" last)
  const sortedBrandsForSearch = useMemo(() => [
    ...brands.filter(b => b.name !== 'Other').sort((a, b) => a.name.localeCompare(b.name)),
    ...brands.filter(b => b.name === 'Other'),
  ], [brands]);

  const heroImageUrl = siteSettings.hero_image_url || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1920&q=80';

  return (
    <div className="min-h-screen bg-background font-montserrat overflow-x-hidden">
      <Header />
      <AuctionTicker />

      {/* ── HERO ── */}
      <section className="relative min-h-screen flex items-center overflow-hidden">
        {/* Background image — from DB settings */}
        <div className="absolute inset-0">
          <img
            src={heroImageUrl}
            alt="Premium vehicle"
            className="w-full h-full object-cover"
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
          {/* Aesthetic overlay: dark left-fade + subtle vignette */}
          <div className="absolute inset-0" style={{ background: 'linear-gradient(105deg, rgba(5,7,12,0.92) 0%, rgba(5,7,12,0.75) 40%, rgba(5,7,12,0.35) 70%, rgba(5,7,12,0.15) 100%)' }} />
          <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 10% 70%, rgba(139,20,30,0.18) 0%, transparent 55%)' }} />
          <div className="absolute inset-0 grid-pattern-dark opacity-15" />
        </div>

        <div className="relative z-10 container mx-auto px-4 md:px-6 pt-28 pb-24">
          <div className="max-w-3xl">
            {/* Eyebrow */}
            <div className="flex items-center gap-2 mb-5 opacity-0 intersect:opacity-100 transition duration-700">
              <div className="h-px w-8 bg-primary" />
              <span className="text-primary text-xs font-semibold tracking-[0.2em] uppercase">Pakistan's Premium Auto Marketplace</span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white leading-[1.08] mb-5 opacity-0 intersect:opacity-100 transition duration-700 delay-100 text-balance">
              {siteSettings.hero_title || 'Find Your'} <br />
              <span className="gradient-text">Perfect Drive</span>
            </h1>

            <p className="text-base md:text-lg text-white/60 mb-10 max-w-lg leading-relaxed opacity-0 intersect:opacity-100 transition duration-700 delay-200 text-pretty">
              {siteSettings.hero_subtitle || 'Browse verified vehicles from trusted dealers and private sellers across Pakistan.'}
            </p>

            {/* Search Card */}
            <div className="glass rounded-2xl p-5 md:p-6 opacity-0 intersect:opacity-100 transition duration-700 delay-300">
              {/* Condition Pills */}
              <div className="flex gap-2 mb-5">
                {(['all', 'new', 'used'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      'px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide capitalize transition-all',
                      activeTab === tab
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-white/25 text-white/60 hover:border-white/50 hover:text-white'
                    )}
                  >
                    {tab === 'all' ? 'All Cars' : tab}
                  </button>
                ))}
              </div>

              {/* Row 1: Make → Model → City → Year */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mb-2.5">
                <Select value={searchBrand} onValueChange={v => { setSearchBrand(v); }}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white h-10 text-sm">
                    <SelectValue placeholder="Make" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Makes</SelectItem>
                    {sortedBrandsForSearch.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                  </SelectContent>
                </Select>

                <Select
                  value={searchModel}
                  onValueChange={setSearchModel}
                  disabled={searchBrand === 'all'}
                >
                  <SelectTrigger className="bg-white/10 border-white/20 text-white h-10 text-sm disabled:opacity-50">
                    <SelectValue placeholder="Model" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Models</SelectItem>
                    {[...heroModels].sort((a, b) => a.name.localeCompare(b.name)).filter(m => m.name !== 'Other').map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
                    {heroModels.length > 0 && <SelectItem value="other">Other</SelectItem>}
                  </SelectContent>
                </Select>

                <Select value={searchCity} onValueChange={setSearchCity}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white h-10 text-sm">
                    <SelectValue placeholder="City" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Cities</SelectItem>
                    {CITIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>

                <Select value={searchYear} onValueChange={setSearchYear}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white h-10 text-sm">
                    <SelectValue placeholder="Year" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any Year</SelectItem>
                    {YEARS.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {/* Row 2: keyword + search button */}
              <div className="flex gap-2.5">
                <Input
                  placeholder="Search by keyword..."
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/35 h-10 flex-1"
                  value={searchKeyword}
                  onChange={e => setSearchKeyword(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                />
                <Button onClick={handleSearch} className="h-10 px-6 btn-3d gap-2 shrink-0">
                  <Search className="w-4 h-4" />
                  <span className="hidden sm:inline">Search</span>
                </Button>
              </div>
            </div>

            {/* Popular quick-links */}
            <div className="flex gap-3 mt-5 flex-wrap opacity-0 intersect:opacity-100 transition duration-700 delay-400">
              <span className="text-white/40 text-xs self-center">Popular:</span>
              {['Toyota Corolla', 'Honda Civic', 'Suzuki Alto', 'Toyota Fortuner'].map(q => (
                <button
                  key={q}
                  onClick={() => navigate(`/inventory?search=${encodeURIComponent(q)}`)}
                  className="text-xs text-white/60 hover:text-white border border-white/15 hover:border-white/35 px-3 py-1.5 rounded-full transition-all"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scroll cue */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-40">
          <ChevronDown className="w-4 h-4 text-white animate-bounce" />
        </div>
      </section>
      {isVisible('featured') && (
      <section className="py-20 md:py-24">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex items-end justify-between mb-10">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="h-px w-6 bg-primary" />
                <span className="text-primary text-xs font-semibold tracking-widest uppercase">Curated Selection</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground">Featured Vehicles</h2>
              <p className="text-muted-foreground text-sm mt-1.5 max-w-md">Hand-picked listings from verified dealers and certified sellers.</p>
            </div>
            <Link to="/inventory?is_featured=true">
              <Button variant="outline" size="sm" className="hidden md:flex gap-2 h-9">
                View All <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          {displayedCars.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-muted rounded-xl aspect-[4/5] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {(displayedCars.length > 0 ? displayedCars : latestCars).map(car => (
                <div key={car.id} className="card-3d rounded-xl overflow-hidden">
                  <CarCard
                    car={car}
                    isWishlisted={wishlistedIds.has(car.id)}
                    onWishlistChange={(id, added) => setWishlistedIds(prev => {
                      const next = new Set(prev);
                      added ? next.add(id) : next.delete(id);
                      return next;
                    })}
                  />
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-center mt-10">
            <Button onClick={() => navigate('/inventory')} className="gap-2 h-11 px-8 btn-3d">
              Browse All Inventory <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </section>
      )}
      {isVisible('brands') && (
      <section className="py-20 bg-secondary/50 border-y border-border">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex items-end justify-between mb-10">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="h-px w-6 bg-primary" />
                <span className="text-primary text-xs font-semibold tracking-widest uppercase">All Brands</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold">Browse by Make</h2>
              <p className="text-muted-foreground text-sm mt-1">Pakistan's most popular automotive brands</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => scrollCarousel(brandCarouselRef, 'left')}
                aria-label="Scroll left"
                className="w-9 h-9 rounded-full border border-border bg-background flex items-center justify-center hover:border-primary/50 hover:bg-primary/5 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => scrollCarousel(brandCarouselRef, 'right')}
                aria-label="Scroll right"
                className="w-9 h-9 rounded-full border border-border bg-background flex items-center justify-center hover:border-primary/50 hover:bg-primary/5 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* DB-driven carousel track */}
          <div className="relative">
            <div
              ref={brandCarouselRef}
              className="flex gap-3 overflow-x-auto scroll-smooth pb-2"
              style={{ scrollbarWidth: 'none' }}
            >
              {(carouselBrands.length > 0 ? carouselBrands : brands.slice(0, 20)).map(item => {
                const logoSrc = (item as CarouselBrand).logo_url || null;
                const brandName = item.name;
                const brandId = (item as CarouselBrand).brand_id ?? (item as CarBrand).id;
                return (
                  <button
                    key={item.id}
                    onClick={() => brandId ? navigate(`/inventory?brand_id=${brandId}`) : navigate(`/inventory?search=${encodeURIComponent(brandName)}`)}
                    className="group flex flex-col items-center gap-3 pt-5 pb-4 px-3 rounded-xl border border-border bg-card hover:border-primary/40 hover:shadow-card transition-all duration-200 shrink-0 w-28"
                  >
                    <div className="w-12 h-12 flex items-center justify-center">
                      {logoSrc ? (
                        <img
                          src={logoSrc}
                          alt={brandName}
                          className="w-12 h-12 object-contain"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                            (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                          }}
                        />
                      ) : null}
                      <span className={cn(
                        'w-12 h-12 rounded-full bg-muted flex items-center justify-center text-lg font-bold text-muted-foreground',
                        logoSrc ? 'hidden' : ''
                      )}>
                        {brandName[0]}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-foreground group-hover:text-primary transition-colors text-center leading-tight line-clamp-2 w-full">
                      {brandName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
      )}
      {isVisible('body_types') && (
      <section className="py-20 md:py-24">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex items-end justify-between mb-10">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="h-px w-6 bg-primary" />
                <span className="text-primary text-xs font-semibold tracking-widest uppercase">Body Styles</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-balance">Find by Body Style</h2>
              <p className="text-muted-foreground text-sm mt-1">The type of vehicle that suits your lifestyle</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => scrollCarousel(bodyCarouselRef, 'left')}
                aria-label="Scroll left"
                className="w-9 h-9 rounded-full border border-border bg-background flex items-center justify-center hover:border-primary/50 hover:bg-primary/5 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => scrollCarousel(bodyCarouselRef, 'right')}
                aria-label="Scroll right"
                className="w-9 h-9 rounded-full border border-border bg-background flex items-center justify-center hover:border-primary/50 hover:bg-primary/5 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Carousel track */}
          <div
            ref={bodyCarouselRef}
            className="flex gap-3 overflow-x-auto scroll-smooth pb-2"
            style={{ scrollbarWidth: 'none' }}
          >
            {BODY_TYPES.map(bt => (
              <button
                key={bt.value}
                onClick={() => navigate(`/inventory?body_type=${bt.value}`)}
                className="group flex flex-col items-center gap-2.5 p-5 rounded-xl border border-border bg-card hover:border-primary/50 hover:bg-primary/3 hover:shadow-card transition-all duration-200 text-center shrink-0 w-32"
              >
                <div className="w-14 h-9 flex items-center justify-center text-muted-foreground group-hover:text-primary transition-colors">
                  <BodyTypeIcon type={bt.value} className="w-full h-full" />
                </div>
                <span className="text-xs font-medium text-foreground group-hover:text-primary transition-colors">{bt.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
      )}
      {/* ── RECENTLY VIEWED ── */}
      {isVisible('recently_viewed') && recentlyViewed.length > 0 && (
        <section className="py-16 bg-secondary/30 border-y border-border">
          <div className="container mx-auto px-4 md:px-6">
            <div className="flex items-center gap-3 mb-8">
              <Clock className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-bold">Recently Viewed</h2>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-3 scroll-thin -mx-1 px-1">
              {recentlyViewed.map(car => (
                <div key={car.id} className="w-64 shrink-0 card-hover rounded-xl overflow-hidden">
                  <CarCard car={car} isWishlisted={wishlistedIds.has(car.id)} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
      {isVisible('latest') && (
      <section className="py-20 md:py-24">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex items-end justify-between mb-10">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="h-px w-6 bg-primary" />
                <span className="text-primary text-xs font-semibold tracking-widest uppercase">Just Listed</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold">Latest Arrivals</h2>
            </div>
            <Link to="/inventory">
              <Button variant="outline" size="sm" className="hidden md:flex gap-2 h-9">
                All Cars <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {latestCars.map(car => (
              <div key={car.id} className="card-3d rounded-xl overflow-hidden">
                <CarCard
                  car={car}
                  isWishlisted={wishlistedIds.has(car.id)}
                  onWishlistChange={(id, added) => setWishlistedIds(prev => {
                    const next = new Set(prev);
                    added ? next.add(id) : next.delete(id);
                    return next;
                  })}
                />
              </div>
            ))}
          </div>
        </div>
      </section>
      )}
      {isVisible('why_us') && (
      <section className="py-20 bg-foreground relative overflow-hidden">
        <div className="absolute inset-0 grid-pattern-dark opacity-30 pointer-events-none" />
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 80% 50%, rgba(139,20,30,0.12) 0%, transparent 60%)' }} />

        <div className="relative container mx-auto px-4 md:px-6">
          <div className="text-center mb-14">
            <div className="flex items-center justify-center gap-2 mb-3">
              <div className="h-px w-6 bg-primary" />
              <span className="text-primary text-xs font-semibold tracking-widest uppercase">Our Promise</span>
              <div className="h-px w-6 bg-primary" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-white">Why Choose ZY Automobiles?</h2>
            <p className="text-white/50 text-sm mt-2 max-w-md mx-auto">We've built Pakistan's most trusted automotive marketplace with features that matter.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Shield, title: 'Verified Listings', desc: 'Every vehicle goes through our multi-point verification process before being listed on the platform.' },
              { icon: TrendingUp, title: 'Best Market Prices', desc: 'Our pricing insights ensure you always get fair market value, whether you are buying or selling.' },
              { icon: GitCompare, title: 'Smart Comparison', desc: 'Compare up to 3 vehicles side-by-side with detailed spec sheets and full feature breakdowns.' },
              { icon: Wrench, title: 'Expert Inspection', desc: 'Our certified inspectors assess every vehicle\'s condition so you buy with complete peace of mind.' },
              { icon: Lock, title: 'Secure Transactions', desc: 'Our secure platform safeguards every deal — protecting both buyers and sellers from start to finish.' },
              { icon: Camera, title: 'Professional Photography', desc: 'Listings feature high-quality professional photos that showcase every vehicle at its very best.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="glass rounded-xl p-6 hover:bg-white/10 transition-colors group">
                <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center mb-4 group-hover:bg-primary/30 transition-colors">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="text-white font-semibold mb-2">{title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}
      {/* ── BLOG / NEWS ── */}
      {isVisible('blog') && blogs.length > 0 && (
        <section className="py-20 md:py-24">
          <div className="container mx-auto px-4 md:px-6">
            <div className="flex items-end justify-between mb-10">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-px w-6 bg-primary" />
                  <span className="text-primary text-xs font-semibold tracking-widest uppercase">Automotive Insights</span>
                </div>
                <h2 className="text-2xl md:text-3xl font-bold">Latest News & Tips</h2>
              </div>
              <Link to="/blog">
                <Button variant="outline" size="sm" className="hidden md:flex gap-2 h-9">
                  All Articles <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {blogs.map((post, idx) => (
                <Link
                  key={post.id}
                  to={`/blog/${post.slug}`}
                  className={cn('group block rounded-xl overflow-hidden border border-border card-3d bg-card h-full', idx === 0 && 'md:col-span-1')}
                >
                  {post.cover_image && (
                    <div className="aspect-video overflow-hidden">
                      <img
                        src={post.cover_image}
                        alt={post.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                  )}
                  <div className="p-5">
                    <div className="flex gap-2 mb-3 flex-wrap">
                      {(post.tags || []).slice(0, 2).map(tag => (
                        <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                      ))}
                    </div>
                    <h3 className="font-semibold text-sm group-hover:text-primary transition-colors line-clamp-2 text-balance mb-2">{post.title}</h3>
                    {post.excerpt && <p className="text-muted-foreground text-xs line-clamp-2 text-pretty">{post.excerpt}</p>}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      <Suspense fallback={<div className="h-48 bg-muted/20 animate-pulse" />}>
        <StatsSection />
      </Suspense>
      <Suspense fallback={<div className="h-48 bg-muted/20 animate-pulse" />}>
        <TestimonialsSection />
      </Suspense>
      <Suspense fallback={null}>
        <NewsletterSection />
      </Suspense>

      {isVisible('sell_cta') && (
      <section className="py-20 bg-secondary/40 border-y border-border">
        <div className="container mx-auto px-4 md:px-6">
          <div className="max-w-3xl mx-auto text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <TrendingUp className="w-7 h-7 text-primary" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold mb-4 text-balance">Ready to Sell Your Car?</h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto text-pretty">List your vehicle in under 5 minutes. Reach thousands of verified buyers across Pakistan. Get the best price guaranteed.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button size="lg" onClick={() => navigate('/sell')} className="h-12 px-8 gap-2 btn-3d">
                List Your Car Free <ArrowRight className="w-4 h-4" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate('/contact')} className="h-12 px-8">
                Talk to an Expert
              </Button>
            </div>
            <div className="flex items-center justify-center gap-6 mt-8 flex-wrap">
              {['Professional Photography', 'Expert Valuation', 'Dedicated Support', 'Premium Exposure'].map(f => (
                <div key={f} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CheckCircle className="w-3.5 h-3.5 text-success shrink-0" />
                  {f}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      )}
      {isVisible('compare_cta') && (
      <section className="py-16">
        <div className="container mx-auto px-4 md:px-6">
          <div className="rounded-2xl overflow-hidden bg-foreground relative">
            <div className="absolute inset-0 grid-pattern-dark opacity-40 pointer-events-none" />
            <div className="relative p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <GitCompare className="w-5 h-5 text-primary" />
                  <span className="text-primary text-xs font-semibold tracking-widest uppercase">New Feature</span>
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">Compare Cars Side by Side</h3>
                <p className="text-white/55 text-sm max-w-sm">Select up to 3 vehicles and compare their full specifications, prices, and features in one detailed view.</p>
              </div>
              <Button size="lg" onClick={() => navigate('/compare')} className="shrink-0 h-12 px-8 gap-2 btn-3d">
                <GitCompare className="w-4 h-4" />
                Start Comparing
              </Button>
            </div>
          </div>
        </div>
      </section>
      )}
      {/* Mobile app section removed */}
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
