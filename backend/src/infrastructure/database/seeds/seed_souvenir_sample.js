/**
 * Seed 2 bộ dữ liệu mẫu cho module Thiệp điện tử & Album kỷ niệm (Souvenir):
 *  - Bộ 1: Đợt khởi hành đã hoàn thành (COMPLETED) + 2 đơn hàng (3 hành khách), CHƯA có Album -> để test Tạo Album, tải ảnh & tạo thiệp.
 *  - Bộ 2: Đợt khởi hành đã hoàn thành (COMPLETED) + Album + 3 ảnh mẫu + 2 Thiệp ở trạng thái PENDING_REVIEW -> để test Duyệt thiệp & Phát hành.
 *
 * Chạy bằng: node src/infrastructure/database/seeds/seed_souvenir_sample.js
 */
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const { MONGO_URI } = require('../../../config/database.config');
require('../../../modules/rbac/models/role.model');
const User = require('../../../modules/auth/models/user.model');
const Tour = require('../../../modules/tours/models/tour.model');
const TourDeparture = require('../../../modules/departures/models/tourDeparture.model');
const TourJourney = require('../../../modules/journeys/models/tourJourney.model');
const Order = require('../../../modules/bookings/models/order.model');
const Album = require('../../../modules/albums/models/album.model');
const AlbumPhoto = require('../../../modules/albums/models/albumPhoto.model');
const SouvenirCard = require('../../../modules/albums/models/souvenirCard.model');

const SAMPLE_ORDER_REGEX = /^ORD-SAMPLE-SOUV-/;

const daysAgo = (days, hour = 7) => {
  const dt = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  dt.setHours(hour, 30, 0, 0);
  return dt;
};

async function createCompletedOrder({
  orderCode,
  customerUser,
  tour,
  departure,
  passengers,
  paymentMethod = 'ZALOPAY',
}) {
  const itemId = new mongoose.Types.ObjectId();
  const unitPrice = tour.sale_price || tour.original_price || 3500000;
  const qtyAdult = passengers.length;
  const totalAmount = unitPrice * qtyAdult;

  const bookingCustomers = passengers.map((p) => ({
    _id: new mongoose.Types.ObjectId(),
    order_item_id: itemId,
    full_name: p.full_name,
    phone: p.phone || customerUser.phone || '0901234567',
    email: p.email || customerUser.email,
    gender: p.gender || 'OTHER',
    date_of_birth: p.date_of_birth || new Date('1996-05-15'),
    note: p.note || '',
  }));

  const order = await Order.create({
    order_code: orderCode,
    user_id: customerUser._id,
    customer_info: {
      full_name: customerUser.full_name,
      phone: customerUser.phone || '0901234567',
      email: customerUser.email,
    },
    items: [
      {
        _id: itemId,
        tour_id: tour._id,
        departure_id: departure._id,
        tour_name: tour.title,
        tour_code: tour.code || '',
        main_image: tour.main_image || '',
        departure_date: departure.start_datetime,
        meeting_point: departure.meeting_point || '',
        duration: tour.duration || '',
        price_adult: unitPrice,
        price_child: tour.price_child ?? Math.round(unitPrice * 0.6),
        price_baby: tour.price_baby ?? Math.round(unitPrice * 0.2),
        quantity_adult: qtyAdult,
        quantity_child: 0,
        quantity_baby: 0,
        quantity: qtyAdult,
        subtotal: totalAmount,
      },
    ],
    booking_customers: bookingCustomers,
    subtotal: totalAmount,
    discount_amount: 0,
    total_amount: totalAmount,
    paid_amount: totalAmount,
    remaining_amount: 0,
    payment_type: 'FULL',
    payment_method: paymentMethod,
    payment_status: 'PAID',
    order_status: 'COMPLETED',
    cancel_type: null,
  });

  return { order, itemId, bookingCustomers };
}

