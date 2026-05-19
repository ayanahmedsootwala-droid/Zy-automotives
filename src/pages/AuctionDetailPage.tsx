import React, { useState, useEffect, useCallback } from 'react';
/**
 * AuctionDetailPage — full detail view for a single auction.
 * Features: image gallery, live countdown, bid placement, realtime bid history,
 * vehicle specs, watchlist toggle.
 */
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Clock, TrendingUp, Gavel, Heart, ChevronLeft, ChevronRight,
  Calendar, Fuel, Gauge, Cog, MapPin, Star,
  Info, History, ArrowUpRight, AlertCircle, Share2, Zap,
  Shield, CheckCircle2, ExternalLink, AlertTriangle, DollarSign, Loader2, Video
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import Header from '@/components/layouts/Header';
import Footer from '@/components/layouts/Footer';
import WhatsAppButton from '@/components/layouts/WhatsAppButton';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { formatPakistaniUnit } from '@/lib/format-pkr';
import type { Auction, AuctionBid } from '@/types/types';

// ── helpers ───────────────────────────────────────────────────
function formatPrice(n: number) {
  if (n >= 10_000_000) return `PKR ${(n / 10_000_000).toFixed(2)}Cr`;
  if (n >= 100_000)    return `PKR ${(n / 100_000).toFixed(1)}L`;
  return `PKR ${n.toLocaleString()}`;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString('en-PK', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function useCountdown(endAt: string, enabled: boolean) {
  const calc = useCallback(() => {
    if (!enabled) return { d: 0, h: 0, m: 0, s: 0, ended: true };
    const diff = new Date(endAt).getTime() - Date.now();
    if (diff <= 0) return { d: 0, h: 0, m: 0, s: 0, ended: true };
    return {
      d: Math.floor(diff / 86400000),
      h: Math.floor((diff % 86400000) / 3600000),
      m: Math.floor((diff % 3600000) / 60000),
      s: Math.floor((diff % 60000) / 1000),
      ended: false,
    };
  }, [endAt, enabled]);
  const [t, setT] = useState(calc);
  useEffect(() => {
    if (!enabled) return;
    setT(calc());
    const id = setInterval(() => setT(calc()), 1000);
    return () => clearInterval(id);
  }, [calc, enabled]);
  return t;
}

// ── Countdown display ─────────────────────────────────────────
function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center min-w-[3rem]">
      <span className="text-2xl md:text-3xl font-bold tabular-nums leading-none">
        {String(value).padStart(2, '0')}
      </span>
      <span className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">{label}</span>
    </div>
  );
}

