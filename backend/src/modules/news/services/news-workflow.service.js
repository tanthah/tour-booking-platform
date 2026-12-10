const Article = require('../models/article.model');
const ArticleReview = require('../models/articleReview.model');
const { buildSafeRegex } = require('../../../common/utils/regex.util');
const { cleanupRemovedImages } = require('../../../infrastructure/storage/cloudinary.service');
const { notifyCustomersOnNewsPublished } = require('../events/news.events');
const notificationService = require('../../notifications/services/notification.service');
const EVENTS = require('../../notifications/events/notification.events');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  collectArticleImageEntries,
  assertCuratedSources,
} = require('./news-image.helper');

function isAdminUser(actor) {
  return (
    actor?.role_id?.code === 'admin' ||
    (Array.isArray(actor?.roles) && actor.roles.includes('ADMIN'))
  );
}

function notifyArticleAuthorResult(authorId, actorId, { article, result, title, body }) {
  if (!authorId) return;
  if (actorId && String(authorId) === String(actorId)) return;
  notificationService
    .sendAdminNotification({
      recipientId: authorId,
      eventType: EVENTS.ADMIN_ARTICLE_RESULT,
      title,
      body,
      link: article?._id ? `/admin/articles/edit/${article._id}` : '/admin/articles',
      metadata: {
        articleId: article?._id?.toString() || null,
        result,
      },
    })
    .catch(() => {});
}

function validateArticleReadyForReview(target) {
  if (!target.title || !String(target.title).trim()) {
    const error = new Error('Vui lòng nhập tiêu đề bài viết trước khi gửi duyệt');
    error.statusCode = 400;
    throw error;
  }
  if (!target.summary || !String(target.summary).trim()) {
    const error = new Error('Vui lòng nhập tóm tắt bài viết (Sapo) trước khi gửi duyệt');
    error.statusCode = 400;
    throw error;
  }
  if (!target.cover_image?.url) {
    const error = new Error('Vui lòng tải lên ảnh bìa đại diện trước khi gửi duyệt bài');
    error.statusCode = 400;
    throw error;
  }
  if (!target.category_id) {
    const error = new Error('Vui lòng chọn danh mục bài viết trước khi gửi duyệt');
    error.statusCode = 400;
    throw error;
  }
  if (!Array.isArray(target.content) || target.content.length === 0) {
    const error = new Error('Nội dung bài viết không được để trống khi gửi duyệt');
    error.statusCode = 400;
    throw error;
  }
  assertCuratedSources(target.content_source_type, target.sources);
}

class NewsWorkflowService {
  /**
   * Gửi bài viết (hoặc bản chỉnh sửa `draft_version` của bài đã xuất bản) sang hàng đợi duyệt.
   */
  async submitForReview(articleId, userId) {
    const article = await Article.findOne({ _id: articleId, deleted_at: null });
    if (!article) {
      const error = new Error('Không tìm thấy bài viết');
      error.statusCode = 404;
      throw error;
    }

    const isDraftRevision = article.status === 'PUBLISHED' && Boolean(article.draft_version);

    if (isDraftRevision) {
      if (!['DRAFT', 'CHANGES_REQUESTED'].includes(article.draft_version.status)) {
        const error = new Error(
          'Bản chỉnh sửa chỉ có thể gửi duyệt khi đang ở trạng thái Bản nháp hoặc Cần chỉnh sửa'
        );
        error.statusCode = 400;
        throw error;
      }

      validateArticleReadyForReview({
        ...article.draft_version.toObject?.() || article.draft_version,
        category_id: article.draft_version.category_id || article.category_id,
      });

      article.draft_version.status = 'PENDING_REVIEW';
      article.draft_version.submitted_at = new Date();
      article.draft_version.review_comment = '';
      if (!article.draft_version.updated_by && userId) {
        article.draft_version.updated_by = userId;
      }
      await article.save();
    } else {
      if (!['DRAFT', 'CHANGES_REQUESTED'].includes(article.status)) {
        const error = new Error(
          'Chỉ có thể gửi duyệt bài viết ở trạng thái Bản nháp hoặc Cần chỉnh sửa'
        );
        error.statusCode = 400;
        throw error;
      }

      validateArticleReadyForReview(article);

      article.status = 'PENDING_REVIEW';
      article.submitted_at = new Date();
      article.review_comment = '';
      await article.save();
    }

    await ArticleReview.create({
      article_id: article._id,
      reviewer_id: userId,
      action: 'SUBMITTED',
      comment: isDraftRevision
        ? 'Gửi bản chỉnh sửa của bài đã xuất bản yêu cầu phê duyệt'
        : 'Gửi bài viết yêu cầu phê duyệt',
    });

    // Thông báo realtime cho Admin / Biên tập viên có quyền duyệt bài (HIGH-06)
    notificationService
      .notifyAdminsByPermission(PERMISSIONS.ARTICLE_REVIEW, {
        eventType: EVENTS.ADMIN_ARTICLE_REVIEW,
        excludeUserId: userId,
        metadata: {
          articleId: article._id.toString(),
          title: isDraftRevision ? (article.draft_version?.title || article.title) : article.title,
          isDraftRevision,
        },
      })
      .catch(() => {});

    return this._populateArticle(article._id);
  }

