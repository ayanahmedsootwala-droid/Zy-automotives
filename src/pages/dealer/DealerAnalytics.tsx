import React, { useEffect, useState } from 'react';
import { TrendingUp, Car, Users, BarChart2, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { formatPrice } from '@/components/cars/CarCard';

type Range = '7d' | '30d' | '90d' | 'all';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--muted-foreground))', '#3b82f6', '#10b981'];

function getStartDate(range: Range) {
  const d = new Date();
  if (range === '7d') d.setDate(d.getDate() - 7);
  else if (range === '30d') d.setDate(d.getDate() - 30);
  else if (range === '90d') d.setDate(d.getDate() - 90);
  else return null;
  return d.toISOString().split('T')[0];
}

export default function DealerAnalytics() {
  const { user } = useAuth();
  const [range, setRange] = useState<Range>('30d');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalSales: 0, revenue: 0, avgSalePrice: 0, inventory: 0, active: 0, leads: 0, converted: 0 });
  const [salesByMonth, setSalesByMonth] = useState<{ month: string; sales: number; revenue: number }[]>([]);
  const [leadsByStatus, setLeadsByStatus] = useState<{ name: string; value: number }[]>([]);
  const [inventoryByType, setInventoryByType] = useState<{ type: string; count: number }[]>([]);

  const exportCSV = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Total Sales', stats.totalSales],
      ['Revenue', stats.revenue],
      ['Avg Sale Price', stats.avgSalePrice],
      ['Total Inventory', stats.inventory],
      ['Active Listings', stats.active],
      ['Total Leads', stats.leads],
      ['Converted Leads', stats.converted],
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'dealer-analytics.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      const start = getStartDate(range);
      const [salesData, leadsData, invData, activeData] = await Promise.all([
        supabase.from('dealer_sales').select('sale_price,sale_date').eq('dealer_id', user.id).then(({ data }) => data ?? []),
        supabase.from('dealer_leads').select('status').eq('dealer_id', user.id),
        supabase.from('cars').select('body_type', { count: 'exact' }).eq('seller_id', user.id),
        supabase.from('cars').select('id', { count: 'exact', head: true }).eq('seller_id', user.id).eq('status', 'active'),
      ]);

      const filteredSales = start ? (salesData as { sale_price: number; sale_date: string }[]).filter(s => s.sale_date >= start) : salesData as { sale_price: number; sale_date: string }[];
      const revenue = filteredSales.reduce((s, r) => s + Number(r.sale_price), 0);

      // Monthly aggregation
      const monthly: Record<string, { sales: number; revenue: number }> = {};
      filteredSales.forEach(s => {
        const key = s.sale_date.slice(0, 7);
        if (!monthly[key]) monthly[key] = { sales: 0, revenue: 0 };
        monthly[key].sales++;
        monthly[key].revenue += Number(s.sale_price);
      });
      const byMonth = Object.entries(monthly).sort().slice(-6).map(([month, v]) => ({ month: month.slice(5), ...v }));

      // Lead status distribution
      const leadCounts: Record<string, number> = {};
      (leadsData.data ?? []).forEach((l: { status: string }) => { leadCounts[l.status] = (leadCounts[l.status] ?? 0) + 1; });
      const byStatus = Object.entries(leadCounts).map(([name, value]) => ({ name, value }));

      // Inventory by body type
      const { data: bodyData } = await supabase.from('cars').select('body_type').eq('seller_id', user.id);
      const bodyCounts: Record<string, number> = {};
      (bodyData ?? []).forEach((c: { body_type: string }) => { bodyCounts[c.body_type] = (bodyCounts[c.body_type] ?? 0) + 1; });
      const byBody = Object.entries(bodyCounts).map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count);

      setStats({
        totalSales: filteredSales.length, revenue,
        avgSalePrice: filteredSales.length ? Math.round(revenue / filteredSales.length) : 0,
        inventory: invData.count ?? 0, active: activeData.count ?? 0,
        leads: leadsData.data?.length ?? 0,
        converted: leadCounts['converted'] ?? 0,
      });
      setSalesByMonth(byMonth);
      setLeadsByStatus(byStatus);
      setInventoryByType(byBody.slice(0, 5));
      setLoading(false);
    };
    load();
  }, [user, range]);

  const conversionRate = stats.leads ? Math.round((stats.converted / stats.leads) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground">Performance overview</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Select value={range} onValueChange={v => setRange(v as Range)}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="all">All time</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={exportCSV}>
            <Download className="w-4 h-4 mr-1.5" /> Export
          </Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 bg-muted rounded-xl" />)
        ) : ([
          { label: 'Total Sales', value: stats.totalSales, icon: TrendingUp, color: 'text-primary' },
          { label: 'Revenue', value: formatPrice(stats.revenue), icon: BarChart2, color: 'text-green-600' },
          { label: 'Avg Sale Price', value: formatPrice(stats.avgSalePrice), icon: Car, color: 'text-blue-600' },
          { label: 'Lead Conversion', value: `${conversionRate}%`, icon: Users, color: 'text-purple-600' },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">{s.label}</span>
                <s.icon className={`w-4 h-4 ${s.color}`} />
              </div>
              <p className="text-xl font-bold">{s.value}</p>
            </CardContent>
          </Card>
        )))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Sales over time */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Sales Over Time</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-40 bg-muted" /> : salesByMonth.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-sm text-muted-foreground">No data in range</div>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={salesByMonth}>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={30} />
                  <Tooltip formatter={(v: number) => [v, 'Sales']} />
                  <Bar dataKey="sales" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Lead funnel */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Lead Status Distribution</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-40 bg-muted" /> : leadsByStatus.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-sm text-muted-foreground">No lead data</div>
            ) : (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="50%" height={160}>
                  <PieChart>
                    <Pie data={leadsByStatus} dataKey="value" cx="50%" cy="50%" outerRadius={60} strokeWidth={0}>
                      {leadsByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5 text-xs">
                  {leadsByStatus.map((l, i) => (
                    <div key={l.name} className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                      <span className="capitalize text-muted-foreground">{l.name}</span>
                      <span className="font-semibold ml-auto pl-2">{l.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Inventory breakdown */}
        <Card className="md:col-span-2">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Inventory by Body Type</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-40 bg-muted" /> : inventoryByType.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-sm text-muted-foreground">No inventory data</div>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={inventoryByType} layout="vertical">
                  <XAxis type="number" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="type" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={70} />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
