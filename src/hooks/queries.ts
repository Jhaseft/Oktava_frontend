import { useQuery } from '@tanstack/react-query';
import { productService } from '@/src/services/product.service';
import { bannerService } from '@/src/services/banner.service';

/**
 * Hooks de datos cacheados (React Query). Reemplazan el fetch manual con
 * useState/useEffect: dan caché, dedupe, stale-while-revalidate e invalidación.
 * Las claves (`['products']`, etc.) permiten invalidar con queryClient.invalidateQueries.
 */
export function useCategoriesQuery() {
  return useQuery({ queryKey: ['categories'], queryFn: () => productService.getCategories() });
}

export function useProductsQuery() {
  return useQuery({ queryKey: ['products'], queryFn: () => productService.getProducts() });
}

export function useBannersQuery() {
  return useQuery({ queryKey: ['banners'], queryFn: () => bannerService.getBanners() });
}
