import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, useLocation, Navigate } from 'react-router-dom';
import {
  LayoutDashboard, Car, ShieldCheck, Users, FileText,
  BookOpen, Settings, LogOut, Menu, X, TrendingUp,
  Clock, CheckCircle, XCircle, AlertCircle, Eye, Upload, ImagePlus,
  Database, Images, SlidersHorizontal, Trash2, ChevronDown, Building2, LayoutGrid, Palette, Github, UserCog,
  Sparkles, Globe, Star, Image as ImageIcon, MessageSquare, Tag, Gavel,
  ChevronLeft, ChevronRight, PanelLeftClose, PanelLeftOpen,
  BarChart3
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { formatPrice } from '@/components/cars/CarCard';
import OtherSelect from '@/components/common/OtherSelect';
import { useSiteSettings } from '@/hooks/use-site-settings';
import type { Car as CarType, Profile, Inquiry, BlogPost } from '@/types/types';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { icon: LayoutDashboard, label: 'Dashboard', href: '/admin' },
    ],
  },
  {
    label: 'Listings',
    items: [
      { icon: Car, label: 'Inventory', href: '/admin/inventory' },
      { icon: ShieldCheck, label: 'Moderation', href: '/admin/moderation' },
      { icon: Gavel, label: 'Auctions', href: '/admin/auctions' },
    ],
  },
  {
    label: 'Analytics',
    items: [
      { icon: BarChart3, label: 'Analytics', href: '/admin/analytics' },
    ],
  },
  {
    label: 'Developer',
    items: [
      { icon: Github, label: 'GitHub', href: '/admin/github' },
    ],
  },
  {
    label: 'Community',
    items: [
      { icon: Users, label: 'Users', href: '/admin/users' },
      { icon: Building2, label: 'Dealers', href: '/admin/dealers' },
      { icon: UserCog, label: 'Dealer Teams', href: '/admin/dealer-teams' },
      { icon: MessageSquare, label: 'Inquiries', href: '/admin/inquiry-management' },
      { icon: BookOpen, label: 'Blog', href: '/admin/blog' },
      { icon: Star, label: 'Testimonials', href: '/admin/testimonials' },
    ],
  },
  {
    label: 'Content',
    items: [
      { icon: ImageIcon, label: 'Hero Banner', href: '/admin/hero-banner' },
      { icon: Images, label: 'Brand Carousel', href: '/admin/carousel' },
      { icon: LayoutGrid, label: 'Home Sections', href: '/admin/sections' },
      { icon: Settings, label: 'CMS', href: '/admin/cms' },
    ],
  },
  {
    label: 'Configuration',
    items: [
      { icon: Sparkles, label: 'Brand Settings', href: '/admin/brand' },
      { icon: Globe, label: 'SEO Settings', href: '/admin/seo' },
      { icon: Database, label: 'Vehicle DB', href: '/admin/vehicle-db' },
      { icon: Palette, label: 'Theme', href: '/admin/theme' },
      { icon: SlidersHorizontal, label: 'Settings', href: '/admin/settings' },
    ],
  },
];

