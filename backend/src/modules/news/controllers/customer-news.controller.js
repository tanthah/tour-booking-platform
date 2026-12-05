const newsService = require('../services/news.service');
const newsCategoryService = require('../services/news-category.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

const getActiveCategories = asyncHandler(async (req, res) => {
  const categories = await newsCategoryService.getActiveCategories();
  ApiResponse.success(res, 200, 'Lấy danh sách danh mục hoạt động thành công', categories);
});

const getPublishedArticles = asyncHandler(async (req, res) => {
  const result = await newsService.getPublishedArticles(req.query);
  ApiResponse.success(res, 200, 'Lấy danh sách bài viết thành công', result);
});

const getFeaturedArticles = asyncHandler(async (req, res) => {
  const limit = req.query.limit || 5;
  const articles = await newsService.getFeaturedArticles(limit);
  ApiResponse.success(res, 200, 'Lấy bài viết nổi bật thành công', articles);
});

const getArticleBySlug = asyncHandler(async (req, res) => {
  const article = await newsService.getArticleBySlug(req.params.slug);
  ApiResponse.success(res, 200, 'Lấy bài viết thành công', article);
});

const getRelatedArticles = asyncHandler(async (req, res) => {
  const limit = req.query.limit || 4;
  const articles = await newsService.getRelatedArticles(req.params.slug, limit);
  ApiResponse.success(res, 200, 'Lấy bài viết liên quan thành công', articles);
});

module.exports = {
  getActiveCategories,
  getPublishedArticles,
  getFeaturedArticles,
  getArticleBySlug,
  getRelatedArticles,
};
