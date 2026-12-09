const Category = require('../models/category.model');
const { buildMongoRegexFilter } = require('../../../common/utils/regex.util');
const {
  extractPublicIdFromUrl,
  resolvePublicId,
  cleanupRemovedImages,
  safeDeleteFromCloudinary,
} = require('../../../infrastructure/storage/cloudinary.service');

class CategoryService {
  async createCategory(data) {
    const existing = await Category.findOne({ name: data.name, deleted_at: null });
    if (existing) {
      const error = new Error('Tên danh mục đã tồn tại trong hệ thống');
      error.statusCode = 409;
      throw error;
    }

    if (data.parent_id) {
      const parent = await Category.findOne({ _id: data.parent_id, deleted_at: null });
      if (!parent) {
        const error = new Error('Danh mục cha không tồn tại');
        error.statusCode = 400;
        throw error;
      }
    }

    const categoryData = { ...data };
    if (categoryData.image && !categoryData.image_public_id) {
      categoryData.image_public_id = extractPublicIdFromUrl(categoryData.image) || '';
    }

    const category = new Category(categoryData);
    await category.save();
    return category;
  }

  async getAllCategories(queryParams) {
    const { page = 1, limit = 10, status, search, sort } = queryParams;

    const filter = { deleted_at: null };
    if (status) filter.status = status;
    const safeSearch = buildMongoRegexFilter(search);
    if (safeSearch) {
      filter.name = safeSearch;
    }

    const sortOption =
      sort === 'name_asc' ? { name: 1 } :
      sort === 'name_desc' ? { name: -1 } :
      sort === 'position' ? { position: 1 } :
      { created_at: -1 };

    const skip = (Number(page) - 1) * Number(limit);
    const [categories, total, summaryAgg] = await Promise.all([
      Category.find(filter)
        .populate('parent_id', 'name')
        .sort(sortOption)
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Category.countDocuments(filter),
      Category.aggregate([
        { $match: { deleted_at: null } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $eq: ['$status', 'ACTIVE'] }, 1, 0] } },
            inactive: { $sum: { $cond: [{ $eq: ['$status', 'INACTIVE'] }, 1, 0] } },
            root: { $sum: { $cond: [{ $eq: [{ $ifNull: ['$parent_id', null] }, null] }, 1, 0] } },
            child: { $sum: { $cond: [{ $ne: [{ $ifNull: ['$parent_id', null] }, null] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const rawSummary = summaryAgg[0] || {};
    const summary = {
      total: rawSummary.total || 0,
      active: rawSummary.active || 0,
      inactive: rawSummary.inactive || 0,
      root: rawSummary.root || 0,
      child: rawSummary.child || 0,
    };

    return {
      categories,
      summary,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    };
  }

  async getActiveCategories() {
    return Category.find({ status: 'ACTIVE', deleted_at: null })
      .select('name slug code parent_id position')
      .populate('parent_id', 'name')
      .sort({ position: 1, name: 1 })
      .lean();
  }

  async getActiveCategoriesWithParent() {
    return Category.find({ status: 'ACTIVE', deleted_at: null })
      .select('name slug code parent_id position')
      .populate('parent_id', 'name slug code')
      .sort({ position: 1, name: 1 })
      .lean();
  }

  async findActiveCategoryById(categoryId) {
    if (!categoryId) return null;
    return Category.findOne({ _id: categoryId, deleted_at: null }).lean();
  }

  async getCategoryById(categoryId) {
    const category = await Category.findOne({ _id: categoryId, deleted_at: null })
      .populate('parent_id', 'name')
      .lean();
    if (!category) {
      const error = new Error('Danh mục không tồn tại');
      error.statusCode = 404;
      throw error;
    }
    return category;
  }

  async updateCategory(categoryId, updateData) {
    const category = await Category.findOne({ _id: categoryId, deleted_at: null });
    if (!category) {
      const error = new Error('Danh mục không tồn tại');
      error.statusCode = 404;
      throw error;
    }

    if (updateData.name && updateData.name !== category.name) {
      const existing = await Category.findOne({
        name: updateData.name,
        deleted_at: null,
        _id: { $ne: categoryId },
      });
      if (existing) {
        const error = new Error('Tên danh mục đã tồn tại trong hệ thống');
        error.statusCode = 409;
        throw error;
      }
    }

    if (updateData.parent_id) {
      if (updateData.parent_id.toString() === categoryId.toString()) {
        const error = new Error('Danh mục cha không thể là chính nó');
        error.statusCode = 400;
        throw error;
      }
      const parent = await Category.findOne({ _id: updateData.parent_id, deleted_at: null });
      if (!parent) {
        const error = new Error('Danh mục cha không tồn tại');
        error.statusCode = 400;
        throw error;
      }
    }

    const oldImageEntries = [{ url: category.image, public_id: category.image_public_id }];

    const allowedFields = ['name', 'parent_id', 'position', 'image', 'image_public_id', 'description', 'status'];
    const filteredData = {};
    Object.keys(updateData).forEach((key) => {
      if (allowedFields.includes(key)) {
        filteredData[key] = updateData[key];
      }
    });

    if (
      filteredData.image !== undefined &&
      filteredData.image !== category.image &&
      filteredData.image_public_id === undefined
    ) {
      filteredData.image_public_id = extractPublicIdFromUrl(filteredData.image) || '';
    }

    Object.assign(category, filteredData);
    await category.save();

    const newImageEntries = [{ url: category.image, public_id: category.image_public_id }];
    await cleanupRemovedImages(oldImageEntries, newImageEntries);

    return category;
  }

  async softDeleteCategory(categoryId) {
    const category = await Category.findOne({ _id: categoryId, deleted_at: null });
    if (!category) {
      const error = new Error('Danh mục không tồn tại');
      error.statusCode = 404;
      throw error;
    }

    const childCount = await Category.countDocuments({
      parent_id: categoryId,
      deleted_at: null,
    });
    if (childCount > 0) {
      const error = new Error('Không thể xóa danh mục đang có danh mục con');
      error.statusCode = 400;
      throw error;
    }

    category.deleted_at = new Date();
    await category.save();

    const oldPublicId = resolvePublicId(category.image, category.image_public_id);
    if (oldPublicId) {
      await safeDeleteFromCloudinary(oldPublicId);
    }

    return { message: 'Xóa danh mục thành công' };
  }
}

module.exports = new CategoryService();