async function seed() {
  const dbUri = MONGO_URI || 'mongodb://127.0.0.1:27017/tour_booking_db';
  await mongoose.connect(dbUri);
  console.log('Connected to MongoDB');

  // 1. Lấy tài khoản Admin, Staff (nếu có) và Customers
  const admin =
    (await User.findOne({ deleted_at: null, status: 'ACTIVE', roles: 'ADMIN' }).lean()) ||
    (await User.findOne({ deleted_at: null, status: 'ACTIVE' }).lean());

  const staff =
    (await User.findOne({ deleted_at: null, status: 'ACTIVE', roles: 'STAFF' }).lean()) || admin;

  const customers = await User.find({
    deleted_at: null,
    status: 'ACTIVE',
    roles: 'CUSTOMER',
  })
    .sort({ created_at: 1 })
    .limit(4)
    .lean();

  if (!admin || customers.length === 0) {
    console.error('Không tìm thấy tài khoản Admin hoặc Customer hợp lệ trong DB.');
    process.exit(1);
  }

  const pickCustomer = (idx) => customers[idx % customers.length];

  // 2. Dọn dữ liệu mẫu souvenir cũ nếu chạy lại script
  const oldOrders = await Order.find({ order_code: { $regex: SAMPLE_ORDER_REGEX } }).lean();
  const oldDepIds = [
    ...new Set(
      oldOrders
        .flatMap((o) => (o.items || []).map((it) => it.departure_id))
        .filter(Boolean)
        .map((id) => id.toString())
    ),
  ];

  if (oldDepIds.length > 0) {
    await SouvenirCard.deleteMany({ departure_id: { $in: oldDepIds } });
    await AlbumPhoto.deleteMany({ departure_id: { $in: oldDepIds } });
    await Album.deleteMany({ departure_id: { $in: oldDepIds } });
    await TourJourney.deleteMany({ departure_id: { $in: oldDepIds } });
    await TourDeparture.deleteMany({ _id: { $in: oldDepIds } });
    await Order.deleteMany({ _id: { $in: oldOrders.map((o) => o._id) } });
    console.log(`Đã dọn ${oldOrders.length} đơn mẫu và ${oldDepIds.length} đợt khởi hành mẫu cũ.`);
  }

  // 3. Lấy 2 Tour đang hoạt động trong DB
  let tour1 = await Tour.findOne({ code: 'VN-MB-002', deleted_at: null }).lean();
  let tour2 = await Tour.findOne({ code: 'VN-MB-003', deleted_at: null }).lean();

  if (!tour1 || !tour2) {
    const activeTours = await Tour.find({ status: 'ACTIVE', deleted_at: null }).limit(2).lean();
    if (activeTours.length < 2) {
      console.error('Cần ít nhất 2 tour trong DB để tạo dữ liệu mẫu.');
      process.exit(1);
    }
    tour1 = tour1 || activeTours[0];
    tour2 = tour2 || activeTours[1];
  }

  // =========================================================================
  // DỮ LIỆU MẪU 1: Chưa có Album -> để test Tạo Album, upload ảnh & tạo thiệp
  // =========================================================================
  const dep1Start = daysAgo(7, 8);
  const dep1End = daysAgo(5, 17);
  const dep1 = await TourDeparture.create({
    product_id: tour1._id,
    start_datetime: dep1Start,
    meeting_point: 'Bến tàu du lịch Tuần Châu, TP. Hạ Long, Quảng Ninh',
    total_slots: 20,
    booked_slots: 3,
    reserved_slots: 0,
    status: 'COMPLETED',
  });

  await TourJourney.create({
    departure_id: dep1._id,
    tour_id: tour1._id,
    guide_id: staff._id,
    status: 'COMPLETED',
    progress: 100,
    started_at: dep1Start,
    completed_at: dep1End,
  });

  const c0 = pickCustomer(0);
  const c1 = pickCustomer(1);

  await createCompletedOrder({
    orderCode: 'ORD-SAMPLE-SOUV-01A',
    customerUser: c0,
    tour: tour1,
    departure: dep1,
    passengers: [
      {
        full_name: c0.full_name || 'Nguyễn Văn An',
        phone: c0.phone || '0901112223',
        email: c0.email,
        gender: 'MALE',
      },
      {
        full_name: 'Trần Thị Bích Ngọc',
        phone: '0903334445',
        email: c0.email,
        gender: 'FEMALE',
      },
    ],
  });

  await createCompletedOrder({
    orderCode: 'ORD-SAMPLE-SOUV-01B',
    customerUser: c1,
    tour: tour1,
    departure: dep1,
    passengers: [
      {
        full_name: c1.full_name || 'Nguyễn Hoàng Minh',
        phone: c1.phone || '0905556667',
        email: c1.email,
        gender: 'MALE',
      },
    ],
  });

  console.log('\n[Mẫu 1 - Chưa có Album (Dùng để Tạo Album)]');
  console.log(`  - Tour        : [${tour1.code}] ${tour1.title}`);
  console.log(`  - Departure ID: ${dep1._id}`);
  console.log(`  - Khách hàng  : 3 hành khách (từ 2 đơn hàng đã hoàn thành)`);

  // =========================================================================
  // DỮ LIỆU MẪU 2: Đã có Album, Ảnh & 2 Thiệp PENDING_REVIEW -> để test Duyệt Thiệp
  // =========================================================================
  const dep2Start = daysAgo(10, 7);
  const dep2End = daysAgo(7, 18);
  const dep2 = await TourDeparture.create({
    product_id: tour2._id,
    start_datetime: dep2Start,
    meeting_point: 'Quảng trường Nhà Thờ Đá, Thị xã Sa Pa, Lào Cai',
    total_slots: 20,
    booked_slots: 2,
    reserved_slots: 0,
    status: 'COMPLETED',
  });

  await TourJourney.create({
    departure_id: dep2._id,
    tour_id: tour2._id,
    guide_id: staff._id,
    status: 'COMPLETED',
    progress: 100,
    started_at: dep2Start,
    completed_at: dep2End,
  });

  const c2 = pickCustomer(2);
  const c3 = pickCustomer(3);

  const ord2A = await createCompletedOrder({
    orderCode: 'ORD-SAMPLE-SOUV-02A',
    customerUser: c2,
    tour: tour2,
    departure: dep2,
    passengers: [
      {
        full_name: c2.full_name || 'Trần Thu Thảo',
        phone: c2.phone || '0912345678',
        email: c2.email,
        gender: 'FEMALE',
      },
    ],
  });

  const ord2B = await createCompletedOrder({
    orderCode: 'ORD-SAMPLE-SOUV-02B',
    customerUser: c3,
    tour: tour2,
    departure: dep2,
    passengers: [
      {
        full_name: c3.full_name || 'Lê Tuấn Anh',
        phone: c3.phone || '0987654321',
        email: c3.email,
        gender: 'MALE',
      },
    ],
  });

  const coverUrl1 =
    'https://images.unsplash.com/photo-1528127269322-539801943592?w=1200&auto=format&fit=crop';
  const coverUrl2 =
    'https://images.unsplash.com/photo-1504214208698-ea1916a2195a?w=1200&auto=format&fit=crop';
  const groupPhotoUrl =
    'https://images.unsplash.com/photo-1527631746610-bca00a040d60?w=1200&auto=format&fit=crop';

  const album2 = await Album.create({
    departure_id: dep2._id,
    tour_id: tour2._id,
    title: `Album kỷ niệm - ${tour2.title} (${dep2Start.toLocaleDateString('vi-VN')})`,
    description: 'Bộ ảnh kỷ niệm và thiệp tri ân hành trình Sa Pa – Fansipan của đoàn.',
    cover_photo: {
      url: coverUrl1,
      public_id: 'sample_sapa_cover_01',
      thumbnail_url: coverUrl1,
    },
    status: 'ACTIVE',
    allow_download: true,
    photo_count: 3,
    created_by: staff._id,
  });

  await AlbumPhoto.insertMany([
    {
      album_id: album2._id,
      departure_id: dep2._id,
      url: coverUrl1,
      thumbnail_url: coverUrl1,
      public_id: 'sample_sapa_location_01',
      original_filename: 'sapa-fansipan-morning.jpg',
      category: 'LOCATION',
      visibility: 'SHARED',
      caption: 'Biển mây buổi sáng trên đỉnh Fansipan',
      uploaded_by: staff._id,
      sort_order: 1,
    },
    {
      album_id: album2._id,
      departure_id: dep2._id,
      url: coverUrl2,
      thumbnail_url: coverUrl2,
      public_id: 'sample_sapa_activity_02',
      original_filename: 'ban-cat-cat-trekking.jpg',
      category: 'ACTIVITY',
      visibility: 'SHARED',
      caption: 'Trải nghiệm bản Cát Cát và văn hóa vùng cao',
      uploaded_by: staff._id,
      sort_order: 2,
    },
    {
      album_id: album2._id,
      departure_id: dep2._id,
      url: groupPhotoUrl,
      thumbnail_url: groupPhotoUrl,
      public_id: 'sample_sapa_group_03',
      original_filename: 'doan-checkin-sapa.jpg',
      category: 'GROUP',
      visibility: 'SHARED',
      caption: 'Khoảnh khắc lưu niệm cùng cả đoàn',
      uploaded_by: staff._id,
      sort_order: 3,
    },
  ]);

  const submittedAt = new Date();
  const buildCardPayload = ({ orderBundle, coverUrl, personalMsg }) => {
    const bc = orderBundle.bookingCustomers[0];
    const depStr = dep2Start.toLocaleDateString('vi-VN');
    return {
      album_id: album2._id,
      departure_id: dep2._id,
      tour_id: tour2._id,
      order_id: orderBundle.order._id,
      order_item_id: orderBundle.itemId,
      booking_customer_id: bc._id,
      owner_user_id: orderBundle.order.user_id,
      recipient_name: bc.full_name,
      recipient_email: bc.email || orderBundle.order.customer_info?.email || null,
      customer_snapshot: {
        full_name: bc.full_name,
        phone: bc.phone,
        email: bc.email,
        date_of_birth: bc.date_of_birth,
        gender: bc.gender,
      },
      tour_info_snapshot: {
        tour_name: tour2.title,
        tour_code: tour2.code,
        departure_date: dep2Start,
        end_date: dep2End,
        duration: tour2.duration || '',
        departure_location: 'TP. Hồ Chí Minh',
        meeting_point: dep2.meeting_point,
      },
      cover_photo: {
        url: coverUrl,
        public_id: 'sample_card_cover',
        thumbnail_url: coverUrl,
      },
      greeting_message: `Kính gửi ${bc.full_name},\nTourGo xin chân thành cảm ơn Quý khách đã đồng hành cùng chúng tôi trong hành trình ${tour2.title} khởi hành ngày ${depStr}. Kính chúc Quý khách luôn ngập tràn niềm vui, hạnh phúc và có thêm thật nhiều chuyến đi ý nghĩa!`,
      personal_message: personalMsg,
      personal_photo_ids: [],
      status: 'PENDING_REVIEW',
      submitted_at: submittedAt,
      submitted_by: staff._id,
      created_by: staff._id,
      review_history: [
        {
          action: 'SUBMIT',
          actor_id: staff._id,
          from_status: 'DRAFT',
          to_status: 'PENDING_REVIEW',
          comment: 'Nhân viên gửi thiệp mẫu chờ Admin duyệt',
          created_at: submittedAt,
        },
      ],
    };
  };

  const card1 = await SouvenirCard.create(
    buildCardPayload({
      orderBundle: ord2A,
      coverUrl: coverUrl1,
      personalMsg: 'Cảm ơn chị đã mang lại nguồn năng lượng tích cực cho cả đoàn suốt hành trình săn mây Sa Pa!',
    })
  );

  const card2 = await SouvenirCard.create(
    buildCardPayload({
      orderBundle: ord2B,
      coverUrl: coverUrl2,
      personalMsg: 'Chúc anh luôn giữ vững tinh thần khám phá và hẹn gặp lại trong những cung đường Tây Bắc tiếp theo!',
    })
  );

  console.log('\n[Mẫu 2 - Đã có Album & 2 Thiệp PENDING_REVIEW (Dùng để Duyệt Thiệp)]');
  console.log(`  - Tour        : [${tour2.code}] ${tour2.title}`);
  console.log(`  - Departure ID: ${dep2._id}`);
  console.log(`  - Album ID    : ${album2._id}`);
  console.log(`  - Thiệp 1     : ${card1._id} (${card1.recipient_name}) -> PENDING_REVIEW`);
  console.log(`  - Thiệp 2     : ${card2._id} (${card2.recipient_name}) -> PENDING_REVIEW`);

  await mongoose.disconnect();
  console.log('\nHoàn tất seed dữ liệu mẫu Souvenir!');
}

seed().catch((err) => {
  console.error('Lỗi seed souvenir:', err);
  process.exit(1);
});
