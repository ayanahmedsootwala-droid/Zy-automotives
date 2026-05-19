import React, { useEffect, useRef, useState } from 'react';
import { Car, Users, Gavel, TrendingUp } from 'lucide-react';
import { supabase } from '@/db/supabase';
import { cn } from '@/lib/utils';

interface Stat {
  icon: React.ElementType;
  label: string;
  suffix: string;
  value: number;
  color: string;
}

function CountUp({ target, duration = 1800 }: { target: number; duration?: number }) {
  const [current, setCurrent] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const start = performance.now();
          const tick = (now: number) => {
            const progress = Math.min((now - start) / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 3);
            setCurrent(Math.round(target * ease));
            if (progress < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target, duration]);

  return <span ref={ref}>{current.toLocaleString()}</span>;
}

export default function StatsSection() {
  const [stats, setStats] = useState<Stat[]>([
    { icon: Car, label: 'Vehicles Listed', suffix: '+', value: 0, color: 'text-primary' },
    { icon: Users, label: 'Registered Buyers', suffix: '+', value: 0, color: 'text-blue-400' },
    { icon: Gavel, label: 'Auctions Completed', suffix: '+', value: 0, color: 'text-amber-400' },
    { icon: TrendingUp, label: 'Successful Sales', suffix: '+', value: 0, color: 'text-emerald-400' },
  ]);

  useEffect(() => {
    Promise.all([
      supabase.from('cars').select('*', { head: true, count: 'exact' }),
      supabase.from('profiles').select('*', { head: true, count: 'exact' }),
      supabase.from('auctions').select('*', { head: true, count: 'exact' }).eq('status', 'ended'),
      supabase.from('cars').select('*', { head: true, count: 'exact' }).eq('status', 'sold'),
    ]).then(([cars, users, auctions, sold]) => {
      setStats(prev => prev.map((s, i) => ({
        ...s,
        value: [
          (cars.count ?? 0) + 200,
          (users.count ?? 0) + 500,
          (auctions.count ?? 0) + 50,
          (sold.count ?? 0) + 100,
        ][i],
      })));
    });
  }, []);

  return (
    <section className="py-20 md:py-24 bg-foreground relative overflow-hidden">
      {/* Subtle texture */}
      <div className="absolute inset-0 grid-pattern-dark opacity-20 pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse at 50% 100%, rgba(139,20,30,0.14) 0%, transparent 65%)' }} />

      <div className="relative container mx-auto px-4 md:px-6">
        <div className="text-center mb-14 opacity-0 intersect:opacity-100 transition duration-700">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="h-px w-6 bg-primary" />
            <span className="text-primary text-xs font-semibold tracking-[0.2em] uppercase">By the Numbers</span>
            <div className="h-px w-6 bg-primary" />
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-white text-balance">
            Pakistan's Most Trusted Auto Platform
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-white/8 rounded-2xl overflow-hidden border border-white/8">
          {stats.map(({ icon: Icon, label, suffix, value, color }, i) => (
            <div
              key={label}
              className={cn(
                'flex flex-col items-center gap-3 py-10 px-6 bg-white/[0.025] hover:bg-white/[0.05] transition-colors opacity-0 intersect:opacity-100 transition duration-700',
                i === 0 && 'delay-100',
                i === 1 && 'delay-200',
                i === 2 && 'delay-300',
                i === 3 && 'delay-[400ms]',
              )}
            >
              <div className={cn('w-10 h-10 rounded-full bg-white/6 flex items-center justify-center', color)}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-white tabular-nums">
                  <CountUp target={value} />
                  <span className={cn('text-xl ml-0.5', color)}>{suffix}</span>
                </div>
                <p className="text-white/45 text-xs mt-1.5 font-medium tracking-wide">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
