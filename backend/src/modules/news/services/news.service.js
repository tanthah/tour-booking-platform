const Article = require('../models/article.model');
const ArticleCategory = require('../models/articleCategory.model');
const { createUniqueSlug } = require('../../../common/utils/slugify.util');
const { buildSafeRegex } = require('../../../common/utils/regex.util');
const {
  cleanupRemovedImages,
  deleteImages,
} = require('../../../infrastructure/storage/cloudinary.service');
const {
  normalizeCoverImage,
  normalizeContentImages,
  collectArticleImageEntries,
  assertCuratedSources,
} = require('./news-image.helper');

class NewsService {
  /**
   * Tạo bài viết mới (Admin) — luôn khởi tạo ở trạng thái DRAFT (CRIT-07)
   * và bắt buộc nguồn tham khảo nếu là bài tổng hợp (`curated`).
   */
  async createArticle(data, userId) {
    const sourceType = data.content_source_type || 'original';
    const sources = Array.isArray(data.sources) ? data.sources : [];
    assertCuratedSources(sourceType, sources);

    const slug = await createUniqueSlug(Article, data.title);
    const coverImage = normalizeCoverImage(data.cover_image);

    const article = new Article({
      title: data.title.trim(),
      slug,
      summary: data.summary ? data.summary.trim() : '',
      cover_image: coverImage,
      content: normalizeContentImages(data.content || []),
      content_source_type: sourceType,
      sources,
      category_id: data.category_id,
      tags: Array.isArray(data.tags) ? data.tags.map((t) => String(t).trim()).filter(Boolean) : [],
      related_tour_ids: Array.isArray(data.related_tour_ids) ? data.related_tour_ids : [],
      status: 'DRAFT',
      is_featured: Boolean(data.is_featured),
      created_by: userId,
      published_at: null,
      draft_version: null,
    });

    await article.save();

    return Article.findById(article._id)
      .populate('category_id', 'name slug')
      .populate('created_by', 'full_name email')
      .lean();
  }

  /**
   * Cập nhật bài viết (Admin):
   * - Nếu bài đang PUBLISHED (Q4b): lưu chỉnh sửa vào `draft_version` (trạng thái DRAFT),
   *   giữ nguyên toàn bộ dữ liệu công khai cho tới khi bản chỉnh sửa được duyệt & xuất bản.
   * - Nếu bài chưa xuất bản: cập nhật trực tiếp lên bản chính (chặn tự gán PUBLISHED/APPROVED — CRIT-07).
   */
  async updateArticle(id, data, actorId = null) {
    const article = await Article.findOne({ _id: id, deleted_at: null });
    if (!article) {
      const error = new Error('Không tìm thấy bài viết');
      error.statusCode = 404;
      throw error;
    }

    const oldImageEntries = collectArticleImageEntries(article);

    if (article.status === 'PUBLISHED') {
      const base = article.draft_version || article;
      const nextSourceType = data.content_source_type || base.content_source_type || 'original';
      const nextSources = data.sources !== undefined ? data.sources : base.sources || [];
      assertCuratedSources(nextSourceType, nextSources);

      const nextCover =
        data.cover_image !== undefined
          ? normalizeCoverImage(data.cover_image, base.cover_image)
          : base.cover_image || { url: '', public_id: '', alt: '', caption: '' };

      article.draft_version = {
        title: data.title ? data.title.trim() : base.title,
        summary: data.summary !== undefined ? data.summary.trim() : base.summary || '',
        cover_image: nextCover,
        content:
          data.content !== undefined
            ? normalizeContentImages(data.content)
            : base.content || [],
        content_source_type: nextSourceType,
        sources: Array.isArray(nextSources) ? nextSources : [],
        category_id: data.category_id || base.category_id || article.category_id,
        tags:
          data.tags !== undefined
            ? Array.isArray(data.tags)
              ? data.tags.map((t) => String(t).trim()).filter(Boolean)
              : []
            : base.tags || [],
        related_tour_ids:
          data.related_tour_ids !== undefined
            ? data.related_tour_ids
            : base.related_tour_ids || [],
        is_featured:
          data.is_featured !== undefined ? Boolean(data.is_featured) : Boolean(base.is_featured),
        status: 'DRAFT',
        updated_by: actorId || article.draft_version?.updated_by || null,
        updated_at: new Date(),
        submitted_at: null,
        approved_at: null,
        review_comment: '',
      };

      await article.save();
    } else {
      const nextSourceType = data.content_source_type || article.content_source_type || 'original';
      const nextSources = data.sources !== undefined ? data.sources : article.sources || [];
      assertCuratedSources(nextSourceType, nextSources);

      if (data.title) article.title = data.title.trim();
      if (data.summary !== undefined) article.summary = data.summary.trim();
      if (data.cover_image !== undefined) {
        article.cover_image = normalizeCoverImage(data.cover_image, article.cover_image);
      }
      if (data.content !== undefined) {
        article.content = normalizeContentImages(data.content);
      }
      if (data.content_source_type) article.content_source_type = data.content_source_type;
      if (data.sources !== undefined) article.sources = data.sources;
      if (data.category_id) article.category_id = data.category_id;
      if (data.tags !== undefined) {
        article.tags = Array.isArray(data.tags)
          ? data.tags.map((t) => String(t).trim()).filter(Boolean)
          : [];
      }
      if (data.related_tour_ids !== undefined) article.related_tour_ids = data.related_tour_ids;
      if (data.is_featured !== undefined) article.is_featured = Boolean(data.is_featured);

      // Chặn bypass quy trình kiểm duyệt (CRIT-07)
      if (data.status) {
        if (data.status === 'PUBLISHED') {
          article.status = 'DRAFT';
        } else if (['DRAFT', 'CHANGES_REQUESTED'].includes(data.status)) {
          article.status = data.status;
        }
      }

      await article.save();
    }

    const newImageEntries = collectArticleImageEntries(article);
    await cleanupRemovedImages(oldImageEntries, newImageEntries);

    return Article.findById(article._id)
      .populate('category_id', 'name slug')
      .populate('draft_version.category_id', 'name slug')
      .populate('related_tour_ids', 'title code cover_image original_price sale_price')
      .populate('created_by', 'full_name email')
      .lean();
  }