  /**
   * Lấy danh sách hàng đợi duyệt bài (bao gồm bài mới chờ duyệt và bài đã xuất bản có `draft_version` chờ duyệt).
   */
  async getReviewQueue(queryParams = {}) {
    const { page = 1, limit = 15, category_id, search } = queryParams;

    const filter = {
      deleted_at: null,
      $or: [
        { status: 'PENDING_REVIEW' },
        { status: 'PUBLISHED', 'draft_version.status': 'PENDING_REVIEW' },
      ],
    };

    if (category_id) filter.category_id = category_id;
    if (search && search.trim()) {
      const safeRegex = buildSafeRegex(search.trim());
      if (safeRegex) {
        filter.$and = [
          {
            $or: [
              { title: safeRegex },
              { summary: safeRegex },
              { 'draft_version.title': safeRegex },
            ],
          },
        ];
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 15));
    const skip = (pageNum - 1) * limitNum;

    const [articles, total, newArticlesCount, draftRevisionsCount, approvedWaitingCount] =
      await Promise.all([
        Article.find(filter)
          .populate('category_id', 'name slug')
          .populate('draft_version.category_id', 'name slug')
          .populate('created_by', 'full_name email')
          .populate('assigned_to', 'full_name email')
          .sort({ 'draft_version.submitted_at': -1, submitted_at: -1 })
          .skip(skip)
          .limit(limitNum)
          .lean(),
        Article.countDocuments(filter),
        Article.countDocuments({ deleted_at: null, status: 'PENDING_REVIEW' }),
        Article.countDocuments({
          deleted_at: null,
          status: 'PUBLISHED',
          'draft_version.status': 'PENDING_REVIEW',
        }),
        Article.countDocuments({
          deleted_at: null,
          $or: [
            { status: 'APPROVED' },
            { status: 'PUBLISHED', 'draft_version.status': 'APPROVED' },
          ],
        }),
      ]);

    const summary = {
      total_pending: newArticlesCount + draftRevisionsCount,
      new_articles: newArticlesCount,
      draft_revisions: draftRevisionsCount,
      approved_waiting_publish: approvedWaitingCount,
    };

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
   * Phê duyệt bài viết / bản chỉnh sửa — tách nhiệm BR-11 (người soạn không tự duyệt; Admin được miễn).
   */
  async approveArticle(articleId, reviewerOrId, note = '') {
    const reviewerId = reviewerOrId?._id || reviewerOrId;
    const isAdminActor = isAdminUser(reviewerOrId);

    const article = await Article.findOne({ _id: articleId, deleted_at: null });
    if (!article) {
      const error = new Error('Không tìm thấy bài viết');
      error.statusCode = 404;
      throw error;
    }

    const isDraftRevision =
      article.status === 'PUBLISHED' && article.draft_version?.status === 'PENDING_REVIEW';

    const authorId = isDraftRevision
      ? article.draft_version.updated_by || article.created_by
      : article.created_by;

    if (!isAdminActor && authorId && reviewerId && authorId.toString() === reviewerId.toString()) {
      const error = new Error('Người soạn bài không được tự phê duyệt bài viết của chính mình');
      error.statusCode = 403;
      error.errorCode = 'PERMISSION_DENIED';
      throw error;
    }

    if (isDraftRevision) {
      article.draft_version.status = 'APPROVED';
      article.draft_version.approved_at = new Date();
      await article.save();
    } else {
      if (article.status !== 'PENDING_REVIEW') {
        const error = new Error('Chỉ có thể phê duyệt bài viết đang ở trạng thái Chờ duyệt');
        error.statusCode = 400;
        throw error;
      }
      article.status = 'APPROVED';
      article.approved_at = new Date();
      await article.save();
    }

    await ArticleReview.create({
      article_id: article._id,
      reviewer_id: reviewerId,
      action: 'APPROVED',
      comment: note
        ? note.trim()
        : isDraftRevision
          ? 'Đã duyệt bản chỉnh sửa của bài viết'
          : 'Đã duyệt nội dung bài viết',
    });

    notifyArticleAuthorResult(authorId, reviewerId, {
      article,
      result: 'APPROVED',
      title: 'Bài viết đã được phê duyệt',
      body: `Bài viết "${article.title}" đã được duyệt và sẵn sàng xuất bản.`,
    });

    return this._populateArticle(article._id);
  }

  /**
   * Yêu cầu tác giả chỉnh sửa bài viết / bản chỉnh sửa.
   */
  async requestChanges(articleId, reviewerId, comment) {
    if (!comment || !comment.trim()) {
      const error = new Error('Vui lòng nhập lý do / phản hồi cần chỉnh sửa');
      error.statusCode = 400;
      throw error;
    }

    const article = await Article.findOne({ _id: articleId, deleted_at: null });
    if (!article) {
      const error = new Error('Không tìm thấy bài viết');
      error.statusCode = 404;
      throw error;
    }

    const isDraftRevision =
      article.status === 'PUBLISHED' &&
      ['PENDING_REVIEW', 'APPROVED'].includes(article.draft_version?.status);

    if (isDraftRevision) {
      article.draft_version.status = 'CHANGES_REQUESTED';
      article.draft_version.review_comment = comment.trim();
      await article.save();
    } else {
      if (!['PENDING_REVIEW', 'APPROVED'].includes(article.status)) {
        const error = new Error('Bài viết không ở trạng thái Chờ duyệt hoặc Đã duyệt');
        error.statusCode = 400;
        throw error;
      }
      article.status = 'CHANGES_REQUESTED';
      article.review_comment = comment.trim();
      await article.save();
    }

    await ArticleReview.create({
      article_id: article._id,
      reviewer_id: reviewerId,
      action: 'CHANGES_REQUESTED',
      comment: comment.trim(),
    });

    const targetAuthorId = isDraftRevision
      ? article.draft_version?.updated_by || article.created_by
      : article.created_by;
    notifyArticleAuthorResult(targetAuthorId, reviewerId, {
      article,
      result: 'CHANGES_REQUESTED',
      title: 'Bài viết cần chỉnh sửa',
      body: `Bài viết "${article.title}" được yêu cầu chỉnh sửa: ${comment.trim()}`,
    });

    return this._populateArticle(article._id);
  }

  /**
   * Xuất bản bài viết (hoặc đưa `draft_version` đã duyệt lên thay bản công khai).
   * Áp dụng tách nhiệm BR-11, kiểm tra nguồn bài tổng hợp, và phát thông báo tin mới (I.7).
   */
  async publishArticle(articleId, publisherOrId) {
    const publisherId = publisherOrId?._id || publisherOrId;
    const isAdminActor = isAdminUser(publisherOrId);

    const article = await Article.findOne({ _id: articleId, deleted_at: null });
    if (!article) {
      const error = new Error('Không tìm thấy bài viết');
      error.statusCode = 404;
      throw error;
    }

    const isDraftRevision =
      article.status === 'PUBLISHED' && Boolean(article.draft_version);

    const authorId = isDraftRevision
      ? article.draft_version.updated_by || article.created_by
      : article.created_by;

    if (!isAdminActor && authorId && publisherId && authorId.toString() === publisherId.toString()) {
      const error = new Error('Người soạn bài không được tự xuất bản bài viết của chính mình');
      error.statusCode = 403;
      error.errorCode = 'PERMISSION_DENIED';
      throw error;
    }

    const oldImageEntries = collectArticleImageEntries(article);
    const isFirstTimePublish = !article.published_at;

    if (isDraftRevision) {
      if (article.draft_version.status !== 'APPROVED') {
        const error = new Error('Chỉ có thể xuất bản bản chỉnh sửa đã được phê duyệt (APPROVED)');
        error.statusCode = 400;
        throw error;
      }

      const draft = article.draft_version;
      assertCuratedSources(draft.content_source_type, draft.sources);

      // Áp dụng bản chỉnh sửa đã duyệt lên bản công khai và xóa draft_version
      article.title = draft.title || article.title;
      article.summary = draft.summary !== undefined ? draft.summary : article.summary;
      article.cover_image = draft.cover_image || article.cover_image;
      article.content = draft.content !== undefined ? draft.content : article.content;
      article.content_source_type = draft.content_source_type || article.content_source_type;
      article.sources = Array.isArray(draft.sources) ? draft.sources : article.sources;
      article.category_id = draft.category_id || article.category_id;
      article.tags = Array.isArray(draft.tags) ? draft.tags : article.tags;
      article.related_tour_ids = Array.isArray(draft.related_tour_ids)
        ? draft.related_tour_ids
        : article.related_tour_ids;
      article.is_featured = Boolean(draft.is_featured);
      article.approved_at = draft.approved_at || new Date();
      article.draft_version = null;

      await article.save();

      const newImageEntries = collectArticleImageEntries(article);
      await cleanupRemovedImages(oldImageEntries, newImageEntries);
    } else {
      if (article.status !== 'APPROVED') {
        const error = new Error('Chỉ có thể xuất bản bài viết đã được phê duyệt (APPROVED)');
        error.statusCode = 400;
        throw error;
      }

      assertCuratedSources(article.content_source_type, article.sources);

      article.status = 'PUBLISHED';
      if (!article.published_at) {
        article.published_at = new Date();
      }
      await article.save();
    }

    await ArticleReview.create({
      article_id: article._id,
      reviewer_id: publisherId,
      action: 'PUBLISHED',
      comment: isDraftRevision
        ? 'Xuất bản bản chỉnh sửa mới lên hệ thống công khai'
        : 'Xuất bản bài viết lên hệ thống công khai',
    });

    // Gửi thông báo Web tới khách hàng khi bài viết mới được xuất bản lần đầu (I.7)
    if (isFirstTimePublish) {
      notifyCustomersOnNewsPublished(article).catch((err) => {
        console.error('[NewsWorkflow] Notify error:', err.message);
      });
    }

    notifyArticleAuthorResult(authorId, publisherId, {
      article,
      result: 'PUBLISHED',
      title: 'Bài viết đã được xuất bản',
      body: `Bài viết "${article.title}" đã được xuất bản lên trang tin tức TourGo.`,
    });

    return this._populateArticle(article._id);
  }

  /**
   * Bật/tắt trạng thái xuất bản (tương thích PATCH /publish — bắt buộc qua đúng quy trình CRIT-07).
   */
  async togglePublishStatus(articleId, publish, actor = null) {
    const article = await Article.findOne({ _id: articleId, deleted_at: null });
    if (!article) {
      const error = new Error('Không tìm thấy bài viết');
      error.statusCode = 404;
      throw error;
    }

    const nextStatus =
      publish !== undefined
        ? publish
          ? 'PUBLISHED'
          : 'DRAFT'
        : article.status === 'PUBLISHED'
          ? 'DRAFT'
          : 'PUBLISHED';

    if (nextStatus === 'PUBLISHED') {
      return this.publishArticle(articleId, actor);
    }

    article.status = 'DRAFT';
    await article.save();
    return article;
  }

  /**
   * Hủy bỏ bản chỉnh sửa `draft_version` của bài đã xuất bản (giữ nguyên bản công khai).
   */
  async discardDraftVersion(articleId) {
    const article = await Article.findOne({ _id: articleId, deleted_at: null });
    if (!article) {
      const error = new Error('Không tìm thấy bài viết');
      error.statusCode = 404;
      throw error;
    }
    if (!article.draft_version) {
      return this._populateArticle(article._id);
    }

    const oldImageEntries = collectArticleImageEntries(article);
    article.draft_version = null;
    await article.save();

    const newImageEntries = collectArticleImageEntries(article);
    await cleanupRemovedImages(oldImageEntries, newImageEntries);

    return this._populateArticle(article._id);
  }

  async archiveArticle(articleId, adminId) {
    const article = await Article.findOne({ _id: articleId, deleted_at: null });
    if (!article) {
      const error = new Error('Không tìm thấy bài viết');
      error.statusCode = 404;
      throw error;
    }

    article.status = 'ARCHIVED';
    await article.save();

    await ArticleReview.create({
      article_id: article._id,
      reviewer_id: adminId,
      action: 'ARCHIVED',
      comment: 'Lưu trữ bài viết',
    });

    return article;
  }

  async assignArticle(articleId, assignedToId, adminId, note = '') {
    const article = await Article.findOne({ _id: articleId, deleted_at: null });
    if (!article) {
      const error = new Error('Không tìm thấy bài viết');
      error.statusCode = 404;
      throw error;
    }

    article.assigned_to = assignedToId;
    await article.save();

    await ArticleReview.create({
      article_id: article._id,
      reviewer_id: adminId,
      action: 'ASSIGNED',
      comment: note ? note.trim() : 'Phân công nhân viên phụ trách bài viết',
    });

    return this._populateArticle(article._id);
  }

  async unassignArticle(articleId, adminId) {
    const article = await Article.findOne({ _id: articleId, deleted_at: null });
    if (!article) {
      const error = new Error('Không tìm thấy bài viết');
      error.statusCode = 404;
      throw error;
    }

    article.assigned_to = null;
    await article.save();

    await ArticleReview.create({
      article_id: article._id,
      reviewer_id: adminId,
      action: 'UNASSIGNED',
      comment: 'Hủy phân công nhân viên phụ trách',
    });

    return article;
  }

  async getReviewHistory(articleId) {
    return ArticleReview.find({ article_id: articleId })
      .populate('reviewer_id', 'full_name email roles')
      .sort({ created_at: -1 })
      .lean();
  }

  async _populateArticle(articleId) {
    return Article.findById(articleId)
      .populate('category_id', 'name slug')
      .populate('draft_version.category_id', 'name slug')
      .populate('created_by', 'full_name email')
      .populate('assigned_to', 'full_name email')
      .lean();
  }
}

module.exports = new NewsWorkflowService();
