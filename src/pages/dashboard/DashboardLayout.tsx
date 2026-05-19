import React, { useState, useEffect } from 'react';
import { useNavigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Heart, MessageSquare, BarChart2, Search, User, LogOut, Car, Bell, Gavel, TrendingUp, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import Header from '@/components/layouts/Header';
import Footer from '@/components/layouts/Footer';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { cn } from '@/lib/utils';
import CarCard from '@/components/cars/CarCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import type { Car as CarType, Inquiry, Wishlist, Auction, AuctionBid } from '@/types/types';
import { formatPrice } from '@/components/cars/CarCard';

const navItems = [
  { icon: BarChart2, label: 'Overview', href: '/dashboard' },
  { icon: Heart, label: 'Wishlist', href: '/dashboard/wishlist' },
  { icon: Gavel, label: 'My Bids', href: '/dashboard/bids' },
  { icon: MessageSquare, label: 'Inquiries', href: '/dashboard/inquiries' },
  { icon: Car, label: 'My Listings', href: '/dashboard/listings' },
  { icon: User, label: 'Profile', href: '/dashboard/profile' },
];

function DashboardLayout() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) {
    navigate('/auth');
    return null;
  }

  const handleSignOut = async () => { await signOut(); navigate('/'); };

  return (
    <div className="min-h-screen bg-background font-montserrat">
      <Header />
      <div className="pt-16 flex min-h-[calc(100vh-4rem)]">
        {/* Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-border">
          <div className="p-6 border-b border-border">
            <div className="flex items-center gap-3">
              <Avatar className="w-10 h-10">
                <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                  {(profile?.full_name || profile?.email || 'U')[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate">{profile?.full_name || 'User'}</div>
                <div className="text-xs text-muted-foreground truncate">{profile?.email}</div>
              </div>
            </div>
          </div>
          <nav className="flex-1 p-4 space-y-1">
            {navItems.map(({ icon: Icon, label, href }) => (
              <NavLink
                key={href}
                to={href}
                end={href === '/dashboard'}
                className={({ isActive }) => cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="p-4 border-t border-border">
            <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive text-sm" onClick={handleSignOut}>
              <LogOut className="w-4 h-4" /> Sign Out
            </Button>
          </div>
        </aside>

        {/* Mobile Nav */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-background border-t border-border flex pb-safe">
          {navItems.map(({ icon: Icon, label, href }) => {
            const isActive = location.pathname === href || (href !== '/dashboard' && location.pathname.startsWith(href));
            return (
              <NavLink key={href} to={href} className="flex-1 flex flex-col items-center gap-1 py-3">
                <Icon className={cn('w-5 h-5', isActive ? 'text-primary' : 'text-muted-foreground')} />
                <span className={cn('text-xs', isActive ? 'text-primary font-medium' : 'text-muted-foreground')}>{label}</span>
              </NavLink>
            );
          })}
        </div>

        {/* Content */}
        <main className="flex-1 min-w-0 overflow-x-hidden pb-24 lg:pb-0">
          <Outlet />
        </main>
      </div>
      <Footer />
    </div>
  );
}

