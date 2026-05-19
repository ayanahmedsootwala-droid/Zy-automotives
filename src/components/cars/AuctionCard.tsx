import React, { memo } from 'react';
/**
 * AuctionCard — compact card for auction listings with live countdown.
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, TrendingUp, Gavel } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Auction } from '@/types/types';
import { cn } from '@/lib/utils';

function formatPrice(n: number) {
  if (n >= 10_000_000) return `PKR ${(n / 10_000_000).toFixed(1)}Cr`;
  if (n >= 100_000)    return `PKR ${(n / 100_000).toFixed(1)}L`;
  return `PKR ${n.toLocaleString()}`;
}

function useCountdown(endAt: string) {
  const calc = () => {
    const diff = new Date(endAt).getTime() - Date.now();
    if (diff <= 0) return { d: 0, h: 0, m: 0, s: 0, ended: true };
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return { d, h, m, s, ended: false };
  };
  const [t, setT] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setT(calc()), 1000);
    return () => clearInterval(id);
  });
  return t;
}

const STATUS_STYLES: Record<string, string> = {
  active:    'bg-emerald-50 text-emerald-700 border-emerald-200',
  scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
  ended:     'bg-muted text-muted-foreground border-border',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  draft:     'bg-yellow-50 text-yellow-700 border-yellow-200',
};

interface AuctionCardProps {
  auction: Auction;
}

function AuctionCard({ auction }: AuctionCardProps) {
  const navigate = useNavigate();
  const countdown = useCountdown(auction.end_at);
  const img = auction.images?.[0] ?? auction.cars?.images?.[0];

  const currentBid = auction.current_bid ?? auction.start_price;
  const isActive = auction.status === 'active';
  const isEnded  = auction.status === 'ended' || countdown.ended;

  return (
    <div
      className="group border border-border bg-card rounded-xl overflow-hidden hover:border-primary/30 hover:shadow-[0_4px_20px_-4px_rgba(0,0,0,0.08)] transition-all duration-200 cursor-pointer flex flex-col"
      onClick={() => navigate(`/auctions/${auction.id}`)}
    >
      {/* Image */}
      <div className="aspect-[16/9] relative overflow-hidden bg-muted">
        {img ? (
          <img
            src={img}
            alt={auction.title}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Gavel className="w-10 h-10 text-muted-foreground/30" />
          </div>
        )}
        {/* Status badge */}
        <div className="absolute top-3 left-3">
          <span className={cn(
            'text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border',
            STATUS_STYLES[auction.status] ?? STATUS_STYLES.draft
          )}>
            {isEnded && auction.status === 'active' ? 'Ended' : auction.status}
          </span>
        </div>
        {/* Countdown overlay on active */}
        {isActive && !countdown.ended && (
          <div className="absolute bottom-3 right-3 bg-background/90 backdrop-blur-sm border border-border rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
            <Clock className="w-3 h-3 text-primary shrink-0" />
            <span className="text-xs font-semibold tabular-nums">
              {countdown.d > 0
                ? `${countdown.d}d ${countdown.h}h`
                : `${String(countdown.h).padStart(2,'0')}:${String(countdown.m).padStart(2,'0')}:${String(countdown.s).padStart(2,'0')}`
              }
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-semibold text-sm leading-tight line-clamp-2 mb-1 text-balance">
          {auction.title}
        </h3>
        {(auction.make || auction.year) && (
          <p className="text-xs text-muted-foreground mb-3">
            {[auction.year, auction.make, auction.model].filter(Boolean).join(' · ')}
          </p>
        )}

        <div className="mt-auto pt-3 border-t border-border flex items-end justify-between gap-2">
          <div>
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-0.5">
              <TrendingUp className="w-3 h-3" />
              {auction.current_bid ? 'Current Bid' : 'Starting Bid'}
            </div>
            <div className="text-base font-bold text-primary">{formatPrice(currentBid)}</div>
          </div>
          <Button
            size="sm"
            variant={isActive ? 'default' : 'outline'}
            className="shrink-0 h-8 text-xs"
            onClick={e => { e.stopPropagation(); navigate(`/auctions/${auction.id}`); }}
            disabled={isEnded}
          >
            {isActive ? 'Bid Now' : isEnded ? 'Ended' : 'View'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default memo(AuctionCard);
