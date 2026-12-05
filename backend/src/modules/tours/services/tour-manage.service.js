const Tour = require('../models/tour.model');
const Category = require('../models/category.model');
const {
  extractPublicIdFromUrl,
  cleanupRemovedImages,
  deleteImages,
} = require('../../../infrastructure/storage/cloudinary.service');

/**
 * TourManageService — Xử lý các thao tác ghi/quản trị Tour (tạo, cập nhật, đổi trạng thái, xóa mềm).
 */
class TourManageService {
  async createTour(data) {
    const existingCode = await Tour.findOne({ code: data.code, deleted_at: null });
    if (existingCode) {
      const error = new Error('Mã Tour đã tồn tại trong hệ thống');
      error.statusCode = 409;
      throw error;
    }

    const tourData = { ...data };
    delete tourData.sale_price;
    this._normalizeOptionalPrices(tourData);
    this._normalizeImagePublicIds(tourData);

    if (tourData.category_id && !tourData.category) {
      try {
        const cat = await Category.findById(tourData.category_id).populate('parent_id');
        if (cat) {
          const rootCode = cat.parent_id?.code || cat.code;
          if (rootCode) tourData.category = rootCode;
        }
      } catch (err) {
        console.error('Lỗi suy diễn root category:', err);
      }
    }

    const tour = new Tour(tourData);
    await tour.save();
    return tour;
  }

  async updateTour(tourId, updateData) {
    const tour = await Tour.findOne({ _id: tourId, deleted_at: null });
    if (!tour) {
      const error = new Error('Tour không tồn tại');
      error.statusCode = 404;
      throw error;
    }

    if (!['DRAFT', 'ACTIVE', 'INACTIVE'].includes(tour.status)) {
      const error = new Error(`Không thể chỉnh sửa Tour ở trạng thái ${tour.status}`);
      error.statusCode = 400;
      throw error;
    }

    const oldImageEntries = this._collectTourImageEntries(tour);

    const allowedFields = [
      'title', 'category_id', 'category', 'region', 'destination_location', 'duration',
      'original_price', 'discount_percent', 'price_child', 'price_baby',
      'is_flash_sale', 'is_hot',
      'main_image', 'main_image_public_id', 'gallery', 'gallery_public_ids',
      'content_html', 'itinerary',
      'highlights', 'notes',
      'services_included', 'services_excluded', 'special_conditions',
      'status',
    ];

    const normalizedUpdate = { ...updateData };
    this._normalizeOptionalPrices(normalizedUpdate);
    if (
      normalizedUpdate.main_image !== undefined &&
      normalizedUpdate.main_image !== tour.main_image &&
      normalizedUpdate.main_image_public_id === undefined
    ) {
      normalizedUpdate.main_image_public_id = extractPublicIdFromUrl(normalizedUpdate.main_image) || null;
    }
    this._normalizeImagePublicIds(normalizedUpdate);

    allowedFields.forEach((key) => {
      if (normalizedUpdate[key] !== undefined) {
        tour[key] = normalizedUpdate[key];
      }
    });

    if (normalizedUpdate.category_id) {
      try {
        const cat = await Category.findById(normalizedUpdate.category_id).populate('parent_id');
        if (cat) {
          const rootCode = cat.parent_id?.code || cat.code;
          if (rootCode) tour.category = rootCode;
        }
      } catch (err) {
        console.error('Lỗi suy diễn root category khi update:', err);
      }
    }

    await tour.save();

    const newImageEntries = this._collectTourImageEntries(tour);
    await cleanupRemovedImages(oldImageEntries, newImageEntries);

    return tour;
  }

