const mongoose = require('mongoose');
const SouvenirCard = require('../models/souvenirCard.model');
const Album = require('../models/album.model');
const AlbumPhoto = require('../models/albumPhoto.model');
const {
  createHttpError,
  canCustomerViewCard,
  canCustomerViewPhoto,
  generateSecurePhotoUrl,
} = require('./albums.helper');

function buildCardLookupQuery(identifier) {
  const isObjectId = mongoose.Types.ObjectId.isValid(identifier);
  return {
    ...(isObjectId ? { $or: [{ _id: identifier }, { public_code: identifier }] } : { public_code: identifier }),
    deleted_at: null,
  };
}

class CustomerAlbumService {
  /**
   * Lấy danh sách các thiệp kỷ niệm đã phát hành của khách hàng hiện tại
   */
  async getMyCards(userId, options = {}) {
    const page = Math.max(1, parseInt(options.page, 10) || 1);
    const limit = Math.max(1, parseInt(options.limit, 10) || 10);
    const skip = (page - 1) * limit;

    const query = {
      owner_user_id: userId,
      status: 'PUBLISHED',
      deleted_at: null,
    };

    const [total, cards] = await Promise.all([
      SouvenirCard.countDocuments(query),
      SouvenirCard.find(query)
        .select(
          '_id public_code recipient_name tour_info_snapshot cover_photo status customer_viewed published_at personal_photo_ids'
        )
        .sort({ published_at: -1, created_at: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    const formattedCards = cards.map((c) => ({
      _id: c._id,
      public_code: c.public_code,
      recipient_name: c.recipient_name,
      tour_name: c.tour_info_snapshot?.tour_name,
      tour_code: c.tour_info_snapshot?.tour_code,
      departure_date: c.tour_info_snapshot?.departure_date,
      end_date: c.tour_info_snapshot?.end_date,
      cover_photo: c.cover_photo,
      personal_photo_count: (c.personal_photo_ids || []).length,
      customer_viewed: c.customer_viewed,
      published_at: c.published_at,
    }));

    return {
      cards: formattedCards,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Xem chi tiết thiệp kỷ niệm (Kiểm tra nghiêm ngặt quyền sở hữu và trạng thái)
   * Sửa bug MED-04: cập nhật có điều kiện `{ _id, first_viewed_at: null }` thay vì `$setOnInsert`.
   */
  async getMyCardDetail(identifier, userId) {
    const card = await SouvenirCard.findOne(buildCardLookupQuery(identifier))
      .populate('album_id', 'title cover_photo allow_download status')
      .populate({ path: 'personal_photo_ids', match: { deleted_at: null } })
      .lean();

    if (!card) {
      throw createHttpError(404, 'Không tìm thấy thiệp kỷ niệm');
    }

    if (card.status !== 'PUBLISHED') {
      throw createHttpError(403, 'Thiệp kỷ niệm này chưa được phát hành hoặc đã bị thu hồi');
    }

    if (!canCustomerViewCard({ _id: userId }, card)) {
      throw createHttpError(403, 'Bạn không có quyền truy cập thiệp kỷ niệm này');
    }

    // MED-04: Ghi nhận lần xem đầu tiên (atomic conditional update) & tăng view_count
    const now = new Date();
    await Promise.all([
      SouvenirCard.updateOne(
        { _id: card._id },
        { $set: { customer_viewed: true }, $inc: { view_count: 1 } }
      ),
      SouvenirCard.updateOne(
        { _id: card._id, first_viewed_at: null },
        { $set: { first_viewed_at: now } }
      ),
    ]);

    const activePersonalPhotos = (card.personal_photo_ids || []).filter(Boolean);
    const securedPersonalPhotos = activePersonalPhotos.map((p) => ({
      _id: p._id,
      url: generateSecurePhotoUrl(p),
      thumbnail_url: p.thumbnail_url || generateSecurePhotoUrl(p),
      caption: p.caption,
      category: p.category,
    }));

    return {
      card: {
        _id: card._id,
        public_code: card.public_code,
        recipient_name: card.recipient_name,
        tour_info: card.tour_info_snapshot,
        cover_photo: card.cover_photo,
        greeting_message: card.greeting_message,
        personal_message: card.personal_message,
        published_at: card.published_at,
        allow_download: card.album_id?.allow_download !== false,
      },
      personal_photos: securedPersonalPhotos,
      album: {
        _id: card.album_id?._id,
        title: card.album_id?.title,
        cover_photo: card.album_id?.cover_photo,
      },
    };
  }

  /**
   * Lấy danh sách ảnh của thiệp cho khách hàng — CRIT-04 / Q1:
   * Chỉ trả về ảnh ĐƯỢC GẮN RIÊNG cho khách hàng này (không lộ ảnh chung SHARED của đoàn).
   */
  async getMyCardPersonalAlbum(identifier, userId, options = {}) {
    const card = await SouvenirCard.findOne(buildCardLookupQuery(identifier)).lean();
    if (!card) {
      throw createHttpError(404, 'Không tìm thấy thiệp kỷ niệm');
    }

    if (card.status !== 'PUBLISHED') {
      throw createHttpError(403, 'Thiệp chưa được phát hành hoặc đã bị thu hồi');
    }

    if (!canCustomerViewCard({ _id: userId }, card)) {
      throw createHttpError(403, 'Bạn không có quyền xem album của thiệp này');
    }

    const page = Math.max(1, parseInt(options.page, 10) || 1);
    const limit = Math.max(1, parseInt(options.limit, 10) || 30);
    const skip = (page - 1) * limit;

    const personalIds = card.personal_photo_ids || [];
    const photoQuery = {
      _id: { $in: personalIds },
      album_id: card.album_id,
      deleted_at: null,
    };

    const [total, photos] = await Promise.all([
      AlbumPhoto.countDocuments(photoQuery),
      AlbumPhoto.find(photoQuery)
        .select('_id url thumbnail_url public_id category caption sort_order created_at')
        .sort({ sort_order: 1, created_at: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    const securedPhotos = photos.map((p) => ({
      _id: p._id,
      url: generateSecurePhotoUrl(p),
      thumbnail_url: p.thumbnail_url || generateSecurePhotoUrl(p),
      category: p.category,
      caption: p.caption,
      sort_order: p.sort_order,
      created_at: p.created_at,
    }));

    return {
      photos: securedPhotos,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Tải 1 ảnh đơn lẻ — CRIT-04 / Q1: Khách chỉ được tải ảnh được gắn riêng cho mình
   */
  async getPhotoDownload(photoId, userId) {
    const photo = await AlbumPhoto.findOne({ _id: photoId, deleted_at: null }).lean();
    if (!photo) {
      throw createHttpError(404, 'Không tìm thấy ảnh');
    }

    const album = await Album.findById(photo.album_id).lean();
    if (!album || album.allow_download === false) {
      throw createHttpError(403, 'Album này không cho phép tải ảnh xuống');
    }

    const canView = await canCustomerViewPhoto({ _id: userId }, photo);
    if (!canView) {
      throw createHttpError(403, 'Bạn không có quyền tải ảnh này');
    }

    const downloadUrl = generateSecurePhotoUrl(photo, { expiresInSeconds: 1800 });

    return {
      photo_id: photo._id,
      download_url: downloadUrl,
      filename: photo.original_filename || `photo_${photo._id}.jpg`,
      mime_type: photo.mime_type,
    };
  }

  /**
   * Chuẩn bị dữ liệu ảnh để controller nén ZIP streaming (MED-01 + CRIT-04 / Q1).
   * Chỉ trả về ảnh cá nhân gắn riêng cho khách hàng trên thiệp này (không bao gồm ảnh SHARED).
   */
  async prepareAlbumZipData(identifier, userId) {
    const card = await SouvenirCard.findOne(buildCardLookupQuery(identifier)).lean();
    if (!card || card.status !== 'PUBLISHED' || !canCustomerViewCard({ _id: userId }, card)) {
      throw createHttpError(403, 'Không có quyền tải album của thiệp này');
    }

    const album = await Album.findById(card.album_id).lean();
    if (!album || album.allow_download === false) {
      throw createHttpError(403, 'Album không cho phép tải xuống');
    }

    const personalPhotos = await AlbumPhoto.find({
      _id: { $in: card.personal_photo_ids || [] },
      album_id: card.album_id,
      deleted_at: null,
    })
      .sort({ sort_order: 1, created_at: -1 })
      .lean();

    if (personalPhotos.length === 0) {
      throw createHttpError(400, 'Không có ảnh cá nhân nào được gắn cho thiệp này để tải xuống');
    }

    const tourCode = (card.tour_info_snapshot?.tour_code || 'Tour').replace(/[^a-zA-Z0-9_-]/g, '');
    const zipFilename = `TourGo_Anh_Ca_Nhan_${tourCode}_${Date.now()}.zip`;

    return {
      zipFilename,
      photos: personalPhotos.map((p, idx) => {
        const ext = (p.original_filename && p.original_filename.split('.').pop()) || 'jpg';
        return {
          _id: p._id,
          url: generateSecurePhotoUrl(p, { expiresInSeconds: 1800 }) || p.url,
          entryName: `Anh_Rieng_Cua_Toi/photo_${idx + 1}_${p._id}.${ext}`,
        };
      }),
    };
  }
}

const customerAlbumService = new CustomerAlbumService();
// Alias tương thích ngược tên phương thức cũ
customerAlbumService.getMyCardSharedAlbum = customerAlbumService.getMyCardPersonalAlbum.bind(customerAlbumService);

module.exports = customerAlbumService;
