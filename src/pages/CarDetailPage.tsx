import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Heart, Share2, ChevronLeft, ChevronRight, Phone, MessageSquare,
  MapPin, Fuel, Settings2, Gauge, Calendar, Palette, Layers,
  ShieldCheck, CheckCircle, ArrowLeft, Car, AlertCircle, GitCompare,
  Facebook, Twitter, Link2, ZoomIn, X as IconX, Maximize2,
  User, Building2, ChevronRight as Breadcrumb
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import CarCard, { formatPrice } from '@/components/cars/CarCard';
import Header from '@/components/layouts/Header';
import Footer from '@/components/layouts/Footer';
import WhatsAppButton from '@/components/layouts/WhatsAppButton';
import { supabase } from '@/db/supabase';
import type { Car as CarType, Inquiry } from '@/types/types';
import { useAuth } from '@/contexts/AuthContext';
import { useCompare } from '@/contexts/CompareContext';
import { useSiteSettings } from '@/hooks/use-site-settings';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import LazyImage from '@/components/common/LazyImage';

// Track recently viewed in localStorage
function addToRecentlyViewed(id: string) {
  try {
    const existing: string[] = JSON.parse(localStorage.getItem('zy_recently_viewed') || '[]');
    const updated = [id, ...existing.filter(x => x !== id)].slice(0, 10);
    localStorage.setItem('zy_recently_viewed', JSON.stringify(updated));
  } catch {}
}