  async changeStatus(tourId, newStatus) {
    const tour = await Tour.findOne({ _id: tourId, deleted_at: null });
    if (!tour) {
      const error = new Error('Tour không tồn tại');
      error.statusCode = 404;
      throw error;
    }

    const validTransitions = {
      DRAFT: ['ACTIVE'],
      ACTIVE: ['INACTIVE'],
      INACTIVE: ['ACTIVE', 'DRAFT'],
    };

    const allowed = validTransitions[tour.status] || [];
    if (!allowed.includes(newStatus)) {
      const error = new Error(
        `Không thể chuyển từ trạng thái ${tour.status} sang ${newStatus}`
      );
      error.statusCode = 400;
      throw error;
    }

    tour.status = newStatus;
    await tour.save();
    return tour;
  }

  async softDeleteTour(tourId) {
    const tour = await Tour.findOne({ _id: tourId, deleted_at: null });
    if (!tour) {
      const error = new Error('Tour không tồn tại');
      error.statusCode = 404;
      throw error;
    }

    tour.deleted_at = new Date();
    await tour.save();

    const imageTargets = this._collectTourImageEntries(tour).map(
      (entry) => entry.public_id || entry.url
    );
    await deleteImages(imageTargets);

    return { message: 'Đã xóa Tour thành công' };
  }

  // ============ PRIVATE HELPERS ============

  _normalizeOptionalPrices(data) {
    ['price_child', 'price_baby'].forEach((field) => {
      if (data[field] === undefined) return;
      if (data[field] === '' || data[field] === null) {
        data[field] = null;
      } else {
        data[field] = Number(data[field]);
      }
    });
  }

  _collectTourImageEntries(tour) {
    const entries = [];
    if (tour.main_image || tour.main_image_public_id) {
      entries.push({ url: tour.main_image || '', public_id: tour.main_image_public_id || '' });
    }
    const gallery = Array.isArray(tour.gallery) ? tour.gallery : [];
    const galleryPublicIds = Array.isArray(tour.gallery_public_ids) ? tour.gallery_public_ids : [];
    gallery.forEach((url, idx) => {
      entries.push({ url: url || '', public_id: galleryPublicIds[idx] || '' });
    });
    const itinerary = Array.isArray(tour.itinerary) ? tour.itinerary : [];
    itinerary.forEach((day) => {
      if (!day) return;
      if (day.image || day.image_public_id) {
        entries.push({ url: day.image || '', public_id: day.image_public_id || '' });
      }
      const dayImages = Array.isArray(day.images) ? day.images : [];
      const dayPublicIds = Array.isArray(day.images_public_ids) ? day.images_public_ids : [];
      dayImages.forEach((url, idx) => {
        entries.push({ url: url || '', public_id: dayPublicIds[idx] || '' });
      });
    });
    return entries;
  }

  _normalizeImagePublicIds(data) {
    if (data.main_image !== undefined && !data.main_image_public_id) {
      data.main_image_public_id = extractPublicIdFromUrl(data.main_image) || null;
    }
    if (Array.isArray(data.gallery)) {
      const providedIds = Array.isArray(data.gallery_public_ids) ? data.gallery_public_ids : [];
      data.gallery_public_ids = data.gallery.map(
        (url, idx) => providedIds[idx] || extractPublicIdFromUrl(url) || ''
      );
    }
    if (Array.isArray(data.itinerary)) {
      data.itinerary = data.itinerary.map((day) => {
        if (!day || typeof day !== 'object') return day;
        const normalizedDay = { ...day };
        if (normalizedDay.image !== undefined && !normalizedDay.image_public_id) {
          normalizedDay.image_public_id = extractPublicIdFromUrl(normalizedDay.image) || '';
        }
        if (Array.isArray(normalizedDay.images)) {
          const dayIds = Array.isArray(normalizedDay.images_public_ids)
            ? normalizedDay.images_public_ids
            : [];
          normalizedDay.images_public_ids = normalizedDay.images.map(
            (url, idx) => dayIds[idx] || extractPublicIdFromUrl(url) || ''
          );
          if (!normalizedDay.image_public_id && normalizedDay.images_public_ids[0]) {
            normalizedDay.image_public_id = normalizedDay.images_public_ids[0];
          }
        }
        return normalizedDay;
      });
    }
  }
}

module.exports = new TourManageService();
