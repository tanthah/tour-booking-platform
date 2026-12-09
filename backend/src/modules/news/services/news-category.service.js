const ArticleCategory = require('../models/articleCategory.model');
const { createUniqueSlug } = require('../../../common/utils/slugify.util');
const { buildSafeRegex } = require('../../../common/utils/regex.util');

const DEFAULT_CATEGORIES = [
  { name: 'Điểm tham quan', description: 'Khám phá các danh lam thắng cảnh và địa điểm nổi tiếng' },
  { name: 'Khách sạn & Resort', description: 'Gợi ý nơi lưu trú sang trọng, tiện nghi và phù hợp ngân sách' },
  { name: 'Cẩm nang du lịch', description: 'Kinh nghiệm, mẹo hữu ích và lịch trình du lịch chi tiết' },
  { name: 'Văn hóa – Ẩm thực', description: 'Trải nghiệm phong vị ẩm thực đặc sắc và nét đẹp văn hóa địa phương' },
];

class NewsCategoryService {
  async ensureDefaultCategories() {
    const count = await ArticleCategory.countDocuments({ deleted_at: null });
    if (count === 0) {
      for (const cat of DEFAULT_CATEGORIES) {
        const slug = await createUniqueSlug(ArticleCategory, cat.name);
        await ArticleCategory.create({ ...cat, slug });
      }
    }
  }

  async createCategory(data) {
    const existing = await ArticleCategory.findOne({ name: data.name.trim(), deleted_at: null });
    if (existing) {
      const error = new Error('Tên danh mục đã tồn tại trong hệ thống');
      error.statusCode = 409;
      throw error;
    }

    const slug = await createUniqueSlug(ArticleCategory, data.name);
    const category = new ArticleCategory({
      name: data.name.trim(),
      slug,
      description: data.description || '',
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
    });

    await category.save();
    return category;
  }

  async getAllCategories(queryParams = {}) {
    await this.ensureDefaultCategories();
    const { page = 1, limit = 20, status, search } = queryParams;

    const filter = { deleted_at: null };
    if (status === 'active') filter.is_active = true;
    if (status === 'inactive') filter.is_active = false;
    if (search && search.trim()) {
      const safeRegex = buildSafeRegex(search.trim());
      if (safeRegex) filter.name = safeRegex;
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.max(1, Math.min(100, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [categories, total, summaryAgg] = await Promise.all([
      ArticleCategory.find(filter)
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      ArticleCategory.countDocuments(filter),
      ArticleCategory.aggregate([
        { $match: { deleted_at: null } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $eq: ['$is_active', true] }, 1, 0] } },
            inactive: { $sum: { $cond: [{ $eq: ['$is_active', false] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const rawSummary = summaryAgg[0] || {};
    const summary = {
      total: rawSummary.total || 0,
      active: rawSummary.active || 0,
      inactive: rawSummary.inactive || 0,
    };

    return {
      categories,
      summary,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    };
  }

  async getActiveCategories() {
    await this.ensureDefaultCategories();
    return ArticleCategory.find({ is_active: true, deleted_at: null })
      .sort({ created_at: -1 })
      .lean();
  }

  async getCategoryById(id) {
    const category = await ArticleCategory.findOne({ _id: id, deleted_at: null });
    if (!category) {
      const error = new Error('Không tìm thấy danh mục');
      error.statusCode = 404;
      throw error;
    }
    return category;
  }

  async updateCategory(id, data) {
    const category = await this.getCategoryById(id);

    if (data.name && data.name.trim() !== category.name) {
      const existing = await ArticleCategory.findOne({
        _id: { $ne: id },
        name: data.name.trim(),
        deleted_at: null,
      });
      if (existing) {
        const error = new Error('Tên danh mục đã tồn tại');
        error.statusCode = 409;
        throw error;
      }
      category.name = data.name.trim();
      category.slug = await createUniqueSlug(ArticleCategory, data.name.trim(), id);
    }

    if (data.description !== undefined) category.description = data.description;
    if (data.is_active !== undefined) category.is_active = Boolean(data.is_active);

    await category.save();
    return category;
  }

  async toggleCategoryStatus(id, isActive) {
    const category = await this.getCategoryById(id);
    category.is_active = isActive !== undefined ? Boolean(isActive) : !category.is_active;
    await category.save();
    return category;
  }

  async deleteCategory(id) {
    const category = await this.getCategoryById(id);
    category.deleted_at = new Date();
    await category.save();
    return { success: true };
  }
}

module.exports = new NewsCategoryService();