// ── Image gallery ─────────────────────────────────────────────
function Gallery({ images }: { images: string[] }) {
  const [idx, setIdx] = useState(0);
  if (!images.length) return (
    <div className="aspect-video bg-muted rounded-xl flex items-center justify-center">
      <Gavel className="w-16 h-16 text-muted-foreground/20" />
    </div>
  );
  return (
    <div className="space-y-2">
      <div className="relative aspect-video rounded-xl overflow-hidden bg-muted group">
        <img src={images[idx]} alt="Auction vehicle" className="w-full h-full object-cover" />
        {images.length > 1 && (
          <>
            <button
              onClick={() => setIdx(i => (i - 1 + images.length) % images.length)}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-background/80 border border-border flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIdx(i => (i + 1) % images.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-background/80 border border-border flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-3 right-3 bg-background/80 border border-border text-xs px-2 py-1 rounded-full">
              {idx + 1} / {images.length}
            </div>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          {images.map((src, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              className={cn(
                'w-16 h-12 rounded-md overflow-hidden border-2 shrink-0 transition-all',
                i === idx ? 'border-primary' : 'border-transparent opacity-60 hover:opacity-100'
              )}
            >
              <img src={src} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Related Auctions ─────────────────────────────────────────
function RelatedAuctions({ currentId }: { currentId: string }) {
  const [related, setRelated] = useState<Auction[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    supabase
      .from('auctions')
      .select('id, title, images, current_bid, start_price, status, end_at')
      .in('status', ['active', 'scheduled'])
      .neq('id', currentId)
      .limit(3)
      .then(({ data }) => { if (data) setRelated(data as Auction[]); });
  }, [currentId]);

  if (!related.length) return null;

  return (
    <div className="border border-border rounded-xl p-4">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Other Active Auctions</h3>
      <div className="space-y-2.5">
        {related.map(a => {
          const img = a.images?.[0];
          const price = a.current_bid ?? a.start_price;
          return (
            <button
              key={a.id}
              onClick={() => navigate(`/auctions/${a.id}`)}
              className="w-full flex items-center gap-3 text-left hover:bg-muted/50 rounded-lg p-1.5 transition-colors group"
            >
              <div className="w-12 h-10 rounded-md overflow-hidden bg-muted shrink-0">
                {img
                  ? <img src={img} alt={a.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  : <div className="w-full h-full flex items-center justify-center"><Gavel className="w-4 h-4 text-muted-foreground/30" /></div>
                }
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium truncate">{a.title}</div>
                <div className="text-[10px] text-primary font-semibold">{formatPrice(price)}</div>
              </div>
              <ExternalLink className="w-3 h-3 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────
export default function AuctionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [auction, setAuction] = useState<Auction | null>(null);
  const [bids, setBids]       = useState<AuctionBid[]>([]);
  const [loading, setLoading] = useState(true);
  const [bidAmount, setBidAmount] = useState('');
  const [placing, setPlacing]    = useState(false);
  const [watched, setWatched]    = useState(false);
  const [activeTab, setActiveTab] = useState<'specs' | 'history'>('specs');
  const [autoBid, setAutoBid]    = useState(false);
  const [maxBidAmount, setMaxBidAmount] = useState('');
  const [shareTooltip, setShareTooltip] = useState(false);
  const [depositLoading, setDepositLoading] = useState(false);
  const [hasDeposit, setHasDeposit] = useState(false);

  const loadAuction = useCallback(async () => {
    if (!id) return;
    const { data } = await supabase
      .from('auctions')
      .select('*, cars!car_id(id, title, images, price)')
      .eq('id', id)
      .maybeSingle();
    if (data) setAuction(data as Auction);
    setLoading(false);
  }, [id]);

  const loadBids = useCallback(async () => {
    if (!id) return;
    const { data, error } = await supabase
      .from('auction_bids')
      .select('id, auction_id, amount, created_at, is_auto, bidder_id, profiles!auction_bids_bidder_id_fkey(full_name, email)')
      .eq('auction_id', id)
      .order('amount', { ascending: false })
      .limit(50);
    if (error) {
      console.error('Failed to load bids:', error);
      return;
    }
    if (data) {
      // Deduplicate by id to prevent double entries from rapid realtime events
      setBids(prev => {
        const incoming = data as unknown as AuctionBid[];
        const ids = new Set(incoming.map(b => b.id));
        const merged = [...incoming, ...prev.filter(b => !ids.has(b.id))];
        // Keep sorted by amount desc, then by created_at desc for same amount
        merged.sort((a, b) => b.amount - a.amount || new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        return merged.slice(0, 50);
      });
    }
  }, [id]);
  const loadWatchlist = useCallback(async () => {
    if (!user || !id) return;
    const { data } = await supabase
      .from('auction_watchlist')
      .select('id')
      .eq('auction_id', id)
      .eq('user_id', user.id)
      .maybeSingle();
    setWatched(!!data);
  }, [id, user]);

  const checkDeposit = useCallback(async () => {
    if (!user || !id) return;
    const { data } = await supabase
      .from('auction_deposits')
      .select('id')
      .eq('auction_id', id)
      .eq('bidder_id', user.id)
      .maybeSingle();
    setHasDeposit(!!data);
  }, [id, user]);

  useEffect(() => {
    loadAuction();
    loadBids();
    loadWatchlist();
    checkDeposit();
  }, [loadAuction, loadBids, loadWatchlist, checkDeposit]);

  // Realtime subscriptions
  useEffect(() => {
    if (!id) return;
    // Debounce rapid-fire realtime events to prevent redundant fetches
    let auctionTimer: ReturnType<typeof setTimeout>;
    let bidsTimer: ReturnType<typeof setTimeout>;
    const debouncedLoadAuction = () => { clearTimeout(auctionTimer); auctionTimer = setTimeout(loadAuction, 120); };
    const debouncedLoadBids    = () => { clearTimeout(bidsTimer);   bidsTimer   = setTimeout(loadBids,   80); };

    const ch = supabase
      .channel(`auction-detail-${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'auctions', filter: `id=eq.${id}` }, debouncedLoadAuction)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'auction_bids', filter: `auction_id=eq.${id}` }, () => {
        debouncedLoadAuction();
        debouncedLoadBids();
      })
      .subscribe();
    return () => {
      clearTimeout(auctionTimer);
      clearTimeout(bidsTimer);
      supabase.removeChannel(ch);
    };
  }, [id, loadAuction, loadBids]);

  const isActive  = auction?.status === 'active';
  const isEnded   = auction?.status === 'ended' || auction?.status === 'cancelled';
  const isScheduled = auction?.status === 'scheduled';

  const countdown = useCountdown(auction?.end_at ?? new Date().toISOString(), isActive);

  const minBid = auction
    ? (auction.current_bid != null ? auction.current_bid + auction.bid_increment : auction.start_price)
    : 0;

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: auction?.title, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url).then(() => {
        setShareTooltip(true);
        setTimeout(() => setShareTooltip(false), 2000);
      });
    }
  };

  const handlePlaceDeposit = async () => {
    if (!user || !auction?.id) return;
    setDepositLoading(true);
    const { error } = await supabase.from('auction_deposits').insert({
      auction_id: auction.id,
      bidder_id: user.id,
      amount: (auction as any).deposit_amount,
      status: 'pending',
    });
    if (error) {
      if (error.code === '23505') {
        toast.info('Deposit already submitted. Awaiting approval.');
        setHasDeposit(true);
      } else {
        toast.error('Failed to submit deposit request.');
      }
    } else {
      toast.success('Deposit submitted! Awaiting admin approval to bid.');
      setHasDeposit(true);
    }
    setDepositLoading(false);
  };

  const handleBid = async () => {
    if (!user) { toast.error('Please sign in to place a bid'); navigate('/auth'); return; }
    if (!auction) return;
    const amount = parseFloat(bidAmount.replace(/,/g, ''));
    if (isNaN(amount) || amount < minBid) {
      toast.error(`Minimum bid is ${formatPrice(minBid)}`);
      return;
    }
    if (autoBid) {
      const maxAmt = parseFloat(maxBidAmount.replace(/,/g, ''));
      if (isNaN(maxAmt) || maxAmt <= amount) {
        toast.error('Max auto-bid must be greater than your current bid');
        return;
      }
    }
    const maxBidVal = autoBid ? parseFloat(maxBidAmount.replace(/,/g, '')) : null;
    setPlacing(true);
    const { data: bidResult, error: bidError } = await supabase.rpc('place_bid', {
      p_auction_id: auction.id,
      p_amount: amount,
      p_max_bid: maxBidVal ?? undefined
    });
    setPlacing(false);
    if (bidError) {
      toast.error(bidError.message || 'Failed to place bid');
    } else if (bidResult && typeof bidResult === 'object' && 'error' in bidResult) {
      toast.error(String(bidResult.error) || 'Failed to place bid');
    } else {
      toast.success(`Bid of ${formatPrice(amount)} placed successfully!`);
      setBidAmount('');
      setMaxBidAmount('');
      setAutoBid(false);
      loadBids();
    }
  };

  const toggleWatchlist = async () => {
    if (!user) { toast.error('Please sign in'); navigate('/auth'); return; }
    if (!auction) return;
    if (watched) {
      await supabase.from('auction_watchlist').delete().eq('auction_id', auction.id).eq('user_id', user.id);
      setWatched(false);
      toast.success('Removed from watchlist');
    } else {
      await supabase.from('auction_watchlist').insert({ auction_id: auction.id, user_id: user.id });
      setWatched(true);
      toast.success('Added to watchlist');
    }
  };

  if (loading) return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <div className="container mx-auto px-4 md:px-6 py-12 space-y-6">
        <Skeleton className="h-6 w-48 bg-muted" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="aspect-video w-full rounded-xl bg-muted" />
            <Skeleton className="h-8 w-2/3 bg-muted" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-48 w-full rounded-xl bg-muted" />
            <Skeleton className="h-32 w-full rounded-xl bg-muted" />
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );

  if (!auction) return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <Gavel className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Auction not found</h2>
          <Button variant="outline" onClick={() => navigate('/auctions')}>Back to Auctions</Button>
        </div>
      </div>
      <Footer />
    </div>
  );

  const images = auction.images?.length ? auction.images : (auction.cars?.images ?? []);
  const specs = [
    { icon: Calendar, label: 'Year',         value: auction.year ?? auction.cars?.year },
    { icon: Gauge,    label: 'Mileage',      value: auction.mileage ? `${auction.mileage.toLocaleString()} km` : null },
    { icon: Fuel,     label: 'Fuel',         value: auction.fuel_type ?? auction.cars?.fuel_type },
    { icon: Cog,      label: 'Transmission', value: auction.transmission ?? auction.cars?.transmission },
    { icon: MapPin,   label: 'City',         value: auction.registration_city ?? auction.cars?.registration_city },
    { icon: Info,     label: 'Assembly',     value: auction.assembly ?? auction.cars?.assembly },
    { icon: Info,     label: 'Condition',    value: auction.condition ?? auction.cars?.condition },
    { icon: Info,     label: 'Engine',       value: auction.engine_size ?? auction.cars?.engine_size },
  ].filter(s => s.value);

  const features = auction.features?.length ? auction.features : (auction.cars?.features ?? []);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1">
        <div className="container mx-auto px-4 md:px-6 py-8 md:py-12">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs text-muted-foreground mb-6">
            <Link to="/" className="hover:text-foreground transition-colors">Home</Link>
            <span>/</span>
            <Link to="/auctions" className="hover:text-foreground transition-colors">Auctions</Link>
            <span>/</span>
            <span className="text-foreground line-clamp-1">{auction.title}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 xl:gap-12">
            {/* ── LEFT ── */}
            <div className="lg:col-span-2 space-y-8">
              <Gallery images={images} />

              {/* Title + status */}
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl md:text-3xl font-bold text-balance mb-2">{auction.title}</h1>
                  {(auction.make || auction.year) && (
                    <p className="text-muted-foreground text-sm">
                      {[auction.year, auction.make, auction.model, auction.color].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  {/* Reserve indicator */}
                  {auction.reserve_price && (
                    <div className={cn(
                      'inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border mt-2',
                      (auction.current_bid ?? 0) >= auction.reserve_price
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-amber-200 bg-amber-50 text-amber-700'
                    )}>
                      {(auction.current_bid ?? 0) >= auction.reserve_price
                        ? <><CheckCircle2 className="w-3 h-3" /> Reserve met</>
                        : <><Shield className="w-3 h-3" /> Reserve not yet met</>
                      }
                    </div>
                  )}
                </div>
                {/* Share */}
                <div className="relative">
                  <button
                    onClick={handleShare}
                    className="shrink-0 w-10 h-10 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all"
                    title="Share auction"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  {shareTooltip && (
                    <div className="absolute -bottom-8 right-0 bg-foreground text-background text-xs px-2 py-1 rounded-md whitespace-nowrap">
                      Copied!
                    </div>
                  )}
                </div>
                {/* Watchlist */}
                <button
                  onClick={toggleWatchlist}
                  className={cn(
                    'shrink-0 w-10 h-10 rounded-full border flex items-center justify-center transition-all',
                    watched ? 'bg-primary/10 border-primary/40 text-primary' : 'border-border hover:border-primary/30 text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Heart className={cn('w-4 h-4', watched && 'fill-primary')} />
                </button>
              </div>

              {/* Tabs */}
              <div>
                <div className="flex border-b border-border mb-6">
                  {(['specs', 'history'] as const).map(t => (
                    <button
                      key={t}
                      onClick={() => setActiveTab(t)}
                      className={cn(
                        'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors capitalize',
                        activeTab === t
                          ? 'border-primary text-primary'
                          : 'border-transparent text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {t === 'specs' ? 'Vehicle Specs' : `Bid History (${bids.length})`}
                    </button>
                  ))}
                </div>

                {activeTab === 'specs' && (
                  <div className="space-y-6">
                    {specs.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {specs.map(({ icon: Icon, label, value }) => (
                          <div key={label} className="border border-border rounded-xl p-3 md:p-4">
                            <div className="flex items-center gap-2 mb-1.5">
                              <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</span>
                            </div>
                            <div className="text-sm font-semibold capitalize">{String(value)}</div>
                          </div>
                        ))}
                      </div>
                    )}
                    {auction.description && (
                      <div>
                        <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                          <span className="w-1 h-4 bg-primary rounded-full inline-block" />
                          Description
                        </h3>
                        <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                          {auction.description}
                        </p>
                      </div>
                    )}
                    {features.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                          <span className="w-1 h-4 bg-primary rounded-full inline-block" />
                          Features
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {features.map(f => (
                            <span key={f} className="text-xs border border-border rounded-full px-3 py-1">
                              {f}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'history' && (
                  <div className="space-y-2">
                    {bids.length === 0 ? (
                      <div className="py-12 text-center">
                        <History className="w-10 h-10 text-muted-foreground/20 mx-auto mb-3" />
                        <p className="text-sm text-muted-foreground">No bids placed yet.</p>
                        {isActive && <p className="text-xs text-muted-foreground mt-1">Be the first to bid!</p>}
                      </div>
                    ) : (
                      bids.map((bid, i) => (
                        <div
                          key={bid.id}
                          className={cn(
                            'flex items-center justify-between p-3 rounded-lg border',
                            i === 0 ? 'border-primary/30 bg-primary/3' : 'border-border bg-card'
                          )}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className={cn(
                              'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold',
                              i === 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                            )}>
                              {i === 0 ? <Star className="w-3.5 h-3.5" /> : `#${i + 1}`}
                            </div>
                            <div>
                              <div className="text-xs font-medium">
                                {bid.profiles?.full_name ?? 'Anonymous'}
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                {new Date(bid.created_at).toLocaleString('en-PK', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </div>
                          </div>
                          <div className={cn('text-sm font-bold', i === 0 && 'text-primary')}>
                            {formatPrice(bid.amount)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* ── RIGHT SIDEBAR ── */}
            <div className="space-y-5">
              <div className="lg:sticky lg:top-[84px] space-y-5">

                {/* Bid / Price card */}
                <Card className="border border-border">
                  <CardContent className="p-5 space-y-4">
                    {/* Current bid */}
                    <div>
                      <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                        <TrendingUp className="w-3.5 h-3.5" />
                        {auction.current_bid != null ? 'Current Bid' : 'Starting Bid'}
                      </div>
                      <div className="text-3xl font-bold text-primary">
                        {formatPrice(auction.current_bid ?? auction.start_price)}
                      </div>
                      {auction.current_bid && (
                        <div className="text-xs text-muted-foreground mt-1">
                          Minimum next bid: {formatPrice(minBid)}
                        </div>
                      )}
                    </div>

                    <Separator />

                    {/* Countdown */}
                    {isActive && !countdown.ended && (
                      <div>
                        <div className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Time Remaining
                        </div>
                        <div className="flex items-center gap-3">
                          {countdown.d > 0 && <CountdownUnit value={countdown.d} label="Days" />}
                          <CountdownUnit value={countdown.h} label="Hrs" />
                          <CountdownUnit value={countdown.m} label="Min" />
                          <CountdownUnit value={countdown.s} label="Sec" />
                        </div>
                      </div>
                    )}

                    {isScheduled && (
                      <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        Starts: {formatTime(auction.start_at)}
                      </div>
                    )}

                    {isEnded || countdown.ended ? (
                      <Alert>
                        <AlertCircle className="w-4 h-4" />
                        <AlertDescription className="text-xs">
                          {auction.winning_bid
                            ? `Sold for ${formatPrice(auction.winning_bid)}`
                            : 'This auction has ended.'}
                        </AlertDescription>
                      </Alert>
                    ) : isActive ? (
                      <div className="space-y-2.5">
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">PKR</span>
                          <Input
                            type="number"
                            placeholder={minBid.toLocaleString()}
                            value={bidAmount}
                            onChange={e => setBidAmount(e.target.value)}
                            className="pl-10"
                            min={minBid}
                          />
                        </div>
                        {bidAmount && (
                          <p className="text-[10px] text-muted-foreground px-1">
                            ≈ {formatPakistaniUnit(bidAmount)}
                          </p>
                        )}
                        {/* Quick bid buttons */}
                        <div className="flex gap-1.5">
                          {[minBid, minBid + auction.bid_increment, minBid + auction.bid_increment * 2].map(v => (
                            <button
                              key={v}
                              onClick={() => setBidAmount(String(v))}
                              className="flex-1 text-[10px] border border-border rounded-lg py-1.5 hover:border-primary/40 hover:bg-primary/5 transition-colors"
                            >
                              {formatPrice(v)}
                            </button>
                          ))}
                        </div>
                        {/* Auto-bid toggle */}
                        <button
                          onClick={() => setAutoBid(p => !p)}
                          className={cn(
                            'w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-medium transition-all',
                            autoBid ? 'border-primary/40 bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:border-primary/30 hover:text-foreground'
                          )}
                        >
                          <span className="flex items-center gap-1.5">
                            <Zap className="w-3.5 h-3.5" />
                            Auto-bid (set max)
                          </span>
                          <span className={cn('w-8 h-4 rounded-full transition-colors flex items-center px-0.5', autoBid ? 'bg-primary' : 'bg-muted')}>
                            <span className={cn('w-3 h-3 rounded-full bg-white transition-transform', autoBid ? 'translate-x-4' : 'translate-x-0')} />
                          </span>
                        </button>
                        {autoBid && (
                          <div className="space-y-1">
                            <p className="text-[10px] text-muted-foreground">We'll automatically outbid others up to your max.</p>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">PKR</span>
                              <Input
                                type="number"
                                placeholder="Maximum auto-bid…"
                                value={maxBidAmount}
                                onChange={e => setMaxBidAmount(e.target.value)}
                                className="pl-10 border-primary/40"
                                min={minBid + auction.bid_increment}
                              />
                            </div>
                            {maxBidAmount && (
                              <p className="text-[10px] text-muted-foreground px-1">
                                ≈ {formatPakistaniUnit(maxBidAmount)}
                              </p>
                            )}
                          </div>
                        )}
                        {/* Deposit requirement */}
                        {(auction as any).deposit_amount > 0 && user && !hasDeposit ? (
                          <div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-4 space-y-3">
                            <div className="flex items-start gap-2">
                              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                              <div>
                                <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">Deposit Required</p>
                                <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                                  A refundable deposit of <strong>{formatPrice((auction as any).deposit_amount)}</strong> is required to participate in this auction.
                                </p>
                              </div>
                            </div>
                            <Button variant="outline" className="w-full gap-2 h-9 border-amber-400 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40" onClick={handlePlaceDeposit} disabled={depositLoading}>
                              {depositLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <DollarSign className="w-4 h-4" />}
                              Submit Deposit Request
                            </Button>
                          </div>
                        ) : null}
                        <Button
                          className="w-full gap-2"
                          onClick={handleBid}
                          disabled={placing || !bidAmount || ((auction as any).deposit_amount > 0 && !!user && !hasDeposit)}
                        >
                          <Gavel className="w-4 h-4" />
                          {placing ? 'Placing Bid…' : autoBid ? 'Place Auto-Bid' : 'Place Bid'}
                        </Button>
                        {!user && (
                          <p className="text-xs text-center text-muted-foreground">
                            <Link to="/auth" className="text-primary hover:underline">Sign in</Link> to place a bid
                          </p>
                        )}
                      </div>
                    ) : null}
                  </CardContent>
                </Card>

                {/* Auction meta */}
                <Card className="border border-border">
                  <CardContent className="p-4 space-y-2.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Start Bid</span>
                      <span className="font-medium">{formatPrice(auction.start_price)}</span>
                    </div>
                    {auction.reserve_price && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Reserve</span>
                        <span className="font-medium text-muted-foreground">Hidden</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Bid Increment</span>
                      <span className="font-medium">{formatPrice(auction.bid_increment)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Bids</span>
                      <span className="font-medium">{bids.length}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Start</span>
                      <span className="font-medium">{formatTime(auction.start_at)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">End</span>
                      <span className="font-medium">{formatTime(auction.end_at)}</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Live Streaming */}
                {(auction as any).streaming_url && (
                  <Card className="border border-primary/30">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                        <span className="text-xs font-semibold text-red-600 dark:text-red-400 uppercase tracking-wider">Live Stream</span>
                      </div>
                      <div className="aspect-video w-full rounded-lg overflow-hidden bg-black">
                        <iframe
                          src={(auction as any).streaming_url.replace('watch?v=', 'embed/').replace('youtu.be/', 'www.youtube.com/embed/')}
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          title="Live Auction Stream"
                        />
                      </div>
                      <a href={(auction as any).streaming_url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-xs text-primary hover:underline">
                        <Video className="w-3 h-3" /> Watch on original platform
                      </a>
                    </CardContent>
                  </Card>
                )}
                <RelatedAuctions currentId={auction.id} />
                <Link
                  to="/auctions"
                  className="flex items-center justify-center gap-2 w-full text-sm text-muted-foreground hover:text-foreground border border-border rounded-xl py-2.5 transition-colors hover:border-primary/30"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  Browse All Auctions
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
