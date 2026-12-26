import { api } from './api';
import { cldUrl, IMG } from '@/src/lib/cloudinary';
import type { Banner } from '@/src/types/banner.types';

export const bannerService = {
  /** GET /banners — banners activos ordenados por sortOrder (asc). */
  getBanners: async (): Promise<Banner[]> => {
    const banners = await api.get<Banner[]>('/banners');
    return banners.map((b) => ({ ...b, imageUrl: cldUrl(b.imageUrl, IMG.banner) ?? b.imageUrl }));
  },
};
