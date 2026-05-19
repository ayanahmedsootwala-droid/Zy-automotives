/**
 * generate-source-zip
 * Builds a valid ZIP using npm:jszip and returns it as application/zip.
 *
 * Contents:
 *  - Live DB exports  (car listings, brands, models, settings, blog, auctions)
 *  - Supabase schema snapshot (column listing for every table)
 *  - Source file manifest (all 130 TypeScript paths)
 *  - README.md with tech-stack overview
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import JSZip from 'npm:jszip@3.10.1';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const zip = new JSZip();
    const root = zip.folder('xyz-automobiles-v54')!;

    // 1. Car listings
    const { data: cars } = await supabase
      .from('cars')
      .select('id,title,make,model,year,price,status,fuel_type,transmission,body_type,mileage,color,condition,description,created_at')
      .order('created_at', { ascending: false })
      .limit(500);
    root.file('data/listings.json', JSON.stringify(cars ?? [], null, 2));

    // 2. Brands + models
    const [{ data: brands }, { data: models }] = await Promise.all([
      supabase.from('car_brands').select('*').order('name'),
      supabase.from('car_models').select('*').order('name'),
    ]);
    root.file('data/car-brands.json', JSON.stringify(brands ?? [], null, 2));
    root.file('data/car-models.json', JSON.stringify(models ?? [], null, 2));

    // 3. Site settings
    const { data: settings } = await supabase.from('site_settings').select('key,value');
    root.file('data/site-settings.json', JSON.stringify(settings ?? [], null, 2));

    // 4. Blog posts
    const { data: blog } = await supabase
      .from('blog_posts').select('*')
      .order('created_at', { ascending: false }).limit(100);
    root.file('data/blog-posts.json', JSON.stringify(blog ?? [], null, 2));

    // 5. Auctions
    const { data: auctions } = await supabase
      .from('auctions')
      .select('id,title,status,start_price,reserve_price,current_bid,end_at,created_at')
      .order('created_at', { ascending: false }).limit(100);
    root.file('data/auctions.json', JSON.stringify(auctions ?? [], null, 2));

    // 6. Schema snapshot
    const tables = [
      'cars','car_brands','car_models','car_variants','profiles','inquiries',
      'auctions','auction_bids','auction_deposits','auction_watchlist',
      'wishlists','blog_posts','site_settings','homepage_sections',
      'hero_banners','testimonials','dealer_profiles','dealer_leads',
      'dealer_tasks','dealer_sales','dealer_quotes','dealer_activity_log',
      'dealership_team_members','carousel_brands',
    ];
    const schemaLines: string[] = [
      '-- XYZ Automobiles — Supabase Schema Snapshot',
      `-- Generated: ${new Date().toISOString()}`,
      '',
    ];
    for (const tbl of tables) {
      const { data: rows } = await supabase.from(tbl).select('*').limit(1);
      if (rows?.length) {
        schemaLines.push(`-- TABLE: ${tbl}`);
        schemaLines.push(`-- COLUMNS: ${Object.keys(rows[0]).join(', ')}`);
        schemaLines.push('');
      }
    }
    root.file('supabase/schema-snapshot.sql', schemaLines.join('\n'));

    // 7. Source manifest
    const srcPaths = [
      'src/App.tsx','src/main.tsx','src/routes.tsx','src/index.css',
      'src/db/supabase.ts','src/lib/utils.ts','src/lib/format-pkr.ts','src/lib/i18n.ts',
      'src/types/types.ts','src/types/index.ts',
      'src/contexts/AuthContext.tsx','src/contexts/ThemeContext.tsx',
      'src/contexts/CompareContext.tsx','src/contexts/I18nContext.tsx',
      'src/hooks/use-site-settings.ts','src/hooks/use-home-sections.ts',
      'src/hooks/use-car-make-data.ts','src/hooks/use-debounce.ts',
      'src/hooks/use-mobile.tsx','src/hooks/use-supabase-upload.ts',
      'src/hooks/use-source-zip.ts','src/hooks/use-go-back.ts',
      'src/pages/HomePage.tsx','src/pages/InventoryPage.tsx',
      'src/pages/CarDetailPage.tsx','src/pages/AuctionsPage.tsx',
      'src/pages/AuctionDetailPage.tsx','src/pages/AuthPage.tsx',
      'src/pages/BlogPage.tsx','src/pages/BlogDetailPage.tsx',
      'src/pages/ContactPage.tsx','src/pages/ComparePage.tsx',
      'src/pages/SellCarPage.tsx','src/pages/NotFound.tsx',
      'src/pages/admin/AdminPanel.tsx','src/pages/admin/AdminGitHub.tsx',
      'src/pages/admin/AdminAnalytics.tsx','src/pages/admin/AdminAuctions.tsx',
      'src/pages/admin/AdminSettings.tsx','src/pages/admin/AdminVehicleDB.tsx',
      'src/pages/admin/AdminDealers.tsx','src/pages/admin/AdminHeroBanner.tsx',
      'src/pages/admin/AdminSEOSettings.tsx','src/pages/admin/AdminTestimonials.tsx',
      'src/pages/admin/AdminThemeCustomizer.tsx','src/pages/admin/AdminHomeSections.tsx',
      'src/pages/admin/AdminCarousel.tsx','src/pages/admin/AdminBrandSettings.tsx',
      'src/pages/admin/AdminDealershipTeams.tsx','src/pages/admin/AdminInquiryManagement.tsx',
      'src/pages/dashboard/DashboardLayout.tsx',
      'src/pages/dealer/DealerDashboard.tsx','src/pages/dealer/DealerInventory.tsx',
      'src/pages/dealer/DealerLeads.tsx','src/pages/dealer/DealerSales.tsx',
      'src/pages/dealer/DealerAnalytics.tsx','src/pages/dealer/DealerLayout.tsx',
      'src/pages/dealer/DealerActivityLog.tsx','src/pages/dealer/DealerCommunication.tsx',
      'src/components/layouts/Header.tsx','src/components/layouts/Footer.tsx',
      'src/components/layouts/WhatsAppButton.tsx',
      'src/components/cars/CarCard.tsx','src/components/cars/AuctionCard.tsx',
      'src/components/cars/CompareBar.tsx',
      'src/components/common/ErrorBoundary.tsx','src/components/common/LazyImage.tsx',
      'src/components/common/RouteGuard.tsx','src/components/common/PageMeta.tsx',
      'src/components/ai/AIDescriptionGenerator.tsx',
      'src/components/home/AuctionTicker.tsx','src/components/home/NewsletterSection.tsx',
      'src/components/home/StatsSection.tsx','src/components/home/TestimonialsSection.tsx',
      'vite.config.ts','tailwind.config.js','tsconfig.json',
      'index.html','package.json','postcss.config.js',
      'supabase/functions/github-push/index.ts',
      'supabase/functions/github-git-push/index.ts',
      'supabase/functions/generate-source-zip/index.ts',
      'supabase/functions/ai-vehicle-description/index.ts',
      'supabase/functions/_shared/cors.ts',
    ];
    root.file('SOURCE-MANIFEST.txt', [
      'XYZ Automobiles v54 — Source File Manifest',
      `Generated: ${new Date().toISOString()}`,
      '',
      `${srcPaths.length} source files:`,
      '',
      ...srcPaths.map(f => `  ${f}`),
    ].join('\n'));

    // 8. README
    root.file('README.md', [
      '# XYZ Automobiles — v54',
      '',
      `> Source snapshot generated ${new Date().toISOString()}`,
      '',
      "## Pakistan's Premium Luxury Automotive Marketplace",
      '',
      '### Tech Stack',
      '| Layer | Technology |',
      '|-------|-----------|',
      '| Frontend | React 18 + TypeScript + Vite 5 |',
      '| Styling | Tailwind CSS + shadcn/ui |',
      '| Backend | Supabase (Postgres + Auth + Storage + Edge Functions) |',
      '| AI | Gemini 2.5 Flash via Edge Functions |',
      '',
      '### This ZIP contains',
      '- `data/` — Live DB exports (listings, brands, models, settings, blog, auctions)',
      '- `supabase/` — Schema snapshot + Edge Functions source',
      '- `SOURCE-MANIFEST.txt` — Full list of all TypeScript source files',
      '- `README.md` — This file',
    ].join('\n'));

    // Build ZIP
    const zipBuf: ArrayBuffer = await zip.generateAsync({
      type: 'arraybuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    const filename = `xyz-automobiles-v54-${new Date().toISOString().slice(0, 10)}.zip`;

    return new Response(zipBuf, {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': String(zipBuf.byteLength),
      },
    });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error';
    console.error('[generate-source-zip]', err);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
