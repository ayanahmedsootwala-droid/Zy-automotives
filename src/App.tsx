import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import IntersectObserver from '@/components/common/IntersectObserver';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/contexts/AuthContext';
import { CompareProvider } from '@/contexts/CompareContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { I18nProvider } from '@/contexts/I18nContext';
import CompareBar from '@/components/cars/CompareBar';
import PWAInstallPrompt from '@/components/common/PWAInstallPrompt';
import { PageErrorBoundary } from '@/components/common/ErrorBoundary';

// Lazy-load all page-level components for faster initial bundle
const HomePage            = lazy(() => import('./pages/HomePage'));
const AuthPage            = lazy(() => import('./pages/AuthPage'));
const InventoryPage       = lazy(() => import('./pages/InventoryPage'));
const CarDetailPage       = lazy(() => import('./pages/CarDetailPage'));
const SellCarPage         = lazy(() => import('./pages/SellCarPage'));
const BlogPage            = lazy(() => import('./pages/BlogPage'));
const BlogDetailPage      = lazy(() => import('./pages/BlogDetailPage'));
const ContactPage         = lazy(() => import('./pages/ContactPage'));
const ComparePage         = lazy(() => import('./pages/ComparePage'));
const AuctionsPage        = lazy(() => import('./pages/AuctionsPage'));
const AuctionDetailPage   = lazy(() => import('./pages/AuctionDetailPage'));
const AdminAuctions       = lazy(() => import('./pages/admin/AdminAuctions'));

// Dashboard (named exports — wrap each in lazy)
import DashboardLayout, {
  DashboardOverview,
  WishlistPage,
  InquiriesPage,
  MyListingsPage,
  ProfilePage,
  MyBidsPage,
} from './pages/dashboard/DashboardLayout';
import AdminLayout, {
  AdminDashboard,
  AdminInventory,
  AdminModeration,
  AdminUsers,
  AdminInquiries,
  AdminBlog,
  AdminCMS,
} from './pages/admin/AdminPanel';

const AdminVehicleDB        = lazy(() => import('./pages/admin/AdminVehicleDB'));
const AdminBrandSettings    = lazy(() => import('./pages/admin/AdminBrandSettings'));
const AdminTestimonials     = lazy(() => import('./pages/admin/AdminTestimonials'));
const AdminSEOSettings      = lazy(() => import('./pages/admin/AdminSEOSettings'));
const AdminHeroBanner       = lazy(() => import('./pages/admin/AdminHeroBanner'));
const AdminInquiryManagement = lazy(() => import('./pages/admin/AdminInquiryManagement'));
const AdminCarousel         = lazy(() => import('./pages/admin/AdminCarousel'));
const AdminSettings         = lazy(() => import('./pages/admin/AdminSettings'));
const AdminDealers          = lazy(() => import('./pages/admin/AdminDealers'));
const AdminThemeCustomizer  = lazy(() => import('./pages/admin/AdminThemeCustomizer'));
const AdminHomeSections     = lazy(() => import('./pages/admin/AdminHomeSections'));
const AdminAnalytics        = lazy(() => import('./pages/admin/AdminAnalytics'));
const AdminGitHub           = lazy(() => import('./pages/admin/AdminGitHub'));
const AdminDealershipTeams  = lazy(() => import('./pages/admin/AdminDealershipTeams'));
const DealerLayout          = lazy(() => import('./pages/dealer/DealerLayout'));
const DealerDashboard       = lazy(() => import('./pages/dealer/DealerDashboard'));
const DealerInventory       = lazy(() => import('./pages/dealer/DealerInventory'));
const DealerLeads           = lazy(() => import('./pages/dealer/DealerLeads'));
const DealerSales           = lazy(() => import('./pages/dealer/DealerSales'));
const DealerAnalytics       = lazy(() => import('./pages/dealer/DealerAnalytics'));
const DealerCommunication   = lazy(() => import('./pages/dealer/DealerCommunication'));
const DealerActivityLog     = lazy(() => import('./pages/dealer/DealerActivityLog'));

// Minimal page-level suspense fallback
function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        <span className="text-xs text-muted-foreground font-montserrat tracking-wide">Loading…</span>
      </div>
    </div>
  );
}

// Scroll to top on every route change
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }, [pathname]);
  return null;
}

const App: React.FC = () => {
  return (
    <Router>
      <I18nProvider>
      <ThemeProvider>
      <AuthProvider>
        <CompareProvider>
          <IntersectObserver />
          <ScrollToTop />
          <PageErrorBoundary>
          <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/cars/:id" element={<CarDetailPage />} />
            <Route path="/sell" element={<SellCarPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/auctions" element={<AuctionsPage />} />
            <Route path="/auctions/:id" element={<AuctionDetailPage />} />

            {/* Dashboard nested routes */}
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardOverview />} />
              <Route path="wishlist" element={<WishlistPage />} />
              <Route path="inquiries" element={<InquiriesPage />} />
              <Route path="listings" element={<MyListingsPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="bids" element={<MyBidsPage />} />
            </Route>

            {/* Admin nested routes */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="inventory" element={<AdminInventory />} />
              <Route path="moderation" element={<AdminModeration />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="inquiries" element={<AdminInquiries />} />
              <Route path="blog" element={<AdminBlog />} />
              <Route path="cms" element={<AdminCMS />} />
              <Route path="vehicle-db" element={<AdminVehicleDB />} />
              <Route path="carousel" element={<AdminCarousel />} />
              <Route path="dealers" element={<AdminDealers />} />
              <Route path="sections" element={<AdminHomeSections />} />
              <Route path="theme" element={<AdminThemeCustomizer />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="brand" element={<AdminBrandSettings />} />
              <Route path="testimonials" element={<AdminTestimonials />} />
              <Route path="seo" element={<AdminSEOSettings />} />
              <Route path="hero-banner" element={<AdminHeroBanner />} />
              <Route path="inquiry-management" element={<AdminInquiryManagement />} />
              <Route path="auctions" element={<AdminAuctions />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="github" element={<AdminGitHub />} />
              <Route path="dealer-teams" element={<AdminDealershipTeams />} />
            </Route>

            {/* Dealer Portal nested routes */}
            <Route path="/dealer" element={<DealerLayout />}>
              <Route index element={<DealerDashboard />} />
              <Route path="inventory" element={<DealerInventory />} />
              <Route path="leads" element={<DealerLeads />} />
              <Route path="sales" element={<DealerSales />} />
              <Route path="analytics" element={<DealerAnalytics />} />
              <Route path="messages" element={<DealerCommunication />} />
              <Route path="appointments" element={<DealerCommunication />} />
              <Route path="tasks" element={<DealerCommunication />} />
              <Route path="activity" element={<DealerActivityLog />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Suspense>
          </PageErrorBoundary>
          <CompareBar />
          <PWAInstallPrompt />
          <Toaster richColors position="top-right" />
        </CompareProvider>
      </AuthProvider>
      </ThemeProvider>
      </I18nProvider>
    </Router>
  );
};

export default App;
