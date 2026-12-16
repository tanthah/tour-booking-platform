import axiosClient from '../../../shared/lib/api-client';

const homeApi = {
  getPublicBanners: () => axiosClient.get('/home-banners/public').catch(() => null),

  getPublicDestinations: () => axiosClient.get('/featured-destinations/public').catch(() => null),

  getPublicTours: (category, limit = 8) =>
    axiosClient.get('/tours/public', { params: { category, limit } }),

  getFeaturedArticles: (limit = 4) =>
    axiosClient.get('/articles/featured', { params: { limit } }),

  getLatestReviews: (limit = 3) =>
    axiosClient.get('/reviews/public', { params: { limit } }).catch(() => null),

  subscribeNewsletter: (email) =>
    axiosClient.post('/newsletter/subscribe', { email }),

  /**
   * Tải đồng thời toàn bộ dữ liệu hiển thị cho Trang Chủ
   */
  fetchHomeData: async () => {
    const [bannersRes, destinationsRes, domesticRes, intlRes, articlesRes, reviewsRes] = await Promise.all([
      homeApi.getPublicBanners(),
      homeApi.getPublicDestinations(),
      homeApi.getPublicTours('DOMESTIC', 8),
      homeApi.getPublicTours('INTERNATIONAL', 8),
      homeApi.getFeaturedArticles(4),
      homeApi.getLatestReviews(3),
    ]);

    return {
      banners: Array.isArray(bannersRes?.data) ? bannersRes.data : [],
      featuredDestinations: Array.isArray(destinationsRes?.data) ? destinationsRes.data : [],
      domesticTours: domesticRes?.data?.tours || [],
      internationalTours: intlRes?.data?.tours || [],
      featuredArticles: Array.isArray(articlesRes?.data)
        ? articlesRes.data
        : (articlesRes?.data?.articles || []),
      latestReviews: Array.isArray(reviewsRes?.data?.items)
        ? reviewsRes.data.items
        : (Array.isArray(reviewsRes?.data) ? reviewsRes.data : []),
    };
  },
};

export default homeApi;