/* ── Lightbox component ───────────────────────────────────────────────── */
function Lightbox({ images, initial, onClose }: { images: string[]; initial: number; onClose: () => void }) {
  const [cur, setCur] = useState(initial);
  const [zoom, setZoom] = useState(1);
  const prev = useCallback(() => { setCur(i => (i - 1 + images.length) % images.length); setZoom(1); }, [images.length]);
  const next = useCallback(() => { setCur(i => (i + 1) % images.length); setZoom(1); }, [images.length]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose, prev, next]);

  // Swipe support
  const touchStart = { x: 0 };
  const onTouchStart = (e: React.TouchEvent) => { touchStart.x = e.touches[0].clientX; };
  const onTouchEnd = (e: React.TouchEvent) => {
    const dx = e.changedTouches[0].clientX - touchStart.x;
    if (Math.abs(dx) > 50) { dx < 0 ? next() : prev(); }
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/95 flex flex-col"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-3 shrink-0">
        <span className="text-white/60 text-sm">{cur + 1} / {images.length}</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoom(z => Math.min(z + 0.5, 3))}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => setZoom(1)}
            disabled={zoom === 1}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors disabled:opacity-30"
            title="Reset zoom"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
            title="Close (Esc)"
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main image */}
      <div className="flex-1 flex items-center justify-center relative overflow-hidden px-12">
        <button onClick={prev} className="absolute left-2 md:left-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white z-10">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <img
          src={images[cur]}
          alt=""
          className="max-h-full max-w-full object-contain transition-transform duration-200 select-none"
          style={{ transform: `scale(${zoom})`, cursor: zoom > 1 ? 'zoom-out' : 'zoom-in' }}
          onClick={() => setZoom(z => z > 1 ? 1 : 2)}
          draggable={false}
        />
        <button onClick={next} className="absolute right-2 md:right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white z-10">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Thumbnail strip */}
      {images.length > 1 && (
        <div className="shrink-0 flex gap-2 overflow-x-auto px-4 py-3 scrollbar-thin">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => { setCur(i); setZoom(1); }}
              className={cn('w-14 h-10 shrink-0 rounded overflow-hidden border-2 transition-all', i === cur ? 'border-white' : 'border-transparent opacity-50 hover:opacity-80')}
            >
              <img src={img} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CarDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { addToCompare, removeFromCompare, isComparing } = useCompare();
  const s = useSiteSettings();
  const [car, setCar] = useState<CarType | null>(null);
  const [similarCars, setSimilarCars] = useState<CarType[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);
  const [inquiry, setInquiry] = useState({ name: '', email: '', phone: '', message: '', type: 'general' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    const fetchCar = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('cars')
        .select('*, car_brands!brand_id(*), car_models!model_id(*)')
        .eq('id', id)
        .maybeSingle();
      if (!error && data) {
        setCar(data as CarType);
        addToRecentlyViewed(id);
        supabase.from('cars').update({ view_count: (data.view_count || 0) + 1 }).eq('id', id);
        const { data: similar } = await supabase
          .from('cars')
          .select('*, car_brands!brand_id(*), car_models!model_id(*)')
          .eq('status', 'active')
          .eq('body_type', data.body_type)
          .neq('id', id)
          .limit(4);
        if (similar) setSimilarCars(similar as CarType[]);
        if (user) {
          const { data: wl } = await supabase.from('wishlists').select('id').eq('user_id', user.id).eq('car_id', id).maybeSingle();
          setWishlisted(!!wl);
        }
      }
      setLoading(false);
    };
    fetchCar();
  }, [id, user]);

  useEffect(() => {
    if (user && profile) {
      setInquiry(i => ({
        ...i,
        name: profile.full_name || '',
        email: profile.email || '',
        phone: profile.phone || '',
      }));
    }
  }, [user, profile]);

  const handleWishlist = async () => {
    if (!user) { toast.error('Please sign in to save cars'); navigate('/auth'); return; }
    if (wishlisted) {
      await supabase.from('wishlists').delete().eq('user_id', user.id).eq('car_id', id!);
      setWishlisted(false); toast.success('Removed from wishlist');
    } else {
      await supabase.from('wishlists').insert({ user_id: user.id, car_id: id });
      setWishlisted(true); toast.success('Added to wishlist');
    }
  };

  const handleShare = (platform?: string) => {
    const url = window.location.href;
    if (platform === 'facebook') {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
    } else if (platform === 'twitter') {
      const tweetText = car ? ('Check out this ' + car.title + ' on XYZ Automobiles') : '';
      window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(tweetText)}`, '_blank');
    } else {
      navigator.clipboard.writeText(url);
      toast.success('Link copied to clipboard');
    }
  };

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiry.name || !inquiry.email || !inquiry.message) { toast.error('Please fill required fields'); return; }
    setSubmitting(true);
    const { error } = await supabase.from('inquiries').insert({
      car_id: id,
      user_id: user?.id || null,
      sender_name: inquiry.name,
      sender_email: inquiry.email,
      sender_phone: inquiry.phone || null,
      message: inquiry.message,
      inquiry_type: inquiry.type,
    });
    setSubmitting(false);
    if (error) { toast.error('Failed to send inquiry'); return; }
    toast.success('Inquiry sent! We\'ll get back to you shortly.');
    setInquiry(i => ({ ...i, message: '' }));
  };

  const whatsappMsg = car
    ? encodeURIComponent(`Hi! I'm interested in your ${car.year} ${car.title} listed on XYZ Automobiles for ${formatPrice(car.price)}. Can you provide more details?`)
    : '';

  if (loading) return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="pt-24 container mx-auto px-4 md:px-6 py-10">
        <div className="animate-pulse space-y-6">
          <div className="h-5 bg-muted rounded w-64" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 aspect-[16/9] bg-muted rounded-2xl" />
            <div className="space-y-4">
              <div className="h-6 bg-muted rounded w-3/4" />
              <div className="h-10 bg-muted rounded w-1/2" />
              <div className="h-32 bg-muted rounded" />
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );

  if (!car) return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="pt-24 container mx-auto px-4 md:px-6 py-20 text-center">
        <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <h2 className="font-semibold text-foreground mb-2">Listing Not Found</h2>
        <p className="text-muted-foreground text-sm mb-6">This listing may have been removed or is no longer available.</p>
        <Button onClick={() => navigate('/inventory')}>Browse All Cars</Button>
      </div>
      <Footer />
    </div>
  );

  const images = car.images?.length > 0 ? car.images : ['https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&q=80'];
  const isSold = car.status === 'sold';

  const specs = [
    { icon: Calendar, label: 'Year', value: String(car.year) },
    { icon: Gauge, label: 'Mileage', value: `${(car.mileage || 0).toLocaleString()} km` },
    { icon: Fuel, label: 'Fuel Type', value: car.fuel_type },
    { icon: Settings2, label: 'Transmission', value: car.transmission },
    { icon: Car, label: 'Body Type', value: car.body_type },
    { icon: Layers, label: 'Engine', value: car.engine_size || null },
    { icon: Palette, label: 'Color', value: car.color || null },
    { icon: MapPin, label: 'Registered In', value: car.registration_city || null },
    { icon: ShieldCheck, label: 'Assembly', value: car.assembly },
    { icon: CheckCircle, label: 'Condition', value: car.condition },
  ].filter(s => s.value && s.value !== 'undefined');

  return (
    <div className="min-h-screen bg-background font-montserrat">
      {lightboxOpen && (
        <Lightbox images={images} initial={activeImage} onClose={() => setLightboxOpen(false)} />
      )}
      <Header />

      <div className="pt-16">
        {/* ── Breadcrumb ─────────────────────────────────────────────────────── */}
        <div className="border-b border-border/60 bg-background/80 backdrop-blur-sm">
          <div className="container mx-auto px-4 md:px-6 py-3">
            <nav className="flex items-center gap-1.5 text-xs text-muted-foreground flex-wrap">
              <Link to="/" className="hover:text-foreground transition-colors">Home</Link>
              <Breadcrumb className="w-3 h-3 shrink-0" />
              <Link to="/inventory" className="hover:text-foreground transition-colors">Inventory</Link>
              <Breadcrumb className="w-3 h-3 shrink-0" />
              {car.car_brands?.name && (
                <>
                  <Link to={`/inventory?brand=${car.brand_id}`} className="hover:text-foreground transition-colors">{car.car_brands.name}</Link>
                  <Breadcrumb className="w-3 h-3 shrink-0" />
                </>
              )}
              <span className="text-foreground font-medium truncate max-w-[200px]">{car.title}</span>
            </nav>
          </div>
        </div>

        <div className="container mx-auto px-4 md:px-6 py-6 md:py-10">
          {/* ── Main Layout ────────────────────────────────────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 xl:gap-12">

            {/* ── LEFT COLUMN ── */}
            <div className="min-w-0 space-y-8">

              {/* Title block (mobile only) */}
              <div className="lg:hidden">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h1 className="text-xl font-bold leading-tight text-balance">{car.title}</h1>
                  {isSold && <Badge variant="destructive" className="shrink-0 text-xs">SOLD</Badge>}
                </div>
                <div className="text-2xl font-bold text-primary">
                  {formatPrice(car.price)}
                  {car.is_negotiable && <span className="text-xs font-normal text-muted-foreground ml-2">(Negotiable)</span>}
                </div>
              </div>

              {/* Image Gallery */}
              <div className="space-y-3">
                {/* Main image */}
                <div
                  className={cn(
                    'relative aspect-[16/9] md:aspect-[21/12] overflow-hidden rounded-2xl bg-muted group cursor-zoom-in',
                    isSold && 'grayscale'
                  )}
                  onClick={() => setLightboxOpen(true)}
                >
                  <img
                    src={images[activeImage]}
                    alt={car.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
                  />
                  {/* Zoom hint */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="bg-black/50 rounded-full p-3">
                      <ZoomIn className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  {/* Navigation arrows */}
                  {images.length > 1 && (
                    <>
                      <button
                        onClick={e => { e.stopPropagation(); setActiveImage(i => (i - 1 + images.length) % images.length); }}
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center hover:bg-background shadow-sm transition-all"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        onClick={e => { e.stopPropagation(); setActiveImage(i => (i + 1) % images.length); }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center hover:bg-background shadow-sm transition-all"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <div className="absolute bottom-3 right-3 bg-black/50 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-xs font-medium">
                        {activeImage + 1} / {images.length}
                      </div>
                    </>
                  )}
                  {/* Status overlays */}
                  <div className="absolute top-3 left-3 flex gap-2 flex-wrap">
                    {car.is_featured && !isSold && <Badge className="bg-primary text-primary-foreground text-xs shadow-sm">Featured</Badge>}
                    {car.is_certified && !isSold && <Badge className="bg-foreground text-background text-xs shadow-sm">Certified</Badge>}
                    {isSold && (
                      <div className="absolute inset-0 bg-foreground/40 flex items-center justify-center">
                        <span className="text-white font-bold text-2xl tracking-widest border-2 border-white/70 px-6 py-2 rounded">SOLD</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Thumbnail strip */}
                {images.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {images.map((img, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveImage(i)}
                        className={cn(
                          'w-[72px] h-[50px] shrink-0 rounded-lg overflow-hidden border-2 transition-all',
                          i === activeImage ? 'border-primary' : 'border-transparent opacity-55 hover:opacity-90 hover:border-border'
                        )}
                      >
                        <LazyImage src={img} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* ── Specs Grid ── */}
              <div>
                <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
                  <span className="w-1 h-4 bg-primary rounded-full inline-block" />
                  Vehicle Specifications
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {specs.map(({ icon: Icon, label, value }) => (
                    <div key={label} className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50 border border-border/60">
                      <div className="w-8 h-8 rounded-lg bg-background border border-border/80 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</div>
                        <div className="text-sm font-semibold capitalize mt-0.5 truncate">{value}</div>
                      </div>
                    </div>
                  ))}
                </div>
                {car.vin && (
                  <div className="mt-3 flex items-center gap-2 p-3 rounded-xl bg-secondary/50 border border-border/60 flex-wrap">
                    <span className="text-xs text-muted-foreground shrink-0">VIN / Chassis No:</span>
                    <code className="text-xs font-mono bg-background px-2 py-0.5 rounded border border-border text-foreground break-all">{car.vin}</code>
                  </div>
                )}
              </div>

              {/* ── Features ── */}
              {car.features?.length > 0 && (
                <div>
                  <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
                    <span className="w-1 h-4 bg-primary rounded-full inline-block" />
                    Features & Equipment
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {(car.features ?? []).map((f: string, i: number) => (
                      <span
                        key={i}
                        className="flex items-center gap-1.5 text-xs bg-secondary border border-border/60 text-foreground rounded-lg px-3 py-1.5"
                      >
                        <CheckCircle className="w-3 h-3 text-primary shrink-0" />
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Description ── */}
              {car.description && (
                <div>
                  <h2 className="text-base font-semibold mb-3 flex items-center gap-2">
                    <span className="w-1 h-4 bg-primary rounded-full inline-block" />
                    Description
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{car.description}</p>
                </div>
              )}

              {/* ── Inquiry Form ── */}
              <Card className="border border-border">
                <CardHeader className="pb-4">
                  <CardTitle className="text-base flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-primary" />
                    Send Inquiry
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleInquiry} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label>Full Name <span className="text-destructive">*</span></Label>
                        <Input
                          value={inquiry.name}
                          onChange={e => setInquiry(i => ({ ...i, name: e.target.value }))}
                          placeholder="Your full name"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Email <span className="text-destructive">*</span></Label>
                        <Input
                          type="email"
                          value={inquiry.email}
                          onChange={e => setInquiry(i => ({ ...i, email: e.target.value }))}
                          placeholder="your@email.com"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Phone</Label>
                        <Input
                          type="tel"
                          value={inquiry.phone}
                          onChange={e => setInquiry(i => ({ ...i, phone: e.target.value }))}
                          placeholder="+92 300 0000000"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Inquiry Type</Label>
                        <Select value={inquiry.type} onValueChange={v => setInquiry(i => ({ ...i, type: v }))}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="general">General Inquiry</SelectItem>
                            <SelectItem value="test_drive">Test Drive</SelectItem>
                            <SelectItem value="inspection">Inspection Request</SelectItem>
                            <SelectItem value="financing">Financing Info</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Message <span className="text-destructive">*</span></Label>
                      <Textarea
                        value={inquiry.message}
                        onChange={e => setInquiry(i => ({ ...i, message: e.target.value }))}
                        placeholder="I'm interested in this vehicle…"
                        rows={4}
                        required
                      />
                    </div>
                    <Button type="submit" disabled={submitting || isSold} className="w-full sm:w-auto">
                      {submitting ? 'Sending…' : isSold ? 'Listing Sold' : 'Send Inquiry'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* ── RIGHT COLUMN (Sticky Sidebar) ── */}
            <div className="space-y-5">
              <div className="lg:sticky lg:top-[84px] space-y-5">

                {/* Price & Title */}
                <div className="hidden lg:block">
                  <div className="flex items-start gap-2 mb-2">
                    <h1 className="text-xl font-bold leading-tight flex-1 text-balance">{car.title}</h1>
                    {isSold && <Badge variant="destructive" className="shrink-0 text-xs mt-0.5">SOLD</Badge>}
                  </div>
                  <div className="text-3xl font-bold text-primary">
                    {formatPrice(car.price)}
                  </div>
                  {car.is_negotiable && (
                    <span className="inline-block mt-1 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">Price Negotiable</span>
                  )}
                </div>

                {/* Quick specs */}
                <Card className="border border-border">
                  <CardContent className="p-4">
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        ['Year', String(car.year)],
                        ['Mileage', `${(car.mileage || 0).toLocaleString()} km`],
                        ['Fuel', car.fuel_type],
                        ['Gearbox', car.transmission],
                        ['City', car.registration_city || '—'],
                        ['Assembly', car.assembly],
                      ].map(([l, v]) => (
                        <div key={l}>
                          <div className="text-[10px] text-muted-foreground uppercase tracking-wide">{l}</div>
                          <div className="text-sm font-semibold capitalize mt-0.5">{v}</div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Contact actions — respects contact_display setting */}
                {!isSold && (() => {
                  const useAdmin = !car?.contact_display || car.contact_display === 'admin';
                  // When dealer_owner: use site whatsapp/phone (dealer contact is managed via site settings per listing)
                  const displayPhone = s.contact_phone;
                  const waNumber = s.whatsapp_number;
                  return (
                    <Card className="border border-border">
                      <CardContent className="p-4 space-y-3">
                        {!useAdmin && (
                          <div className="text-[10px] text-muted-foreground border border-border rounded-lg px-2.5 py-1.5 bg-muted/50">
                            Showing dealer / owner contact
                          </div>
                        )}
                        <a
                          href={`tel:${displayPhone}`}
                          className="flex items-center justify-center gap-2 w-full h-10 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
                        >
                          <Phone className="w-4 h-4" /> Call {useAdmin ? 'Us' : 'Seller'}
                        </a>
                        <a
                          href={`https://wa.me/${waNumber.replace(/\D/g, '')}?text=${whatsappMsg}`}
                          target="_blank" rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 w-full h-10 rounded-lg bg-[#25D366] text-white text-sm font-medium hover:bg-[#20bb5a] transition-colors"
                        >
                          <MessageSquare className="w-4 h-4" /> WhatsApp
                        </a>
                      </CardContent>
                    </Card>
                  );
                })()}

                {/* Save / Compare / Share */}
                <Card className="border border-border">
                  <CardContent className="p-4">
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={handleWishlist}
                        className={cn(
                          'flex flex-col items-center gap-1.5 py-3 rounded-xl border text-xs font-medium transition-all',
                          wishlisted ? 'bg-primary/10 border-primary/40 text-primary' : 'border-border hover:border-primary/30 hover:bg-muted text-muted-foreground hover:text-foreground'
                        )}
                      >
                        <Heart className={cn('w-4 h-4', wishlisted && 'fill-primary')} />
                        {wishlisted ? 'Saved' : 'Save'}
                      </button>
                      <button
                        onClick={() => {
                          if (isComparing(car.id)) { removeFromCompare(car.id); toast.success('Removed from compare'); }
                          else { const ok = addToCompare(car); if (!ok) toast.error('Compare list full'); else toast.success('Added to compare'); }
                        }}
                        className={cn(
                          'flex flex-col items-center gap-1.5 py-3 rounded-xl border text-xs font-medium transition-all',
                          isComparing(car.id) ? 'bg-primary/10 border-primary/40 text-primary' : 'border-border hover:border-primary/30 hover:bg-muted text-muted-foreground hover:text-foreground'
                        )}
                      >
                        <GitCompare className="w-4 h-4" />
                        {isComparing(car.id) ? 'Added' : 'Compare'}
                      </button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="flex flex-col items-center gap-1.5 py-3 rounded-xl border border-border hover:border-primary/30 hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-medium transition-all">
                            <Share2 className="w-4 h-4" />
                            Share
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem onClick={() => handleShare('facebook')} className="gap-2 text-xs">
                            <Facebook className="w-3.5 h-3.5" /> Facebook
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleShare('twitter')} className="gap-2 text-xs">
                            <Twitter className="w-3.5 h-3.5" /> Twitter / X
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleShare()} className="gap-2 text-xs">
                            <Link2 className="w-3.5 h-3.5" /> Copy Link
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardContent>
                </Card>

                {/* Seller / Dealer info */}
                <Card className="border border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold">XYZ Automobiles</div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {s.contact_address || 'Lahore, Pakistan'}
                        </div>
                      </div>
                    </div>
                    <Separator className="mb-3" />
                    <div className="space-y-1.5 text-xs text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        <span>{s.contact_phone}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="w-3.5 h-3.5 shrink-0" />
                        <span>Verified Dealer</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>

          {/* ── Similar Cars ── */}
          {similarCars.length > 0 && (
            <div className="mt-16 pt-10 border-t border-border">
              <div className="flex items-end justify-between mb-8">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="h-px w-5 bg-primary" />
                    <span className="text-primary text-xs font-semibold tracking-widest uppercase">You May Also Like</span>
                  </div>
                  <h2 className="text-xl font-bold">Similar Vehicles</h2>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate('/inventory')}>
                  View All
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {similarCars.map(c => <CarCard key={c.id} car={c} />)}
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
