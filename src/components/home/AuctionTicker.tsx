import React, { useEffect, useState, useRef, memo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Timer, Gavel } from 'lucide-react';
import { supabase } from '@/db/supabase';
import { formatPakistaniUnit } from '@/lib/format-pkr';

interface TickerAuction {
  id: string;
  title: string;
  current_bid: number;
  end_at: string;
  make: string;
  model: string;
  year: number;
}

// Global timer for all countdowns - single setInterval instead of one per item
let globalTimerId: ReturnType<typeof setInterval> | null = null;
const timerListeners = new Set<() => void>();

function startGlobalTimer() {
  if (globalTimerId) return;
  globalTimerId = setInterval(() => {
    timerListeners.forEach(fn => fn());
  }, 5000); // Update every 5s instead of 1s (much better performance)
}

function stopGlobalTimer() {
  if (timerListeners.size === 0 && globalTimerId) {
    clearInterval(globalTimerId);
    globalTimerId = null;
  }
}

function useCountdown(endAt: string) {
  const [label, setLabel] = useState('');
  
  useEffect(() => {
    const calc = () => {
      const diff = new Date(endAt).getTime() - Date.now();
      if (diff <= 0) { setLabel('Ended'); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      if (h > 23) setLabel(`${Math.floor(h / 24)}d ${h % 24}h`);
      else setLabel(`${h}h ${m}m ${s}s`);
    };
    calc();
    timerListeners.add(calc);
    startGlobalTimer();
    return () => { timerListeners.delete(calc); stopGlobalTimer(); };
  }, [endAt]);
  
  return label;
}

const TickerItem = memo(function TickerItem({ auction, onClick }: { auction: TickerAuction; onClick: () => void }) {
  const countdown = useCountdown(auction.end_at);
  const handleClick = useCallback(() => onClick(), [onClick]);
  
  return (
    <button
      onClick={handleClick}
      className="inline-flex items-center gap-3 shrink-0 px-5 py-2.5 border-r border-white/10 hover:bg-white/5 transition-colors"
    >
      <div className="flex items-center gap-1.5">
        <Gavel className="w-3 h-3 text-primary shrink-0" />
        <span className="text-white/90 text-xs font-medium whitespace-nowrap">
          {auction.year} {auction.make} {auction.model}
        </span>
      </div>
      <div className="flex items-center gap-1 text-xs">
        <span className="text-primary font-semibold">{formatPakistaniUnit(auction.current_bid)}</span>
        <span className="text-white/30">·</span>
        <span className="flex items-center gap-1 text-white/50">
          <Timer className="w-3 h-3" />
          {countdown}
        </span>
      </div>
    </button>
  );
});

export default memo(function AuctionTicker() {
  const navigate = useNavigate();
  const [auctions, setAuctions] = useState<TickerAuction[]>([]);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchAuctions = async () => {
      const { data } = await supabase
        .from('auctions')
        .select('id,title,current_bid,end_at,make,model,year')
        .eq('status', 'active')
        .order('end_at', { ascending: true })
        .limit(12);
      if (data) setAuctions(data);
    };
    
    fetchAuctions();
    // Refresh every 30 seconds instead of loading once
    const interval = setInterval(fetchAuctions, 30000);
    return () => clearInterval(interval);
  }, []);

  if (auctions.length === 0) return null;

  // Duplicate for seamless loop
  const items = [...auctions, ...auctions];
  const handleNavigate = useCallback((id: string) => navigate(`/auctions/${id}`), [navigate]);
  const handleViewAll = useCallback(() => navigate('/auctions'), [navigate]);

  return (
    <div className="bg-[#0a0c14] border-b border-white/8 overflow-hidden">
      <div className="flex items-stretch">
        {/* Label */}
        <div className="flex items-center gap-2 px-4 py-2.5 bg-primary shrink-0 z-10">
          <span className="text-white text-xs font-bold tracking-widest uppercase whitespace-nowrap">Live Auctions</span>
          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
        </div>
        {/* Scrolling track */}
        <div className="overflow-hidden flex-1 min-w-0">
          <div
            ref={trackRef}
            className="flex"
            style={{
              animation: 'ticker-scroll 40s linear infinite',
              width: 'max-content',
            }}
          >
            {items.map((a, i) => (
              <TickerItem key={`${a.id}-${i}`} auction={a} onClick={() => handleNavigate(a.id)} />
            ))}
          </div>
        </div>
        {/* CTA */}
        <button
          onClick={handleViewAll}
          className="px-4 py-2.5 text-xs text-primary hover:text-white font-semibold tracking-wide shrink-0 border-l border-white/10 whitespace-nowrap hover:bg-white/5 transition-colors"
        >
          View All →
        </button>
      </div>
    </div>
  );
})
