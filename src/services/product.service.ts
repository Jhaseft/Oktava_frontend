import { api } from './api';
import { cldUrl, IMG } from '@/src/lib/cloudinary';
import type { Product, Category } from '@/src/types/product.types';

// Optimiza las URLs de Cloudinary al salir del servicio, para que TODA la app
// (cards, detalle, opciones) reciba imágenes livianas sin tocar cada componente.
// Un solo ancho por producto → la misma URL se reusa en card y detalle (expo-image
// la cachea una sola vez).
function optimizeProduct(p: Product): Product {
  return {
    ...p,
    imageUrl: cldUrl(p.imageUrl, IMG.detail) ?? p.imageUrl,
    optionGroups: p.optionGroups?.map((g) => ({
      ...g,
      options: g.options?.map((o) => ({
        ...o,
        imageUrl: cldUrl(o.imageUrl, IMG.option) ?? o.imageUrl,
      })),
    })),
  };
}

function optimizeCategory(c: Category): Category {
  return { ...c, imageUrl: cldUrl(c.imageUrl, IMG.card) ?? c.imageUrl };
}

export const productService = {
  getCategories: async (): Promise<Category[]> =>
    (await api.get<Category[]>('/categories')).map(optimizeCategory),
  getProducts: async (): Promise<Product[]> =>
    (await api.get<Product[]>('/products')).map(optimizeProduct),
  getProductById: async (id: string): Promise<Product> =>
    optimizeProduct(await api.get<Product>(`/products/${id}`)),
};
