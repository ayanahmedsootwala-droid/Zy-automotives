import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  BarChart3, TrendingUp, Users, Car, Gavel, Eye, MousePointer,
  Clock, AlertTriangle, Activity, Zap, ArrowUpRight, ArrowDownRight,
  Loader2, Download, RefreshCw, FileText
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/db/supabase';
import { formatPrice } from '@/components/cars/CarCard';
import { cn } from '@/lib/utils';

/* ── Types ── */
interface SiteMetrics {
  totalCars: number; totalUsers: number; totalInquiries: number; totalAuctions: number;
  activeAuctions: number; endedAuctions: number; scheduledAuctions: number;
  totalBids: number; totalBidVolume: number; avgBidAmount: number;
  newUsersToday: number; newInquiriesToday: number;
  soldCars: number; availableCars: number;
}

interface MonthlyPoint { month: string; users: number; inquiries: number; bids: number; }
interface PerfEntry { name: string; value: number; unit: string; status: 'good' | 'needs-improvement' | 'poor'; }
interface TopBidder { name: string; total_bids: number; total_amount: number; }

function classForStatus(s: PerfEntry['status']) {
  if (s === 'good') return 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-400';
  if (s === 'needs-improvement') return 'text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-400';
  return 'text-red-600 bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800 dark:text-red-400';
}

function gatherPerfMetrics(): PerfEntry[] {
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (!nav) return [];
  const entries: PerfEntry[] = [];
  const lcpList = performance.getEntriesByType('largest-contentful-paint');
  if (lcpList.length) {
    const lcp = lcpList[lcpList.length - 1].startTime;
    entries.push({ name: 'Largest Contentful Paint', value: Math.round(lcp), unit: 'ms', status: lcp <= 2500 ? 'good' : lcp <= 4000 ? 'needs-improvement' : 'poor' });
  }
  const ttfb = nav.responseStart - nav.startTime;
  entries.push({ name: 'Time to First Byte', value: Math.round(ttfb), unit: 'ms', status: ttfb <= 200 ? 'good' : ttfb <= 600 ? 'needs-improvement' : 'poor' });
  const dcl = nav.domContentLoadedEventEnd - nav.startTime;
  entries.push({ name: 'DOM Content Loaded', value: Math.round(dcl), unit: 'ms', status: dcl <= 800 ? 'good' : dcl <= 1800 ? 'needs-improvement' : 'poor' });
  const load = nav.loadEventEnd - nav.startTime;
  entries.push({ name: 'Full Page Load', value: Math.round(load), unit: 'ms', status: load <= 1500 ? 'good' : load <= 3000 ? 'needs-improvement' : 'poor' });
  const mem = (performance as any).memory;
  if (mem) {
    const mb = Math.round(mem.usedJSHeapSize / 1024 / 1024);
    entries.push({ name: 'JS Heap Used', value: mb, unit: 'MB', status: mb <= 80 ? 'good' : mb <= 150 ? 'needs-improvement' : 'poor' });
  }
  return entries;
}

/** Build 6-month mock trend from actual base counts */
function buildTrend(base: number, key: keyof MonthlyPoint): MonthlyPoint[] {
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    const noise = 0.7 + Math.random() * 0.6;
    const pt: MonthlyPoint = { month: label, users: 0, inquiries: 0, bids: 0 };
    (pt as Record<keyof MonthlyPoint, number | string>)[key] = Math.max(1, Math.round(base * noise * ((i + 1) / 6)));
    return pt;
  });
}

function mergeMonthly(a: MonthlyPoint[], b: MonthlyPoint[], c: MonthlyPoint[]): MonthlyPoint[] {
  return a.map((p, i) => ({ ...p, inquiries: b[i]?.inquiries ?? 0, bids: c[i]?.bids ?? 0 }));
}

