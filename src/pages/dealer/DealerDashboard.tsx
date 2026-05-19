import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Car, Users, TrendingUp, FileText, Calendar, Bell, ArrowRight, Plus, CheckCircle, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { formatPrice } from '@/components/cars/CarCard';

interface Stats {
  totalInventory: number;
  activeListings: number;
  pendingLeads: number;
  monthlySales: number;
  revenue: number;
}

interface RecentLead {
  id: string;
  customer_name: string;
  status: string;
  created_at: string;
  cars?: { title: string } | null;
}

interface UpcomingTask {
  id: string;
  title: string;
  due_at: string | null;
  priority: string;
  is_completed: boolean;
}

export default function DealerDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats>({ totalInventory: 0, activeListings: 0, pendingLeads: 0, monthlySales: 0, revenue: 0 });
  const [recentLeads, setRecentLeads] = useState<RecentLead[]>([]);
  const [upcomingTasks, setUpcomingTasks] = useState<UpcomingTask[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);

      const [inventory, active, leads, sales, tasks, leads5] = await Promise.all([
        supabase.from('cars').select('id', { count: 'exact', head: true }).eq('seller_id', user.id),
        supabase.from('cars').select('id', { count: 'exact', head: true }).eq('seller_id', user.id).eq('status', 'active'),
        supabase.from('dealer_leads').select('id', { count: 'exact', head: true }).eq('dealer_id', user.id).eq('status', 'new'),
        supabase.from('dealer_sales').select('sale_price').eq('dealer_id', user.id).gte('sale_date', startOfMonth.toISOString().split('T')[0]),
        supabase.from('dealer_tasks').select('id,title,due_at,priority,is_completed').eq('dealer_id', user.id).eq('is_completed', false).order('due_at', { ascending: true }).limit(5),
        supabase.from('dealer_leads').select('id,customer_name,status,created_at,cars(title)').eq('dealer_id', user.id).order('created_at', { ascending: false }).limit(5),
      ]);

      const revenue = Array.isArray(sales.data) ? sales.data.reduce((s, r) => s + Number(r.sale_price), 0) : 0;
      setStats({
        totalInventory: inventory.count ?? 0,
        activeListings: active.count ?? 0,
        pendingLeads: leads.count ?? 0,
        monthlySales: Array.isArray(sales.data) ? sales.data.length : 0,
        revenue,
      });
      setRecentLeads(Array.isArray(leads5.data) ? leads5.data as unknown as RecentLead[] : []);
      setUpcomingTasks(Array.isArray(tasks.data) ? tasks.data as UpcomingTask[] : []);
      setLoading(false);
    };
    load();
  }, [user]);

  const STAT_CARDS = [
    { label: 'Total Inventory', value: stats.totalInventory, icon: Car, color: 'text-blue-500', href: '/dealer/inventory' },
    { label: 'Active Listings', value: stats.activeListings, icon: CheckCircle, color: 'text-green-500', href: '/dealer/inventory' },
    { label: 'New Leads', value: stats.pendingLeads, icon: Users, color: 'text-amber-500', href: '/dealer/leads' },
    { label: 'Monthly Sales', value: stats.monthlySales, icon: TrendingUp, color: 'text-primary', href: '/dealer/sales' },
  ];

  const STATUS_BADGE: Record<string, string> = {
    new: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    contacted: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    qualified: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    converted: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    lost: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  };

  const PRIORITY_BADGE: Record<string, string> = {
    high: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    low: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-balance">Dealer Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage your inventory, leads, and sales</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button asChild size="sm" variant="outline">
            <Link to="/dealer/leads"><Users className="w-4 h-4 mr-1.5" /> View Leads</Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/dealer/inventory"><Plus className="w-4 h-4 mr-1.5" /> Add Vehicle</Link>
          </Button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl bg-muted" />)
        ) : (
          STAT_CARDS.map((s) => (
            <Link key={s.label} to={s.href}>
              <Card className="h-full hover:border-primary/30 transition-colors">
                <CardContent className="p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{s.label}</span>
                    <s.icon className={`w-4 h-4 ${s.color}`} />
                  </div>
                  <p className="text-2xl font-bold">{s.value.toLocaleString()}</p>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>

      {/* Revenue highlight */}
      {!loading && (
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Revenue This Month</p>
              <p className="text-3xl font-bold text-primary mt-1">{formatPrice(stats.revenue)}</p>
            </div>
            <TrendingUp className="w-10 h-10 text-primary/30" />
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Recent Leads */}
        <Card className="h-full flex flex-col">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold">Recent Leads</CardTitle>
            <Button asChild variant="ghost" size="sm" className="text-xs text-muted-foreground h-7 px-2">
              <Link to="/dealer/leads">View all <ArrowRight className="w-3 h-3 ml-1" /></Link>
            </Button>
          </CardHeader>
          <CardContent className="flex-1">
            {loading ? (
              <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 bg-muted" />)}</div>
            ) : recentLeads.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Users className="w-8 h-8 text-muted-foreground/40 mb-2" />
                <p className="text-sm text-muted-foreground">No leads yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentLeads.map((lead) => (
                  <Link key={lead.id} to="/dealer/leads" className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/60 transition-colors">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-xs font-semibold text-primary">{lead.customer_name.charAt(0)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{lead.customer_name}</p>
                      <p className="text-xs text-muted-foreground truncate">{lead.cars?.title ?? 'General inquiry'}</p>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium shrink-0 ${STATUS_BADGE[lead.status] ?? ''}`}>
                      {lead.status}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Tasks */}
        <Card className="h-full flex flex-col">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold">Upcoming Tasks</CardTitle>
            <Button asChild variant="ghost" size="sm" className="text-xs text-muted-foreground h-7 px-2">
              <Link to="/dealer/tasks">View all <ArrowRight className="w-3 h-3 ml-1" /></Link>
            </Button>
          </CardHeader>
          <CardContent className="flex-1">
            {loading ? (
              <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 bg-muted" />)}</div>
            ) : upcomingTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Clock className="w-8 h-8 text-muted-foreground/40 mb-2" />
                <p className="text-sm text-muted-foreground">No pending tasks</p>
              </div>
            ) : (
              <div className="space-y-2">
                {upcomingTasks.map((task) => (
                  <Link key={task.id} to="/dealer/tasks" className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/60 transition-colors">
                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                      <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{task.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {task.due_at ? new Date(task.due_at).toLocaleDateString() : 'No due date'}
                      </p>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium shrink-0 ${PRIORITY_BADGE[task.priority] ?? ''}`}>
                      {task.priority}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { icon: Car, label: 'Add Vehicle', href: '/dealer/inventory', desc: 'List a new car' },
          { icon: Users, label: 'New Lead', href: '/dealer/leads', desc: 'Add customer' },
          { icon: FileText, label: 'Create Quote', href: '/dealer/sales', desc: 'Generate quote' },
          { icon: Calendar, label: 'Schedule', href: '/dealer/appointments', desc: 'Book appointment' },
        ].map((a) => (
          <Link key={a.label} to={a.href}>
            <Card className="h-full hover:border-primary/30 hover:bg-primary/3 transition-colors cursor-pointer">
              <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center">
                  <a.icon className="w-4 h-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">{a.label}</p>
                  <p className="text-xs text-muted-foreground">{a.desc}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
