import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import type { Car } from '@/types/types';

interface CompareContextType {
  compareList: Car[];
  addToCompare: (car: Car) => boolean; // returns false if max reached
  removeFromCompare: (carId: string) => void;
  clearCompare: () => void;
  isComparing: (carId: string) => boolean;
  canCompare: boolean; // true if < 3 cars selected
}

const CompareContext = createContext<CompareContextType | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [compareList, setCompareList] = useState<Car[]>([]);

  const addToCompare = useCallback((car: Car): boolean => {
    if (compareList.length >= 3) return false;
    if (compareList.some(c => c.id === car.id)) return true;
    setCompareList(prev => [...prev, car]);
    return true;
  }, [compareList]);

  const removeFromCompare = useCallback((carId: string) => {
    setCompareList(prev => prev.filter(c => c.id !== carId));
  }, []);

  const clearCompare = useCallback(() => setCompareList([]), []);

  const isComparing = useCallback((carId: string) => compareList.some(c => c.id === carId), [compareList]);

  const canCompare = compareList.length < 3;

  return (
    <CompareContext.Provider value={{ compareList, addToCompare, removeFromCompare, clearCompare, isComparing, canCompare }}>
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used inside CompareProvider');
  return ctx;
}
