import axiosClient from '../../../shared/lib/api-client';

const newsApi = {
  getPublishedArticles: (params = {}) =>
    axiosClient.get('/articles', { params }),

  getFeaturedArticles: (limit = 5) =>
    axiosClient.get('/articles/featured', { params: { limit } }),

  getArticleBySlug: (slug) =>
    axiosClient.get(`/articles/${slug}`),

  getRelatedArticles: (slug, limit = 4) =>
    axiosClient.get(`/articles/${slug}/related`, { params: { limit } }),

  getActiveCategories: () =>
    axiosClient.get('/articles/categories'),

  getPublicNewsBanner: () =>
    axiosClient.get('/page-banners/public/news').catch(() => null),
};

export default newsApi;
