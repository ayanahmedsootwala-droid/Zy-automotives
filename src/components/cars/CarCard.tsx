import React, { useState, memo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Fuel, Gauge, Settings2, MapPin, CheckCircle, GitCompare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import LazyImage from '@/components/common/LazyImage';
import { cn } from '@/lib/utils';
import type { Car } from '@/types/types';
import { useAuth } from '@/contexts/AuthContext';
import { useCompare } from '@/contexts/CompareContext';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

interface CarCardProps {
  car: Car;
  isWishlisted?: boolean;
  onWishlistChange?: (carId: string, added: boolean) => void;
  variant?: 'grid' | 'list';
}

const fuelLabels: Record<string, string> = {
  petrol: 'Petrol', diesel: 'Diesel', hybrid: 'Hybrid',
  electric: 'Electric', cng: 'CNG', lpg: 'LPG',
};

const transmissionLabels: Record<string, string> = {
  automatic: 'Auto', manual: 'Manual', cvt: 'CVT', dct: 'DCT',
};

export function formatPrice(price: number): string {
  if (price >= 10000000) return `PKR ${(price / 10000000).toFixed(1)} Crore`;
  if (price >= 100000) return `PKR ${(price / 100000).toFixed(1)} Lac`;
  return `PKR ${price.toLocaleString()}`;
}

function CarCard({ car, isWishlisted = false, onWishlistChange, variant = 'grid' }: CarCardProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { addToCompare, removeFromCompare, isComparing } = useCompare();
  const [wishlisted, setWishlisted] = useState(isWishlisted);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  const handleWishlist = useCallback(async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) { toast.error('Please sign in to save cars'); navigate('/auth'); return; }
    setWishlistLoading(true);
    if (wishlisted) {
      const { error } = await supabase.from('wishlists').delete()
        .eq('user_id', user.id).eq('car_id', car.id);
      if (!error) { setWishlisted(false); onWishlistChange?.(car.id, false); toast.success('Removed from wishlist'); }
    } else {
      const { error } = await supabase.from('wishlists').insert({ user_id: user.id, car_id: car.id });
      if (!error) { setWishlisted(true); onWishlistChange?.(car.id, true); toast.success('Added to wishlist'); }
    }
    setWishlistLoading(false);
  }, [user, car.id, wishlisted, onWishlistChange, navigate]);

  const handleCompare = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isComparing(car.id)) {
      removeFromCompare(car.id);
      toast.success('Removed from compare');
    } else {
      const added = addToCompare(car);
      if (!added) toast.error('Compare list full — max 3 cars');
      else toast.success('Added to compare');
    }
  }, [car.id, isComparing, addToCompare, removeFromCompare]);

  const image = car.images?.[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=600&q=80';

  if (variant === 'list') {
    const isSold = car.status === 'sold';
    return (
      <Link to={`/cars/${car.id}`} className="block group">
        <div className={cn(
          'flex border border-border rounded-xl overflow-hidden bg-card transition-all duration-200',
          isSold ? 'grayscale opacity-70' : 'card-hover hover:shadow-hover hover:border-primary/30'
        )}>
          {/* Image */}
          <div className="relative w-44 md:w-64 shrink-0 overflow-hidden">
            <div className="aspect-[4/3] md:aspect-auto md:h-full">
              <LazyImage
                src={image}
                alt={car.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            {car.is_featured && !isSold && (
              <Badge className="absolute top-2 left-2 bg-primary text-primary-foreground text-xs">Featured</Badge>
            )}
            {isSold && (
              <div className="absolute inset-0 bg-foreground/50 flex items-center justify-center">
                <Badge variant="destructive" className="text-sm font-bold tracking-widest">SOLD</Badge>
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0 p-4 md:p-5 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-start justify-between gap-2 mb-1">
                <h3 className="font-semibold text-sm md:text-base text-foreground leading-snug group-hover:text-primary transition-colors text-balance line-clamp-2">
                  {car.title}
                </h3>
                <button
                  onClick={handleWishlist}
                  disabled={wishlistLoading}
                  className="shrink-0 p-1.5 rounded-lg hover:bg-muted transition-colors"
                  title={wishlisted ? 'Remove from wishlist' : 'Save car'}
                >
                  <Heart className={cn('w-4 h-4 transition-colors', wishlisted ? 'fill-primary text-primary' : 'text-muted-foreground')} />
                </button>
              </div>

              <div className="text-xl md:text-2xl font-bold text-primary leading-none">
                {formatPrice(car.price)}
                {car.is_negotiable && (
                  <span className="text-xs font-normal text-muted-foreground ml-1.5">(Negotiable)</span>
                )}
              </div>
            </div>

            {/* Specs row */}
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Fuel className="w-3.5 h-3.5 shrink-0" />{fuelLabels[car.fuel_type] || car.fuel_type}
              </span>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Gauge className="w-3.5 h-3.5 shrink-0" />{(car.mileage || 0).toLocaleString()} km
              </span>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Settings2 className="w-3.5 h-3.5 shrink-0" />{transmissionLabels[car.transmission] || car.transmission}
              </span>
              {car.registration_city && (
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />{car.registration_city}
                </span>
              )}
            </div>

            {/* Footer row */}
            <div className="flex items-center justify-between pt-3 border-t border-border">
              <div className="flex gap-1.5 flex-wrap">
                {car.is_certified && (
                  <Badge variant="secondary" className="text-xs gap-1">
                    <CheckCircle className="w-3 h-3" />Certified
                  </Badge>
                )}
                <Badge variant="secondary" className="text-xs">{car.year}</Badge>
                <Badge variant="secondary" className="text-xs capitalize">{car.assembly}</Badge>
              </div>

              {/* Compare button */}
              <button
                onClick={handleCompare}
                className={cn(
                  'flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-md border transition-all',
                  isComparing(car.id)
                    ? 'bg-primary/10 border-primary/30 text-primary'
                    : 'border-border text-muted-foreground hover:border-primary/30 hover:text-primary'
                )}
                title={isComparing(car.id) ? 'Remove from compare' : 'Compare'}
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isComparing(car.id) ? 'Added' : 'Compare'}</span>
              </button>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link to={`/cars/${car.id}`} className="block group h-full">
      <div className={cn(
        'border border-border rounded-xl overflow-hidden bg-card h-full flex flex-col relative transition-all duration-200',
        car.status === 'sold' ? 'grayscale opacity-70' : 'card-hover hover:shadow-hover hover:border-primary/30'
      )}>
        {/* Image */}
        <div className="relative aspect-[4/3] overflow-hidden">
          <LazyImage
            src={image}
            alt={car.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {/* Sold overlay */}
          {car.status === 'sold' && (
            <div className="absolute inset-0 bg-foreground/40 flex items-center justify-center">
              <span className="text-white font-bold text-lg tracking-widest uppercase border-2 border-white/80 px-4 py-1.5 rounded">SOLD</span>
            </div>
          )}
          {/* Badges */}
          {car.status !== 'sold' && (
            <div className="absolute top-2 left-2 flex flex-col gap-1">
              {car.is_featured && <Badge className="bg-primary text-primary-foreground text-xs">Featured</Badge>}
              {car.is_certified && <Badge className="bg-foreground text-background text-xs gap-1"><CheckCircle className="w-3 h-3" />Certified</Badge>}
              {car.status === 'reserved' && <Badge className="bg-warning text-warning-foreground text-xs">Reserved</Badge>}
            </div>
          )}
          {/* Top-right action buttons — hidden for sold */}
          {car.status !== 'sold' && (
            <div className="absolute top-2 right-2 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-all">
              <button
                onClick={handleWishlist}
                disabled={wishlistLoading}
                className="w-8 h-8 rounded-full bg-background/85 backdrop-blur-sm flex items-center justify-center hover:bg-background shadow-sm transition-all"
                title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <Heart className={cn('w-4 h-4 transition-colors', wishlisted ? 'fill-primary text-primary' : 'text-foreground')} />
              </button>
              <button
                onClick={handleCompare}
                className={cn(
                  'w-8 h-8 rounded-full backdrop-blur-sm flex items-center justify-center shadow-sm transition-all',
                  isComparing(car.id)
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'bg-background/85 hover:bg-background text-foreground'
                )}
                title={isComparing(car.id) ? 'Remove from compare' : 'Add to compare'}
              >
                <GitCompare className="w-4 h-4" />
              </button>
            </div>
          )}
          {/* Year badge */}
          <div className="absolute bottom-2 right-2">
            <Badge variant="secondary" className="bg-background/85 backdrop-blur-sm text-xs font-semibold">{car.year}</Badge>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 flex flex-col flex-1">
          <h3 className="font-semibold text-sm text-foreground line-clamp-1 group-hover:text-primary transition-colors text-balance mb-1">
            {car.title}
          </h3>

          <div className="text-lg font-bold text-primary">
            {formatPrice(car.price)}
            {car.is_negotiable && <span className="text-xs font-normal text-muted-foreground ml-1">(Neg)</span>}
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-3">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Fuel className="w-3 h-3 shrink-0" />{fuelLabels[car.fuel_type]}
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Settings2 className="w-3 h-3 shrink-0" />{transmissionLabels[car.transmission]}
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Gauge className="w-3 h-3 shrink-0" />{(car.mileage || 0).toLocaleString()} km
            </span>
            {car.registration_city && (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground truncate">
                <MapPin className="w-3 h-3 shrink-0" />{car.registration_city}
              </span>
            )}
          </div>

          <div className="mt-auto pt-3 flex items-center justify-between">
            <div className="flex gap-1 flex-wrap">
              <Badge variant="secondary" className="text-xs capitalize">{car.assembly}</Badge>
              {car.condition === 'new' && <Badge variant="secondary" className="text-xs">New</Badge>}
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default memo(CarCard, (prev, next) => {
  // Custom comparison: only re-render if car data or variant changes
  return (
    prev.car.id === next.car.id &&
    prev.car.status === next.car.status &&
    prev.car.price === next.car.price &&
    prev.isWishlisted === next.isWishlisted &&
    prev.variant === next.variant
  );
});
