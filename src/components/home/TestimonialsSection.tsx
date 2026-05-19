import React, { useEffect, useState } from 'react';
import { Star, Quote } from 'lucide-react';
import { supabase } from '@/db/supabase';
import { cn } from '@/lib/utils';

interface Testimonial {
  id: string;
  customer_name: string;
  customer_photo: string | null;
  text: string;
  rating: number;
  display_order: number;
}

const FALLBACK: Testimonial[] = [
  { id: '1', customer_name: 'Ahmed Raza', customer_photo: null, text: 'Found my dream Toyota Fortuner in under a week. The verification process gave me complete confidence. Best car marketplace in Pakistan!', rating: 5, display_order: 1 },
  { id: '2', customer_name: 'Sara Malik', customer_photo: null, text: 'Sold my Honda Civic at market value within 3 days. The platform attracted serious buyers. Highly recommend for anyone selling.', rating: 5, display_order: 2 },
  { id: '3', customer_name: 'Usman Khan', customer_photo: null, text: 'The auction feature is brilliant. I won a great deal on a 2022 Civic. The bidding process was transparent and fair.', rating: 5, display_order: 3 },
];

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={cn('w-3.5 h-3.5', i < rating ? 'fill-amber-400 text-amber-400' : 'text-white/20')} />
      ))}
    </div>
  );
}

export default function TestimonialsSection() {
  const [items, setItems] = useState<Testimonial[]>(FALLBACK);

  useEffect(() => {
    supabase.from('testimonials').select('*').order('display_order').limit(6).then(({ data }) => {
      if (data && data.length > 0) setItems(data);
    });
  }, []);

  return (
    <section className="py-20 md:py-24 bg-secondary/30 border-y border-border overflow-hidden">
      <div className="container mx-auto px-4 md:px-6">
        {/* Header */}
        <div className="text-center mb-12 opacity-0 intersect:opacity-100 transition duration-700">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="h-px w-6 bg-primary" />
            <span className="text-primary text-xs font-semibold tracking-[0.2em] uppercase">Customer Stories</span>
            <div className="h-px w-6 bg-primary" />
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-balance">What Our Customers Say</h2>
          <p className="text-muted-foreground text-sm mt-2 max-w-md mx-auto">Trusted by thousands of buyers and sellers across Pakistan.</p>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {items.map((t, i) => (
            <div
              key={t.id}
              className={cn(
                'bg-card border border-border rounded-2xl p-6 flex flex-col gap-4 opacity-0 intersect:opacity-100 transition duration-700 hover:border-primary/25 hover:shadow-[0_4px_24px_rgba(0,0,0,0.07)] transition-all',
                i === 0 && 'delay-100',
                i === 1 && 'delay-200',
                i === 2 && 'delay-300',
              )}
            >
              {/* Quote icon */}
              <Quote className="w-5 h-5 text-primary/30" />

              {/* Text */}
              <p className="text-foreground/80 text-sm leading-relaxed flex-1 text-pretty">"{t.text}"</p>

              {/* Footer */}
              <div className="flex items-center gap-3 pt-3 border-t border-border">
                {t.customer_photo ? (
                  <img src={t.customer_photo} alt={t.customer_name} className="w-9 h-9 rounded-full object-cover shrink-0" />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="text-primary font-bold text-sm">{t.customer_name[0]}</span>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{t.customer_name}</p>
                  <StarRating rating={t.rating} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
