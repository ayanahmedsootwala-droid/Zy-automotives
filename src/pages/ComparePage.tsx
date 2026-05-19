import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GitCompare, X, Plus, Check, Minus, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Header from '@/components/layouts/Header';
import Footer from '@/components/layouts/Footer';
import { useCompare } from '@/contexts/CompareContext';
import { formatPrice } from '@/components/cars/CarCard';
import { cn } from '@/lib/utils';

const SPEC_ROWS = [
  { key: 'price', label: 'Price', format: (v: unknown) => formatPrice(v as number) },
  { key: 'year', label: 'Year', format: (v: unknown) => String(v) },
  { key: 'mileage', label: 'Mileage', format: (v: unknown) => v ? `${(v as number).toLocaleString()} km` : 'N/A' },
  { key: 'fuel_type', label: 'Fuel Type', format: (v: unknown) => String(v || 'N/A') },
  { key: 'transmission', label: 'Transmission', format: (v: unknown) => String(v || 'N/A') },
  { key: 'engine_size', label: 'Engine', format: (v: unknown) => String(v || 'N/A') },
  { key: 'body_type', label: 'Body Type', format: (v: unknown) => String(v || 'N/A') },
  { key: 'assembly', label: 'Assembly', format: (v: unknown) => String(v || 'N/A') },
  { key: 'condition', label: 'Condition', format: (v: unknown) => String(v || 'N/A') },
  { key: 'color', label: 'Color', format: (v: unknown) => String(v || 'N/A') },
  { key: 'registration_city', label: 'Registered City', format: (v: unknown) => String(v || 'N/A') },
  { key: 'is_negotiable', label: 'Negotiable', format: (v: unknown) => v ? 'Yes' : 'No' },
  { key: 'is_certified', label: 'Certified', format: (v: unknown) => v ? 'Yes' : 'No' },
];

const ALL_FEATURES = [
  'ABS', 'Air Bags', 'Alloy Wheels', 'GPS Navigation', 'Sunroof', 'Leather Seats',
  'Backup Camera', 'Cruise Control', 'Keyless Entry', 'Push Start', 'Heated Seats',
  'Android Auto', 'Apple CarPlay',
];

function EmptySlot({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-64 border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/40 hover:bg-primary/3 transition-all group" onClick={onAdd}>
      <div className="w-12 h-12 rounded-full border-2 border-dashed border-border group-hover:border-primary/40 flex items-center justify-center mb-3">
        <Plus className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
      </div>
      <p className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">Add a car</p>
      <p className="text-xs text-muted-foreground/60 mt-1">Browse inventory to select</p>
    </div>
  );
}

