import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GitCompare, X, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCompare } from '@/contexts/CompareContext';
import { cn } from '@/lib/utils';
import { formatPrice } from '@/components/cars/CarCard';

export default function CompareBar() {
  const { compareList, removeFromCompare, clearCompare } = useCompare();
  const navigate = useNavigate();

  if (compareList.length === 0) return null;

  return (
    <div className={cn(
      'fixed bottom-0 left-0 right-0 z-40 transition-all duration-300',
      'bg-background/95 backdrop-blur-xl border-t border-border shadow-lift'
    )}>
      <div className="container mx-auto px-4 md:px-6 py-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <GitCompare className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold hidden sm:inline">Compare</span>
            <span className="text-xs text-muted-foreground">({compareList.length}/3)</span>
          </div>

          <div className="flex-1 flex items-center gap-2 overflow-x-auto scroll-thin min-w-0">
            {compareList.map(car => (
              <div
                key={car.id}
                className="flex items-center gap-2 bg-muted rounded-lg px-2.5 py-1.5 shrink-0 max-w-[160px] group"
              >
                {car.images?.[0] && (
                  <img src={car.images[0]} alt={car.title} loading="lazy" className="w-7 h-5 rounded object-cover shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{car.title}</p>
                  <p className="text-xs text-muted-foreground">{formatPrice(car.price)}</p>
                </div>
                <button
                  onClick={() => removeFromCompare(car.id)}
                  className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
                  aria-label={`Remove ${car.title} from compare`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {/* Empty slots */}
            {Array.from({ length: 3 - compareList.length }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-2 border border-dashed border-border rounded-lg px-3 py-1.5 shrink-0 w-32 text-muted-foreground/40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="text-xs">Add car</span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {compareList.length >= 2 && (
              <Button
                size="sm"
                onClick={() => navigate('/compare')}
                className="h-8 text-xs gap-1.5 btn-3d"
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>Compare Now</span>
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={clearCompare}
              className="h-8 text-xs text-muted-foreground hover:text-foreground"
            >
              Clear
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
