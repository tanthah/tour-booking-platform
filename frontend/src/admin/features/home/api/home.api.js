import axiosAdmin from '../../../shared/lib/api-client';

const BANNERS_URL = '/home-banners';
const PAGE_BANNERS_URL = '/page-banners';
const DESTINATIONS_URL = '/featured-destinations';

const homeApi = {
  // ==================== BANNER TRANG CHỦ (NHIỀU ẢNH) ====================
  getBanners: () => axiosAdmin.get(BANNERS_URL),

  createBanner: (payload) => axiosAdmin.post(BANNERS_URL, payload),

  updateBanner: (id, payload) => axiosAdmin.put(`${BANNERS_URL}/${id}`, payload),

  deleteBanner: (id) => axiosAdmin.delete(`${BANNERS_URL}/${id}`),

  // ==================== BANNER CÁC TRANG KHÁC (1 ẢNH/TRANG) ====================
  getPageBanners: () => axiosAdmin.get(PAGE_BANNERS_URL),

  upsertPageBanner: (pageKey, payload) => axiosAdmin.put(`${PAGE_BANNERS_URL}/${pageKey}`, payload),

  deletePageBanner: (pageKey) => axiosAdmin.delete(`${PAGE_BANNERS_URL}/${pageKey}`),

  // ==================== ĐIỂM ĐẾN NỔI BẬT ====================
  getDestinations: () => axiosAdmin.get(DESTINATIONS_URL),

  getDestinationOptions: () => axiosAdmin.get(`${DESTINATIONS_URL}/options`),

  createDestination: (payload) => axiosAdmin.post(DESTINATIONS_URL, payload),

  updateDestination: (id, payload) => axiosAdmin.put(`${DESTINATIONS_URL}/${id}`, payload),

  deleteDestination: (id) => axiosAdmin.delete(`${DESTINATIONS_URL}/${id}`),
};

export default homeApi;
