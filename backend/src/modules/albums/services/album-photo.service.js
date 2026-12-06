const Album = require('../models/album.model');
const AlbumPhoto = require('../models/albumPhoto.model');
const SouvenirCard = require('../models/souvenirCard.model');
const { uploadToCloudinary } = require('../../../infrastructure/storage/upload.middleware');
const { cloudinary, CLOUDINARY_FOLDERS } = require('../../../config/cloudinary.config');
const { resolvePublicId, safeDeleteFromCloudinary } = require('../../../infrastructure/storage/cloudinary.service');
const { createHttpError } = require('./albums.helper');

class AlbumPhotoService {
  /**
   * Tải ảnh lên Album (Hỗ trợ upload hàng loạt)
   */
  async uploadPhotos(albumId, user, files = [], options = {}) {
    if (!files || files.length === 0) {
      throw createHttpError(400, 'Vui lòng chọn ít nhất 1 file ảnh để tải lên');
    }

    const album = await Album.findOne({ _id: albumId, deleted_at: null });
    if (!album) {
      throw createHttpError(404, 'Không tìm thấy Album');
    }

    if (album.status === 'ARCHIVED') {
      throw createHttpError(400, 'Album đã lưu trữ, không thể tải thêm ảnh');
    }

    const category = options.category || 'GROUP';
    const visibility = category === 'PERSONAL' ? 'PERSONAL_ONLY' : options.visibility || 'SHARED';
    const caption = (options.caption || '').trim();

    const uploadedPhotos = [];
    const errors = [];

    for (const file of files) {
      try {
        const uploadResult = await uploadToCloudinary(file.buffer, CLOUDINARY_FOLDERS.SOUVENIRS);

        const thumbnailUrl = cloudinary.url(uploadResult.public_id, {
          width: 300,
          height: 300,
          crop: 'fill',
          quality: 'auto',
          fetch_format: 'auto',
          secure: true,
        });

        const photo = new AlbumPhoto({
          album_id: album._id,
          departure_id: album.departure_id,
          url: uploadResult.secure_url,
          thumbnail_url: thumbnailUrl,
          public_id: uploadResult.public_id,
          original_filename: file.originalname || 'photo.jpg',
          file_size: file.size || 0,
          mime_type: file.mimetype || 'image/jpeg',
          width: uploadResult.width || 0,
          height: uploadResult.height || 0,
          category,
          visibility,
          caption,
          uploaded_by: user._id,
        });

        await photo.save();
        uploadedPhotos.push(photo);
      } catch (err) {
        errors.push({
          file: file.originalname,
          error: err.message,
        });
      }
    }

    const totalPhotos = await AlbumPhoto.countDocuments({
      album_id: album._id,
      deleted_at: null,
    });
    album.photo_count = totalPhotos;

    if (!album.cover_photo?.url && uploadedPhotos.length > 0) {
      album.cover_photo = {
        url: uploadedPhotos[0].url,
        public_id: uploadedPhotos[0].public_id,
        thumbnail_url: uploadedPhotos[0].thumbnail_url,
      };
    }

    await album.save();

    return {
      uploaded: uploadedPhotos,
      failed: errors,
      total_uploaded: uploadedPhotos.length,
      total_failed: errors.length,
    };
  }