function AdminSidebar({ onClose, collapsed = false }: { onClose?: () => void; collapsed?: boolean }) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const s = useSiteSettings();
  const handleSignOut = async () => { await signOut(); navigate('/'); };

  const initials = (profile?.full_name || 'AD').split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="flex flex-col h-full transition-all duration-300" style={{ background: 'hsl(var(--sidebar-background))' }}>

      {/* ── Brand header ─────────────────────────────── */}
      <div className={cn('shrink-0 transition-all duration-300', collapsed ? 'px-3 pt-5 pb-4' : 'px-5 pt-6 pb-5')}>
        <div className={cn('flex items-center', collapsed ? 'justify-center' : 'gap-3')}>
          {s.brand_logo_url ? (
            <img src={s.brand_logo_url} alt="logo" className={cn('object-contain shrink-0 brightness-200 contrast-125 transition-all', collapsed ? 'h-7 w-7' : 'h-8 w-auto')} />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-[0_2px_12px_rgba(128,16,24,0.45)]">
              <span className="text-primary-foreground font-black text-sm leading-none tracking-tight">ZY</span>
            </div>
          )}
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm leading-tight truncate" style={{ color: 'hsl(var(--sidebar-foreground))' }}>
                {s.brand_name || 'XYZ Automobiles'}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary opacity-90" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'hsl(var(--sidebar-foreground) / 0.45)' }}>
                  Admin Console
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Divider ────────────────────────────────────── */}
      <div className="mx-4 h-px shrink-0" style={{ background: 'hsl(var(--sidebar-border))' }} />

      {/* ── User card ─────────────────────────────────── */}
      <div className={cn('shrink-0 transition-all duration-300', collapsed ? 'px-2 py-3' : 'px-4 py-3.5')}>
        {collapsed ? (
          <div className="flex justify-center">
            <div className="relative w-9 h-9 rounded-lg flex items-center justify-center font-black text-xs shadow-inner"
              style={{ background: 'hsl(var(--sidebar-primary) / 0.25)', color: 'hsl(var(--sidebar-primary))' }}
              title={profile?.full_name || 'Administrator'}
            >
              {initials}
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2" style={{ borderColor: 'hsl(var(--sidebar-background))' }} />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl" style={{ background: 'hsl(var(--sidebar-accent) / 0.7)' }}>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 font-black text-xs shadow-inner"
              style={{ background: 'hsl(var(--sidebar-primary) / 0.25)', color: 'hsl(var(--sidebar-primary))' }}>
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold leading-tight truncate" style={{ color: 'hsl(var(--sidebar-foreground))' }}>
                {profile?.full_name || 'Administrator'}
              </p>
              <p className="text-[10px] truncate mt-0.5" style={{ color: 'hsl(var(--sidebar-foreground) / 0.45)' }}>
                {profile?.email}
              </p>
            </div>
            <div className="shrink-0 w-1.5 h-1.5 rounded-full bg-emerald-400 opacity-90" title="Online" />
          </div>
        )}
      </div>

      {/* ── Navigation ────────────────────────────────── */}
      <nav className={cn('flex-1 py-2 overflow-y-auto transition-all duration-300', collapsed ? 'px-2 space-y-1' : 'px-3 space-y-5')}
        style={{ scrollbarWidth: 'thin', scrollbarColor: 'hsl(var(--sidebar-border)) transparent' }}>
        {NAV_GROUPS.map(group => (
          <div key={group.label}>
            {/* Section label — hidden when collapsed */}
            {!collapsed && (
              <div className="flex items-center gap-2 px-3 mb-2">
                <span className="text-[9px] font-black uppercase tracking-[0.18em]"
                  style={{ color: 'hsl(var(--sidebar-foreground) / 0.32)' }}>
                  {group.label}
                </span>
                <div className="flex-1 h-px opacity-20" style={{ background: 'hsl(var(--sidebar-border))' }} />
              </div>
            )}

            <div className={cn('space-y-0.5', collapsed && 'space-y-1')}>
              {group.items.map(({ icon: Icon, label, href }) => {
                const isActive = href === '/admin'
                  ? location.pathname === '/admin'
                  : location.pathname.startsWith(href);
                return (
                  <NavLink
                    key={href}
                    to={href}
                    end={href === '/admin'}
                    onClick={onClose}
                    className="block"
                    title={collapsed ? label : undefined}
                  >
                    <div className={cn(
                      'relative flex items-center rounded-xl text-[13px] font-medium transition-all duration-150 group',
                      collapsed ? 'justify-center p-2' : 'gap-3 px-3 py-2.5',
                      isActive
                        ? 'shadow-[0_1px_8px_rgba(128,16,24,0.25)]'
                        : 'hover:translate-x-0.5'
                    )}
                    style={isActive ? {
                      background: 'hsl(var(--sidebar-primary) / 0.18)',
                      color: 'hsl(var(--sidebar-primary-foreground))',
                    } : {
                      color: 'hsl(var(--sidebar-foreground) / 0.65)',
                    }}
                    >
                      {/* Active left accent bar — only in expanded mode */}
                      {isActive && !collapsed && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full bg-primary" />
                      )}

                      {/* Icon container with glow */}
                      <div className={cn(
                        'rounded-lg flex items-center justify-center shrink-0 transition-all duration-150',
                        collapsed ? 'w-9 h-9' : 'w-7 h-7',
                        isActive
                          ? 'bg-primary shadow-[0_0_12px_rgba(128,16,24,0.5)]'
                          : 'bg-transparent group-hover:bg-white/5 group-hover:shadow-[0_0_8px_rgba(255,255,255,0.06)]'
                      )}>
                        <Icon className={cn(
                          'transition-colors',
                          collapsed ? 'w-4 h-4' : 'w-3.5 h-3.5',
                          isActive ? 'text-primary-foreground' : 'text-current'
                        )} />
                      </div>

                      {/* Label — hidden in collapsed mode */}
                      {!collapsed && (
                        <span className={cn('flex-1 min-w-0 truncate', isActive && 'font-semibold')}>
                          {label}
                        </span>
                      )}

                      {/* Active dot — only in expanded mode */}
                      {isActive && !collapsed && (
                        <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* ── Footer actions ─────────────────────────────── */}
      <div className={cn('shrink-0 space-y-0.5 transition-all duration-300', collapsed ? 'px-2 py-3' : 'px-3 py-3')}
        style={{ borderTop: '1px solid hsl(var(--sidebar-border) / 0.7)' }}>
        <button
          onClick={() => { navigate('/'); onClose?.(); }}
          title={collapsed ? 'View Website' : undefined}
          className={cn(
            'w-full flex items-center rounded-xl text-[12px] font-medium transition-all duration-150',
            collapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5 hover:translate-x-0.5'
          )}
          style={{ color: 'hsl(var(--sidebar-foreground) / 0.55)' }}
          onMouseEnter={e => (e.currentTarget.style.color = 'hsl(var(--sidebar-foreground))')}
          onMouseLeave={e => (e.currentTarget.style.color = 'hsl(var(--sidebar-foreground) / 0.55)')}
        >
          <div className={cn('rounded-lg flex items-center justify-center shrink-0 bg-white/4', collapsed ? 'w-9 h-9' : 'w-7 h-7')}>
            <Eye className={cn('transition-all', collapsed ? 'w-4 h-4' : 'w-3.5 h-3.5')} />
          </div>
          {!collapsed && 'View Website'}
        </button>
        <button
          onClick={handleSignOut}
          title={collapsed ? 'Sign Out' : undefined}
          className={cn(
            'w-full flex items-center rounded-xl text-[12px] font-medium transition-all duration-150',
            collapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5 hover:translate-x-0.5'
          )}
          style={{ color: 'hsl(var(--sidebar-foreground) / 0.45)' }}
          onMouseEnter={e => (e.currentTarget.style.color = 'hsl(var(--destructive))')}
          onMouseLeave={e => (e.currentTarget.style.color = 'hsl(var(--sidebar-foreground) / 0.45)')}
        >
          <div className={cn('rounded-lg flex items-center justify-center shrink-0 bg-white/4', collapsed ? 'w-9 h-9' : 'w-7 h-7')}>
            <LogOut className={cn('transition-all', collapsed ? 'w-4 h-4' : 'w-3.5 h-3.5')} />
          </div>
          {!collapsed && 'Sign Out'}
        </button>
        {/* Version badge — only in expanded mode */}
        {!collapsed && (
          <div className="px-3 pt-2 pb-1 flex items-center justify-between">
            <span className="text-[9px] font-mono uppercase tracking-widest" style={{ color: 'hsl(var(--sidebar-foreground) / 0.2)' }}>
              v28 · XYZ Admin
            </span>
            <span className="flex items-center gap-1 text-[9px]" style={{ color: 'hsl(var(--sidebar-foreground) / 0.2)' }}>
              <span className="w-1 h-1 rounded-full bg-emerald-500" />live
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function AdminLayout() {
  const { user, isAdmin, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem('admin-sidebar-collapsed') === 'true'; } catch { return false; }
  });

  const toggleCollapse = () => setSidebarCollapsed(prev => {
    const next = !prev;
    try { localStorage.setItem('admin-sidebar-collapsed', String(next)); } catch {}
    return next;
  });

  // Wait for auth + profile to fully load before deciding — prevents redirect on page refresh
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <span className="text-xs text-muted-foreground">Loading…</span>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) return <Navigate to="/auth" replace />;

  return (
    <div className="flex min-h-screen bg-background font-montserrat">
      {/* Desktop Sidebar — smooth width transition */}
      <aside
        className="hidden lg:flex flex-col shrink-0 border-r border-border transition-all duration-300 overflow-hidden"
        style={{ width: sidebarCollapsed ? '4rem' : '16rem' }}
      >
        <AdminSidebar collapsed={sidebarCollapsed} />
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 overflow-x-hidden flex flex-col">
        {/* Top Bar */}
        <header className="h-14 border-b border-border flex items-center gap-3 px-4 md:px-6 shrink-0 bg-background/95 backdrop-blur-sm sticky top-0 z-20">
          {/* Mobile hamburger */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden shrink-0">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0 bg-sidebar">
              <AdminSidebar onClose={() => setMobileOpen(false)} />
            </SheetContent>
          </Sheet>

          {/* Desktop collapse toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleCollapse}
            className="hidden lg:flex h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed
              ? <PanelLeftOpen className="w-4 h-4" />
              : <PanelLeftClose className="w-4 h-4" />
            }
          </Button>

          {/* Mobile logo */}
          <div className="flex items-center gap-2 lg:hidden flex-1 min-w-0">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center shrink-0">
              <span className="text-primary-foreground font-extrabold text-xs">ZY</span>
            </div>
            <span className="text-sm font-bold truncate">Admin Panel</span>
          </div>

          <div className="hidden lg:block flex-1" />

          {/* View site on desktop */}
          <div className="hidden lg:flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => window.open('/', '_blank')} className="text-xs text-muted-foreground gap-1.5 h-8">
              <Eye className="w-3.5 h-3.5" /> View Site
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

// ── ADMIN DASHBOARD ──
export function AdminDashboard() {
  const [stats, setStats] = useState({ total: 0, active: 0, pending: 0, sold: 0, users: 0, inquiries: 0 });
  const [recentCars, setRecentCars] = useState<CarType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const [all, active, pending, sold, users, inquiries, recent] = await Promise.all([
        supabase.from('cars').select('id', { count: 'exact', head: true }),
        supabase.from('cars').select('id', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('cars').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('cars').select('id', { count: 'exact', head: true }).eq('status', 'sold'),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('inquiries').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('cars').select('*, car_brands!brand_id(name)').order('created_at', { ascending: false }).limit(5),
      ]);
      setStats({ total: all.count || 0, active: active.count || 0, pending: pending.count || 0, sold: sold.count || 0, users: users.count || 0, inquiries: inquiries.count || 0 });
      if (recent.data) setRecentCars(recent.data as CarType[]);
      setLoading(false);
    };
    fetch();
  }, []);

  const statCards = [
    { label: 'Total Listings', value: stats.total, icon: Car, color: 'text-primary' },
    { label: 'Active Listings', value: stats.active, icon: CheckCircle, color: 'text-success' },
    { label: 'Pending Review', value: stats.pending, icon: Clock, color: 'text-warning' },
    { label: 'Sold', value: stats.sold, icon: TrendingUp, color: 'text-info' },
    { label: 'Total Users', value: stats.users, icon: Users, color: 'text-primary' },
    { label: 'Open Inquiries', value: stats.inquiries, icon: AlertCircle, color: 'text-warning' },
  ];

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <h1 className="text-xl font-bold mb-6">Dashboard Overview</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4 mb-8">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="border border-border shadow-card h-full">
            <CardContent className="p-4">
              <Icon className={cn('w-5 h-5 mb-2', color)} />
              <div className="text-2xl font-bold">{loading ? <Skeleton className="h-7 w-12" /> : value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border border-border shadow-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Recent Listings</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Title</TableHead>
                  <TableHead className="whitespace-nowrap">Price</TableHead>
                  <TableHead className="whitespace-nowrap">Status</TableHead>
                  <TableHead className="whitespace-nowrap">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 4 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}
                    </TableRow>
                  ))
                ) : recentCars.map(car => (
                  <TableRow key={car.id}>
                    <TableCell className="whitespace-nowrap font-medium text-sm">{car.title}</TableCell>
                    <TableCell className="whitespace-nowrap text-sm">{formatPrice(car.price)}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge className={cn('text-xs capitalize', car.status === 'active' && 'bg-success/10 text-success border-success/30', car.status === 'pending' && 'bg-warning/10 text-warning border-warning/30', car.status === 'sold' && 'bg-muted text-muted-foreground')} variant="outline">{car.status}</Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{new Date(car.created_at).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ── ADMIN INVENTORY ──
const CITIES_LIST = ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta'];
const YEARS_LIST = Array.from({ length: 26 }, (_, i) => 2025 - i);
const FEATURES_LIST = [
  // Safety
  'ABS', 'Air Bags', 'Electronic Stability Control', 'Lane Assist', 'Blind Spot Monitor',
  'Collision Warning', 'Adaptive Cruise Control', 'Auto Emergency Braking', 'Hill Start Assist',
  // Comfort
  'Leather Seats', 'Heated Seats', 'Cooled/Ventilated Seats', 'Power Seats', 'Memory Seats',
  'Sunroof', 'Panoramic Roof', 'Keyless Entry', 'Push Start', 'Remote Start',
  'Dual-Zone Climate Control', 'Rear AC Vents', 'Heated Steering Wheel', 'Power Steering',
  // Tech & Connectivity
  'Android Auto', 'Apple CarPlay', 'GPS Navigation', 'Wireless Charging', 'USB Ports',
  '360° Camera', 'Backup Camera', 'Parking Sensors', 'Front Parking Sensors',
  'Heads-Up Display', 'Digital Instrument Cluster', 'Premium Sound System',
  // Exterior & Style
  'Alloy Wheels', 'Tinted Windows', 'Power Windows', 'LED Headlights', 'LED DRLs',
  'Fog Lights', 'Roof Rails', 'Spoiler',
  // Performance
  'Sport Mode', 'Paddle Shifters', 'Launch Control', 'Turbo Charged',
  // Convenience
  'Cruise Control', 'Power Mirrors', 'Power Trunk / Boot', 'Spare Tyre',
  'First Aid Kit', 'Front Camera',
];
const COLORS_LIST = ['White', 'Black', 'Silver', 'Grey', 'Red', 'Blue', 'Beige', 'Brown', 'Green', 'Gold', 'Orange', 'Other'];

interface CarFormData {
  title: string;
  brand_id: string;
  model_id: string;
  variant_id: string;
  year: string;
  condition: string;
  body_type: string;
  fuel_type: string;
  transmission: string;
  assembly: string;
  mileage: string;
  engine_size: string;
  color: string;
  registration_city: string;
  price: string;
  is_negotiable: boolean;
  is_featured: boolean;
  is_certified: boolean;
  contact_display: string;
  features: string[];
  description: string;
  status: string;
  images: string[];
  view_count: string;
}

const EMPTY_FORM: CarFormData = {
  title: '', brand_id: '', model_id: '', variant_id: '', year: '', condition: 'used',
  body_type: 'sedan', fuel_type: 'petrol', transmission: 'automatic',
  assembly: 'local', mileage: '', engine_size: '', color: '', registration_city: '',
  price: '', is_negotiable: false, is_featured: false, is_certified: false, contact_display: 'admin',
  features: [], description: '', status: 'active', images: [], view_count: '0',
};

function CarFormDialog({
  open, onOpenChange, editCar, brands, onSaved
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editCar?: CarType | null;
  brands: Array<{ id: string; name: string }>;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<CarFormData>(EMPTY_FORM);
  const [models, setModels] = useState<Array<{ id: string; name: string }>>([]);
  const [variants, setVariants] = useState<Array<{ id: string; name: string }>>([]);
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Populate form when editing
  useEffect(() => {
    if (editCar) {
      setForm({
        title: editCar.title || '',
        brand_id: editCar.brand_id || '',
        model_id: editCar.model_id || '',
        variant_id: (editCar as any).variant_id || '',
        year: String(editCar.year || ''),
        condition: editCar.condition || 'used',
        body_type: editCar.body_type || 'sedan',
        fuel_type: editCar.fuel_type || 'petrol',
        transmission: editCar.transmission || 'automatic',
        assembly: editCar.assembly || 'local',
        mileage: String(editCar.mileage || ''),
        engine_size: editCar.engine_size || '',
        color: editCar.color || '',
        registration_city: editCar.registration_city || '',
        price: String(editCar.price || ''),
        is_negotiable: editCar.is_negotiable || false,
        is_featured: editCar.is_featured || false,
        is_certified: editCar.is_certified || false,
        contact_display: editCar.contact_display || 'admin',
        features: editCar.features || [],
        description: editCar.description || '',
        status: editCar.status || 'active',
        images: editCar.images || [],
        view_count: String(editCar.view_count || 0),
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [editCar, open]);

  // Load models when brand changes
  useEffect(() => {
    if (!form.brand_id) { setModels([]); setVariants([]); return; }
    supabase.from('car_models').select('id, name').eq('brand_id', form.brand_id).order('name').then(({ data }) => {
      setModels(data || []);
    });
  }, [form.brand_id]);

  // Load variants when model changes
  useEffect(() => {
    if (!form.model_id) { setVariants([]); return; }
    supabase.from('car_variants').select('id, name').eq('model_id', form.model_id).order('name').then(({ data }) => {
      setVariants(data || []);
    });
  }, [form.model_id]);

  const set = (key: keyof CarFormData, value: unknown) =>
    setForm(prev => ({ ...prev, [key]: value }));

  const toggleFeature = (feature: string) => {
    setForm(prev => ({
      ...prev,
      features: prev.features.includes(feature)
        ? prev.features.filter(f => f !== feature)
        : [...prev.features, feature],
    }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingImages(true);
    const uploaded: string[] = [];
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) { toast.error(`${file.name} exceeds 5MB`); continue; }
      const ext = file.name.split('.').pop();
      const path = `cars/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from('car-images').upload(path, file, { contentType: file.type });
      if (error) { toast.error(`Failed to upload ${file.name}`); continue; }
      const { data: urlData } = supabase.storage.from('car-images').getPublicUrl(path);
      uploaded.push(urlData.publicUrl);
    }
    setForm(prev => ({ ...prev, images: [...prev.images, ...uploaded] }));
    setUploadingImages(false);
    if (uploaded.length) toast.success(`${uploaded.length} image(s) uploaded`);
  };

  const removeImage = (idx: number) =>
    setForm(prev => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.brand_id || !form.year || !form.price) {
      toast.error('Title, Brand, Year and Price are required'); return;
    }
    setSaving(true);
    const payload = {
      title: form.title,
      brand_id: form.brand_id || null,
      model_id: form.model_id || null,
      variant_id: form.variant_id || null,
      year: parseInt(form.year),
      condition: form.condition,
      body_type: form.body_type,
      fuel_type: form.fuel_type,
      transmission: form.transmission,
      assembly: form.assembly,
      mileage: form.mileage ? parseInt(form.mileage) : 0,
      engine_size: form.engine_size || null,
      color: form.color || null,
      registration_city: form.registration_city || null,
      price: parseInt(form.price),
      is_negotiable: form.is_negotiable,
      is_featured: form.is_featured,
      is_certified: form.is_certified,
      contact_display: form.contact_display || 'admin',
      features: form.features,
      description: form.description || null,
      status: form.status,
      images: form.images,
      source: 'admin' as const,
      view_count: parseInt(form.view_count) || 0,
    };

    let error;
    if (editCar) {
      ({ error } = await supabase.from('cars').update(payload).eq('id', editCar.id));
    } else {
      ({ error } = await supabase.from('cars').insert(payload));
    }
    setSaving(false);
    if (error) { toast.error('Failed: ' + error.message); return; }
    toast.success(editCar ? 'Car updated!' : 'Car added!');
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-3xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editCar ? 'Edit Car Listing' : 'Add New Car'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave} className="space-y-6 py-2">

          {/* Basic Info */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide border-b border-border pb-2">Basic Information</h3>
            <div>
              <Label className="text-sm font-normal">Listing Title *</Label>
              <Input className="mt-1.5" placeholder="e.g. 2021 Toyota Corolla Altis 1.8" value={form.title} onChange={e => set('title', e.target.value)} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <Label className="text-sm font-normal">Make *</Label>
                <Select value={form.brand_id} onValueChange={v => { set('brand_id', v); set('model_id', ''); set('variant_id', ''); }}>
                  <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select make" /></SelectTrigger>
                  <SelectContent>
                    {[...brands].sort((a, b) => a.name.localeCompare(b.name)).filter(b => b.name !== 'Other').map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                    {brands.find(b => b.name === 'Other') && <SelectItem value={brands.find(b => b.name === 'Other')!.id}>Other</SelectItem>}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-normal">Model</Label>
                <Select value={form.model_id} onValueChange={v => { set('model_id', v); set('variant_id', ''); }} disabled={!form.brand_id}>
                  <SelectTrigger className="mt-1.5"><SelectValue placeholder={form.brand_id ? 'Select model' : 'Select make first'} /></SelectTrigger>
                  <SelectContent>
                    {models.length === 0
                      ? <SelectItem value="none" disabled>No models found</SelectItem>
                      : [...models].sort((a, b) => a.name.localeCompare(b.name)).filter(m => m.name !== 'Other').map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)
                    }
                    {models.length > 0 && <SelectItem value="other-model">Other</SelectItem>}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-normal">Variant</Label>
                <Select value={form.variant_id} onValueChange={v => set('variant_id', v)} disabled={!form.model_id}>
                  <SelectTrigger className="mt-1.5"><SelectValue placeholder={form.model_id ? 'Select variant' : 'Select model first'} /></SelectTrigger>
                  <SelectContent>
                    {variants.length === 0
                      ? <SelectItem value="none" disabled>No variants found</SelectItem>
                      : [...variants].sort((a, b) => a.name.localeCompare(b.name)).filter(v => v.name !== 'Other').map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)
                    }
                    {variants.length > 0 && <SelectItem value="other-variant">Other</SelectItem>}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-normal">Year *</Label>
                <Select value={form.year} onValueChange={v => set('year', v)}>
                  <SelectTrigger className="mt-1.5"><SelectValue placeholder="Year" /></SelectTrigger>
                  <SelectContent>
                    {YEARS_LIST.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Specs */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide border-b border-border pb-2">Vehicle Specifications</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <Label className="text-sm font-normal">Condition</Label>
                <Select value={form.condition} onValueChange={v => set('condition', v)}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="used">Used</SelectItem>
                    <SelectItem value="certified">Certified</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-normal">Body Type</Label>
                <Select value={form.body_type} onValueChange={v => set('body_type', v)}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['suv','sedan','coupe','hatchback','pickup','crossover','minivan','convertible','wagon'].map(t => <SelectItem key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase()+t.slice(1)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-normal">Fuel Type</Label>
                <Select value={form.fuel_type} onValueChange={v => set('fuel_type', v)}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['petrol','diesel','hybrid','electric','cng','lpg'].map(t => <SelectItem key={t} value={t} className="capitalize">{t.toUpperCase()}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-normal">Transmission</Label>
                <Select value={form.transmission} onValueChange={v => set('transmission', v)}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['automatic','manual','cvt','dct'].map(t => <SelectItem key={t} value={t} className="capitalize">{t.toUpperCase()}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-normal">Assembly</Label>
                <Select value={form.assembly} onValueChange={v => set('assembly', v)}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="local">Local</SelectItem>
                    <SelectItem value="imported">Imported</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-normal">Mileage (km)</Label>
                <Input className="mt-1.5" type="number" min="0" placeholder="e.g. 45000" value={form.mileage} onChange={e => set('mileage', e.target.value)} />
              </div>
              <div>
                <Label className="text-sm font-normal">Engine Capacity (cc)</Label>
                <Input className="mt-1.5" placeholder="e.g. 1800cc" value={form.engine_size} onChange={e => set('engine_size', e.target.value)} />
              </div>
              <div>
                <Label className="text-sm font-normal">Color</Label>
                <div className="mt-1.5">
                  <OtherSelect
                    options={COLORS_LIST.filter(c => c !== 'Other')}
                    value={form.color}
                    onChange={v => set('color', v)}
                    placeholder="Select color"
                    otherPlaceholder="Enter color name…"
                  />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-sm font-normal">Registration City</Label>
                <div className="mt-1.5">
                  <OtherSelect
                    options={CITIES_LIST}
                    value={form.registration_city}
                    onChange={v => set('registration_city', v)}
                    placeholder="Select city"
                    otherPlaceholder="Enter city name…"
                  />
                </div>
              </div>
              <div>
                <Label className="text-sm font-normal">Listing Status</Label>
                <Select value={form.status} onValueChange={v => set('status', v)}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['active','pending','sold','reserved','draft'].map(s => <SelectItem key={s} value={s} className="capitalize">{s.charAt(0).toUpperCase()+s.slice(1)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Pricing */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide border-b border-border pb-2">Pricing & Visibility</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-sm font-normal">Price (PKR) *</Label>
                <Input className="mt-1.5" type="number" min="0" placeholder="e.g. 3500000" value={form.price} onChange={e => set('price', e.target.value)} />
              </div>
              <div>
                <Label className="text-sm font-normal">View Count</Label>
                <Input className="mt-1.5" type="number" min="0" value={form.view_count} onChange={e => set('view_count', e.target.value)} placeholder="0" />
                <p className="text-xs text-muted-foreground mt-1">Manually adjust the view counter for this listing.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-6 pt-1">
              {([
                { key: 'is_negotiable', label: 'Price Negotiable' },
                { key: 'is_featured', label: 'Featured Listing' },
                { key: 'is_certified', label: 'Certified Car' },
              ] as const).map(({ key, label }) => (
                <div key={key} className="flex items-center gap-2 min-h-9">
                  <Checkbox
                    id={key}
                    checked={form[key] as boolean}
                    onCheckedChange={v => set(key, !!v)}
                  />
                  <label htmlFor={key} className="text-sm cursor-pointer">{label}</label>
                </div>
              ))}
            </div>
            {/* Contact Display Control */}
            <div className="pt-3 border-t border-border">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <Label className="text-sm font-medium shrink-0">Contact Shown to Buyers</Label>
                <Select value={form.contact_display} onValueChange={v => set('contact_display', v)}>
                  <SelectTrigger className="w-full sm:w-64">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin / Company Contact (default)</SelectItem>
                    <SelectItem value="dealer_owner">Dealer / Owner Contact</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Controls phone &amp; WhatsApp shown on the listing page.</p>
              </div>
            </div>
          </div>

          {/* Features */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Features & Extras</h3>
              <span className="text-xs text-muted-foreground">{form.features.length} selected</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-1.5">
              {FEATURES_LIST.map(feature => (
                <div key={feature} className="flex items-center gap-2 min-h-8">
                  <Checkbox
                    id={`feat-${feature}`}
                    checked={form.features.includes(feature)}
                    onCheckedChange={() => toggleFeature(feature)}
                  />
                  <label htmlFor={`feat-${feature}`} className="text-xs cursor-pointer leading-tight">{feature}</label>
                </div>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <Label className="text-sm font-normal">Description</Label>
            <Textarea
              className="mt-1.5"
              rows={4}
              placeholder="Describe the vehicle condition, history, features..."
              value={form.description}
              onChange={e => set('description', e.target.value)}
            />
          </div>

          {/* Image Upload */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide border-b border-border pb-2">Photos</h3>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleImageUpload}
            />
            {/* Drop zone */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingImages}
              className="w-full border-2 border-dashed border-border hover:border-primary/50 rounded-xl p-8 flex flex-col items-center gap-3 transition-colors group bg-secondary/30 hover:bg-primary/3 disabled:opacity-60"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/15 transition-colors">
                <ImagePlus className="w-6 h-6 text-primary" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-foreground">
                  {uploadingImages ? 'Uploading images...' : 'Click to upload photos'}
                </p>
                <p className="text-xs text-muted-foreground mt-1">JPG, PNG, WebP — max 5MB each</p>
              </div>
            </button>
            {form.images.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 mt-2">
                {form.images.map((url, idx) => (
                  <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-border group">
                    <img src={url} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                    {idx === 0 && (
                      <div className="absolute bottom-0 left-0 right-0 bg-primary/80 text-primary-foreground text-xs text-center py-0.5 font-medium">Cover</div>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-foreground/70 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={saving} className="flex-1 btn-3d">
              {saving ? (editCar ? 'Updating...' : 'Adding Car...') : (editCar ? 'Update Listing' : 'Add to Inventory')}
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminInventory() {
  const navigate = useNavigate();
  const [cars, setCars] = useState<CarType[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [brands, setBrands] = useState<Array<{ id: string; name: string }>>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCar, setEditingCar] = useState<CarType | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);

  const fetchCars = async () => {
    setLoading(true);
    setSelectedIds(new Set());
    let q = supabase.from('cars').select('*, car_brands!brand_id(name)').order('created_at', { ascending: false });
    if (statusFilter !== 'all') q = q.eq('status', statusFilter);
    if (search) q = q.ilike('title', `%${search}%`);
    const { data } = await q.limit(50);
    if (data) setCars(data as CarType[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchCars();
    supabase.from('car_brands').select('id, name').order('name').then(({ data }) => {
      if (data) setBrands(data);
    });
  }, [statusFilter]);

  const handleStatusChange = async (carId: string, status: string) => {
    const { error } = await supabase.from('cars').update({ status }).eq('id', carId);
    if (!error) { toast.success('Status updated'); fetchCars(); }
  };

  const handleDelete = async (carId: string) => {
    if (!confirm('Delete this listing permanently?')) return;
    const { error } = await supabase.from('cars').delete().eq('id', carId);
    if (!error) { toast.success('Listing deleted'); setCars(c => c.filter(x => x.id !== carId)); }
  };

  const handleFeature = async (carId: string, featured: boolean) => {
    await supabase.from('cars').update({ is_featured: featured }).eq('id', carId);
    setCars(c => c.map(x => x.id === carId ? { ...x, is_featured: featured } : x));
    toast.success(featured ? 'Marked as featured' : 'Removed from featured');
  };

  const openEdit = async (car: CarType) => {
    const { data } = await supabase.from('cars').select('*').eq('id', car.id).maybeSingle();
    if (data) { setEditingCar(data as CarType); setDialogOpen(true); }
  };

  const openAdd = () => { setEditingCar(null); setDialogOpen(true); };

  // ── Bulk operations ──
  const allSelected = cars.length > 0 && selectedIds.size === cars.length;
  const someSelected = selectedIds.size > 0;

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? new Set() : new Set(cars.map(c => c.id)));
  };

  const bulkAction = async (action: 'publish' | 'unpublish' | 'feature' | 'unfeature' | 'delete') => {
    if (!someSelected) return;
    const ids = Array.from(selectedIds);
    setBulkLoading(true);

    if (action === 'delete') {
      if (!confirm(`Delete ${ids.length} listing(s) permanently?`)) { setBulkLoading(false); return; }
      const { error } = await supabase.from('cars').delete().in('id', ids);
      if (!error) { toast.success(`${ids.length} listing(s) deleted`); fetchCars(); }
      else toast.error('Bulk delete failed');
    } else if (action === 'publish') {
      const { error } = await supabase.from('cars').update({ status: 'active' }).in('id', ids);
      if (!error) { toast.success(`${ids.length} listing(s) published`); fetchCars(); }
      else toast.error('Bulk publish failed');
    } else if (action === 'unpublish') {
      const { error } = await supabase.from('cars').update({ status: 'draft' }).in('id', ids);
      if (!error) { toast.success(`${ids.length} listing(s) unpublished`); fetchCars(); }
      else toast.error('Bulk unpublish failed');
    } else if (action === 'feature') {
      const { error } = await supabase.from('cars').update({ is_featured: true }).in('id', ids);
      if (!error) { toast.success(`${ids.length} listing(s) featured`); fetchCars(); }
      else toast.error('Bulk feature failed');
    } else if (action === 'unfeature') {
      const { error } = await supabase.from('cars').update({ is_featured: false }).in('id', ids);
      if (!error) { toast.success(`${ids.length} featured flag(s) removed`); fetchCars(); }
      else toast.error('Bulk unfeature failed');
    }

    setBulkLoading(false);
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 mb-6">
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold">Inventory Management</h1>
          <p className="text-xs text-muted-foreground mt-0.5">{cars.length} listings loaded</p>
        </div>
        <Button size="sm" onClick={openAdd} className="gap-1.5 h-9 shrink-0">
          <Upload className="w-3.5 h-3.5" /> Add New Car
        </Button>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-wrap gap-2 mb-4">
        <Input
          placeholder="Search listings..."
          className="max-w-xs h-9 text-sm flex-1 min-w-[160px]"
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && fetchCars()}
        />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36 h-9 text-sm shrink-0"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="sold">Sold</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" className="h-9 shrink-0" onClick={fetchCars}>Search</Button>
      </div>

      {/* Bulk actions bar */}
      {someSelected && (
        <div className="flex flex-wrap items-center gap-2 mb-4 p-3 bg-primary/5 border border-primary/20 rounded-lg">
          <span className="text-sm font-medium text-primary shrink-0">
            {selectedIds.size} selected
          </span>
          <div className="flex flex-wrap gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="h-7 gap-1 text-xs" disabled={bulkLoading}>
                  Bulk Actions <ChevronDown className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => bulkAction('publish')}>
                  <CheckCircle className="w-4 h-4 mr-2 text-success" /> Publish Selected
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => bulkAction('unpublish')}>
                  <XCircle className="w-4 h-4 mr-2 text-muted-foreground" /> Unpublish Selected
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => bulkAction('feature')}>
                  <TrendingUp className="w-4 h-4 mr-2 text-primary" /> Mark as Featured
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => bulkAction('unfeature')}>
                  <TrendingUp className="w-4 h-4 mr-2 text-muted-foreground" /> Remove Featured
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => bulkAction('delete')} className="text-destructive">
                  <Trash2 className="w-4 h-4 mr-2" /> Delete Selected
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setSelectedIds(new Set())}>
              Clear Selection
            </Button>
          </div>
        </div>
      )}

      <Card className="border border-border shadow-card">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox checked={allSelected} onCheckedChange={toggleSelectAll} />
                  </TableHead>
                  <TableHead className="whitespace-nowrap">Title</TableHead>
                  <TableHead className="whitespace-nowrap">Price</TableHead>
                  <TableHead className="whitespace-nowrap">Status</TableHead>
                  <TableHead className="whitespace-nowrap">Featured</TableHead>
                  <TableHead className="whitespace-nowrap">Views</TableHead>
                  <TableHead className="whitespace-nowrap">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>{Array.from({ length: 7 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
                  ))
                ) : cars.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground text-sm">No listings found</TableCell></TableRow>
                ) : cars.map(car => (
                  <TableRow key={car.id} className={cn(selectedIds.has(car.id) && 'bg-primary/5')}>
                    <TableCell>
                      <Checkbox checked={selectedIds.has(car.id)} onCheckedChange={() => toggleSelect(car.id)} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {car.images?.[0] && <img src={car.images[0]} alt="" className="w-8 h-6 rounded object-cover shrink-0" />}
                        <span className="text-sm font-medium max-w-[180px] truncate">{car.title}</span>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">{formatPrice(car.price)}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Select value={car.status} onValueChange={v => handleStatusChange(car.id, v)}>
                        <SelectTrigger className="h-7 text-xs w-28"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {['active','pending','sold','reserved','rejected','draft'].map(s => <SelectItem key={s} value={s} className="capitalize text-xs">{s}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Checkbox checked={car.is_featured} onCheckedChange={c => handleFeature(car.id, !!c)} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">{car.view_count || 0}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => navigate(`/cars/${car.id}`)}>
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-primary hover:text-primary" onClick={() => openEdit(car)}>
                          Edit
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-destructive hover:text-destructive" onClick={() => handleDelete(car.id)}>
                          <XCircle className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <CarFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editCar={editingCar}
        brands={brands}
        onSaved={fetchCars}
      />
    </div>
  );
}

// ── ADMIN MODERATION ──
export function AdminModeration() {
  const navigate = useNavigate();
  const [cars, setCars] = useState<CarType[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPending = async () => {
    setLoading(true);
    const { data } = await supabase.from('cars').select('*, car_brands!brand_id(name)').eq('status', 'pending').order('created_at');
    if (data) setCars(data as CarType[]);
    setLoading(false);
  };

  useEffect(() => { fetchPending(); }, []);

  const handleAction = async (carId: string, action: 'active' | 'rejected') => {
    const { error } = await supabase.from('cars').update({ status: action }).eq('id', carId);
    if (!error) {
      toast.success(action === 'active' ? 'Listing approved!' : 'Listing rejected');
      setCars(c => c.filter(x => x.id !== carId));
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <h1 className="text-xl font-bold mb-6">Listing Moderation <Badge variant="secondary" className="ml-2">{cars.length} pending</Badge></h1>
      {loading ? (
        <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : cars.length === 0 ? (
        <div className="text-center py-16">
          <CheckCircle className="w-10 h-10 text-success mx-auto mb-4" />
          <p className="font-medium mb-1">All caught up!</p>
          <p className="text-sm text-muted-foreground">No listings pending review</p>
        </div>
      ) : (
        <div className="space-y-4">
          {cars.map(car => (
            <Card key={car.id} className="border border-border shadow-card">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <img
                    src={car.images?.[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=200&q=60'}
                    alt={car.title}
                    className="w-20 h-16 rounded-lg object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm">{car.title}</h3>
                    <p className="text-primary font-semibold text-sm">{formatPrice(car.price)}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {car.year} · {car.mileage?.toLocaleString()} km · {car.fuel_type} · {car.transmission}
                    </p>
                    {car.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{car.description}</p>}
                  </div>
                  <div className="flex flex-col gap-2 shrink-0">
                    <Button size="sm" className="h-8 text-xs gap-1" onClick={() => handleAction(car.id, 'active')}>
                      <CheckCircle className="w-3.5 h-3.5" /> Approve
                    </Button>
                    <Button variant="outline" size="sm" className="h-8 text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/5" onClick={() => handleAction(car.id, 'rejected')}>
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => navigate(`/cars/${car.id}`)}>
                      <Eye className="w-3.5 h-3.5" />
                    </Button>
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

// ── ADMIN USERS ──
export function AdminUsers() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    let q = supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (search) q = q.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
    const { data } = await q.limit(50);
    if (data) setUsers(data as Profile[]);
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleBan = async (userId: string, banned: boolean) => {
    await supabase.from('profiles').update({ is_banned: banned }).eq('id', userId);
    setUsers(u => u.map(x => x.id === userId ? { ...x, is_banned: banned } : x));
    toast.success(banned ? 'User banned' : 'User unbanned');
  };

  const handleRoleChange = async (userId: string, role: 'user' | 'admin') => {
    await supabase.from('profiles').update({ role }).eq('id', userId);
    setUsers(u => u.map(x => x.id === userId ? { ...x, role } : x));
    toast.success(`Role updated to ${role}`);
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <h1 className="text-xl font-bold mb-6">User Management</h1>
      <div className="flex gap-3 mb-5">
        <Input placeholder="Search users..." className="max-w-xs h-9 text-sm" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && fetchUsers()} />
        <Button variant="outline" size="sm" className="h-9" onClick={fetchUsers}>Search</Button>
      </div>
      <Card className="border border-border shadow-card">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Name</TableHead>
                  <TableHead className="whitespace-nowrap">Email</TableHead>
                  <TableHead className="whitespace-nowrap">Role</TableHead>
                  <TableHead className="whitespace-nowrap">Status</TableHead>
                  <TableHead className="whitespace-nowrap">Joined</TableHead>
                  <TableHead className="whitespace-nowrap">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => <TableRow key={i}>{Array.from({ length: 6 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>)
                ) : users.map(u => (
                  <TableRow key={u.id}>
                    <TableCell className="whitespace-nowrap text-sm font-medium">{u.full_name || 'N/A'}</TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">{u.email}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Select value={u.role} onValueChange={v => handleRoleChange(u.id, v as any)}>
                        <SelectTrigger className="h-7 w-20 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="user" className="text-xs">User</SelectItem>
                          <SelectItem value="admin" className="text-xs">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant="outline" className={cn('text-xs', u.is_banned ? 'text-destructive border-destructive/30' : 'text-success border-success/30')}>
                        {u.is_banned ? 'Banned' : 'Active'}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Button variant="ghost" size="sm" className={cn('h-7 text-xs', u.is_banned ? 'text-success' : 'text-destructive')} onClick={() => handleBan(u.id, !u.is_banned)}>
                        {u.is_banned ? 'Unban' : 'Ban'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ── ADMIN INQUIRIES ──
export function AdminInquiries() {
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending');

  const fetchInquiries = async () => {
    setLoading(true);
    let q = supabase.from('inquiries').select('*, cars!car_id(title, year)').order('created_at', { ascending: false });
    if (statusFilter !== 'all') q = q.eq('status', statusFilter);
    const { data } = await q.limit(50);
    if (data) setInquiries(data);
    setLoading(false);
  };

  useEffect(() => { fetchInquiries(); }, [statusFilter]);

  const updateStatus = async (id: string, status: string) => {
    await supabase.from('inquiries').update({ status }).eq('id', id);
    setInquiries(i => i.map(x => x.id === id ? { ...x, status } : x));
    toast.success('Status updated');
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <h1 className="text-xl font-bold mb-6">Inquiries</h1>
      <Select value={statusFilter} onValueChange={setStatusFilter}>
        <SelectTrigger className="w-40 h-9 text-sm mb-5"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          <SelectItem value="pending">Pending</SelectItem>
          <SelectItem value="replied">Replied</SelectItem>
          <SelectItem value="closed">Closed</SelectItem>
        </SelectContent>
      </Select>
      <div className="space-y-3">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)
        ) : inquiries.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">No inquiries found</div>
        ) : inquiries.map(inq => (
          <Card key={inq.id} className="border border-border shadow-card">
            <CardContent className="p-4">
              <div className="flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div>
                      <span className="font-semibold text-sm">{inq.sender_name}</span>
                      <span className="text-muted-foreground text-xs ml-2">{inq.sender_email}</span>
                    </div>
                    <Badge variant="outline" className="text-xs capitalize shrink-0">{inq.status}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">Re: {inq.cars?.title} · {inq.inquiry_type?.replace('_', ' ')}</p>
                  <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{inq.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">{new Date(inq.created_at).toLocaleDateString()}</p>
                </div>
                <div className="flex flex-col gap-1.5 shrink-0">
                  {inq.status === 'pending' && (
                    <Button size="sm" className="h-7 text-xs" onClick={() => updateStatus(inq.id, 'replied')}>Mark Replied</Button>
                  )}
                  {inq.status !== 'closed' && (
                    <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => updateStatus(inq.id, 'closed')}>Close</Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ── ADMIN BLOG ──
export function AdminBlog() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const [form, setForm] = useState({ title: '', slug: '', excerpt: '', content: '', cover_image: '', tags: '', meta_title: '', meta_description: '', status: 'draft' });
  const [saving, setSaving] = useState(false);

  const fetchPosts = async () => {
    setLoading(true);
    const { data } = await supabase.from('blog_posts').select('*').order('created_at', { ascending: false });
    if (data) setPosts(data as BlogPost[]);
    setLoading(false);
  };

  useEffect(() => { fetchPosts(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.slug || !form.content) { toast.error('Title, slug, and content are required'); return; }
    setSaving(true);
    const tags = form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
    const { error } = await supabase.from('blog_posts').insert({
      title: form.title, slug: form.slug, excerpt: form.excerpt || null,
      content: form.content, cover_image: form.cover_image || null,
      tags, meta_title: form.meta_title || null, meta_description: form.meta_description || null,
      status: form.status, author_id: user?.id || null,
      published_at: form.status === 'published' ? new Date().toISOString() : null,
    });
    setSaving(false);
    if (error) { toast.error('Failed: ' + error.message); return; }
    toast.success('Post created!');
    setOpen(false);
    setForm({ title: '', slug: '', excerpt: '', content: '', cover_image: '', tags: '', meta_title: '', meta_description: '', status: 'draft' });
    fetchPosts();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this post?')) return;
    await supabase.from('blog_posts').delete().eq('id', id);
    setPosts(p => p.filter(x => x.id !== id));
    toast.success('Post deleted');
  };

  const toggleStatus = async (id: string, current: string) => {
    const status = current === 'published' ? 'draft' : 'published';
    await supabase.from('blog_posts').update({ status, published_at: status === 'published' ? new Date().toISOString() : null }).eq('id', id);
    setPosts(p => p.map(x => x.id === id ? { ...x, status: status as any } : x));
    toast.success(`Post ${status}`);
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">Blog Management</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm">+ New Post</Button>
          </DialogTrigger>
          <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Blog Post</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-sm font-normal">Title *</Label>
                  <Input className="mt-1" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') }))} />
                </div>
                <div>
                  <Label className="text-sm font-normal">Slug *</Label>
                  <Input className="mt-1" value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} />
                </div>
              </div>
              <div>
                <Label className="text-sm font-normal">Excerpt</Label>
                <Input className="mt-1" value={form.excerpt} onChange={e => setForm(f => ({ ...f, excerpt: e.target.value }))} />
              </div>
              <div>
                <Label className="text-sm font-normal">Cover Image URL</Label>
                <Input className="mt-1" value={form.cover_image} onChange={e => setForm(f => ({ ...f, cover_image: e.target.value }))} />
              </div>
              <div>
                <Label className="text-sm font-normal">Content *</Label>
                <Textarea className="mt-1" rows={6} value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} />
              </div>
              <div>
                <Label className="text-sm font-normal">Tags (comma-separated)</Label>
                <Input className="mt-1" placeholder="automotive, tips, guide" value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-sm font-normal">Meta Title</Label>
                  <Input className="mt-1" value={form.meta_title} onChange={e => setForm(f => ({ ...f, meta_title: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-sm font-normal">Status</Label>
                  <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={saving}>{saving ? 'Creating...' : 'Create Post'}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border border-border shadow-card">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Title</TableHead>
                  <TableHead className="whitespace-nowrap">Status</TableHead>
                  <TableHead className="whitespace-nowrap">Tags</TableHead>
                  <TableHead className="whitespace-nowrap">Date</TableHead>
                  <TableHead className="whitespace-nowrap">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => <TableRow key={i}>{Array.from({ length: 5 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>)
                ) : posts.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground text-sm">No posts yet</TableCell></TableRow>
                ) : posts.map(post => (
                  <TableRow key={post.id}>
                    <TableCell className="whitespace-nowrap font-medium text-sm max-w-[200px] truncate">{post.title}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant="outline" className={cn('text-xs capitalize', post.status === 'published' ? 'text-success border-success/30' : 'text-muted-foreground')}>
                        {post.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="flex gap-1 flex-wrap max-w-[120px]">
                        {(post.tags || []).slice(0, 2).map(t => <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>)}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{new Date(post.created_at).toLocaleDateString()}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toggleStatus(post.id, post.status)}>
                          {post.status === 'published' ? 'Unpublish' : 'Publish'}
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={() => handleDelete(post.id)}>
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ── ADMIN CMS ──
export function AdminCMS() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('site_settings').select('key, value').then(({ data }) => {
      if (data) {
        const map: Record<string, string> = {};
        data.forEach((s: { key: string; value: unknown }) => {
          map[s.key] = typeof s.value === 'string' ? s.value : '';
        });
        setSettings(map);
      }
      setLoading(false);
    });
  }, []);

  const handleSave = async (key: string, value: string) => {
    setSavingKey(key);
    const { error } = await supabase
      .from('site_settings')
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    setSavingKey(null);
    if (!error) {
      setSettings(s => ({ ...s, [key]: value }));
      // Bust the cache so every component re-reads updated settings
      import('@/hooks/use-site-settings').then(m => m.invalidateSiteSettings());
      toast.success('Saved successfully');
    } else {
      toast.error('Failed to save');
    }
  };

  const sections = [
    {
      title: 'Contact Details',
      desc: 'Displayed in the footer, WhatsApp button, and contact page.',
      fields: [
        { key: 'contact_phone', label: 'Phone Number', type: 'text', placeholder: '+92 300 000 0000' },
        { key: 'contact_email', label: 'Email Address', type: 'email', placeholder: 'info@zyautomobiles.com' },
        { key: 'whatsapp_number', label: 'WhatsApp Number', type: 'text', placeholder: '+923000000000' },
        { key: 'contact_address', label: 'Office Address', type: 'text', placeholder: 'Lahore, Pakistan' },
      ],
    },
    {
      title: 'Social Media Links',
      desc: 'Social icons in the footer update instantly.',
      fields: [
        { key: 'facebook_url', label: 'Facebook URL', type: 'url', placeholder: 'https://facebook.com/...' },
        { key: 'instagram_url', label: 'Instagram URL', type: 'url', placeholder: 'https://instagram.com/...' },
        { key: 'twitter_url', label: 'Twitter / X URL', type: 'url', placeholder: 'https://twitter.com/...' },
        { key: 'youtube_url', label: 'YouTube URL', type: 'url', placeholder: 'https://youtube.com/...' },
      ],
    },
    {
      title: 'Hero Section',
      desc: 'The main headline and sub-text on the homepage.',
      fields: [
        { key: 'hero_title', label: 'Hero Headline', type: 'text', placeholder: 'Find Your Perfect Drive' },
        { key: 'hero_subtitle', label: 'Hero Sub-text', type: 'text', placeholder: 'Browse verified vehicles...' },
      ],
    },
    {
      title: 'SEO Metadata',
      desc: 'Default title and description for search engines.',
      fields: [
        { key: 'meta_title', label: 'Meta Title', type: 'text', placeholder: 'ZY Automobiles — Pakistan\'s Premium Car Marketplace' },
        { key: 'meta_description', label: 'Meta Description', type: 'text', placeholder: 'Find, compare and buy verified cars in Pakistan.' },
      ],
    },
  ];

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl space-y-8">
      <div>
        <h1 className="text-xl font-bold">Content Management</h1>
        <p className="text-sm text-muted-foreground mt-1">Changes save individually and reflect live on the website immediately.</p>
      </div>

      {loading ? (
        <div className="space-y-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : (
        <div className="space-y-8">
          {sections.map(({ title, desc, fields }) => (
            <div key={title} className="rounded-xl border border-border bg-card p-5 md:p-6 space-y-4">
              <div className="pb-1 border-b border-border mb-2">
                <h2 className="font-semibold text-sm">{title}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
              </div>
              {fields.map(({ key, label, type, placeholder }) => (
                <div key={key}>
                  <Label className="text-sm font-normal text-muted-foreground">{label}</Label>
                  <div className="flex gap-2 mt-1.5">
                    <Input
                      type={type}
                      value={settings[key] || ''}
                      placeholder={placeholder}
                      onChange={e => setSettings(s => ({ ...s, [key]: e.target.value }))}
                      className="flex-1 h-9"
                      onKeyDown={e => e.key === 'Enter' && handleSave(key, settings[key] || '')}
                    />
                    <Button
                      size="sm"
                      className="h-9 px-4 shrink-0"
                      onClick={() => handleSave(key, settings[key] || '')}
                      disabled={savingKey === key}
                    >
                      {savingKey === key ? 'Saving…' : 'Save'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminLayout;

