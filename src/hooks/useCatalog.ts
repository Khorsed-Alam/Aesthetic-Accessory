import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { checkIsStaff } from '@/services/admin-product.service';
import {
  fetchAvailableColors,
  fetchBrands,
  fetchCategories,
  fetchProductTags,
} from '@/services/catalog.service';

export function useCategories() {
  return useQuery({
    queryKey: ['catalog', 'categories'],
    queryFn: fetchCategories,
    staleTime: 1000 * 60 * 5,
  });
}

export function useBrands() {
  return useQuery({
    queryKey: ['catalog', 'brands'],
    queryFn: fetchBrands,
    staleTime: 1000 * 60 * 5,
  });
}

export function useProductTags() {
  return useQuery({
    queryKey: ['catalog', 'tags'],
    queryFn: fetchProductTags,
    staleTime: 1000 * 60 * 5,
  });
}

export function useAvailableColors() {
  return useQuery({
    queryKey: ['catalog', 'colors'],
    queryFn: fetchAvailableColors,
    staleTime: 1000 * 60 * 5,
  });
}

export function useIsStaff() {
  const { user, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['auth', 'isStaff', user?.id ?? 'anon'],
    queryFn: checkIsStaff,
    enabled: isAuthenticated && Boolean(user?.id),
    staleTime: 1000 * 60 * 2,
  });
}