export default function ComparePage() {
  const navigate = useNavigate();
  const { compareList, removeFromCompare, clearCompare } = useCompare();

  const slots = [
    compareList[0] || null,
    compareList[1] || null,
    compareList[2] || null,
  ];

  const hasCars = compareList.length > 0;

  return (
    <div className="min-h-screen bg-background font-montserrat">
      <Header />

      <div className="pt-16">
        {/* Page header */}
        <div className="bg-secondary/40 border-b border-border py-8">
          <div className="container mx-auto px-4 md:px-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <GitCompare className="w-5 h-5 text-primary" />
                  <h1 className="text-xl md:text-2xl font-bold">Compare Vehicles</h1>
                </div>
                <p className="text-sm text-muted-foreground">Select up to 3 cars and compare their specifications side-by-side.</p>
              </div>
              <div className="flex items-center gap-2">
                {hasCars && (
                  <Button variant="outline" size="sm" onClick={clearCompare} className="h-9 gap-1.5 text-xs">
                    <X className="w-3.5 h-3.5" /> Clear All
                  </Button>
                )}
                <Button size="sm" onClick={() => navigate('/inventory')} className="h-9 gap-1.5 text-xs">
                  Browse Cars <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 md:px-6 py-8">
          {/* Car Slots */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
            {slots.map((car, idx) => (
              <div key={idx} className="h-full">
                {car ? (
                  <div className="border border-border rounded-xl overflow-hidden bg-card shadow-card h-full flex flex-col">
                    <div className="relative aspect-video">
                      <img
                        src={car.images?.[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400&q=70'}
                        alt={car.title}
                        className="w-full h-full object-cover"
                      />
                      <button
                        onClick={() => removeFromCompare(car.id)}
                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-foreground/70 text-white flex items-center justify-center hover:bg-destructive transition-colors"
                        aria-label={`Remove ${car.title}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      {car.is_featured && (
                        <Badge className="absolute top-2 left-2 text-xs bg-primary">Featured</Badge>
                      )}
                    </div>
                    <div className="p-4 flex-1">
                      <h3 className="font-bold text-sm line-clamp-2 mb-1">{car.title}</h3>
                      <p className="text-primary font-bold text-lg">{formatPrice(car.price)}</p>
                      <p className="text-muted-foreground text-xs mt-1">
                        {car.year} · {car.car_brands?.name || ''} · {car.registration_city}
                      </p>
                    </div>
                    <div className="px-4 pb-4">
                      <Button variant="outline" size="sm" className="w-full h-8 text-xs" onClick={() => navigate(`/cars/${car.id}`)}>
                        View Details
                      </Button>
                    </div>
                  </div>
                ) : (
                  <EmptySlot onAdd={() => navigate('/inventory')} />
                )}
              </div>
            ))}
          </div>

          {compareList.length < 2 ? (
            <div className="text-center py-16 border border-dashed border-border rounded-xl">
              <GitCompare className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">Add at least 2 cars to compare</h3>
              <p className="text-muted-foreground text-sm mb-6">Browse our inventory and click the compare button on any vehicle listing.</p>
              <Button onClick={() => navigate('/inventory')} className="gap-2 btn-3d">
                Browse Inventory <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <div className="rounded-xl border border-border overflow-hidden shadow-card">
              {/* Specifications Table */}
              <div className="bg-secondary/50 px-5 py-3.5 border-b border-border">
                <h2 className="font-semibold text-sm">Specifications</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px]">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-left text-xs font-semibold text-muted-foreground px-5 py-3 w-36 whitespace-nowrap">Spec</th>
                      {slots.map((car, idx) => (
                        <th key={idx} className="text-left text-xs font-semibold px-4 py-3 whitespace-nowrap">
                          {car ? (
                            <span className="text-foreground truncate max-w-[120px] inline-block">{car.title.split(' ').slice(0, 3).join(' ')}</span>
                          ) : (
                            <span className="text-muted-foreground/40">—</span>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {SPEC_ROWS.map((row, rowIdx) => {
                      const values = slots.map(car => car ? (car as unknown as Record<string, unknown>)[row.key] : undefined);
                      const formatted = values.map(v => v !== undefined ? row.format(v) : '—');
                      // Highlight best value for price/mileage
                      const isBestPrice = row.key === 'price';
                      const numericVals = slots.map(car => car ? (car as unknown as Record<string, unknown>)[row.key] as number : Infinity);
                      const minVal = Math.min(...numericVals.filter(v => v < Infinity));

                      return (
                        <tr key={row.key} className={cn('border-b border-border', rowIdx % 2 === 0 ? 'bg-background' : 'bg-secondary/20')}>
                          <td className="px-5 py-3 text-xs font-medium text-muted-foreground whitespace-nowrap">{row.label}</td>
                          {slots.map((car, idx) => (
                            <td key={idx} className={cn(
                              'px-4 py-3 text-xs whitespace-nowrap',
                              isBestPrice && car && (car as unknown as Record<string, unknown>)[row.key] === minVal
                                ? 'text-success font-semibold'
                                : 'text-foreground'
                            )}>
                              {formatted[idx]}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Features comparison */}
              <div className="bg-secondary/50 px-5 py-3.5 border-t border-b border-border">
                <h2 className="font-semibold text-sm">Features</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px]">
                  <tbody>
                    {ALL_FEATURES.map((feature, idx) => (
                      <tr key={feature} className={cn('border-b border-border', idx % 2 === 0 ? 'bg-background' : 'bg-secondary/20')}>
                        <td className="px-5 py-2.5 text-xs font-medium text-muted-foreground w-36 whitespace-nowrap">{feature}</td>
                        {slots.map((car, cidx) => {
                          const hasFeature = car?.features?.includes(feature);
                          return (
                            <td key={cidx} className="px-4 py-2.5">
                              {car ? (
                                hasFeature
                                  ? <Check className="w-4 h-4 text-success" />
                                  : <Minus className="w-4 h-4 text-muted-foreground/30" />
                              ) : (
                                <span className="text-muted-foreground/20 text-xs">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}
