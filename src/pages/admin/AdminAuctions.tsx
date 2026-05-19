/**
 * AdminAuctions — enhanced auction management panel.
 * Includes: bid history fix, analytics dashboard, bulk actions, winner info, CSV export.
 */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus, Edit2, Trash2, Eye, Gavel, TrendingUp, Clock, CheckCircle,
  XCircle, Play, Search, Calendar, DollarSign, Users, Trophy,
  BarChart2, Download, CheckSquare, Square, AlertTriangle, RefreshCw,
  ChevronDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '@/components/ui/alert-dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { formatPakistaniUnit } from '@/lib/format-pkr';
import type { Auction, AuctionBid, AuctionStatus, Car } from '@/types/types';

// ── helpers ───────────────────────────────────────────────────
function formatPrice(n: number | null | undefined) {
  if (n == null) return '—';
  if (n >= 10_000_000) return `₨${(n / 10_000_000).toFixed(1)}Cr`;
  if (n >= 100_000)    return `₨${(n / 100_000).toFixed(1)}L`;
  return `₨${n.toLocaleString()}`;
}

function toLocalDatetime(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function exportToCSV(auctions: Auction[]) {
  const headers = ['ID','Title','Status','Start Price','Reserve Price','Current Bid','Winning Bid','Total Bids','Start At','End At','Make','Model','Year'];
  const rows = auctions.map(a => [
    a.id, `"${a.title}"`, a.status,
    a.start_price, a.reserve_price ?? '', a.current_bid ?? '',
    a.winning_bid ?? '', a._bid_count ?? 0,
    new Date(a.start_at).toLocaleString(), new Date(a.end_at).toLocaleString(),
    a.make ?? '', a.model ?? '', a.year ?? ''
  ]);
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `auctions-${Date.now()}.csv`; a.click();
  URL.revokeObjectURL(url);
}

const STATUS_CONFIG: Record<AuctionStatus, { label: string; icon: React.FC<{ className?: string }>; cls: string }> = {
  draft:     { label: 'Draft',     icon: Edit2,         cls: 'border-yellow-200 bg-yellow-50 text-yellow-700' },
  scheduled: { label: 'Scheduled', icon: Clock,         cls: 'border-blue-200 bg-blue-50 text-blue-700' },
  active:    { label: 'Live',      icon: Play,          cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  ended:     { label: 'Ended',     icon: CheckCircle,   cls: 'border-border bg-muted text-muted-foreground' },
  cancelled: { label: 'Cancelled', icon: XCircle,       cls: 'border-red-200 bg-red-50 text-red-700' },
};

interface AuctionForm {
  title: string; description: string; car_id: string;
  start_price: string; reserve_price: string; bid_increment: string;
  start_at: string; end_at: string; images: string;
  year: string; make: string; model: string; mileage: string;
  fuel_type: string; transmission: string; body_type: string;
  engine_size: string; color: string; registration_city: string;
  assembly: string; condition: string;
  deposit_amount: string; streaming_url: string;
}

const EMPTY_FORM: AuctionForm = {
  title: '', description: '', car_id: '',
  start_price: '', reserve_price: '', bid_increment: '1000',
  start_at: '', end_at: '', images: '',
  year: '', make: '', model: '', mileage: '', fuel_type: '',
  transmission: '', body_type: '', engine_size: '',
  color: '', registration_city: '', assembly: '', condition: '',
  deposit_amount: '0', streaming_url: '',
};

// ── Stat card ─────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, sub, accent }: {
  label: string; value: string | number; icon: React.FC<{ className?: string }>; sub?: string; accent?: boolean;
}) {
  return (
    <Card className={cn('border shadow-none', accent ? 'border-primary/30 bg-primary/3' : 'border-border')}>
      <CardContent className="p-4">
        <Icon className={cn('w-4 h-4 mb-2', accent ? 'text-primary' : 'text-muted-foreground')} />
        <div className={cn('text-2xl font-bold', accent && 'text-primary')}>{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
        {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
      </CardContent>
    </Card>
  );
}

// ── Bid history dialog (FIXED) ────────────────────────────────
function BidHistoryDialog({ auction, open, onClose }: { auction: Auction; open: boolean; onClose: () => void }) {
  const [bids, setBids] = useState<AuctionBid[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError('');
    supabase
      .from('auction_bids')
      .select('id, amount, created_at, is_auto, max_bid, bidder_id, profiles!auction_bids_bidder_id_fkey(full_name, email)')
      .eq('auction_id', auction.id)
      .order('amount', { ascending: false })
      .limit(200)
      .then(({ data, error: err }) => {
        if (err) {
          console.error('bid history fetch error:', err.message);
          setError(err.message);
        }
        setBids((data as AuctionBid[] | null) ?? []);
        setLoading(false);
      });
  }, [open, auction.id]);

  const winner = bids[0];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-balance">
            <TrendingUp className="w-4 h-4 text-primary shrink-0" />
            Bid History — {auction.title}
          </DialogTitle>
        </DialogHeader>

        {/* Winner banner */}
        {!loading && winner && auction.status === 'ended' && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm">
            <Trophy className="w-4 h-4 text-amber-600 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-amber-900 truncate">
                Winner: {winner.profiles?.full_name ?? winner.profiles?.email ?? 'Anonymous'}
              </div>
              {winner.profiles?.email && (
                <div className="text-xs text-amber-700 truncate">{winner.profiles.email}</div>
              )}
            </div>
            <div className="font-bold text-amber-900 shrink-0">{formatPrice(winner.amount)}</div>
          </div>
        )}

        <div className="space-y-2 mt-1">
          {loading ? (
            Array.from({length: 5}).map((_, i) => <Skeleton key={i} className="h-14 bg-muted rounded-lg" />)
          ) : error ? (
            <div className="text-sm text-destructive text-center py-8 flex flex-col items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              <span>Failed to load bids: {error}</span>
              <Button variant="outline" size="sm" onClick={() => {
                setLoading(true); setError('');
                supabase.from('auction_bids')
                  .select('id, amount, created_at, is_auto, max_bid, bidder_id, profiles!auction_bids_bidder_id_fkey(full_name, email)')
                  .eq('auction_id', auction.id).order('amount', { ascending: false }).limit(200)
                  .then(({ data, error: err }) => {
                    if (err) setError(err.message);
                    setBids((data as AuctionBid[] | null) ?? []);
                    setLoading(false);
                  });
              }}>
                <RefreshCw className="w-3 h-3 mr-1.5" /> Retry
              </Button>
            </div>
          ) : bids.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-10">No bids placed yet.</p>
          ) : (
            bids.map((bid, i) => (
              <div key={bid.id} className={cn(
                'flex items-center justify-between p-3 rounded-lg border text-sm gap-2',
                i === 0 ? 'border-primary/30 bg-primary/3' : 'border-border'
              )}>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-xs flex items-center gap-1.5 flex-wrap">
                    <span className="truncate">{bid.profiles?.full_name ?? bid.profiles?.email ?? `Bidder …${bid.bidder_id?.slice(-6)}`}</span>
                    {i === 0 && <span className="text-primary text-[10px] font-semibold bg-primary/8 px-1.5 py-0.5 rounded-full shrink-0">Highest</span>}
                    {bid.is_auto && <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full shrink-0">Auto</span>}
                  </div>
                  {bid.profiles?.email && bid.profiles.full_name && (
                    <div className="text-[10px] text-muted-foreground truncate">{bid.profiles.email}</div>
                  )}
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    {new Date(bid.created_at).toLocaleString('en-PK')}
                  </div>
                </div>
                <div className={cn('font-bold text-sm shrink-0', i === 0 && 'text-primary')}>
                  {formatPrice(bid.amount)}
                </div>
              </div>
            ))
          )}
        </div>

        {bids.length > 0 && (
          <div className="pt-3 border-t border-border">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{bids.length} bid{bids.length !== 1 ? 's' : ''}</span>
              <span>Highest: {formatPrice(bids[0]?.amount)}</span>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ── Analytics tab ─────────────────────────────────────────────
function AnalyticsTab({ auctions }: { auctions: Auction[] }) {
  const [topBidders, setTopBidders] = useState<{ name: string; email: string; count: number; total: number }[]>([]);
  const [activityData, setActivityData] = useState<{ date: string; bids: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      // fetch all bids with bidder info
      const { data } = await supabase
        .from('auction_bids')
        .select('amount, created_at, bidder_id, profiles!auction_bids_bidder_id_fkey(full_name, email)')
        .order('created_at', { ascending: true })
        .limit(2000);

      if (data) {
        // top bidders
        const bidderMap: Record<string, { name: string; email: string; count: number; total: number }> = {};
        data.forEach((b: unknown) => {
          const bid = b as AuctionBid;
          const id = bid.bidder_id ?? 'anon';
          if (!bidderMap[id]) {
            bidderMap[id] = {
              name: bid.profiles?.full_name ?? 'Anonymous',
              email: bid.profiles?.email ?? '',
              count: 0, total: 0
            };
          }
          bidderMap[id].count++;
          bidderMap[id].total += bid.amount ?? 0;
        });
        setTopBidders(Object.values(bidderMap).sort((a, b) => b.count - a.count).slice(0, 10));

        // bids over time (last 14 days)
        const dayMap: Record<string, number> = {};
        const now = Date.now();
        for (let i = 13; i >= 0; i--) {
          const d = new Date(now - i * 86_400_000);
          dayMap[d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })] = 0;
        }
        data.forEach((b: unknown) => {
          const bid = b as AuctionBid;
          const d = new Date(bid.created_at);
          if (now - d.getTime() <= 14 * 86_400_000) {
            const k = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            if (k in dayMap) dayMap[k]++;
          }
        });
        setActivityData(Object.entries(dayMap).map(([date, bids]) => ({ date, bids })));
      }
      setLoading(false);
    }
    load();
  }, []);

  const byStatus = useMemo(() => {
    const m: Record<string, number> = {};
    auctions.forEach(a => { m[a.status] = (m[a.status] ?? 0) + 1; });
    return m;
  }, [auctions]);

  const totalRevenue = auctions.filter(a => a.status === 'ended' && a.winning_bid)
    .reduce((s, a) => s + (a.winning_bid ?? 0), 0);
  const totalBids = auctions.reduce((s, a) => s + (a._bid_count ?? 0), 0);
  const avgBids = auctions.length ? (totalBids / auctions.length).toFixed(1) : '0';
  const maxActivity = Math.max(...activityData.map(d => d.bids), 1);

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total Revenue" value={formatPrice(totalRevenue)} icon={DollarSign} accent />
        <StatCard label="Total Bids" value={totalBids} icon={TrendingUp} />
        <StatCard label="Avg Bids/Auction" value={avgBids} icon={BarChart2} />
        <StatCard label="Top Bidders" value={topBidders.length} icon={Users} />
      </div>

      {/* Status breakdown */}
      <Card className="border border-border shadow-none">
        <CardHeader className="pb-3 pt-4 px-4">
          <CardTitle className="text-sm font-semibold">Auctions by Status</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="flex flex-wrap gap-3">
            {Object.entries(STATUS_CONFIG).map(([status, cfg]) => {
              const count = byStatus[status] ?? 0;
              const Icon = cfg.icon;
              return (
                <div key={status} className={cn('flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium', cfg.cls)}>
                  <Icon className="w-3 h-3" />
                  {cfg.label}: {count}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Activity chart (14-day bids) */}
      <Card className="border border-border shadow-none">
        <CardHeader className="pb-3 pt-4 px-4">
          <CardTitle className="text-sm font-semibold">Bid Activity — Last 14 Days</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          {loading ? (
            <Skeleton className="h-24 bg-muted rounded-lg" />
          ) : (
            <div className="flex items-end gap-1 h-28">
              {activityData.map(({ date, bids }) => (
                <div key={date} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                  <div
                    className="w-full bg-primary/20 hover:bg-primary/40 rounded-sm transition-colors relative group"
                    style={{ height: `${Math.max(4, (bids / maxActivity) * 80)}px` }}
                  >
                    {bids > 0 && (
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[9px] font-bold text-primary opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        {bids}
                      </div>
                    )}
                  </div>
                  <span className="text-[9px] text-muted-foreground truncate w-full text-center hidden md:block">{date}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top bidders table */}
      <Card className="border border-border shadow-none">
        <CardHeader className="pb-3 pt-4 px-4">
          <CardTitle className="text-sm font-semibold">Top Bidders</CardTitle>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {loading ? (
            <div className="px-4 pb-4 space-y-2">
              {Array.from({length:5}).map((_,i) => <Skeleton key={i} className="h-10 bg-muted rounded-lg" />)}
            </div>
          ) : topBidders.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No bid data yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground whitespace-nowrap">#</th>
                    <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground whitespace-nowrap">Bidder</th>
                    <th className="text-right px-4 py-2 text-xs font-semibold text-muted-foreground whitespace-nowrap">Bids</th>
                    <th className="text-right px-4 py-2 text-xs font-semibold text-muted-foreground whitespace-nowrap">Total Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {topBidders.map((b, i) => (
                    <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/40 transition-colors">
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{i + 1}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-medium text-xs">{b.name}</div>
                        {b.email && <div className="text-[10px] text-muted-foreground">{b.email}</div>}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-xs whitespace-nowrap">{b.count}</td>
                      <td className="px-4 py-3 text-right font-semibold text-xs text-primary whitespace-nowrap">{formatPrice(b.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────
export default function AdminAuctions() {
  const { user } = useAuth();
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [activeCars, setActiveCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Auction | null>(null);
  const [form, setForm] = useState<AuctionForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [bidsAuction, setBidsAuction] = useState<Auction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Auction | null>(null);

  // Bulk selection
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkConfirm, setBulkConfirm] = useState<{ action: 'activate' | 'end' | 'delete'; label: string } | null>(null);

  const set = (k: keyof AuctionForm, v: string) => setForm(f => ({ ...f, [k]: v }));

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('auctions')
      .select('*, auction_bids(id)')
      .order('created_at', { ascending: false });
    if (data) {
      setAuctions((data as unknown[]).map((a: unknown) => {
        const row = a as Auction & { auction_bids?: { id: string }[] };
        return { ...row, _bid_count: row.auction_bids?.length ?? 0 };
      }));
    }
    setSelected(new Set());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    supabase.from('cars')
      .select('id, title, year, images, car_brands!brand_id(name)')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data }) => { if (data) setActiveCars(data as unknown as Car[]); });
  }, []);

  useEffect(() => {
    if (!form.car_id) return;
    const car = activeCars.find(c => c.id === form.car_id);
    if (!car) return;
    setForm(f => ({
      ...f,
      title: f.title || car.title,
      year: String(car.year ?? ''),
      make: (car.car_brands as { name?: string } | null)?.name ?? '',
      mileage: String(car.mileage ?? ''),
      fuel_type: car.fuel_type ?? '',
      transmission: car.transmission ?? '',
      body_type: car.body_type ?? '',
      engine_size: car.engine_size ?? '',
      color: car.color ?? '',
      registration_city: car.registration_city ?? '',
      assembly: car.assembly ?? '',
      condition: car.condition ?? '',
      images: car.images?.join('\n') ?? f.images,
    }));
  }, [form.car_id, activeCars]);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setDialogOpen(true); };
  const openEdit = (a: Auction) => {
    setEditing(a);
    setForm({
      title: a.title, description: a.description ?? '', car_id: a.car_id ?? '',
      start_price: String(a.start_price), reserve_price: String(a.reserve_price ?? ''),
      bid_increment: String(a.bid_increment),
      start_at: toLocalDatetime(a.start_at), end_at: toLocalDatetime(a.end_at),
      images: a.images?.join('\n') ?? '',
      year: String(a.year ?? ''), make: a.make ?? '', model: a.model ?? '',
      mileage: String(a.mileage ?? ''), fuel_type: a.fuel_type ?? '',
      transmission: a.transmission ?? '', body_type: a.body_type ?? '',
      engine_size: a.engine_size ?? '', color: a.color ?? '',
      registration_city: a.registration_city ?? '', assembly: a.assembly ?? '',
      condition: a.condition ?? '',
      deposit_amount: String((a as any).deposit_amount ?? '0'),
      streaming_url: (a as any).streaming_url ?? '',
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    if (!form.start_price || isNaN(Number(form.start_price))) { toast.error('Valid start price required'); return; }
    if (!form.start_at || !form.end_at) { toast.error('Start and end time required'); return; }
    if (new Date(form.end_at) <= new Date(form.start_at)) { toast.error('End time must be after start time'); return; }
    if (!user) return;
    setSaving(true);
    const payload = {
      title: form.title.trim(), description: form.description || null,
      car_id: form.car_id || null,
      start_price: Number(form.start_price),
      reserve_price: form.reserve_price ? Number(form.reserve_price) : null,
      bid_increment: Number(form.bid_increment) || 1000,
      start_at: new Date(form.start_at).toISOString(),
      end_at: new Date(form.end_at).toISOString(),
      images: form.images.split('\n').map(s => s.trim()).filter(Boolean),
      year: form.year ? Number(form.year) : null,
      make: form.make || null, model: form.model || null,
      mileage: form.mileage ? Number(form.mileage) : null,
      fuel_type: form.fuel_type || null, transmission: form.transmission || null,
      body_type: form.body_type || null, engine_size: form.engine_size || null,
      color: form.color || null, registration_city: form.registration_city || null,
      assembly: form.assembly || null, condition: form.condition || null,
      deposit_amount: form.deposit_amount ? Number(form.deposit_amount) : 0,
      streaming_url: form.streaming_url || null,
    } as Partial<Auction> & { deposit_amount: number; streaming_url: string | null };
    if (editing) {
      const { error } = await supabase.from('auctions').update(payload).eq('id', editing.id);
      if (error) { toast.error('Failed to update auction'); setSaving(false); return; }
      toast.success('Auction updated');
    } else {
      const { error } = await supabase.from('auctions').insert({ ...payload, created_by: user.id, status: 'draft' });
      if (error) { toast.error('Failed to create auction'); setSaving(false); return; }
      toast.success('Auction created as Draft');
    }
    setSaving(false); setDialogOpen(false); load();
  };

  const handleStatusChange = async (a: Auction, status: AuctionStatus) => {
    const { error } = await supabase.from('auctions').update({ status }).eq('id', a.id);
    if (error) { toast.error('Failed to update status'); return; }
    toast.success(`Auction marked as ${status}`);
    load();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const { error } = await supabase.from('auctions').delete().eq('id', deleteTarget.id);
    if (error) { toast.error('Failed to delete'); return; }
    toast.success('Auction deleted');
    setDeleteTarget(null); load();
  };

  // Bulk helpers
  const toggleSelect = (id: string) => setSelected(prev => {
    const n = new Set(prev);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });
  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(a => a.id)));
  };

  const handleBulk = async () => {
    if (!bulkConfirm || selected.size === 0) return;
    const ids = Array.from(selected);
    let ok = 0;
    if (bulkConfirm.action === 'delete') {
      const { error } = await supabase.from('auctions').delete().in('id', ids);
      if (!error) ok = ids.length;
      else { toast.error('Bulk delete failed'); setBulkConfirm(null); return; }
    } else {
      const status = bulkConfirm.action === 'activate' ? 'active' : 'ended';
      const { error } = await supabase.from('auctions').update({ status }).in('id', ids);
      if (!error) ok = ids.length;
      else { toast.error('Bulk update failed'); setBulkConfirm(null); return; }
    }
    toast.success(`${ok} auction${ok !== 1 ? 's' : ''} ${bulkConfirm.action === 'delete' ? 'deleted' : 'updated'}`);
    setBulkConfirm(null); load();
  };

  const filtered = auctions.filter(a => {
    const matchSearch = !search || a.title.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || a.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const totalActive = auctions.filter(a => a.status === 'active').length;
  const totalBids   = auctions.reduce((s, a) => s + (a._bid_count ?? 0), 0);
  const totalGMV    = auctions.filter(a => a.status === 'ended' && a.winning_bid).reduce((s, a) => s + (a.winning_bid ?? 0), 0);
  const endedAuctions = auctions.filter(a => a.status === 'ended');

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Gavel className="w-5 h-5 text-primary" />
            Auction Management
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Create, monitor, and analyze live vehicle auctions</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" onClick={() => exportToCSV(auctions)} className="gap-2 h-9 text-sm">
            <Download className="w-4 h-4" /> Export CSV
          </Button>
          <Button onClick={openCreate} className="gap-2 h-9 text-sm">
            <Plus className="w-4 h-4" /> Create Auction
          </Button>
        </div>
      </div>

      <Tabs defaultValue="auctions">
        <TabsList className="h-9">
          <TabsTrigger value="auctions" className="text-sm gap-1.5">
            <Gavel className="w-3.5 h-3.5" /> Auctions
          </TabsTrigger>
          <TabsTrigger value="analytics" className="text-sm gap-1.5">
            <BarChart2 className="w-3.5 h-3.5" /> Analytics
          </TabsTrigger>
          <TabsTrigger value="winners" className="text-sm gap-1.5">
            <Trophy className="w-3.5 h-3.5" /> Winners
          </TabsTrigger>
        </TabsList>

        {/* ── AUCTIONS TAB ── */}
        <TabsContent value="auctions" className="mt-5 space-y-5">
          {/* KPI */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="Total Auctions" value={auctions.length} icon={Gavel} />
            <StatCard label="Live Now" value={totalActive} icon={Play} sub={totalActive > 0 ? 'Active' : 'None'} accent={totalActive > 0} />
            <StatCard label="Total Bids" value={totalBids} icon={TrendingUp} />
            <StatCard label="GMV (Ended)" value={formatPrice(totalGMV)} icon={DollarSign} />
          </div>

          {/* Filters + Bulk */}
          <div className="flex gap-3 flex-wrap items-center">
            <div className="relative flex-1 min-w-44">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search auctions…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36 h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="active">Live</SelectItem>
                <SelectItem value="ended">Ended</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            {selected.size > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9 gap-1.5 text-sm">
                    Bulk ({selected.size}) <ChevronDown className="w-3.5 h-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setBulkConfirm({ action: 'activate', label: 'Go Live' })}>
                    <Play className="w-3.5 h-3.5 mr-2 text-emerald-600" /> Activate selected
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setBulkConfirm({ action: 'end', label: 'End' })}>
                    <CheckCircle className="w-3.5 h-3.5 mr-2 text-muted-foreground" /> End selected
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive" onClick={() => setBulkConfirm({ action: 'delete', label: 'Delete' })}>
                    <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete selected
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          {/* List */}
          {loading ? (
            <div className="space-y-3">{Array.from({length:5}).map((_,i)=><Skeleton key={i} className="h-20 bg-muted rounded-xl"/>)}</div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Gavel className="w-10 h-10 text-muted-foreground/30 mb-3" />
              <p className="font-medium">No auctions found</p>
              <p className="text-sm text-muted-foreground mt-1">Try adjusting your filters or create a new auction.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {/* Select all row */}
              <div className="flex items-center gap-3 px-1">
                <button
                  onClick={toggleAll}
                  className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  {selected.size === filtered.length && filtered.length > 0
                    ? <CheckSquare className="w-4 h-4 text-primary" />
                    : <Square className="w-4 h-4" />
                  }
                  {selected.size > 0 ? `${selected.size} selected` : 'Select all'}
                </button>
              </div>

              {filtered.map(a => {
                const cfg = STATUS_CONFIG[a.status] ?? STATUS_CONFIG.draft;
                const StatusIcon = cfg.icon;
                const img = a.images?.[0] ?? a.cars?.images?.[0];
                const isLive = a.status === 'active';
                const isSelected = selected.has(a.id);
                return (
                  <Card key={a.id} className={cn(
                    'border shadow-none transition-colors',
                    isSelected ? 'border-primary/40 bg-primary/3' : 'border-border hover:border-primary/20'
                  )}>
                    <CardContent className="p-0">
                      <div className="flex items-center gap-3 p-4">
                        {/* Checkbox */}
                        <button onClick={() => toggleSelect(a.id)} className="shrink-0">
                          {isSelected
                            ? <CheckSquare className="w-4 h-4 text-primary" />
                            : <Square className="w-4 h-4 text-muted-foreground hover:text-foreground transition-colors" />
                          }
                        </button>

                        {/* Image */}
                        <div className="w-16 h-14 rounded-lg overflow-hidden bg-muted shrink-0">
                          {img
                            ? <img src={img} alt={a.title} className="w-full h-full object-cover" />
                            : <div className="w-full h-full flex items-center justify-center"><Gavel className="w-4 h-4 text-muted-foreground/30" /></div>
                          }
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start gap-2 flex-wrap">
                            <h3 className="font-medium text-sm truncate flex-1">{a.title}</h3>
                            <span className={cn('text-[10px] px-2 py-0.5 rounded-full font-medium border shrink-0 flex items-center gap-1', cfg.cls)}>
                              <StatusIcon className="w-2.5 h-2.5" />{cfg.label}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1">
                            <span className="text-xs text-muted-foreground">
                              {formatPrice(a.start_price)}{a.current_bid ? ` → ${formatPrice(a.current_bid)}` : ''}
                            </span>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Users className="w-3 h-3" />{a._bid_count ?? 0} bids
                            </span>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(a.end_at).toLocaleDateString('en-PK', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-1 shrink-0 flex-wrap justify-end">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" title="View bids" onClick={() => setBidsAuction(a)}>
                            <Eye className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => openEdit(a)}>
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          {a.status === 'draft' && (
                            <Button variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={() => handleStatusChange(a, 'scheduled')}>
                              <Clock className="w-3 h-3" /> Schedule
                            </Button>
                          )}
                          {a.status === 'scheduled' && (
                            <Button variant="outline" size="sm" className="h-8 text-xs gap-1 text-emerald-700 border-emerald-200 hover:bg-emerald-50" onClick={() => handleStatusChange(a, 'active')}>
                              <Play className="w-3 h-3" /> Go Live
                            </Button>
                          )}
                          {a.status === 'active' && (
                            <Button variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={() => handleStatusChange(a, 'ended')}>
                              <CheckCircle className="w-3 h-3" /> End
                            </Button>
                          )}
                          {(a.status === 'draft' || a.status === 'scheduled') && (
                            <Button variant="outline" size="sm" className="h-8 text-xs gap-1 text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleStatusChange(a, 'cancelled')}>
                              <XCircle className="w-3 h-3" /> Cancel
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteTarget(a)} disabled={isLive}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* ── ANALYTICS TAB ── */}
        <TabsContent value="analytics" className="mt-5">
          <AnalyticsTab auctions={auctions} />
        </TabsContent>

        {/* ── WINNERS TAB ── */}
        <TabsContent value="winners" className="mt-5 space-y-4">
          <p className="text-sm text-muted-foreground">Ended auctions with winner information (highest bidder).</p>
          {endedAuctions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Trophy className="w-10 h-10 text-muted-foreground/30 mb-3" />
              <p className="font-medium">No ended auctions yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {endedAuctions.map(a => (
                <WinnerRow key={a.id} auction={a} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create / Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-3xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gavel className="w-4 h-4 text-primary" />
              {editing ? 'Edit Auction' : 'Create New Auction'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-5 mt-2">
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Auction Details</h3>
              <div><Label className="text-sm font-normal">Title *</Label>
                <Input className="mt-1.5" value={form.title} onChange={e => set('title', e.target.value)} placeholder="e.g. 2022 Toyota Land Cruiser GXR" /></div>
              <div><Label className="text-sm font-normal">Description</Label>
                <Textarea className="mt-1.5" rows={3} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Auction details, condition notes, terms…" /></div>
              <div>
                <Label className="text-sm font-normal">Link Existing Listing (optional)</Label>
                <Select value={form.car_id || 'none'} onValueChange={v => set('car_id', v === 'none' ? '' : v)}>
                  <SelectTrigger className="mt-1.5"><SelectValue placeholder="Choose a listing…" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— No linked listing —</SelectItem>
                    {activeCars.map(c => <SelectItem key={c.id} value={c.id}>{c.title} ({c.year})</SelectItem>)}
                  </SelectContent>
                </Select>
                {form.car_id && <p className="text-xs text-muted-foreground mt-1">Car snapshot fields auto-filled.</p>}
              </div>
              <div><Label className="text-sm font-normal">Image URLs (one per line)</Label>
                <Textarea className="mt-1.5 font-mono text-xs" rows={3} value={form.images} onChange={e => set('images', e.target.value)} placeholder="https://…" /></div>
            </div>
            <Separator />
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pricing & Rules</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label className="text-sm font-normal">Start Price (PKR) *</Label>
                  <Input className="mt-1.5" type="number" min="0" value={form.start_price} onChange={e => set('start_price', e.target.value)} placeholder="500000" />
                  {form.start_price && <p className="text-[10px] text-muted-foreground mt-1 px-1">≈ {formatPakistaniUnit(form.start_price)}</p>}
                </div>
                <div>
                  <Label className="text-sm font-normal">Reserve Price (PKR)</Label>
                  <Input className="mt-1.5" type="number" min="0" value={form.reserve_price} onChange={e => set('reserve_price', e.target.value)} placeholder="Optional" />
                  {form.reserve_price && <p className="text-[10px] text-muted-foreground mt-1 px-1">≈ {formatPakistaniUnit(form.reserve_price)}</p>}
                </div>
                <div>
                  <Label className="text-sm font-normal">Bid Increment (PKR)</Label>
                  <Input className="mt-1.5" type="number" min="1" value={form.bid_increment} onChange={e => set('bid_increment', e.target.value)} placeholder="1000" />
                  {form.bid_increment && <p className="text-[10px] text-muted-foreground mt-1 px-1">≈ {formatPakistaniUnit(form.bid_increment)}</p>}
                </div>
              </div>
            </div>
            <Separator />
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Schedule</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><Label className="text-sm font-normal">Start Date & Time *</Label>
                  <Input className="mt-1.5" type="datetime-local" value={form.start_at} onChange={e => set('start_at', e.target.value)} /></div>
                <div><Label className="text-sm font-normal">End Date & Time *</Label>
                  <Input className="mt-1.5" type="datetime-local" value={form.end_at} onChange={e => set('end_at', e.target.value)} /></div>
              </div>
            </div>
            <Separator />
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Deposit & Streaming</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-sm font-normal">Deposit Requirement (PKR)</Label>
                  <Input className="mt-1.5" type="number" min="0" value={form.deposit_amount} onChange={e => set('deposit_amount', e.target.value)} placeholder="0 = no deposit" />
                  <p className="text-xs text-muted-foreground mt-1">Set to 0 to disable deposit requirement.</p>
                </div>
                <div>
                  <Label className="text-sm font-normal">Live Stream URL</Label>
                  <Input className="mt-1.5" type="url" value={form.streaming_url} onChange={e => set('streaming_url', e.target.value)} placeholder="https://youtube.com/live/..." />
                  <p className="text-xs text-muted-foreground mt-1">YouTube, Twitch, or any embed-ready URL.</p>
                </div>
              </div>
            </div>
            <Separator />
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Vehicle Snapshot</h3>
              <p className="text-xs text-muted-foreground">Used for display if no listing is linked.</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {([
                  { label: 'Year', key: 'year', type: 'number', placeholder: '2022' },
                  { label: 'Make', key: 'make', placeholder: 'Toyota' },
                  { label: 'Model', key: 'model', placeholder: 'Land Cruiser' },
                  { label: 'Mileage (km)', key: 'mileage', type: 'number', placeholder: '45000' },
                  { label: 'Color', key: 'color', placeholder: 'Pearl White' },
                  { label: 'City', key: 'registration_city', placeholder: 'Lahore' },
                  { label: 'Engine', key: 'engine_size', placeholder: '4000cc' },
                  { label: 'Body Type', key: 'body_type', placeholder: 'SUV' },
                ] as { label: string; key: keyof AuctionForm; type?: string; placeholder: string }[]).map(({ label, key, type, placeholder }) => (
                  <div key={key}><Label className="text-xs font-normal">{label}</Label>
                    <Input className="mt-1" type={type ?? 'text'} value={form[key]} onChange={e => set(key, e.target.value)} placeholder={placeholder} /></div>
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {([
                  { label: 'Fuel Type', key: 'fuel_type', opts: ['petrol','diesel','hybrid','electric','cng','lpg'] },
                  { label: 'Transmission', key: 'transmission', opts: ['automatic','manual','cvt','dct'] },
                  { label: 'Condition', key: 'condition', opts: ['new','used','certified'] },
                ] as { label: string; key: keyof AuctionForm; opts: string[] }[]).map(({ label, key, opts }) => (
                  <div key={key}><Label className="text-xs font-normal">{label}</Label>
                    <Select value={form[key] || 'none'} onValueChange={v => set(key, v === 'none' ? '' : v)}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Select…" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">—</SelectItem>
                        {opts.map(v => <SelectItem key={v} value={v} className="capitalize">{v}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving} className="gap-2">
              <Gavel className="w-4 h-4" />
              {saving ? 'Saving…' : editing ? 'Update Auction' : 'Create Auction'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bid history dialog */}
      {bidsAuction && (
        <BidHistoryDialog auction={bidsAuction} open={!!bidsAuction} onClose={() => setBidsAuction(null)} />
      )}

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Auction</AlertDialogTitle>
            <AlertDialogDescription>
              Delete <strong>{deleteTarget?.title}</strong>? This removes all bids. Cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk confirm */}
      <AlertDialog open={!!bulkConfirm} onOpenChange={() => setBulkConfirm(null)}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Bulk Action</AlertDialogTitle>
            <AlertDialogDescription>
              {bulkConfirm?.action === 'delete'
                ? `Permanently delete ${selected.size} auction${selected.size !== 1 ? 's' : ''} and all associated bids?`
                : `Mark ${selected.size} auction${selected.size !== 1 ? 's' : ''} as "${bulkConfirm?.label}"?`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulk} className={bulkConfirm?.action === 'delete' ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : ''}>
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ── Winner row (lazy-loads winner bid) ────────────────────────
function WinnerRow({ auction }: { auction: Auction }) {
  const [winner, setWinner] = useState<AuctionBid | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('auction_bids')
      .select('id, amount, bidder_id, profiles!auction_bids_bidder_id_fkey(full_name, email)')
      .eq('auction_id', auction.id)
      .order('amount', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => { setWinner(data as AuctionBid | null); setLoading(false); });
  }, [auction.id]);

  return (
    <Card className="border border-border shadow-none">
      <CardContent className="p-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-0">
            <div className="font-medium text-sm truncate">{auction.title}</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Ended {new Date(auction.end_at).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}
            </div>
          </div>
          {loading ? (
            <Skeleton className="h-10 w-40 bg-muted rounded-lg" />
          ) : winner ? (
            <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 shrink-0">
              <Trophy className="w-4 h-4 text-amber-600 shrink-0" />
              <div className="min-w-0">
                <div className="font-semibold text-xs text-amber-900 truncate">
                  {winner.profiles?.full_name ?? 'Anonymous'}
                </div>
                {winner.profiles?.email && (
                  <div className="text-[10px] text-amber-700 truncate">{winner.profiles.email}</div>
                )}
              </div>
              <div className="font-bold text-xs text-amber-900 shrink-0 ml-2">{formatPrice(winner.amount)}</div>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground italic">No bids</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
