const SouvenirCard = require('../models/souvenirCard.model');
const Album = require('../models/album.model');
const AlbumPhoto = require('../models/albumPhoto.model');
const CardTemplate = require('../models/cardTemplate.model');
const TourDeparture = require('../../departures/models/tourDeparture.model');
const Tour = require('../../tours/models/tour.model');
const TourJourney = require('../../journeys/models/tourJourney.model');
const Order = require('../../bookings/models/order.model');
const auditLogService = require('../../audit/services/auditLog.service');
const { resolvePublicId, safeDeleteFromCloudinary } = require('../../../infrastructure/storage/cloudinary.service');
const { buildMongoRegexFilter } = require('../../../common/utils/regex.util');
const {
  createHttpError,
  getValidDepartureCustomers,
  renderGreetingTemplate,
} = require('./albums.helper');

const DEFAULT_GREETING =
  'Kính gửi {{customer_name}},\nTourGo xin chân thành cảm ơn Quý khách đã đồng hành cùng chúng tôi trong hành trình {{tour_name}} khởi hành ngày {{departure_date}}. Kính chúc Quý khách luôn ngập tràn niềm vui, hạnh phúc và có thêm thật nhiều chuyến đi ý nghĩa!';

class CardEditorService {
  /**
   * Tạo thiệp đơn lẻ cho 1 hành khách trong đợt khởi hành
   */
  async createCard(data, user) {
    const { album_id, order_id, order_item_id, booking_customer_id } = data;

    if (!album_id || !order_id || !order_item_id || !booking_customer_id) {
      throw createHttpError(400, 'Thiếu thông tin bắt buộc để tạo thiệp');
    }

    const album = await Album.findOne({ _id: album_id, deleted_at: null });
    if (!album) {
      throw createHttpError(404, 'Không tìm thấy Album');
    }

    const existing = await SouvenirCard.findOne({
      order_id,
      order_item_id,
      booking_customer_id,
      deleted_at: null,
    });
    if (existing) {
      throw createHttpError(409, 'Thiệp cho hành khách này trong đơn đã tồn tại');
    }

    const order = await Order.findById(order_id).lean();
    if (!order) {
      throw createHttpError(404, 'Đơn hàng không tồn tại');
    }

    const customer = (order.booking_customers || []).find(
      (c) => c._id.toString() === booking_customer_id.toString()
    );
    if (!customer) {
      throw createHttpError(404, 'Không tìm thấy thông tin hành khách trong đơn hàng');
    }

    const item = (order.items || []).find(
      (it) => it._id.toString() === order_item_id.toString()
    );
    if (!item) {
      throw createHttpError(404, 'Không tìm thấy hạng mục tour trong đơn hàng');
    }

    const [departure, tour, journey, assignedPhotos] = await Promise.all([
      TourDeparture.findById(album.departure_id).lean(),
      Tour.findById(album.tour_id).lean(),
      TourJourney.findOne({ departure_id: album.departure_id, deleted_at: null }).lean(),
      AlbumPhoto.find({
        album_id: album._id,
        deleted_at: null,
        'assigned_customers.booking_customer_id': customer._id,
      }).select('_id'),
    ]);

    const departureDate = departure?.start_datetime || item.departure_date;
    const endDate = journey?.completed_at || null;
    const depDateStr = departureDate ? new Date(departureDate).toLocaleDateString('vi-VN') : '';

    let templateText = DEFAULT_GREETING;
    if (data.template_id) {
      const template = await CardTemplate.findById(data.template_id).lean();
      if (template) templateText = template.greeting_template;
    }

    const tourName = tour?.title || tour?.name || item.tour_name || 'chuyến đi';
    const greetingMessage = renderGreetingTemplate(templateText, {
      customer_name: customer.full_name,
      tour_name: tourName,
      departure_date: depDateStr,
      departure_location: item.departure_location || '',
    });

    const recipientEmail = customer.email || order.customer_info?.email || null;

    const card = new SouvenirCard({
      album_id: album._id,
      departure_id: album.departure_id,
      tour_id: album.tour_id,
      order_id: order._id,
      order_item_id: item._id,
      booking_customer_id: customer._id,
      owner_user_id: order.user_id,
      recipient_name: customer.full_name,
      recipient_email: recipientEmail,
      customer_snapshot: {
        full_name: customer.full_name,
        phone: customer.phone,
        email: customer.email,
        date_of_birth: customer.date_of_birth,
        gender: customer.gender,
      },
      tour_info_snapshot: {
        tour_name: tour?.title || tour?.name || item.tour_name,
        tour_code: tour?.code || item.tour_code,
        departure_date: departureDate,
        end_date: endDate,
        duration: tour?.duration || item.duration,
        departure_location: item.departure_location || '',
        meeting_point: departure?.meeting_point || item.meeting_point || '',
      },
      cover_photo: data.cover_photo || album.cover_photo || { url: '', public_id: '', thumbnail_url: '' },
      greeting_message: greetingMessage,
      personal_message: data.personal_message?.trim() || '',
      personal_photo_ids: assignedPhotos.map((p) => p._id),
      status: 'DRAFT',
      created_by: user._id,
    });

    await card.save();

    await auditLogService.log({
      actor_user_id: user._id,
      action: 'SOUVENIR_CARD_CREATED',
      resource: `SouvenirCard:${card._id}`,
      new_value: { card_id: card._id, recipient: card.recipient_name },
    });

    return card;
  }

