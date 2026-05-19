import { useState, useEffect } from 'react';
import { supabase } from '@/db/supabase';
import type { CarBrand, CarModel, CarVariant } from '@/types/types';

interface UseCarMakeDataReturn {
  brands: CarBrand[];
  models: CarModel[];
  variants: CarVariant[];
  loadingBrands: boolean;
  loadingModels: boolean;
  loadingVariants: boolean;
  setSelectedBrandId: (id: string | null) => void;
  setSelectedModelId: (id: string | null) => void;
  selectedBrandId: string | null;
  selectedModelId: string | null;
}

export function useCarMakeData(
  initialBrandId?: string | null,
  initialModelId?: string | null,
): UseCarMakeDataReturn {
  const [brands, setBrands] = useState<CarBrand[]>([]);
  const [models, setModels] = useState<CarModel[]>([]);
  const [variants, setVariants] = useState<CarVariant[]>([]);
  const [loadingBrands, setLoadingBrands] = useState(true);
  const [loadingModels, setLoadingModels] = useState(false);
  const [loadingVariants, setLoadingVariants] = useState(false);
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(initialBrandId ?? null);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(initialModelId ?? null);

  // Load brands once
  useEffect(() => {
    supabase
      .from('car_brands')
      .select('*')
      .order('sort_order')
      .then(({ data }) => {
        if (data) setBrands(data);
        setLoadingBrands(false);
      });
  }, []);

  // Load models when brand changes
  useEffect(() => {
    if (!selectedBrandId) {
      setModels([]);
      setVariants([]);
      return;
    }
    setLoadingModels(true);
    setModels([]);
    setVariants([]);
    supabase
      .from('car_models')
      .select('*')
      .eq('brand_id', selectedBrandId)
      .order('name')
      .then(({ data }) => {
        if (data) setModels(data);
        setLoadingModels(false);
      });
  }, [selectedBrandId]);

  // Load variants when model changes
  useEffect(() => {
    if (!selectedModelId) {
      setVariants([]);
      return;
    }
    setLoadingVariants(true);
    setVariants([]);
    supabase
      .from('car_variants')
      .select('*')
      .eq('model_id', selectedModelId)
      .order('name')
      .then(({ data }) => {
        if (data) setVariants(data);
        setLoadingVariants(false);
      });
  }, [selectedModelId]);

  return {
    brands,
    models,
    variants,
    loadingBrands,
    loadingModels,
    loadingVariants,
    setSelectedBrandId,
    setSelectedModelId,
    selectedBrandId,
    selectedModelId,
  };
}