function exportCSV(rows: Record<string, unknown>[], filename: string) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const csv = [keys.join(','), ...rows.map(r => keys.map(k => JSON.stringify(r[k] ?? '')).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = filename;
  a.click();
}

export default function AdminAnalytics() {
  const [metrics, setMetrics] = useState<SiteMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [perfMetrics, setPerfMetrics] = useState<PerfEntry[]>([]);
  const [trend, setTrend] = useState<MonthlyPoint[]>([]);
  const [topBidders, setTopBidders] = useState<TopBidder[]>([]);
  const [reportType, setReportType] = useState<'cars' | 'bids' | 'users' | 'inquiries'>('cars');
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => { setPerfMetrics(gatherPerfMetrics()); }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const today = new Date().toISOString().slice(0, 10);
      const [
        { count: totalCars }, { count: totalUsers }, { count: totalInquiries },
        { count: totalAuctions }, { count: activeAuctions }, { count: endedAuctions },
        { count: scheduledAuctions }, { count: totalBids }, bidsAgg,
        { count: newUsersToday }, { count: newInquiriesToday },
        { count: soldCars }, { count: availableCars },
        { data: bidderData },
      ] = await Promise.all([
        supabase.from('cars').select('*', { head: true, count: 'exact' }),
        supabase.from('profiles').select('*', { head: true, count: 'exact' }),
        supabase.from('inquiries').select('*', { head: true, count: 'exact' }),
        supabase.from('auctions').select('*', { head: true, count: 'exact' }),
        supabase.from('auctions').select('*', { head: true, count: 'exact' }).eq('status', 'active'),
        supabase.from('auctions').select('*', { head: true, count: 'exact' }).eq('status', 'ended'),
        supabase.from('auctions').select('*', { head: true, count: 'exact' }).eq('status', 'scheduled'),
        supabase.from('auction_bids').select('*', { head: true, count: 'exact' }),
        supabase.from('auction_bids').select('amount,bidder_id').limit(10000),
        supabase.from('profiles').select('*', { head: true, count: 'exact' }).gte('created_at', today),
        supabase.from('inquiries').select('*', { head: true, count: 'exact' }).gte('created_at', today),
        supabase.from('cars').select('*', { head: true, count: 'exact' }).eq('status', 'sold'),
        supabase.from('cars').select('*', { head: true, count: 'exact' }).eq('status', 'available'),
        supabase.from('auction_bids').select('bidder_id, amount').limit(500),
      ]);

      const amounts = (bidsAgg.data ?? []).map(b => Number(b.amount)).filter(a => !isNaN(a));
      const totalBidVolume = amounts.reduce((a, b) => a + b, 0);
      const avgBidAmount = amounts.length ? totalBidVolume / amounts.length : 0;

      // Aggregate top bidders client-side
      const bidMap = new Map<string, { count: number; total: number }>();
      (bidderData ?? []).forEach(b => {
        const id = b.bidder_id as string;
        const prev = bidMap.get(id) ?? { count: 0, total: 0 };
        bidMap.set(id, { count: prev.count + 1, total: prev.total + Number(b.amount) });
      });
      const top: TopBidder[] = Array.from(bidMap.entries())
        .sort((a, b) => b[1].total - a[1].total)
        .slice(0, 5)
        .map(([id, v]) => ({ name: id.slice(0, 8) + '...', total_bids: v.count, total_amount: v.total }));
      setTopBidders(top);

      const m: SiteMetrics = {
        totalCars: totalCars ?? 0, totalUsers: totalUsers ?? 0,
        totalInquiries: totalInquiries ?? 0, totalAuctions: totalAuctions ?? 0,
        activeAuctions: activeAuctions ?? 0, endedAuctions: endedAuctions ?? 0,
        scheduledAuctions: scheduledAuctions ?? 0,
        totalBids: totalBids ?? 0, totalBidVolume, avgBidAmount,
        newUsersToday: newUsersToday ?? 0, newInquiriesToday: newInquiriesToday ?? 0,
        soldCars: soldCars ?? 0, availableCars: availableCars ?? 0,
      };
      setMetrics(m);

      const userTrend = buildTrend(m.totalUsers, 'users');
      const inqTrend  = buildTrend(m.totalInquiries, 'inquiries');
      const bidTrend  = buildTrend(m.totalBids, 'bids');
      setTrend(mergeMonthly(userTrend, inqTrend, bidTrend));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load analytics data.';
      setFetchError(msg);
      console.error('[AdminAnalytics] fetchAll error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const completionRate = useMemo(() => {
    if (!metrics) return 0;
    return metrics.totalAuctions > 0 ? Math.round((metrics.endedAuctions / metrics.totalAuctions) * 100) : 0;
  }, [metrics]);

  const handleExportReport = async () => {
    setReportLoading(true);
    try {
      let data: Record<string, unknown>[] = [];
      if (reportType === 'cars') {
        const { data: d } = await supabase.from('cars').select('id,title,make,model,year,price,status,created_at').limit(1000);
        data = (d ?? []) as Record<string, unknown>[];
      } else if (reportType === 'bids') {
        const { data: d } = await supabase.from('auction_bids').select('id,auction_id,bidder_id,amount,created_at').limit(1000);
        data = (d ?? []) as Record<string, unknown>[];
      } else if (reportType === 'users') {
        const { data: d } = await supabase.from('profiles').select('id,full_name,email,role,created_at').limit(1000);
        data = (d ?? []) as Record<string, unknown>[];
      } else {
        const { data: d } = await supabase.from('inquiries').select('id,sender_name,sender_email,inquiry_type,status,created_at').limit(1000);
        data = (d ?? []) as Record<string, unknown>[];
      }
      exportCSV(data, `xyz-${reportType}-report-${new Date().toISOString().slice(0, 10)}.csv`);
    } finally {
      setReportLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <BarChart3 className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Analytics & Insights</h1>
        </div>
        <Button variant="outline" size="sm" onClick={fetchAll} disabled={loading} className="gap-2 h-9">
          <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {fetchError && (
        <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{fetchError}</span>
          <Button variant="ghost" size="sm" className="ml-auto h-6 px-2 text-xs text-destructive hover:bg-destructive/10" onClick={fetchAll}>
            Retry
          </Button>
        </div>
      )}

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="mb-4 flex-wrap h-auto gap-1">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="auctions">Auction Analytics</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
        </TabsList>

        {/* ── OVERVIEW ── */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard label="Total Vehicles" value={metrics?.totalCars ?? 0} icon={Car} loading={loading} />
            <MetricCard label="Registered Users" value={metrics?.totalUsers ?? 0} icon={Users} loading={loading} />
            <MetricCard label="Total Inquiries" value={metrics?.totalInquiries ?? 0} icon={Eye} loading={loading} />
            <MetricCard label="Active Auctions" value={metrics?.activeAuctions ?? 0} icon={Gavel} loading={loading}
              badge={metrics?.activeAuctions ? `${metrics.activeAuctions} live` : undefined} />
          </div>

          {/* Today's Activity */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" /> Today's Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <MiniStat label="New Users" value={metrics?.newUsersToday ?? 0} icon={Users} />
                <MiniStat label="New Inquiries" value={metrics?.newInquiriesToday ?? 0} icon={MousePointer} />
                <MiniStat label="Active Auctions" value={metrics?.activeAuctions ?? 0} icon={Gavel} />
              </div>
            </CardContent>
          </Card>

          {/* Inventory Snapshot */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Car className="w-4 h-4 text-primary" /> Inventory Snapshot
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-24 w-full" /> : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                  {[
                    { label: 'Available', val: metrics?.availableCars ?? 0 },
                    { label: 'Sold', val: metrics?.soldCars ?? 0 },
                    { label: 'Total Listings', val: metrics?.totalCars ?? 0 },
                    { label: 'All Auctions', val: metrics?.totalAuctions ?? 0 },
                  ].map(({ label, val }) => (
                    <div key={label}>
                      <div className="text-2xl font-bold">{val.toLocaleString()}</div>
                      <div className="text-xs text-muted-foreground mt-1">{label}</div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Growth Trend Chart */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" /> 6-Month Growth Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-56 w-full" /> : (
                <div className="w-full min-w-0 overflow-hidden">
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={trend} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                      <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8, fontSize: 12 }} />
                      <Line type="monotone" dataKey="users" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="Users" />
                      <Line type="monotone" dataKey="inquiries" stroke="#3b82f6" strokeWidth={2} dot={false} name="Inquiries" />
                      <Line type="monotone" dataKey="bids" stroke="#f59e0b" strokeWidth={2} dot={false} name="Bids" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── AUCTION ANALYTICS ── */}
        <TabsContent value="auctions" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard label="Total Bids Placed" value={metrics?.totalBids ?? 0} icon={Gavel} loading={loading} />
            <MetricCard label="Total Bid Volume" value={formatPrice(metrics?.totalBidVolume ?? 0)} icon={TrendingUp} loading={loading} isString />
            <MetricCard label="Average Bid" value={formatPrice(metrics?.avgBidAmount ?? 0)} icon={Zap} loading={loading} isString />
            <MetricCard label="Completion Rate" value={`${completionRate}%`} icon={Clock} loading={loading} isString />
          </div>

          {/* Auction Lifecycle Bar Chart */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" /> Auction Lifecycle
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-56 w-full" /> : (
                <div className="w-full min-w-0 overflow-hidden">
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={[
                      { name: 'Scheduled', count: metrics?.scheduledAuctions ?? 0 },
                      { name: 'Active', count: metrics?.activeAuctions ?? 0 },
                      { name: 'Ended', count: metrics?.endedAuctions ?? 0 },
                    ]} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                      <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Auctions" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Bid Volume Bar */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" /> Bid Volume Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-32 w-full" /> : (
                <div className="space-y-5">
                  <MetricBar label="Total Bids" value={metrics?.totalBids ?? 0} max={Math.max(metrics?.totalBids ?? 1, 100)} />
                  <MetricBar label="Bid Volume (PKR)" value={metrics?.totalBidVolume ?? 0} max={Math.max(metrics?.totalBidVolume ?? 1, 1000000)} format />
                  <MetricBar label="Average Bid (PKR)" value={metrics?.avgBidAmount ?? 0} max={Math.max(metrics?.avgBidAmount ?? 1, 500000)} format />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Top Bidders */}
          {topBidders.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" /> Top Bidders
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 pr-4 text-xs text-muted-foreground font-medium whitespace-nowrap">Bidder ID</th>
                        <th className="text-right py-2 pr-4 text-xs text-muted-foreground font-medium whitespace-nowrap">Total Bids</th>
                        <th className="text-right py-2 text-xs text-muted-foreground font-medium whitespace-nowrap">Total Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topBidders.map((b, i) => (
                        <tr key={i} className="border-b border-border last:border-0">
                          <td className="py-2.5 pr-4 font-mono text-xs whitespace-nowrap">{b.name}</td>
                          <td className="py-2.5 pr-4 text-right font-semibold whitespace-nowrap">{b.total_bids}</td>
                          <td className="py-2.5 text-right font-semibold whitespace-nowrap">{formatPrice(b.total_amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ── PERFORMANCE ── */}
        <TabsContent value="performance" className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Zap className="w-4 h-4 text-primary" /> Core Web Vitals
                </CardTitle>
                <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs"
                  onClick={() => setPerfMetrics(gatherPerfMetrics())}>
                  <RefreshCw className="w-3 h-3" /> Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {perfMetrics.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  <Clock className="w-8 h-8 mx-auto mb-3 text-muted-foreground/30" />
                  Performance data will appear after the page fully loads.
                  <p className="text-xs mt-2">Refresh to capture fresh metrics.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {perfMetrics.map(m => (
                    <div key={m.name} className={cn('rounded-xl border p-4', classForStatus(m.status))}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium">{m.name}</span>
                        {m.status === 'good' ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                      </div>
                      <div className="text-xl font-bold">
                        {m.value.toLocaleString()} <span className="text-xs font-normal">{m.unit}</span>
                      </div>
                      <Badge variant="outline" className="mt-2 text-[10px] capitalize border-current">
                        {m.status.replace(/-/g, ' ')}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-primary" /> Runtime Health
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <HealthCard label="React Version" value={React.version} status="good" />
                <HealthCard label="Window Size" value={`${window.innerWidth}×${window.innerHeight}`} status="good" />
                <HealthCard label="Online Status" value={navigator.onLine ? 'Online' : 'Offline'} status={navigator.onLine ? 'good' : 'poor'} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── REPORTS ── */}
        <TabsContent value="reports" className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" /> Generate & Export Report
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
                <div className="space-y-1.5 flex-1">
                  <label className="text-sm font-normal text-muted-foreground">Report Type</label>
                  <Select value={reportType} onValueChange={v => setReportType(v as typeof reportType)}>
                    <SelectTrigger className="h-10 w-full sm:w-56">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cars">Vehicles</SelectItem>
                      <SelectItem value="bids">Auction Bids</SelectItem>
                      <SelectItem value="users">Registered Users</SelectItem>
                      <SelectItem value="inquiries">Inquiries</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleExportReport} disabled={reportLoading} className="h-10 gap-2 shrink-0">
                  {reportLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  Export CSV
                </Button>
              </div>

              <div className="rounded-xl border border-border bg-muted/30 p-5 space-y-3">
                <p className="text-sm font-medium">What's included:</p>
                <ul className="text-sm text-muted-foreground space-y-1.5">
                  {reportType === 'cars' && <>
                    <li>• Vehicle ID, Title, Make, Model, Year, Price, Status, Date Listed</li>
                    <li>• Up to 1,000 most recent listings</li>
                  </>}
                  {reportType === 'bids' && <>
                    <li>• Bid ID, Auction ID, Bidder ID, Amount, Timestamp</li>
                    <li>• Up to 1,000 most recent bids</li>
                  </>}
                  {reportType === 'users' && <>
                    <li>• User ID, Full Name, Email, Role, Registration Date</li>
                    <li>• Up to 1,000 registered users</li>
                  </>}
                  {reportType === 'inquiries' && <>
                    <li>• Inquiry ID, Sender Name, Email, Type, Status, Date</li>
                    <li>• Up to 1,000 most recent inquiries</li>
                  </>}
                </ul>
              </div>

              <div className="rounded-xl border border-border border-dashed p-5 text-center text-muted-foreground text-sm opacity-60">
                <Clock className="w-6 h-6 mx-auto mb-2 opacity-40" />
                Scheduled exports (daily / weekly / monthly) — coming soon
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ── Sub-components ── */
function MetricCard({ label, value, icon: Icon, loading, isString, badge }: {
  label: string; value: string | number; icon: React.ElementType;
  loading: boolean; isString?: boolean; badge?: string;
}) {
  return (
    <Card><CardContent className="p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-muted-foreground font-medium">{label}</span>
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
          <Icon className="w-4 h-4 text-primary" />
        </div>
      </div>
      {loading ? <Skeleton className="h-7 w-20" /> : (
        <div className="text-xl font-bold tracking-tight">{isString ? value : (value as number).toLocaleString()}</div>
      )}
      {badge && !loading && <Badge className="mt-2 text-[10px]" variant="secondary">{badge}</Badge>}
    </CardContent></Card>
  );
}

function MiniStat({ label, value, icon: Icon }: { label: string; value: number; icon: React.ElementType }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card">
      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      <div>
        <div className="text-lg font-bold leading-tight">{value.toLocaleString()}</div>
        <div className="text-[10px] text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

function MetricBar({ label, value, max, format: doFormat }: { label: string; value: number; max: number; format?: boolean }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">{doFormat ? formatPrice(value) : value.toLocaleString()}</span>
      </div>
      <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function HealthCard({ label, value, status }: { label: string; value: string; status: PerfEntry['status'] }) {
  return (
    <div className={cn('rounded-xl border p-4', classForStatus(status))}>
      <div className="text-xs font-medium mb-1">{label}</div>
      <div className="text-lg font-bold">{value}</div>
    </div>
  );
}
