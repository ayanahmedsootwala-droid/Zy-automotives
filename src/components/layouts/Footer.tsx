import { Link } from 'react-router-dom';
import {
  Phone, Mail, MapPin, Facebook, Instagram, Twitter, Youtube,
  ArrowRight, GitCompare, MessageCircle, Shield, Award, TrendingUp, Car,
  Download, Code2, Github, GitBranch, Database, FileCode, Settings,
  ExternalLink, FileJson, FileText,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import React, { useState } from 'react';
import { toast } from 'sonner';
import ZedYLogo from '@/components/common/ZedYLogo';
import { useSiteSettings } from '@/hooks/use-site-settings';

const footerLinks = {
  'Browse': [
    { label: 'New Cars', href: '/inventory?condition=new' },
    { label: 'Used Cars', href: '/inventory?condition=used' },
    { label: 'All Makes', href: '/inventory' },
    { label: 'Compare Cars', href: '/compare' },
    { label: 'SUVs', href: '/inventory?body_type=suv' },
    { label: 'Sedans', href: '/inventory?body_type=sedan' },
  ],
  'Services': [
    { label: 'Sell Your Car', href: '/sell' },
    { label: 'Expert Inspection', href: '/contact' },
    { label: 'Car Valuation', href: '/sell' },
    { label: 'Blog & News', href: '/blog' },
    { label: 'Contact Us', href: '/contact' },
  ],
  'Company': [
    { label: 'About ZY', href: '/about' },
    { label: 'Dealer Program', href: '/dealers' },
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Terms of Service', href: '/terms' },
  ],
};

const TRUST_BADGES = [
  { icon: Shield, label: 'Verified Listings' },
  { icon: Award, label: 'Expert Inspection' },
  { icon: TrendingUp, label: 'Best Market Prices' },
  { icon: Car, label: '500+ Cars Listed' },
];

export default function Footer() {
  const [email, setEmail] = useState('');
  const s = useSiteSettings();
  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    toast.success("Subscribed! You'll receive updates on new listings.");
    setEmail('');
  };

  const socialLinks = [
    { icon: Facebook, href: s.facebook_url || '#', label: 'Facebook' },
    { icon: Instagram, href: s.instagram_url || '#', label: 'Instagram' },
    { icon: Twitter, href: s.twitter_url || '#', label: 'Twitter / X' },
    { icon: Youtube, href: s.youtube_url || '#', label: 'YouTube' },
  ];

  return (
    <footer style={{ background: '#080f1c' }} className="text-white/65 relative overflow-hidden">
      {/* Subtle grid pattern */}
      <div className="absolute inset-0 grid-pattern-dark opacity-20 pointer-events-none" />
      {/* Top crimson accent line */}
      <div className="relative h-[3px] w-full bg-gradient-to-r from-transparent via-primary to-transparent opacity-60" />

      {/* ── Trust bar ── */}
      <div className="relative border-b border-white/8">
        <div className="container mx-auto px-4 md:px-6 py-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {TRUST_BADGES.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <span className="text-xs font-medium text-white/70">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="relative container mx-auto px-4 md:px-6 pt-14 pb-8">
        {/* ── Main grid ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10 mb-14">

          {/* Brand column — 2 cols wide */}
          <div className="lg:col-span-2 space-y-6">
            <ZedYLogo size={42} />

            <p className="text-sm leading-relaxed max-w-xs text-white/45 text-pretty">
              Pakistan's premier automotive marketplace — discover, compare, and buy your perfect vehicle with complete confidence.
            </p>

            {/* Contact details */}
            <address className="not-italic space-y-3 text-sm">
              {s.contact_phone && (
                <a href={`tel:${s.contact_phone.replace(/\s/g, '')}`}
                  className="flex items-center gap-3 hover:text-white transition-colors group">
                  <span className="w-8 h-8 rounded-lg bg-white/6 border border-white/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 group-hover:border-primary/30 transition-colors">
                    <Phone className="w-3.5 h-3.5 text-primary" />
                  </span>
                  <span>{s.contact_phone}</span>
                </a>
              )}
              {s.contact_email && (
                <a href={`mailto:${s.contact_email}`}
                  className="flex items-center gap-3 hover:text-white transition-colors group">
                  <span className="w-8 h-8 rounded-lg bg-white/6 border border-white/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 group-hover:border-primary/30 transition-colors">
                    <Mail className="w-3.5 h-3.5 text-primary" />
                  </span>
                  <span>{s.contact_email}</span>
                </a>
              )}
              {s.whatsapp_number && (
                <a href={`https://wa.me/${s.whatsapp_number.replace(/[^0-9]/g, '')}`}
                  target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-3 hover:text-white transition-colors group">
                  <span className="w-8 h-8 rounded-lg bg-white/6 border border-white/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 group-hover:border-primary/30 transition-colors">
                    <MessageCircle className="w-3.5 h-3.5 text-primary" />
                  </span>
                  <span>WhatsApp</span>
                </a>
              )}
              {s.contact_address && (
                <div className="flex items-start gap-3">
                  <span className="w-8 h-8 rounded-lg bg-white/6 border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-primary" />
                  </span>
                  <span className="text-white/45 text-sm leading-relaxed">{s.contact_address}</span>
                </div>
              )}
            </address>

            {/* Social icons */}
            <div className="flex items-center gap-2">
              {socialLinks.map(({ icon: Icon, href, label }) => (
                <a key={label} href={href} aria-label={label}
                  target="_blank" rel="noopener noreferrer"
                  className="w-9 h-9 rounded-lg border border-white/12 bg-white/4 flex items-center justify-center hover:border-primary/50 hover:bg-primary/15 hover:text-primary transition-all">
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns — 1 col each */}
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h4 className="font-semibold text-white text-[11px] mb-5 tracking-[0.15em] uppercase">{title}</h4>
              <ul className="space-y-3">
                {links.map(link => (
                  <li key={link.label}>
                    <Link to={link.href}
                      className="text-sm text-white/50 hover:text-white transition-colors inline-flex items-center gap-2 group">
                      <ArrowRight className="w-3 h-3 text-primary opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 shrink-0" />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* ── Source Files ── */}
        <div className="rounded-2xl border border-white/10 mb-6 overflow-hidden"
          style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.025) 0%, rgba(139,20,30,0.045) 100%)' }}>

          {/* Header row */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 px-6 md:px-8 pt-6 md:pt-7 pb-5 border-b border-white/8">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/20 flex items-center justify-center shrink-0">
                <Code2 className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h4 className="font-semibold text-white text-sm leading-tight">Latest Source Files</h4>
                <p className="text-[11px] text-white/40 mt-0.5">v54 — all components, schemas &amp; live data exports</p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {s.github_repo_url ? (
                <a href={s.github_repo_url} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 hover:border-primary/40 text-white/70 hover:text-white transition-all text-xs font-medium">
                  <Github className="w-3.5 h-3.5" />
                  View on GitHub
                  <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                </a>
              ) : (
                <Link to="/admin/github"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 hover:border-primary/40 text-white/70 hover:text-white transition-all text-xs font-medium">
                  <Github className="w-3.5 h-3.5" />
                  Connect Repo
                </Link>
              )}

              {/* Source ZIP download — static file, always valid */}
              <a
                href="/source.zip"
                download="xyz-automobiles-v54.zip"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg border border-primary/40 bg-primary/15 hover:bg-primary/25 text-white/90 hover:text-white transition-all text-xs font-medium"
              >
                <Download className="w-3.5 h-3.5" />
                Download v54 .zip
              </a>
            </div>
          </div>

          {/* File category grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/6">

            {/* TypeScript Source Files */}
            <div className="px-5 py-5 space-y-3">
              <div className="flex items-center gap-2 mb-3.5">
                <FileCode className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="text-[11px] font-semibold text-white tracking-wide uppercase">TypeScript Files</span>
                <Badge className="text-[9px] h-4 px-1.5 ml-auto bg-primary/20 text-primary border-0">129</Badge>
              </div>
              {[
                { label: 'src/pages/', desc: '25+ page components', href: s.github_repo_url ? `${s.github_repo_url}/tree/${s.github_branch || 'main'}/src/pages` : null },
                { label: 'src/components/', desc: 'Atomic UI components', href: s.github_repo_url ? `${s.github_repo_url}/tree/${s.github_branch || 'main'}/src/components` : null },
                { label: 'src/contexts/', desc: 'Auth · Theme · i18n', href: s.github_repo_url ? `${s.github_repo_url}/tree/${s.github_branch || 'main'}/src/contexts` : null },
                { label: 'src/hooks/', desc: 'Custom React hooks', href: s.github_repo_url ? `${s.github_repo_url}/tree/${s.github_branch || 'main'}/src/hooks` : null },
                { label: 'src/types/', desc: 'TypeScript definitions', href: s.github_repo_url ? `${s.github_repo_url}/tree/${s.github_branch || 'main'}/src/types` : null },
              ].map(({ label, desc, href }) => (
                <div key={label}>
                  {href ? (
                    <a href={href} target="_blank" rel="noopener noreferrer"
                      className="flex items-start gap-2 group cursor-pointer">
                      <code className="text-[11px] font-mono text-white/60 group-hover:text-primary transition-colors leading-snug">{label}</code>
                      <ExternalLink className="w-2.5 h-2.5 text-white/25 group-hover:text-primary/60 transition-colors mt-0.5 shrink-0" />
                    </a>
                  ) : (
                    <code className="text-[11px] font-mono text-white/50 leading-snug block">{label}</code>
                  )}
                  <p className="text-[10px] text-white/30 mt-0.5 ml-0">{desc}</p>
                </div>
              ))}
            </div>

            {/* DB Schema */}
            <div className="px-5 py-5 space-y-3">
              <div className="flex items-center gap-2 mb-3.5">
                <Database className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="text-[11px] font-semibold text-white tracking-wide uppercase">DB Schema</span>
                <Badge className="text-[9px] h-4 px-1.5 ml-auto bg-primary/20 text-primary border-0">24 tables</Badge>
              </div>
              {[
                { label: 'cars', desc: 'Vehicle listings + images' },
                { label: 'auctions / bids', desc: 'Live auction engine' },
                { label: 'profiles / roles', desc: 'Users & RBAC' },
                { label: 'dealer_profiles', desc: 'Dealership portal data' },
                { label: 'blog_posts', desc: 'CMS blog content' },
                { label: 'site_settings', desc: 'Global config & theme' },
              ].map(({ label, desc }) => {
                const href = s.github_repo_url
                  ? `${s.github_repo_url}/blob/${s.github_branch || 'main'}/supabase/schema-snapshot.sql`
                  : null;
                return (
                  <div key={label}>
                    {href ? (
                      <a href={href} target="_blank" rel="noopener noreferrer"
                        className="flex items-start gap-2 group">
                        <code className="text-[11px] font-mono text-white/60 group-hover:text-primary transition-colors leading-snug">{label}</code>
                        <ExternalLink className="w-2.5 h-2.5 text-white/25 group-hover:text-primary/60 transition-colors mt-0.5 shrink-0" />
                      </a>
                    ) : (
                      <code className="text-[11px] font-mono text-white/50 leading-snug block">{label}</code>
                    )}
                    <p className="text-[10px] text-white/30 mt-0.5">{desc}</p>
                  </div>
                );
              })}
            </div>

            {/* Car Listings */}
            <div className="px-5 py-5 space-y-3">
              <div className="flex items-center gap-2 mb-3.5">
                <FileJson className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="text-[11px] font-semibold text-white tracking-wide uppercase">Car Listings</span>
                <Badge className="text-[9px] h-4 px-1.5 ml-auto bg-primary/20 text-primary border-0">JSON</Badge>
              </div>
              {[
                { file: 'data/listings.json', desc: 'Latest 200 vehicles', fields: 'id, title, make, model, year, price, status…' },
                { file: 'data/car-brands.json', desc: 'All vehicle makes', fields: 'id, name, logo_url, country…' },
                { file: 'data/car-models.json', desc: 'Models per brand', fields: 'id, brand_id, name, year_from…' },
                { file: 'data/auctions.json', desc: 'Auction inventory', fields: 'id, title, start_price, status…' },
              ].map(({ file, desc, fields }) => {
                const href = s.github_repo_url
                  ? `${s.github_repo_url}/blob/${s.github_branch || 'main'}/${file}`
                  : null;
                return (
                  <div key={file}>
                    {href ? (
                      <a href={href} target="_blank" rel="noopener noreferrer"
                        className="flex items-start gap-2 group">
                        <code className="text-[11px] font-mono text-white/60 group-hover:text-primary transition-colors leading-snug">{file}</code>
                        <ExternalLink className="w-2.5 h-2.5 text-white/25 group-hover:text-primary/60 transition-colors mt-0.5 shrink-0" />
                      </a>
                    ) : (
                      <code className="text-[11px] font-mono text-white/50 leading-snug block">{file}</code>
                    )}
                    <p className="text-[10px] text-white/30 mt-0.5">{desc}</p>
                    <p className="text-[9px] text-white/20 mt-0.5 font-mono leading-snug">{fields}</p>
                  </div>
                );
              })}
            </div>

            {/* Site Data */}
            <div className="px-5 py-5 space-y-3">
              <div className="flex items-center gap-2 mb-3.5">
                <Settings className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="text-[11px] font-semibold text-white tracking-wide uppercase">Site Data</span>
                <Badge className="text-[9px] h-4 px-1.5 ml-auto bg-primary/20 text-primary border-0">JSON</Badge>
              </div>
              {[
                { file: 'data/site-settings.json', desc: 'Global config & theme', fields: 'brand_name, colors, hero, meta…' },
                { file: 'data/blog-posts.json', desc: 'Blog & news articles', fields: 'id, title, slug, content, status…' },
                { file: 'supabase/schema-snapshot.sql', desc: 'Table structure export', fields: 'CREATE TABLE, RLS, triggers…' },
                { file: 'README.md', desc: 'Project documentation', fields: 'Tech stack, setup, features…' },
              ].map(({ file, desc, fields }) => {
                const href = s.github_repo_url
                  ? `${s.github_repo_url}/blob/${s.github_branch || 'main'}/${file}`
                  : null;
                return (
                  <div key={file}>
                    {href ? (
                      <a href={href} target="_blank" rel="noopener noreferrer"
                        className="flex items-start gap-2 group">
                        <code className="text-[11px] font-mono text-white/60 group-hover:text-primary transition-colors leading-snug">{file}</code>
                        <ExternalLink className="w-2.5 h-2.5 text-white/25 group-hover:text-primary/60 transition-colors mt-0.5 shrink-0" />
                      </a>
                    ) : (
                      <code className="text-[11px] font-mono text-white/50 leading-snug block">{file}</code>
                    )}
                    <p className="text-[10px] text-white/30 mt-0.5">{desc}</p>
                    <p className="text-[9px] text-white/20 mt-0.5 font-mono leading-snug">{fields}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer strip — last push info */}
          <div className="px-6 md:px-8 py-3 border-t border-white/6 flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 text-[10px] text-white/30">
              <GitBranch className="w-3 h-3 text-white/25" />
              <span>Branch:</span>
              <code className="font-mono text-white/45">{s.github_branch || 'main'}</code>
            </div>
            <div className="h-3 w-px bg-white/10 hidden md:block" />
            <div className="flex items-center gap-1.5 text-[10px] text-white/30">
              <FileText className="w-3 h-3 text-white/25" />
              <span>129 TypeScript · 24 DB tables · Live JSON exports</span>
            </div>
            {s.github_repo_url && (
              <>
                <div className="h-3 w-px bg-white/10 hidden md:block" />
                <a href={s.github_repo_url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 text-[10px] text-primary/60 hover:text-primary transition-colors">
                  <Github className="w-2.5 h-2.5" />
                  {s.github_repo_url.replace('https://github.com/', '')}
                </a>
              </>
            )}
            {!s.github_repo_url && (
              <>
                <div className="h-3 w-px bg-white/10 hidden md:block" />
                <Link to="/admin/github"
                  className="flex items-center gap-1 text-[10px] text-primary/50 hover:text-primary transition-colors">
                  <Github className="w-2.5 h-2.5" />
                  Connect GitHub to enable file links
                </Link>
              </>
            )}
          </div>
        </div>

        {/* ── Newsletter ── */}
        <div className="rounded-2xl border border-white/10 bg-white/4 p-6 md:p-8 mb-10"
          style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(139,20,30,0.06) 100%)' }}>
          <div className="flex flex-col md:flex-row gap-6 md:gap-10 items-start md:items-center justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <div className="h-px w-5 bg-primary" />
                <span className="text-primary text-[10px] font-semibold tracking-widest uppercase">Newsletter</span>
              </div>
              <h4 className="font-semibold text-white text-base mb-1">Stay ahead of new listings</h4>
              <p className="text-sm text-white/45">Get notified instantly about vehicles matching your preferences.</p>
            </div>
            <form onSubmit={handleNewsletter} className="flex gap-2 w-full md:w-auto shrink-0">
              <Input type="email" placeholder="Your email address"
                className="bg-white/8 border-white/15 text-white placeholder:text-white/30 focus:border-primary h-10 w-full md:w-60"
                value={email} onChange={e => setEmail(e.target.value)} />
              <Button size="sm" type="submit" className="shrink-0 h-10 btn-3d px-5 gap-1.5">
                Subscribe <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </form>
          </div>
        </div>

        <Separator className="bg-white/8 mb-6" />

        {/* ── Bottom bar ── */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-white/30">
          <div className="flex items-center gap-2">
            <span>© {new Date().getFullYear()} ZY Automobiles.</span>
            <span className="hidden md:inline">Pakistan's Premium Car Marketplace. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/privacy" className="hover:text-white/60 transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-white/60 transition-colors">Terms of Service</Link>
            <Link to="/compare" className="hover:text-white/60 transition-colors flex items-center gap-1.5">
              <GitCompare className="w-3 h-3" /> Compare
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