  /**
   * Tạo thiệp hàng loạt (Batch) cho toàn bộ khách trong đợt khởi hành chưa có thiệp
   */
  async batchCreateCards(albumId, user) {
    const album = await Album.findOne({ _id: albumId, deleted_at: null });
    if (!album) {
      throw createHttpError(404, 'Không tìm thấy Album');
    }

    const customers = await getValidDepartureCustomers(album.departure_id);
    const createdCards = [];
    const skipped = [];

    for (const c of customers) {
      const existing = await SouvenirCard.findOne({
        order_id: c.order_id,
        order_item_id: c.order_item_id,
        booking_customer_id: c.booking_customer_id,
        deleted_at: null,
      });

      if (existing) {
        skipped.push({
          booking_customer_id: c.booking_customer_id,
          name: c.full_name,
          reason: 'Đã có thiệp',
        });
        continue;
      }

      try {
        const card = await this.createCard(
          {
            album_id: album._id,
            order_id: c.order_id,
            order_item_id: c.order_item_id,
            booking_customer_id: c.booking_customer_id,
          },
          user
        );
        createdCards.push(card);
      } catch (err) {
        skipped.push({
          booking_customer_id: c.booking_customer_id,
          name: c.full_name,
          reason: err.message,
        });
      }
    }

    return {
      created_count: createdCards.length,
      skipped_count: skipped.length,
      created: createdCards,
      skipped,
    };
  }

  /**
   * Lấy chi tiết thiệp (Dành cho Staff/Admin)
   */
  async getCardDetail(cardId) {
    const card = await SouvenirCard.findOne({ _id: cardId, deleted_at: null })
      .populate('album_id', 'title cover_photo allow_download status')
      .populate('tour_id', 'title name code main_image duration')
      .populate('departure_id', 'start_datetime meeting_point')
      .populate('personal_photo_ids')
      .populate('created_by', 'full_name email')
      .populate('reviewed_by', 'full_name email')
      .populate('published_by', 'full_name email')
      .lean();

    if (!card) {
      throw createHttpError(404, 'Không tìm thấy thiệp điện tử');
    }

    return card;
  }

  /**
   * Chỉnh sửa thiệp (Chỉ khi DRAFT hoặc REVISION_REQUESTED)
   */
  async updateCard(cardId, user, data = {}) {
    const card = await SouvenirCard.findOne({ _id: cardId, deleted_at: null });
    if (!card) {
      throw createHttpError(404, 'Không tìm thấy thiệp điện tử');
    }

    if (!['DRAFT', 'REVISION_REQUESTED'].includes(card.status)) {
      throw createHttpError(
        400,
        `Không thể sửa thiệp ở trạng thái ${card.status}. Chỉ được sửa khi DRAFT hoặc REVISION_REQUESTED.`
      );
    }

    const oldCoverPublicId = resolvePublicId(card.cover_photo?.url, card.cover_photo?.public_id);

    if (data.cover_photo) card.cover_photo = data.cover_photo;
    if (data.personal_message !== undefined) card.personal_message = data.personal_message.trim();
    if (data.greeting_message !== undefined) card.greeting_message = data.greeting_message.trim();
    if (Array.isArray(data.personal_photo_ids)) card.personal_photo_ids = data.personal_photo_ids;
    if (data.recipient_email !== undefined) card.recipient_email = (data.recipient_email || '').trim().toLowerCase();

    card.version += 1;
    await card.save();

    const newCoverPublicId = resolvePublicId(card.cover_photo?.url, card.cover_photo?.public_id);
    if (oldCoverPublicId && oldCoverPublicId !== newCoverPublicId) {
      const [usedInAlbum, usedInPhoto, usedInOtherCard] = await Promise.all([
        Album.exists({ 'cover_photo.public_id': oldCoverPublicId, deleted_at: null }),
        AlbumPhoto.exists({ public_id: oldCoverPublicId, deleted_at: null }),
        SouvenirCard.exists({
          _id: { $ne: card._id },
          'cover_photo.public_id': oldCoverPublicId,
          deleted_at: null,
        }),
      ]);
      if (!usedInAlbum && !usedInPhoto && !usedInOtherCard) {
        await safeDeleteFromCloudinary(oldCoverPublicId);
      }
    }

    return card;
  }

  /**
   * Xem trước thiệp (Mô phỏng trải nghiệm khách hàng: chỉ hiển thị ảnh cá nhân gắn riêng cho khách — CRIT-04)
   */
  async previewCard(cardId) {
    const card = await SouvenirCard.findOne({ _id: cardId, deleted_at: null })
      .populate({ path: 'personal_photo_ids', match: { deleted_at: null } })
      .lean();

    if (!card) {
      throw createHttpError(404, 'Không tìm thấy thiệp');
    }

    return {
      card: {
        _id: card._id,
        public_code: card.public_code,
        recipient_name: card.recipient_name,
        tour_info: card.tour_info_snapshot,
        cover_photo: card.cover_photo,
        greeting_message: card.greeting_message,
        personal_message: card.personal_message,
        status: card.status,
      },
      personal_photos: (card.personal_photo_ids || []).filter(Boolean),
    };
  }

  /**
   * Lấy danh sách thiệp của một Album
   */
  async getAlbumCards(albumId, options = {}) {
    const page = Math.max(1, parseInt(options.page, 10) || 1);
    const limit = Math.max(1, parseInt(options.limit, 10) || 20);
    const skip = (page - 1) * limit;

    const query = { album_id: albumId, deleted_at: null };
    if (options.status) query.status = options.status;
    const safeSearch = buildMongoRegexFilter(options.search, 'i');
    if (safeSearch) query.recipient_name = safeSearch;

    const [total, cards] = await Promise.all([
      SouvenirCard.countDocuments(query),
      SouvenirCard.find(query)
        .populate('created_by', 'full_name')
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    return {
      cards,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }
}

module.exports = new CardEditorService();
