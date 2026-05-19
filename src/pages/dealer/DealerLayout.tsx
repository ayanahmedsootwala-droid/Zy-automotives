import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, Navigate } from 'react-router-dom';
import {
  LayoutDashboard, Car, Users, BarChart2, MessageSquare, ClipboardList,
  FileText, Calendar, Activity, Settings, LogOut, Menu, X, Bell,
  ChevronRight, Building2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import ZedYLogo from '@/components/common/ZedYLogo';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { icon: LayoutDashboard, label: 'Dashboard', href: '/dealer' },
    ],
  },
  {
    label: 'Business',
    items: [
      { icon: Car, label: 'Inventory', href: '/dealer/inventory' },
      { icon: Users, label: 'Leads & Customers', href: '/dealer/leads' },
      { icon: FileText, label: 'Sales & Quotes', href: '/dealer/sales' },
    ],
  },
  {
    label: 'Analytics',
    items: [
      { icon: BarChart2, label: 'Analytics', href: '/dealer/analytics' },
    ],
  },
  {
    label: 'Communication',
    items: [
      { icon: MessageSquare, label: 'Messages', href: '/dealer/messages' },
      { icon: Calendar, label: 'Appointments', href: '/dealer/appointments' },
      { icon: ClipboardList, label: 'Tasks', href: '/dealer/tasks' },
    ],
  },
  {
    label: 'Audit',
    items: [
      { icon: Activity, label: 'Activity Log', href: '/dealer/activity' },
    ],
  },
];

function DealerSidebar({ onClose }: { onClose?: () => void }) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const handleSignOut = async () => { await signOut(); navigate('/'); };

  return (
    <div className="flex flex-col h-full bg-background border-r border-border w-64 shrink-0">
      {/* Logo */}
      <div className="p-5 border-b border-border">
        <ZedYLogo className="h-8 w-auto" />
        <p className="text-[10px] text-muted-foreground mt-1 font-medium tracking-widest uppercase">Dealer Portal</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{group.label}</p>
            {group.items.map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                end={item.href === '/dealer'}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground font-medium'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )
                }
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <Separator />

      {/* User */}
      <div className="p-3">
        <div className="flex items-center gap-3 px-3 py-2 mb-1">
          <Avatar className="w-8 h-8 shrink-0">
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
              {profile?.full_name?.charAt(0)?.toUpperCase() ?? 'D'}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{profile?.full_name ?? 'Dealer'}</p>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">Dealership</Badge>
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}

export default function DealerLayout() {
  const { user, isDealer, isAdmin, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!user || (!isDealer && !isAdmin)) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="flex min-h-screen w-full bg-muted/30">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex">
        <DealerSidebar />
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-border bg-background">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-64 bg-sidebar">
              <DealerSidebar onClose={() => setMobileOpen(false)} />
            </SheetContent>
          </Sheet>
          <ZedYLogo className="h-7 w-auto" />
          <div className="w-9" />
        </header>

        <main className="flex-1 p-4 md:p-6 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
