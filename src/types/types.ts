export type UserRole = 'user' | 'admin' | 'dealership';
export type CarStatus = 'active' | 'sold' | 'reserved' | 'pending' | 'rejected' | 'draft';
export type ListingSource = 'admin' | 'user';
export type FuelType = 'petrol' | 'diesel' | 'hybrid' | 'electric' | 'cng' | 'lpg';
export type TransmissionType = 'automatic' | 'manual' | 'cvt' | 'dct';
export type BodyType = 'suv' | 'sedan' | 'coupe' | 'hatchback' | 'pickup' | 'crossover' | 'minivan' | 'convertible' | 'wagon';
export type AssemblyType = 'local' | 'imported';
export type CarCondition = 'new' | 'used' | 'certified';
export type BlogStatus = 'draft' | 'published' | 'scheduled';
export type InquiryStatus = 'pending' | 'replied' | 'closed';
export type ContactDisplay = 'admin' | 'dealer_owner';
export type AuctionStatus = 'draft' | 'scheduled' | 'active' | 'ended' | 'cancelled';

export interface Profile {
  id: string;
  email: string | null;
  phone: string | null;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  is_banned: boolean;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface CarBrand {
  id: string;
  name: string;
  logo_url: string | null;
  is_featured: boolean;
  sort_order: number;
  created_at: string;
}

export interface CarModel {
  id: string;
  brand_id: string;
  name: string;
  created_at: string;
}

export interface CarVariant {
  id: string;
  model_id: string;
  name: string;
  created_at: string;
}

export interface SiteSettings {
  contact_phone: string;
  contact_email: string;
  contact_address: string;
  whatsapp_number: string;
  facebook_url: string;
  instagram_url: string;
  twitter_url: string;
  youtube_url: string;
  hero_title: string;
  hero_subtitle: string;
  hero_image_url: string;
  hero_cta_primary: string;
  hero_cta_secondary: string;
  meta_title: string;
  meta_description: string;
  // Feature toggles
  feature_wishlist: string;
  feature_compare: string;
  feature_recently_viewed: string;
  feature_blog_section: string;
  feature_sell_cta: string;
  feature_auctions: string;
  // Theme
  theme_primary_color: string;
  theme_secondary_color: string;
  theme_accent_color: string;
  theme_font_family: string;
  theme_border_radius: string;
  theme_button_shape: string;
  theme_default_mode: string;
  // Brand
  brand_name: string;
  brand_logo_url: string;
  brand_favicon_url: string;
  // Source code download
  feature_source_download: string;
  source_download_url: string;
  // GitHub repo
  github_repo_url: string;
  github_branch: string;
}

// ── Dealer types ──────────────────────────────────────────────
export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'converted' | 'lost';
export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
export type PaymentStatus = 'pending' | 'partial' | 'paid';
export type AppointmentType = 'test_drive' | 'inspection' | 'meeting' | 'other';
export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled';
export type TaskPriority = 'low' | 'medium' | 'high';
export type RoleAuditAction = 'assign' | 'revoke' | 'suspend' | 'reactivate';

export interface DealerProfile {
  id: string;
  dealership_name: string;
  logo_url: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  description: string | null;
  is_suspended: boolean;
  suspended_at: string | null;
  suspended_by: string | null;
  suspension_reason: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Profile;
}

export interface DealerLead {
  id: string;
  dealer_id: string;
  car_id: string | null;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  source: string;
  status: LeadStatus;
  assigned_to: string | null;
  notes: string | null;
  next_followup_at: string | null;
  created_at: string;
  updated_at: string;
  cars?: { id: string; title: string; price: number; images: string[] };
}

export interface DealerLeadNote {
  id: string;
  lead_id: string;
  author_id: string;
  content: string;
  created_at: string;
  profiles?: { full_name: string | null; email: string | null };
}

export interface DealerTask {
  id: string;
  dealer_id: string;
  lead_id: string | null;
  assigned_to: string | null;
  title: string;
  description: string | null;
  due_at: string | null;
  is_completed: boolean;
  priority: TaskPriority;
  created_at: string;
  updated_at: string;
}

export interface DealerQuote {
  id: string;
  dealer_id: string;
  lead_id: string | null;
  car_id: string | null;
  customer_name: string;
  listed_price: number;
  offered_price: number;
  valid_until: string | null;
  notes: string | null;
  status: QuoteStatus;
  created_at: string;
  updated_at: string;
  cars?: { title: string; images: string[] };
}

export interface DealerSale {
  id: string;
  dealer_id: string;
  car_id: string | null;
  lead_id: string | null;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  sale_price: number;
  payment_status: PaymentStatus;
  sale_date: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  cars?: { title: string; images: string[] };
}

export interface DealerDocument {
  id: string;
  dealer_id: string;
  sale_id: string | null;
  name: string;
  file_url: string;
  file_type: string | null;
  created_at: string;
}

export interface DealerMessage {
  id: string;
  dealer_id: string;
  sender_id: string;
  recipient_id: string;
  subject: string | null;
  content: string;
  is_read: boolean;
  created_at: string;
  sender?: { full_name: string | null; email: string | null };
  recipient?: { full_name: string | null; email: string | null };
}

export interface DealerAppointment {
  id: string;
  dealer_id: string;
  lead_id: string | null;
  car_id: string | null;
  customer_name: string;
  customer_phone: string | null;
  type: AppointmentType;
  scheduled_at: string;
  notes: string | null;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}

export interface DealerActivityLog {
  id: string;
  dealer_id: string;
  user_id: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
  profiles?: { full_name: string | null; email: string | null };
}

export interface DealerRoleAudit {
  id: string;
  admin_id: string;
  target_user_id: string;
  action: RoleAuditAction;
  notes: string | null;
  created_at: string;
  admin?: { full_name: string | null };
  target?: { full_name: string | null; email: string | null };
}

export interface HomepageSection {
  id: string;
  label: string;
  is_visible: boolean;
  sort_order: number;
  updated_at: string;
}

export interface CarouselBrand {
  id: string;
  name: string;
  logo_url: string | null;
  link_url: string | null;
  brand_id: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Car {
  id: string;
  title: string;
  brand_id: string | null;
  model_id: string | null;
  variant: string | null;
  year: number;
  price: number;
  is_negotiable: boolean;
  mileage: number;
  fuel_type: FuelType;
  transmission: TransmissionType;
  body_type: BodyType;
  engine_size: string | null;
  color: string | null;
  registration_city: string | null;
  assembly: AssemblyType;
  condition: CarCondition;
  vin: string | null;
  description: string | null;
  features: string[];
  images: string[];
  video_url: string | null;
  status: CarStatus;
  source: ListingSource;
  seller_id: string | null;
  is_featured: boolean;
  is_certified: boolean;
  is_dealer: boolean;
  view_count: number;
  contact_display: ContactDisplay;
  created_at: string;
  updated_at: string;
  // Joined fields
  car_brands?: CarBrand;
  car_models?: CarModel;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image: string | null;
  author_id: string | null;
  status: BlogStatus;
  tags: string[] | null;
  meta_title: string | null;
  meta_description: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Profile;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string | null;
  content: string;
  rating: number;
  avatar_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface Inquiry {
  id: string;
  car_id: string;
  user_id: string | null;
  sender_name: string;
  sender_email: string;
  sender_phone: string | null;
  message: string;
  inquiry_type: string;
  status: InquiryStatus;
  created_at: string;
  cars?: Car;
}

export interface Wishlist {
  id: string;
  user_id: string;
  car_id: string;
  created_at: string;
  cars?: Car;
}

export interface SavedSearch {
  id: string;
  user_id: string;
  name: string | null;
  filters: Record<string, unknown>;
  created_at: string;
}

export interface CarFilters {
  brand_id?: string;
  model_id?: string;
  variant_id?: string;
  body_type?: BodyType;
  fuel_type?: FuelType;
  transmission?: TransmissionType;
  assembly?: AssemblyType;
  condition?: CarCondition;
  min_price?: number;
  max_price?: number;
  min_year?: number;
  max_year?: number;
  max_mileage?: number;
  color?: string;
  registration_city?: string;
  is_certified?: boolean;
  is_dealer?: boolean;
  search?: string;
}

export type SortOption = 'latest' | 'price_asc' | 'price_desc' | 'most_viewed' | 'oldest';

// ── Auction types ─────────────────────────────────────────────
export interface Auction {
  id: string;
  car_id: string | null;
  title: string;
  description: string | null;
  images: string[];
  start_price: number;
  reserve_price: number | null;
  current_bid: number | null;
  bid_increment: number;
  start_at: string;
  end_at: string;
  status: AuctionStatus;
  winner_id: string | null;
  winning_bid: number | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  // snapshot fields
  year: number | null;
  make: string | null;
  model: string | null;
  mileage: number | null;
  fuel_type: string | null;
  transmission: string | null;
  body_type: string | null;
  engine_size: string | null;
  color: string | null;
  registration_city: string | null;
  assembly: string | null;
  condition: string | null;
  features: string[];
  // joined
  cars?: Car;
  _bid_count?: number;
}

export interface AuctionBid {
  id: string;
  auction_id: string;
  bidder_id: string;
  amount: number;
  created_at: string;
  max_bid?: number | null;
  is_auto?: boolean;
  profiles?: { full_name: string | null; email: string | null };
}