  /**
   * Lấy danh sách bài viết quản trị (Admin)
   */
  async getAdminArticles(queryParams = {}) {
    const { page = 1, limit = 15, status, category_id, search, sort } = queryParams;

    const filter = { deleted_at: null };
    if (status) filter.status = status;
    if (category_id) filter.category_id = category_id;
    if (search && search.trim()) {
      const safeRegex = buildSafeRegex(search.trim());
      if (safeRegex) {
        filter.$or = [
          { title: safeRegex },
          { summary: safeRegex },
          { 'draft_version.title': safeRegex },
        ];
      }
    }

    const sortOption = sort === 'oldest' ? { created_at: 1 } : { created_at: -1 };
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.max(1, Math.min(100, Number(limit) || 15));
    const skip = (pageNum - 1) * limitNum;

    const [articles, total, statusAgg] = await Promise.all([
      Article.find(filter)
        .populate('category_id', 'name slug')
        .populate('draft_version.category_id', 'name slug')
        .populate('created_by', 'full_name email')
        .populate('assigned_to', 'full_name email')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Article.countDocuments(filter),
      Article.aggregate([
        { $match: { deleted_at: null } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const summary = {
      total: 0,
      published: 0,
      pending_review: 0,
      draft: 0,
      changes_requested: 0,
      approved: 0,
      archived: 0,
    };
    const keyMap = {
      PUBLISHED: 'published',
      PENDING_REVIEW: 'pending_review',
      DRAFT: 'draft',
      CHANGES_REQUESTED: 'changes_requested',
      APPROVED: 'approved',
      ARCHIVED: 'archived',
    };
    statusAgg.forEach((item) => {
      summary.total += item.count;
      const key = keyMap[item._id];
      if (key) summary[key] = item.count;
    });

    return {
      articles,
      summary,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    };
  }

  /**
   * Lấy chi tiết bài viết quản trị (Admin — bao gồm cả draft_version nếu có)
   */
  async getAdminArticleById(id) {
    const article = await Article.findOne({ _id: id, deleted_at: null })
      .populate('category_id', 'name slug')
      .populate('draft_version.category_id', 'name slug')
      .populate('draft_version.updated_by', 'full_name email')
      .populate('draft_version.related_tour_ids', 'title code main_image cover_image original_price sale_price')
      .populate('related_tour_ids', 'title code main_image cover_image original_price sale_price')
      .populate('created_by', 'full_name email')
      .populate('assigned_to', 'full_name email')
      .lean();

    if (!article) {
      const error = new Error('Không tìm thấy bài viết');
      error.statusCode = 404;
      throw error;
    }
    return article;
  }

  /**
   * Xóa mềm bài viết (Admin)
   */
  async deleteArticle(id) {
    const article = await Article.findOne({ _id: id, deleted_at: null });
    if (!article) {
      const error = new Error('Không tìm thấy bài viết');
      error.statusCode = 404;
      throw error;
    }
    article.deleted_at = new Date();
    await article.save();

    const imageTargets = collectArticleImageEntries(article).map(
      (entry) => entry.public_id || entry.url
    );
    await deleteImages(imageTargets);

    return { success: true };
  }

  // ==================== PUBLIC CLIENT QUERIES ====================

  /**
   * Lấy danh sách bài viết đã xuất bản (Public Client — chỉ trả field công khai, loại trừ draft_version)
   */
  async getPublishedArticles(queryParams = {}) {
    const { page = 1, limit = 9, category, search, sort } = queryParams;

    const filter = { status: 'PUBLISHED', deleted_at: null };

    if (category) {
      const catDoc = await ArticleCategory.findOne({
        slug: category,
        deleted_at: null,
      }).select('_id');
      if (catDoc) {
        filter.category_id = catDoc._id;
      }
    }

    if (search && search.trim()) {
      const safeRegex = buildSafeRegex(search.trim());
      if (safeRegex) {
        filter.$or = [
          { title: safeRegex },
          { summary: safeRegex },
          { tags: { $in: [safeRegex] } },
        ];
      }
    }

    let sortOption = { published_at: -1 };
    if (sort === 'popular') sortOption = { view_count: -1, published_at: -1 };
    if (sort === 'oldest') sortOption = { published_at: 1 };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.max(1, Math.min(100, Number(limit) || 9));
    const skip = (pageNum - 1) * limitNum;

    const [articles, total] = await Promise.all([
      Article.find(filter)
        .select('title slug summary cover_image category_id published_at view_count tags')
        .populate('category_id', 'name slug')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Article.countDocuments(filter),
    ]);

    return {
      articles,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    };
  }

  /**
   * Lấy danh sách bài nổi bật
   */
  async getFeaturedArticles(limit = 5) {
    return Article.find({ status: 'PUBLISHED', deleted_at: null })
      .select('title slug summary cover_image category_id published_at view_count')
      .populate('category_id', 'name slug')
      .sort({ is_featured: -1, view_count: -1, published_at: -1 })
      .limit(Number(limit) || 5)
      .lean();
  }

  /**
   * Lấy chi tiết bài viết công khai theo slug (tăng view_count, loại bỏ draft_version)
   */
  async getArticleBySlug(slug) {
    const article = await Article.findOneAndUpdate(
      { slug, status: 'PUBLISHED', deleted_at: null },
      { $inc: { view_count: 1 } },
      { new: true }
    )
      .select('-draft_version')
      .populate('category_id', 'name slug')
      .populate('related_tour_ids', 'title code main_image cover_image original_price sale_price rating total_reviews slug')
      .lean();

    if (!article) {
      const error = new Error('Bài viết không tồn tại hoặc đã gỡ');
      error.statusCode = 404;
      throw error;
    }

    return article;
  }

  /**
   * Lấy các bài viết liên quan cùng danh mục
   */
  async getRelatedArticles(slug, limit = 4) {
    const current = await Article.findOne({ slug, deleted_at: null }).select('_id category_id');
    if (!current) return [];

    return Article.find({
      _id: { $ne: current._id },
      category_id: current.category_id,
      status: 'PUBLISHED',
      deleted_at: null,
    })
      .select('title slug summary cover_image category_id published_at view_count')
      .populate('category_id', 'name slug')
      .sort({ published_at: -1 })
      .limit(Number(limit) || 4)
      .lean();
  }
}

module.exports = new NewsService();
