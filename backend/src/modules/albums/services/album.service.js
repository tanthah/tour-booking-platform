const Album = require('../models/album.model');
const AlbumPhoto = require('../models/albumPhoto.model');
const SouvenirCard = require('../models/souvenirCard.model');
const TourDeparture = require('../../departures/models/tourDeparture.model');
const Tour = require('../../tours/models/tour.model');
const TourJourney = require('../../journeys/models/tourJourney.model');
const { resolvePublicId, safeDeleteFromCloudinary } = require('../../../infrastructure/storage/cloudinary.service');
const { buildMongoRegexFilter } = require('../../../common/utils/regex.util');
const {
  createHttpError,
  isDepartureCompleted,
  getValidDepartureCustomers,
} = require('./albums.helper');

class AlbumService {
  /**
   * Danh sách đợt khởi hành đã hoàn thành và đủ điều kiện tạo/quản lý album (BR01)
   */
  async getCompletedDepartures(options = {}) {
    const page = Math.max(1, parseInt(options.page, 10) || 1);
    const limit = Math.max(1, parseInt(options.limit, 10) || 10);
    const skip = (page - 1) * limit;

    const completedJourneys = await TourJourney.find({
      status: 'COMPLETED',
      completed_at: { $ne: null },
      deleted_at: null,
    })
      .select('departure_id tour_id completed_at')
      .lean();

    const completedDepartureIdsFromJourneys = completedJourneys.map((j) => j.departure_id);

    const baseFilter = {
      deleted_at: null,
      $or: [
        { status: 'COMPLETED' },
        { _id: { $in: completedDepartureIdsFromJourneys } },
      ],
    };

    const filter = { ...baseFilter };

    const safeSearch = buildMongoRegexFilter(options.search, 'i');
    if (safeSearch) {
      const matchingTours = await Tour.find({
        $or: [{ title: safeSearch }, { name: safeSearch }],
        deleted_at: null,
      })
        .select('_id')
        .lean();
      filter.product_id = { $in: matchingTours.map((t) => t._id) };
    }

    const [total, departures, allCompletedDepartureIds] = await Promise.all([
      TourDeparture.countDocuments(filter),
      TourDeparture.find(filter)
        .populate('product_id', 'title name code main_image duration')
        .sort({ start_datetime: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      TourDeparture.find(baseFilter).distinct('_id'),
    ]);

    const [withAlbumCount, publishedCardsCount] = await Promise.all([
      Album.countDocuments({ departure_id: { $in: allCompletedDepartureIds }, deleted_at: null }),
      SouvenirCard.countDocuments({
        departure_id: { $in: allCompletedDepartureIds },
        status: 'PUBLISHED',
        deleted_at: null,
      }),
    ]);

    const totalDepartures = allCompletedDepartureIds.length;
    const summary = {
      total_departures: totalDepartures,
      with_album: withAlbumCount,
      without_album: Math.max(0, totalDepartures - withAlbumCount),
      published_cards: publishedCardsCount,
    };

    const resultItems = await Promise.all(
      departures.map(async (dep) => {
        const [album, cardsCount, publishedCardsCount, customers] = await Promise.all([
          Album.findOne({ departure_id: dep._id, deleted_at: null })
            .select('_id title status photo_count cover_photo allow_download created_at')
            .lean(),
          SouvenirCard.countDocuments({ departure_id: dep._id, deleted_at: null }),
          SouvenirCard.countDocuments({ departure_id: dep._id, status: 'PUBLISHED', deleted_at: null }),
          getValidDepartureCustomers(dep._id),
        ]);

        return {
          departure_id: dep._id,
          tour: dep.product_id,
          start_datetime: dep.start_datetime,
          meeting_point: dep.meeting_point,
          status: dep.status,
          total_customers: customers.length,
          has_album: !!album,
          album: album || null,
          cards_count: cardsCount,
          published_cards_count: publishedCardsCount,
        };
      })
    );

    return {
      items: resultItems,
      summary,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Tạo Album mới cho một đợt khởi hành (BR01, BR02)
   */
  async createAlbum(departureId, user, data = {}) {
    if (!departureId) {
      throw createHttpError(400, 'Mã đợt khởi hành (departureId) là bắt buộc');
    }

    const check = await isDepartureCompleted(departureId);
    if (!check.completed) {
      throw createHttpError(400, check.reason || 'Đợt khởi hành chưa hoàn thành');
    }

    const existing = await Album.findOne({
      departure_id: departureId,
      deleted_at: null,
    });
    if (existing) {
      throw createHttpError(409, 'Đợt khởi hành này đã có album. Vui lòng mở album hiện có');
    }

    const departure = check.departure;
    const tour = await Tour.findById(departure.product_id).lean();
    if (!tour) {
      throw createHttpError(404, 'Tour tương ứng không tồn tại');
    }

    const startDateStr = new Date(departure.start_datetime).toLocaleDateString('vi-VN');
    const tourTitle = tour.title || tour.name || 'Tour';
    const defaultTitle = data.title?.trim() || `Album kỷ niệm - ${tourTitle} (${startDateStr})`;

    const album = new Album({
      departure_id: departureId,
      tour_id: tour._id,
      title: defaultTitle,
      description: data.description?.trim() || '',
      cover_photo: data.cover_photo || { url: '', public_id: '', thumbnail_url: '' },
      allow_download: data.allow_download !== undefined ? data.allow_download : true,
      status: 'ACTIVE',
      created_by: user._id,
    });

    await album.save();
    return album;
  }

  /**
   * Lấy chi tiết Album + thống kê ảnh
   */
  async getAlbumDetail(albumId) {
    const album = await Album.findOne({ _id: albumId, deleted_at: null })
      .populate('tour_id', 'title name code main_image duration')
      .populate('departure_id', 'start_datetime meeting_point status')
      .populate('created_by', 'full_name email')
      .lean();

    if (!album) {
      throw createHttpError(404, 'Không tìm thấy Album');
    }

    const [stats, customers] = await Promise.all([
      AlbumPhoto.aggregate([
        { $match: { album_id: album._id, deleted_at: null } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
      getValidDepartureCustomers(album.departure_id._id),
    ]);

    const photoStats = {
      TOTAL: 0,
      GROUP: 0,
      LOCATION: 0,
      ACTIVITY: 0,
      PERSONAL: 0,
    };

    stats.forEach((s) => {
      if (photoStats[s._id] !== undefined) {
        photoStats[s._id] = s.count;
      }
      photoStats.TOTAL += s.count;
    });

    return {
      album,
      photo_stats: photoStats,
      customer_count: customers.length,
    };
  }

  /**
   * Cập nhật thông tin Album
   */
  async updateAlbum(albumId, data = {}) {
    const album = await Album.findOne({ _id: albumId, deleted_at: null });
    if (!album) {
      throw createHttpError(404, 'Không tìm thấy Album');
    }

    if (album.status === 'ARCHIVED') {
      throw createHttpError(400, 'Album đã được lưu trữ (ARCHIVED), không thể chỉnh sửa');
    }

    const oldCoverPublicId = resolvePublicId(album.cover_photo?.url, album.cover_photo?.public_id);

    if (data.title) album.title = data.title.trim();
    if (data.description !== undefined) album.description = data.description.trim();
    if (data.allow_download !== undefined) album.allow_download = Boolean(data.allow_download);
    if (data.cover_photo) album.cover_photo = data.cover_photo;
    if (data.status && ['ACTIVE', 'ARCHIVED', 'DRAFT'].includes(data.status)) {
      album.status = data.status;
    }

    album.version += 1;
    await album.save();

    const newCoverPublicId = resolvePublicId(album.cover_photo?.url, album.cover_photo?.public_id);
    if (oldCoverPublicId && oldCoverPublicId !== newCoverPublicId) {
      const [usedInPhoto, usedInCard] = await Promise.all([
        AlbumPhoto.exists({ public_id: oldCoverPublicId, deleted_at: null }),
        SouvenirCard.exists({ 'cover_photo.public_id': oldCoverPublicId, deleted_at: null }),
      ]);
      if (!usedInPhoto && !usedInCard) {
        await safeDeleteFromCloudinary(oldCoverPublicId);
      }
    }

    return album;
  }

  /**
   * Lấy danh sách khách hàng của đợt khởi hành kèm số lượng ảnh riêng đã gắn
   */
  async getDepartureCustomersWithPhotos(albumId) {
    const album = await Album.findOne({ _id: albumId, deleted_at: null });
    if (!album) {
      throw createHttpError(404, 'Không tìm thấy Album');
    }

    const customers = await getValidDepartureCustomers(album.departure_id);

    return Promise.all(
      customers.map(async (c) => {
        const [photoCount, card] = await Promise.all([
          AlbumPhoto.countDocuments({
            album_id: album._id,
            deleted_at: null,
            'assigned_customers.booking_customer_id': c.booking_customer_id,
          }),
          SouvenirCard.findOne({
            order_id: c.order_id,
            booking_customer_id: c.booking_customer_id,
            deleted_at: null,
          })
            .select('_id public_code status email_status cover_photo')
            .lean(),
        ]);

        return {
          ...c,
          personal_photos_count: photoCount,
          card: card || null,
        };
      })
    );
  }
}

module.exports = new AlbumService();