export function DashboardOverview() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ wishlists: 0, inquiries: 0, listings: 0 });
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from('wishlists').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('inquiries').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('cars').select('id', { count: 'exact', head: true }).eq('seller_id', user.id),
    ]).then(([w, i, l]) => setStats({ wishlists: w.count || 0, inquiries: i.count || 0, listings: l.count || 0 }));
  }, [user]);

  return (
    <div className="p-6 md:p-8">
      <h1 className="text-xl font-bold mb-6">Welcome, {profile?.full_name?.split(' ')[0] || 'User'}!</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        {[
          { label: 'Saved Cars', value: stats.wishlists, icon: Heart, href: '/dashboard/wishlist' },
          { label: 'My Inquiries', value: stats.inquiries, icon: MessageSquare, href: '/dashboard/inquiries' },
          { label: 'My Listings', value: stats.listings, icon: Car, href: '/dashboard/listings' },
        ].map(({ label, value, icon: Icon, href }) => (
          <Card key={label} className="border border-border shadow-card cursor-pointer hover:border-primary/50 transition-colors h-full" onClick={() => navigate(href)}>
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold">{value}</div>
                <div className="text-sm text-muted-foreground">{label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="border border-border shadow-card">
        <CardContent className="p-6 text-center">
          <Car className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <h3 className="font-semibold mb-2">List Your Car</h3>
          <p className="text-sm text-muted-foreground mb-4">Reach thousands of buyers on Pakistan's #1 automotive marketplace.</p>
          <Button onClick={() => navigate('/sell')}>Sell Your Car</Button>
        </CardContent>
      </Card>
    </div>
  );
}

export function WishlistPage() {
  const { user } = useAuth();
  const [wishlist, setWishlist] = useState<CarType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    supabase.from('wishlists').select('*, cars!car_id(*, car_brands!brand_id(*), car_models!model_id(*))').eq('user_id', user.id).order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setWishlist(data.map((w: any) => w.cars).filter(Boolean));
        setLoading(false);
      });
  }, [user]);

  return (
    <div className="p-6 md:p-8">
      <h1 className="text-xl font-bold mb-6">Wishlist <span className="text-muted-foreground text-base font-normal">({wishlist.length})</span></h1>
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="border border-border rounded-lg aspect-[4/3] bg-muted animate-pulse" />)}
        </div>
      ) : wishlist.length === 0 ? (
        <div className="text-center py-16">
          <Heart className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
          <p className="font-medium mb-2">No saved cars yet</p>
          <p className="text-sm text-muted-foreground mb-4">Browse our inventory and save your favorites</p>
          <Button onClick={() => window.location.href = '/inventory'}>Browse Cars</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {wishlist.map(car => (
            <CarCard key={car.id} car={car} isWishlisted={true}
              onWishlistChange={(id) => setWishlist(prev => prev.filter(c => c.id !== id))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function InquiriesPage() {
  const { user } = useAuth();
  const [inquiries, setInquiries] = useState<(Inquiry & { cars?: CarType })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase.from('inquiries').select('*, cars!car_id(title, images, year, price)').eq('user_id', user.id).order('created_at', { ascending: false })
      .then(({ data }) => { if (data) setInquiries(data as any); setLoading(false); });
  }, [user]);

  const statusColors: Record<string, string> = {
    pending: 'bg-warning/10 text-warning border-warning/30',
    replied: 'bg-info/10 text-info border-info/30',
    closed: 'bg-muted text-muted-foreground border-border',
  };

  return (
    <div className="p-6 md:p-8">
      <h1 className="text-xl font-bold mb-6">My Inquiries <span className="text-muted-foreground text-base font-normal">({inquiries.length})</span></h1>
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-20 border border-border rounded-lg bg-muted animate-pulse" />)}
        </div>
      ) : inquiries.length === 0 ? (
        <div className="text-center py-16">
          <MessageSquare className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
          <p className="font-medium mb-2">No inquiries yet</p>
          <p className="text-sm text-muted-foreground">Inquiries you send on car listings will appear here</p>
        </div>
      ) : (
        <div className="space-y-3">
          {inquiries.map(inq => (
            <Card key={inq.id} className="border border-border shadow-card">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  {inq.cars?.images?.[0] && (
                    <img src={inq.cars?.images?.[0]} alt="" className="w-16 h-12 rounded-md object-cover shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{(inq.cars as any)?.title || 'Unknown Car'}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 capitalize">{inq.inquiry_type.replace('_', ' ')}</p>
                      </div>
                      <Badge className={cn('text-xs border shrink-0', statusColors[inq.status])}>{inq.status}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2 line-clamp-2 text-pretty">{inq.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">{new Date(inq.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function MyListingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [listings, setListings] = useState<CarType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase.from('cars').select('*, car_brands!brand_id(*), car_models!model_id(*)').eq('seller_id', user.id).order('created_at', { ascending: false })
      .then(({ data }) => { if (data) setListings(data as CarType[]); setLoading(false); });
  }, [user]);

  const statusColors: Record<string, string> = {
    active: 'bg-success/10 text-success border-success/30',
    pending: 'bg-warning/10 text-warning border-warning/30',
    rejected: 'bg-destructive/10 text-destructive border-destructive/30',
    sold: 'bg-muted text-muted-foreground border-border',
  };

  return (
    <div className="p-6 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">My Listings</h1>
        <Button size="sm" onClick={() => navigate('/sell')}>+ Add Listing</Button>
      </div>
      {loading ? (
        <div className="space-y-4">{Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-24 border border-border rounded-lg bg-muted animate-pulse" />)}</div>
      ) : listings.length === 0 ? (
        <div className="text-center py-16">
          <Car className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
          <p className="font-medium mb-2">No listings yet</p>
          <p className="text-sm text-muted-foreground mb-4">List your car to reach thousands of buyers</p>
          <Button onClick={() => navigate('/sell')}>Sell Your Car</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {listings.map(car => (
            <Card key={car.id} className="border border-border shadow-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <img src={car.images?.[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=200&q=60'} alt={car.title} className="w-16 h-12 rounded-md object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{car.title}</p>
                        <p className="text-sm text-primary font-semibold">{formatPrice(car.price)}</p>
                      </div>
                      <Badge className={cn('text-xs border shrink-0 capitalize', statusColors[car.status] || statusColors.pending)}>{car.status}</Badge>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => navigate(`/cars/${car.id}`)} className="shrink-0 h-8">View</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const [form, setForm] = useState({ full_name: '', phone: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) setForm({ full_name: profile.full_name || '', phone: profile.phone || '' });
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from('profiles').update({ full_name: form.full_name, phone: form.phone || null }).eq('id', user.id);
    if (!error) { await refreshProfile(); toast.success('Profile updated!'); }
    else toast.error('Failed to update profile');
    setSaving(false);
  };

  return (
    <div className="p-6 md:p-8 max-w-lg">
      <h1 className="text-xl font-bold mb-6">My Profile</h1>
      <Card className="border border-border shadow-card">
        <CardContent className="p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <Label className="text-sm font-normal">Full Name</Label>
              <Input className="mt-1" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
            </div>
            <div>
              <Label className="text-sm font-normal">Email</Label>
              <Input className="mt-1 bg-muted" value={profile?.email || ''} disabled />
            </div>
            <div>
              <Label className="text-sm font-normal">Phone</Label>
              <Input className="mt-1" placeholder="+92 300 000 0000" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export function MyBidsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bids, setBids] = useState<(AuctionBid & { auctions?: Auction })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    supabase
      .from('auction_bids')
      .select('id, amount, created_at, is_auto, auction_id, auctions!auction_bids_auction_id_fkey(id, title, status, current_bid, end_at, images, start_price)')
      .eq('bidder_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data, error }) => {
        if (error) console.error('my bids fetch error:', error.message);
        setBids((data as unknown as (AuctionBid & { auctions?: Auction })[]) ?? []);
        setLoading(false);
      });
  }, [user]);

  function formatPrice(n: number | null | undefined) {
    if (n == null) return '—';
    if (n >= 10_000_000) return `PKR ${(n / 10_000_000).toFixed(1)}Cr`;
    if (n >= 100_000)    return `PKR ${(n / 100_000).toFixed(1)}L`;
    return `PKR ${n.toLocaleString()}`;
  }

  const statusConfig: Record<string, { label: string; cls: string }> = {
    active:    { label: 'Live',      cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
    scheduled: { label: 'Upcoming',  cls: 'border-blue-200 bg-blue-50 text-blue-700' },
    ended:     { label: 'Ended',     cls: 'border-border bg-muted text-muted-foreground' },
    cancelled: { label: 'Cancelled', cls: 'border-red-200 bg-red-50 text-red-700' },
    draft:     { label: 'Draft',     cls: 'border-yellow-200 bg-yellow-50 text-yellow-700' },
  };

  // Group bids by auction: highest bid per auction
  const auctionBidMap = bids.reduce<Record<string, AuctionBid & { auctions?: Auction }>>((acc, b) => {
    const aid = b.auction_id;
    if (!acc[aid] || b.amount > acc[aid].amount) acc[aid] = b;
    return acc;
  }, {});
  const uniqueAuctions = Object.values(auctionBidMap);

  return (
    <div className="p-6 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Gavel className="w-5 h-5 text-primary" />
          My Bids
          <span className="text-muted-foreground text-base font-normal">({uniqueAuctions.length})</span>
        </h1>
        <button
          onClick={() => navigate('/auctions')}
          className="text-sm text-primary hover:underline flex items-center gap-1"
        >
          Browse auctions
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 border border-border rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : uniqueAuctions.length === 0 ? (
        <div className="text-center py-16">
          <Gavel className="w-10 h-10 text-muted-foreground/30 mx-auto mb-4" />
          <p className="font-medium mb-2">No bids yet</p>
          <p className="text-sm text-muted-foreground mb-4">Start bidding on live auctions</p>
          <Button onClick={() => navigate('/auctions')}>Browse Auctions</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {uniqueAuctions.map(bid => {
            const auction = bid.auctions;
            if (!auction) return null;
            const img = auction.images?.[0];
            const isWinning = auction.current_bid != null && bid.amount >= auction.current_bid;
            const isEnded = auction.status === 'ended';
            const cfg = statusConfig[auction.status] ?? statusConfig.draft;
            const myBidCount = bids.filter(b => b.auction_id === bid.auction_id).length;
            return (
              <Card
                key={bid.auction_id}
                className="border border-border shadow-none hover:border-primary/20 transition-colors cursor-pointer"
                onClick={() => navigate(`/auctions/${auction.id}`)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-14 rounded-lg overflow-hidden bg-muted shrink-0">
                      {img
                        ? <img src={img} alt={auction.title} className="w-full h-full object-cover" />
                        : <div className="w-full h-full flex items-center justify-center"><Gavel className="w-4 h-4 text-muted-foreground/30" /></div>
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-2 flex-wrap">
                        <h3 className="font-medium text-sm truncate flex-1">{auction.title}</h3>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${cfg.cls}`}>{cfg.label}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 mt-1.5">
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" />
                          My bid: <span className="font-semibold text-foreground ml-0.5">{formatPrice(bid.amount)}</span>
                        </span>
                        {auction.current_bid && (
                          <span className="text-xs text-muted-foreground">
                            Current: {formatPrice(auction.current_bid)}
                          </span>
                        )}
                        <span className="text-xs text-muted-foreground">{myBidCount} bid{myBidCount !== 1 ? 's' : ''} placed</span>
                      </div>
                    </div>
                    {/* Status indicator */}
                    <div className="shrink-0 text-right">
                      {isEnded ? (
                        isWinning
                          ? <div className="flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full"><Trophy className="w-3.5 h-3.5" /> Won</div>
                          : <div className="text-xs text-muted-foreground px-2.5 py-1 border border-border rounded-full">Outbid</div>
                      ) : isWinning ? (
                        <div className="flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                          <TrendingUp className="w-3.5 h-3.5" /> Winning
                        </div>
                      ) : (
                        <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">Outbid</div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default DashboardLayout;
