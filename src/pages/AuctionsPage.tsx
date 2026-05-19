import React, { useState, useEffect, useCallback } from 'react';
/**
 * AuctionsPage — public listing of all live, scheduled and past auctions.
 * Realtime updates via Supabase channel subscription.
 */
import { Gavel, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import AuctionCard from '@/components/cars/AuctionCard';
import Header from '@/components/layouts/Header';
import Footer from '@/components/layouts/Footer';
import WhatsAppButton from '@/components/layouts/WhatsAppButton';
import { supabase } from '@/db/supabase';
import type { Auction, AuctionStatus } from '@/types/types';

const STATUS_TABS: { value: string; label: string }[] = [
  { value: 'all',       label: 'All Auctions' },
  { value: 'active',    label: 'Live Now' },
  { value: 'scheduled', label: 'Upcoming' },
  { value: 'ended',     label: 'Ended' },
];

export default function AuctionsPage() {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [tab, setTab]           = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('auctions')
      .select('*, cars!car_id(id, title, images, price), auction_bids(id)')
      .in('status', ['active', 'scheduled', 'ended'])
      .order('end_at', { ascending: true });

    if (tab !== 'all') q = q.eq('status', tab as AuctionStatus);
    const { data } = await q;
    if (data) {
      // attach bid count
      const mapped = (data as unknown[]).map((a: unknown) => {
        const row = a as Auction & { auction_bids?: { id: string }[] };
        return { ...row, _bid_count: row.auction_bids?.length ?? 0 };
      });
      setAuctions(mapped);
    }
    setLoading(false);
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  // Realtime: re-fetch when any auction row changes
  useEffect(() => {
    const ch = supabase
      .channel('auctions-public')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'auctions' }, load)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'auction_bids' }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [load]);

  const filtered = auctions.filter(a =>
    !search || a.title.toLowerCase().includes(search.toLowerCase()) ||
    `${a.make ?? ''} ${a.model ?? ''}`.toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = auctions.filter(a => a.status === 'active').length;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      {/* Hero */}
      <section className="border-b border-border bg-card">
        <div className="container mx-auto px-4 md:px-6 py-14 md:py-20">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-3">
              <div className="h-px w-6 bg-primary" />
              <span className="text-primary text-xs font-semibold tracking-widest uppercase">Live Auctions</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-3 text-balance">
              Bid on Premium Vehicles
            </h1>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Compete in real-time auctions for verified luxury and classic vehicles.
              Place your bid and win your dream car.
            </p>
            {activeCount > 0 && (
              <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {activeCount} auction{activeCount !== 1 ? 's' : ''} live right now
              </div>
            )}
          </div>
        </div>
      </section>

      <main className="flex-1">
        <div className="container mx-auto px-4 md:px-6 py-8 md:py-12">
          {/* Filters bar */}
          <div className="flex flex-col sm:flex-row gap-3 mb-8">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search auctions…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9"
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="flex gap-1 rounded-lg border border-border bg-card p-1 shrink-0">
              {STATUS_TABS.map(t => (
                <button
                  key={t.value}
                  onClick={() => setTab(t.value)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    tab === t.value
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  {t.label}
                  {t.value === 'active' && activeCount > 0 && (
                    <span className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] font-bold">
                      {activeCount}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-video w-full rounded-xl bg-muted" />
                  <Skeleton className="h-4 w-3/4 bg-muted" />
                  <Skeleton className="h-4 w-1/2 bg-muted" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <Gavel className="w-12 h-12 text-muted-foreground/30 mb-4" />
              <h3 className="font-semibold text-lg mb-1">No auctions found</h3>
              <p className="text-muted-foreground text-sm">
                {search ? 'Try a different search term.' : 'Check back soon for new auction listings.'}
              </p>
              {search && (
                <Button variant="outline" size="sm" className="mt-4" onClick={() => setSearch('')}>
                  Clear search
                </Button>
              )}
            </div>
          ) : (
            <>
              <p className="text-xs text-muted-foreground mb-5">{filtered.length} auction{filtered.length !== 1 ? 's' : ''}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {filtered.map(a => <AuctionCard key={a.id} auction={a} />)}
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
