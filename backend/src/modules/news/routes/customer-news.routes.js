const express = require('express');
const router = express.Router();
const customerNewsController = require('../controllers/customer-news.controller');
const { listArticlesValidation } = require('../validations/news.validation');
const validate = require('../../../common/middlewares/validate.middleware');

// Danh sách danh mục bài viết đang hoạt động
router.get('/categories', customerNewsController.getActiveCategories);

// Danh sách bài viết nổi bật (theo lượt xem)
router.get('/featured', customerNewsController.getFeaturedArticles);

// Danh sách bài viết đã xuất bản (phân trang, lọc theo danh mục, từ khóa tìm kiếm)
router.get('/', listArticlesValidation, validate, customerNewsController.getPublishedArticles);

// Chi tiết bài viết theo slug
router.get('/:slug', customerNewsController.getArticleBySlug);

// Danh sách bài viết liên quan theo slug
router.get('/:slug/related', customerNewsController.getRelatedArticles);

module.exports = router;
