const FeaturedDestination = require('./featuredDestination.model');
const Category = require('../category/category.model');
const Tour = require('../tour/tour.model');
const {
  extractPublicIdFromUrl,
  resolvePublicId,
  cleanupRemovedImages,
  safeDeleteFromCloudinary,
} = require('../../utils/cloudinaryHelper');

const MAX_DESTINATIONS = 10;

const CATEGORY_POPULATE = {
  path: 'category_ref',
  select: 'name slug code parent_id',
  populate: { path: 'parent_id', select: 'name slug code' },
};

class FeaturedDestinationService {
  /**
   * Lấy danh sách điểm đến nổi bật đang bật cho Trang Chủ (tối đa 10 thẻ)
   */
  async getPublicDestinations() {
    return FeaturedDestination.find({ is_active: true })
      .populate(CATEGORY_POPULATE)
      .sort({ sort_order: 1, created_at: -1 })
      .limit(MAX_DESTINATIONS)
      .lean();
  }

  /**
   * Lấy toàn bộ danh sách điểm đến nổi bật cho Admin
   */
  async getAllDestinations() {
    return FeaturedDestination.find({})
      .populate(CATEGORY_POPULATE)
      .sort({ sort_order: 1, created_at: -1 })
      .lean();
  }

  /**
   * Lấy danh sách gợi ý nguồn chọn cho Admin:
   * - Danh mục cha/con đang ACTIVE
   * - Danh sách điểm đến chính (destination_location) đang có trong các Tour ACTIVE
   */
  async getSourceOptions() {
    const [categories, destinationAgg] = await Promise.all([
      Category.find({ status: 'ACTIVE', deleted_at: null })
        .select('name slug code parent_id position')
        .populate('parent_id', 'name slug code')
        .sort({ position: 1, name: 1 })
        .lean(),
      Tour.aggregate([
        { $match: { status: 'ACTIVE', deleted_at: null, destination_location: { $nin: [null, ''] } } },
        {
          $group: {
            _id: '$destination_location',
            count: { $sum: 1 },
            categories: { $addToSet: '$category' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const destinations = destinationAgg.map((item) => ({
      name: item._id,
      count: item.count,
      categories: (item.categories || []).filter(Boolean),
    }));

    return { categories, destinations };
  }

  /**
   * Chuẩn hóa & kiểm tra hợp lệ dữ liệu liên kết theo link_type
   */
  async _validateAndNormalizePayload(data) {
    const linkType = data.link_type || 'CATEGORY';

    if (linkType === 'CATEGORY') {
      const catId = data.category_ref || data.link_value;
      if (!catId) {
        const error = new Error('Vui lòng chọn danh mục Tour liên kết');
        error.statusCode = 400;
        throw error;
      }
      const cat = await Category.findOne({ _id: catId, deleted_at: null }).lean();
      if (!cat) {
        const error = new Error('Danh mục đã chọn không tồn tại');
        error.statusCode = 400;
        throw error;
      }
      return {
        link_type: 'CATEGORY',
        category_ref: cat._id,
        link_value: String(cat._id),
      };
    }

    if (linkType === 'DESTINATION') {
      const destName = String(data.link_value || '').trim();
      if (!destName) {
        const error = new Error('Vui lòng chọn hoặc nhập tên điểm đến chính');
        error.statusCode = 400;
        throw error;
      }
      return {
        link_type: 'DESTINATION',
        category_ref: null,
        link_value: destName,
      };
    }

    if (linkType === 'CUSTOM_URL') {
      const customUrl = String(data.link_value || '').trim();
      if (!customUrl) {
        const error = new Error('Vui lòng nhập đường dẫn tùy chỉnh');
        error.statusCode = 400;
        throw error;
      }
      return {
        link_type: 'CUSTOM_URL',
        category_ref: null,
        link_value: customUrl,
      };
    }

    const error = new Error('Loại liên kết không hợp lệ');
    error.statusCode = 400;
    throw error;
  }

  /**
   * Tạo mục điểm đến nổi bật mới (giới hạn tối đa 10 thẻ đang hiển thị, không tính thẻ ẩn)
   */
  async createDestination(data) {
    const isActive = data.is_active !== undefined ? Boolean(data.is_active) : true;
    if (isActive) {
      const activeCount = await FeaturedDestination.countDocuments({ is_active: true });
      if (activeCount >= MAX_DESTINATIONS) {
        const error = new Error(
          `Chỉ được phép hiển thị tối đa ${MAX_DESTINATIONS} thẻ điểm đến trên trang chủ (không tính thẻ đang ẩn)`
        );
        error.statusCode = 400;
        throw error;
      }
    }

    if (!data.title || !String(data.title).trim()) {
      const error = new Error('Tên hiển thị điểm đến là bắt buộc');
      error.statusCode = 400;
      throw error;
    }
    if (!data.image_url || !String(data.image_url).trim()) {
      const error = new Error('Vui lòng tải lên ảnh đại diện điểm đến');
      error.statusCode = 400;
      throw error;
    }

    const linkData = await this._validateAndNormalizePayload(data);

    const item = new FeaturedDestination({
      title: String(data.title).trim(),
      subtitle: data.subtitle ? String(data.subtitle).trim() : '',
      image_url: String(data.image_url).trim(),
      image_public_id: data.image_public_id || extractPublicIdFromUrl(data.image_url) || '',
      ...linkData,
      sort_order: Number(data.sort_order) || 0,
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
    });

    await item.save();
    return FeaturedDestination.findById(item._id).populate(CATEGORY_POPULATE).lean();
  }

  /**
   * Cập nhật mục điểm đến nổi bật
   */
  async updateDestination(id, updateData) {
    const item = await FeaturedDestination.findById(id);
    if (!item) {
      const error = new Error('Mục điểm đến không tồn tại');
      error.statusCode = 404;
      throw error;
    }

    const oldEntries = [{ url: item.image_url, public_id: item.image_public_id }];

    if (updateData.title !== undefined) item.title = String(updateData.title).trim();
    if (updateData.subtitle !== undefined) item.subtitle = String(updateData.subtitle || '').trim();
    if (updateData.image_url !== undefined) {
      item.image_url = String(updateData.image_url).trim();
      if (updateData.image_public_id !== undefined) {
        item.image_public_id = updateData.image_public_id || '';
      } else {
        item.image_public_id = extractPublicIdFromUrl(item.image_url) || '';
      }
    }
    if (updateData.sort_order !== undefined) item.sort_order = Number(updateData.sort_order) || 0;
    if (updateData.is_active !== undefined) {
      const nextActive = Boolean(updateData.is_active);
      if (nextActive && !item.is_active) {
        const activeCount = await FeaturedDestination.countDocuments({
          is_active: true,
          _id: { $ne: item._id },
        });
        if (activeCount >= MAX_DESTINATIONS) {
          const error = new Error(
            `Đã đạt tối đa ${MAX_DESTINATIONS} thẻ điểm đến đang hiển thị. Vui lòng ẩn bớt thẻ khác trước khi bật lại.`
          );
          error.statusCode = 400;
          throw error;
        }
      }
      item.is_active = nextActive;
    }

    if (
      updateData.link_type !== undefined ||
      updateData.link_value !== undefined ||
      updateData.category_ref !== undefined
    ) {
      const linkData = await this._validateAndNormalizePayload({
        link_type: updateData.link_type ?? item.link_type,
        link_value: updateData.link_value ?? item.link_value,
        category_ref: updateData.category_ref !== undefined ? updateData.category_ref : item.category_ref,
      });
      item.link_type = linkData.link_type;
      item.link_value = linkData.link_value;
      item.category_ref = linkData.category_ref;
    }

    if (!item.title || !item.image_url) {
      const error = new Error('Tên hiển thị và ảnh đại diện không được để trống');
      error.statusCode = 400;
      throw error;
    }

    await item.save();

    const newEntries = [{ url: item.image_url, public_id: item.image_public_id }];
    await cleanupRemovedImages(oldEntries, newEntries);

    return FeaturedDestination.findById(item._id).populate(CATEGORY_POPULATE).lean();
  }

  /**
   * Xóa mục điểm đến nổi bật và dọn ảnh Cloudinary
   */
  async deleteDestination(id) {
    const item = await FeaturedDestination.findById(id);
    if (!item) {
      const error = new Error('Mục điểm đến không tồn tại');
      error.statusCode = 404;
      throw error;
    }

    const oldPublicId = resolvePublicId(item.image_url, item.image_public_id);
    await item.deleteOne();

    if (oldPublicId) {
      await safeDeleteFromCloudinary(oldPublicId);
    }

    return { message: 'Xóa mục điểm đến thành công' };
  }
}

module.exports = new FeaturedDestinationService();