  /**
   * Lấy danh sách ảnh trong Album (lọc theo category, visibility, phân trang)
   */
  async getAlbumPhotos(albumId, options = {}) {
    const album = await Album.findOne({ _id: albumId, deleted_at: null });
    if (!album) {
      throw createHttpError(404, 'Không tìm thấy Album');
    }

    const page = Math.max(1, parseInt(options.page, 10) || 1);
    const limit = Math.max(1, parseInt(options.limit, 10) || 20);
    const skip = (page - 1) * limit;

    const query = { album_id: albumId, deleted_at: null };
    if (options.category) query.category = options.category;
    if (options.visibility) query.visibility = options.visibility;
    if (options.booking_customer_id) {
      query['assigned_customers.booking_customer_id'] = options.booking_customer_id;
    }

    const [total, photos] = await Promise.all([
      AlbumPhoto.countDocuments(query),
      AlbumPhoto.find(query)
        .populate('uploaded_by', 'full_name email')
        .sort({ sort_order: 1, created_at: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    return {
      photos,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Cập nhật thông tin ảnh (chú thích, category, visibility)
   */
  async updatePhoto(photoId, data = {}) {
    const photo = await AlbumPhoto.findOne({ _id: photoId, deleted_at: null });
    if (!photo) {
      throw createHttpError(404, 'Không tìm thấy ảnh');
    }

    if (data.caption !== undefined) photo.caption = data.caption.trim();
    if (data.category) {
      photo.category = data.category;
      if (photo.category === 'PERSONAL') {
        photo.visibility = 'PERSONAL_ONLY';
      }
    }
    if (data.visibility && ['SHARED', 'PERSONAL_ONLY'].includes(data.visibility)) {
      photo.visibility = data.visibility;
    }
    if (data.sort_order !== undefined) photo.sort_order = Number(data.sort_order) || 0;

    await photo.save();
    return photo;
  }

  /**
   * Xóa ảnh khỏi Album (BR14: Cảnh báo nếu đang dùng trong thiệp)
   */
  async deletePhoto(photoId, force = false) {
    const photo = await AlbumPhoto.findOne({ _id: photoId, deleted_at: null });
    if (!photo) {
      throw createHttpError(404, 'Không tìm thấy ảnh');
    }

    const usedInCards = await SouvenirCard.countDocuments({
      deleted_at: null,
      $or: [
        { 'cover_photo.public_id': photo.public_id },
        { personal_photo_ids: photo._id },
      ],
    });

    if (usedInCards > 0 && !force) {
      return {
        warning: true,
        used_in_cards_count: usedInCards,
        message: `Ảnh này đang được sử dụng trong ${usedInCards} thiệp điện tử. Xóa ảnh có thể làm mất hiển thị trên thiệp. Xác nhận force=true để tiếp tục.`,
      };
    }

    photo.deleted_at = new Date();
    await photo.save();

    const photoPublicId = resolvePublicId(photo.url, photo.public_id);
    if (photoPublicId) {
      const otherActivePhoto = await AlbumPhoto.exists({
        _id: { $ne: photo._id },
        public_id: photoPublicId,
        deleted_at: null,
      });
      if (!otherActivePhoto) {
        await safeDeleteFromCloudinary(photoPublicId);
      }
    }

    const albumDoc = await Album.findById(photo.album_id);
    if (albumDoc) {
      albumDoc.photo_count = Math.max(0, (albumDoc.photo_count || 0) - 1);
      if (photoPublicId && albumDoc.cover_photo?.public_id === photoPublicId) {
        const nextPhoto = await AlbumPhoto.findOne({
          album_id: photo.album_id,
          deleted_at: null,
        })
          .sort({ sort_order: 1, created_at: -1 })
          .lean();
        albumDoc.cover_photo = nextPhoto
          ? {
              url: nextPhoto.url,
              public_id: nextPhoto.public_id,
              thumbnail_url: nextPhoto.thumbnail_url,
            }
          : { url: '', public_id: '', thumbnail_url: '' };
      }
      await albumDoc.save();
    } else {
      await Album.findByIdAndUpdate(photo.album_id, { $inc: { photo_count: -1 } });
    }

    if (usedInCards > 0) {
      await SouvenirCard.updateMany(
        { personal_photo_ids: photo._id },
        { $pull: { personal_photo_ids: photo._id } }
      );
    }

    return {
      success: true,
      message: 'Đã xóa ảnh thành công',
    };
  }

  /**
   * Gắn ảnh cá nhân cho hành khách (BR05)
   */
  async assignPhotoToCustomers(photoId, assignments = []) {
    if (!assignments || assignments.length === 0) {
      throw createHttpError(400, 'Danh sách hành khách gắn ảnh không được rỗng');
    }

    const photo = await AlbumPhoto.findOne({ _id: photoId, deleted_at: null });
    if (!photo) {
      throw createHttpError(404, 'Không tìm thấy ảnh');
    }

    photo.category = 'PERSONAL';
    photo.visibility = 'PERSONAL_ONLY';

    const existingAssignedMap = new Set(
      (photo.assigned_customers || []).map((c) => c.booking_customer_id.toString())
    );

    for (const a of assignments) {
      if (!a.order_id || !a.order_item_id || !a.booking_customer_id) continue;
      const bcIdStr = a.booking_customer_id.toString();
      if (!existingAssignedMap.has(bcIdStr)) {
        photo.assigned_customers.push({
          order_id: a.order_id,
          order_item_id: a.order_item_id,
          booking_customer_id: a.booking_customer_id,
        });
        existingAssignedMap.add(bcIdStr);
      }
    }

    await photo.save();

    for (const a of assignments) {
      await SouvenirCard.findOneAndUpdate(
        {
          order_id: a.order_id,
          booking_customer_id: a.booking_customer_id,
          deleted_at: null,
        },
        { $addToSet: { personal_photo_ids: photo._id } }
      );
    }

    return photo;
  }

  /**
   * Gỡ gắn ảnh khỏi hành khách mà không xóa ảnh gốc khỏi Album
   */
  async removePhotoAssignment(photoId, bookingCustomerId) {
    if (!bookingCustomerId) {
      throw createHttpError(400, 'bookingCustomerId là bắt buộc');
    }

    const photo = await AlbumPhoto.findOne({ _id: photoId, deleted_at: null });
    if (!photo) {
      throw createHttpError(404, 'Không tìm thấy ảnh');
    }

    photo.assigned_customers = (photo.assigned_customers || []).filter(
      (c) => c.booking_customer_id.toString() !== bookingCustomerId.toString()
    );
    await photo.save();

    await SouvenirCard.findOneAndUpdate(
      { booking_customer_id: bookingCustomerId, deleted_at: null },
      { $pull: { personal_photo_ids: photo._id } }
    );

    return photo;
  }
}

module.exports = new AlbumPhotoService();
