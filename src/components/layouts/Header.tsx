import React from 'react';
import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, User, Heart, LogOut, LayoutDashboard, Search, GitCompare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useAuth } from '@/contexts/AuthContext';
import { useI18n } from '@/contexts/I18nContext';
import { t } from '@/lib/i18n';
import { useSiteSettings } from '@/hooks/use-site-settings';
import { cn } from '@/lib/utils';
import ZedYLogo from '@/components/common/ZedYLogo';

const BASE_NAV_LINKS = [
  { label: 'Buy Cars', href: '/inventory', feature: null },
  { label: 'Auctions', href: '/auctions', feature: 'feature_auctions' },
  { label: 'Sell Your Car', href: '/sell', feature: null },
  { label: 'Compare', href: '/compare', feature: 'feature_compare' },
  { label: 'Blog', href: '/blog', feature: 'feature_blog_section' },
  { label: 'Contact', href: '/contact', feature: null },
];

export default function Header() {
  const { user, profile, signOut, isAdmin, isDealer } = useAuth();
  const { lang, setLang } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const s = useSiteSettings();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Apply favicon dynamically
  useEffect(() => {
    if (s.brand_favicon_url) {
      const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]') || document.createElement('link');
      link.rel = 'icon';
      link.href = s.brand_favicon_url;
      document.head.appendChild(link);
    }
  }, [s.brand_favicon_url]);

  // Apply brand name in document title
  useEffect(() => {
    if (s.brand_name) {
      document.title = s.brand_name + ' — Pakistan\'s Premier Car Marketplace';
    }
  }, [s.brand_name]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const BrandLogo = () => {
    if (s.brand_logo_url) {
      return (
        <img
          src={s.brand_logo_url}
          alt={s.brand_name || 'Logo'}
          className="h-9 w-auto object-contain"
          onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
        />
      );
    }
    return <ZedYLogo size={38} />;
  };

  return (
    <header className={cn(
      'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
      'bg-[#0b1728]',
      scrolled ? 'border-b border-white/10 shadow-[0_2px_20px_rgba(0,0,0,0.35)]' : 'border-b border-transparent'
    )}>
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between h-16 md:h-[68px]">
          {/* Logo */}
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {BASE_NAV_LINKS.filter(l => !l.feature || (s as unknown as Record<string,string>)[l.feature] !== 'false').map(link => (
              <Link
                key={link.href}
                to={link.href}
                className={cn(
                  'px-3.5 py-2 text-sm font-medium transition-colors rounded-md relative',
                  'text-white/65 hover:text-white hover:bg-white/8',
                  location.pathname === link.href && 'text-white font-semibold'
                )}
              >
                {link.label}
                {location.pathname === link.href && (
                  <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary" />
                )}
              </Link>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/inventory')}
              aria-label="Search cars"
              className="hidden md:flex w-9 h-9 text-white/65 hover:text-white hover:bg-white/10"
            >
              <Search className="w-4 h-4" />
            </Button>

            {user ? (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => navigate('/dashboard/wishlist')}
                  aria-label="Wishlist"
                  className="hidden md:flex w-9 h-9 text-white/65 hover:text-white hover:bg-white/10"
                >
                  <Heart className="w-4 h-4" />
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors hover:bg-white/10">
                      <Avatar className="w-7 h-7 ring-1 ring-primary/50">
                        <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                          {(profile?.full_name || profile?.email || 'U')[0].toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52 shadow-hover">
                    <div className="px-3 py-2.5 border-b border-border">
                      <div className="text-sm font-semibold truncate">{profile?.full_name || 'User'}</div>
                      <div className="text-xs text-muted-foreground truncate">{profile?.email}</div>
                    </div>
                    <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                      <User className="w-4 h-4 mr-2" /> My Dashboard
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/dashboard/wishlist')}>
                      <Heart className="w-4 h-4 mr-2" /> Wishlist
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/compare')}>
                      <GitCompare className="w-4 h-4 mr-2" /> Compare Cars
                    </DropdownMenuItem>
                    {isAdmin && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => navigate('/admin')}>
                          <LayoutDashboard className="w-4 h-4 mr-2" /> Admin Panel
                        </DropdownMenuItem>
                      </>
                    )}
                    {isDealer && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => navigate('/dealer')}>
                          <LayoutDashboard className="w-4 h-4 mr-2" /> Dealer Portal
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                      <LogOut className="w-4 h-4 mr-2" /> Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/auth')}
                  className="text-sm h-9 text-white/75 hover:text-white hover:bg-white/10"
                >
                  Sign In
                </Button>
                <Button
                  size="sm"
                  onClick={() => navigate('/sell')}
                  className="h-9 text-sm btn-3d"
                >
                  List Your Car
                </Button>
              </div>
            )}

            {/* Mobile Menu */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden w-9 h-9 text-white hover:bg-white/10"
                >
                  {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] p-0" style={{ background: '#0b1728' }}>
                <div className="flex flex-col h-full">
                  <div className="flex items-center p-5 border-b border-white/10">
                    <BrandLogo />
                  </div>
                  <nav className="flex-1 p-4 space-y-0.5 overflow-y-auto">
                    {BASE_NAV_LINKS.filter(l => !l.feature || (s as unknown as Record<string,string>)[l.feature] !== 'false').map(link => (
                      <Link
                        key={link.href}
                        to={link.href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          'flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors min-h-12',
                          location.pathname === link.href
                            ? 'text-white bg-white/10 font-semibold'
                            : 'text-white/60 hover:text-white hover:bg-white/8'
                        )}
                      >
                        {link.label}
                      </Link>
                    ))}
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center px-4 py-3 text-sm font-medium rounded-lg text-primary hover:bg-primary/15 transition-colors min-h-12"
                      >
                        <LayoutDashboard className="w-4 h-4 mr-2" />
                        Admin Panel
                      </Link>
                    )}
                    {isDealer && (
                      <Link
                        to="/dealer"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center px-4 py-3 text-sm font-medium rounded-lg text-primary hover:bg-primary/15 transition-colors min-h-12"
                      >
                        <LayoutDashboard className="w-4 h-4 mr-2" />
                        Dealer Portal
                      </Link>
                    )}
                  </nav>
                  <div className="p-4 border-t border-white/10 space-y-2">
                    {user ? (
                      <>
                        <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-white/8">
                          <Avatar className="w-8 h-8">
                            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                              {(profile?.full_name || 'U')[0].toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold truncate text-white">{profile?.full_name || 'User'}</div>
                            <div className="text-xs text-white/50 truncate">{profile?.email}</div>
                          </div>
                        </div>
                        <Button variant="ghost" className="w-full h-10 border border-white/20 text-white hover:bg-white/10" onClick={() => { navigate('/dashboard'); setMobileOpen(false); }}>
                          My Dashboard
                        </Button>
                        <Button variant="ghost" className="w-full h-10 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={handleSignOut}>
                          Sign Out
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button className="w-full h-10 btn-3d" onClick={() => { navigate('/auth'); setMobileOpen(false); }}>Sign In / Register</Button>
                        <Button variant="ghost" className="w-full h-10 border border-white/20 text-white hover:bg-white/10" onClick={() => { navigate('/sell'); setMobileOpen(false); }}>List Your Car</Button>
                      </>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
