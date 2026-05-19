import React from 'react';
import type { ReactNode } from 'react';
import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';
import InventoryPage from './pages/InventoryPage';
import CarDetailPage from './pages/CarDetailPage';
import SellCarPage from './pages/SellCarPage';
import BlogPage from './pages/BlogPage';
import BlogDetailPage from './pages/BlogDetailPage';
import ContactPage from './pages/ContactPage';
import DashboardLayout, {
  DashboardOverview,
  WishlistPage,
  InquiriesPage,
  MyListingsPage,
  ProfilePage,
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

export interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
  public?: boolean;
}

export const routes: RouteConfig[] = [
  { name: 'Home', path: '/', element: <HomePage />, public: true },
  { name: 'Auth', path: '/auth', element: <AuthPage />, public: true },
  { name: 'Inventory', path: '/inventory', element: <InventoryPage />, public: true },
  { name: 'Car Detail', path: '/cars/:id', element: <CarDetailPage />, public: true },
  { name: 'Sell Car', path: '/sell', element: <SellCarPage />, public: true },
  { name: 'Blog', path: '/blog', element: <BlogPage />, public: true },
  { name: 'Blog Detail', path: '/blog/:slug', element: <BlogDetailPage />, public: true },
  { name: 'Contact', path: '/contact', element: <ContactPage />, public: true },
  {
    name: 'Dashboard',
    path: '/dashboard',
    element: <DashboardLayout />,
    public: true,
  },
  {
    name: 'Dashboard Overview',
    path: '/dashboard',
    element: (
      <DashboardLayout />
    ),
    public: true,
  },
  {
    name: 'Admin',
    path: '/admin',
    element: <AdminLayout />,
    public: true,
  },
];
