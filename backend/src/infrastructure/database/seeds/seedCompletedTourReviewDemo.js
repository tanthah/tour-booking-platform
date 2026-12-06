/**
 * Script tạo dữ liệu mẫu: Khách hàng + Tour + Đợt khởi hành (COMPLETED) + Đơn hàng (COMPLETED)
 * Dùng để test chức năng đánh giá tour từ khách hàng trực tiếp trên web.
 *
 * Chạy bằng lệnh (tại thư mục backend):
 *   node seedCompletedTourReviewDemo.js
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
dotenv.config();

const { MONGO_URI } = require('../../../config/database.config');
const User = require('../../../modules/auth/models/user.model');
const Role = require('../../../modules/rbac/models/role.model');
const Category = require('../../../modules/tours/models/category.model');
const Tour = require('../../../modules/tours/models/tour.model');
const TourDeparture = require('../../../modules/departures/models/tourDeparture.model');
const Order = require('../../../modules/bookings/models/order.model');

const DEMO_CUSTOMER = {
  email: 'khachhang.test@tourbooking.com',
  password: 'Customer@123',
  full_name: 'Nguyễn Văn Khách (Test)',
  phone: '0912345678',
};

const DEMO_TOUR_CODE = 'TOUR-TEST-COMPLETED-01';
const DEMO_ORDER_CODE = 'ORD-TEST-COMPLETED-01';

const seedCompletedTourDemo = async () => {
  try {
    if (!MONGO_URI) {
      throw new Error('MONGO_URI chưa được cấu hình trong file .env');
    }

    await mongoose.connect(MONGO_URI);
    console.log('Đã kết nối MongoDB.');

    // 1. Tìm hoặc tạo Role customer
    let customerRole = await Role.findOne({ code: 'customer' });
    if (!customerRole) {
      customerRole = await Role.create({
        code: 'customer',
        name: 'Khách hàng',
        description: 'Người dùng mua tour và dịch vụ',
        is_system: true,
        is_active: true,
        permissions: [],
      });
    }

    // 2. Tìm hoặc tạo tài khoản khách hàng test (ACTIVE)
    // Lưu ý: User schema có pre('save') hook tự băm password_hash, nên truyền plain text vào
    let customer = await User.findOne({ email: DEMO_CUSTOMER.email });
    if (!customer) {
      customer = await User.create({
        email: DEMO_CUSTOMER.email,
        password_hash: DEMO_CUSTOMER.password,
        full_name: DEMO_CUSTOMER.full_name,
        phone: DEMO_CUSTOMER.phone,
        roles: ['CUSTOMER'],
        role_id: customerRole._id,
        status: 'ACTIVE',
      });
      console.log('Đã tạo tài khoản khách hàng test:', DEMO_CUSTOMER.email);
    } else {
      customer.status = 'ACTIVE';
      customer.password_hash = DEMO_CUSTOMER.password; // pre('save') hook sẽ tự động băm
      if (!customer.role_id) customer.role_id = customerRole._id;
      await customer.save();
      console.log('Đã cập nhật lại mật khẩu cho tài khoản khách hàng:', DEMO_CUSTOMER.email);
    }

    // 3. Tìm hoặc tạo Category mẫu
    let category = await Category.findOne({ deleted_at: null, status: 'ACTIVE' });
    if (!category) {
      category = await Category.create({
        name: 'Du lịch Trong nước',
        slug: 'du-lich-trong-nuoc',
        code: 'DOMESTIC',
        description: 'Các tour du lịch khám phá trong nước',
        status: 'ACTIVE',
      });
      console.log('Đã tạo danh mục mẫu:', category.name);
    }

    // 4. Tìm hoặc tạo Tour mẫu
    let tour = await Tour.findOne({ code: DEMO_TOUR_CODE });
    if (!tour) {
      tour = await Tour.create({
        code: DEMO_TOUR_CODE,
        title: 'Tour Đà Lạt 3 Ngày 2 Đêm - Săn Mây & Thung Lũng Tình Yêu',
        category_id: category._id,
        category: 'DOMESTIC',
        region: 'Tây Nguyên',
        destination_location: 'Đà Lạt, Lâm Đồng',
        duration: '3 Ngày 2 Đêm',
        original_price: 3500000,
        discount_percent: 15,
        sale_price: 2975000,
        price_child: 2100000,
        price_baby: 500000,
        is_hot: true,
        main_image:
          'https://images.unsplash.com/photo-1586500036706-41963de24d8b?w=1000&auto=format&fit=crop',
        gallery: [
          'https://images.unsplash.com/photo-1586500036706-41963de24d8b?w=1000&auto=format&fit=crop',
        ],
        highlights: [
          'Săn mây bình minh tại Đồi Chè Cầu Đất',
          'Check-in Quảng trường Lâm Viên và Hồ Xuân Hương',
          'Thưởng thức ẩm thực đêm Đà Lạt',
        ],
        services_included: ['Xe du lịch đời mới', 'Khách sạn 3 sao trung tâm', 'Hướng dẫn viên suốt tuyến'],
        services_excluded: ['Chi phí cá nhân', 'Thuế VAT'],
        itinerary: [
          {
            day_title: 'Ngày 1: TP.HCM - Đà Lạt - Hồ Xuân Hương',
            description: 'Khởi hành đến Đà Lạt, nhận phòng khách sạn và tham quan trung tâm thành phố.',
            order: 1,
          },
          {
            day_title: 'Ngày 2: Săn mây Cầu Đất - Thung Lũng Tình Yêu',
            description: 'Trải nghiệm săn mây buổi sáng và tham quan các điểm nổi tiếng tại Đà Lạt.',
            order: 2,
          },
          {
            day_title: 'Ngày 3: Chợ Đà Lạt - Trở về',
            description: 'Mua sắm đặc sản địa phương và khởi hành về lại điểm xuất phát.',
            order: 3,
          },
        ],
        status: 'ACTIVE',
      });
      console.log('Đã tạo Tour mẫu:', tour.title);
    } else {
      console.log('Đã sử dụng Tour mẫu hiện có:', tour.title);
    }

    // 5. Tìm hoặc tạo Đợt khởi hành đã hoàn thành (COMPLETED)
    const pastDepartureDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    let departure = await TourDeparture.findOne({
      product_id: tour._id,
      status: 'COMPLETED',
      deleted_at: null,
    });

    if (!departure) {
      departure = await TourDeparture.create({
        product_id: tour._id,
        start_datetime: pastDepartureDate,
        meeting_point: 'Nhà văn hóa Thanh Niên, Quận 1, TP.HCM',
        total_slots: 20,
        booked_slots: 2,
        reserved_slots: 0,
        status: 'COMPLETED',
      });
      console.log('Đã tạo Đợt khởi hành COMPLETED:', departure._id.toString());
    } else {
      console.log('Đã sử dụng Đợt khởi hành COMPLETED hiện có:', departure._id.toString());
    }

    // 6. Tìm hoặc tạo Đơn hàng đã hoàn thành (COMPLETED) của khách hàng
    let order = await Order.findOne({ order_code: DEMO_ORDER_CODE });
    if (!order) {
      const orderItemId = new mongoose.Types.ObjectId();
      const totalAmount = tour.sale_price * 2;

      order = await Order.create({
        order_code: DEMO_ORDER_CODE,
        user_id: customer._id,
        customer_info: {
          full_name: customer.full_name,
          phone: customer.phone || '0912345678',
          email: customer.email,
          note: 'Đơn hàng mẫu để test chức năng đánh giá tour đã hoàn thành',
        },
        items: [
          {
            _id: orderItemId,
            tour_id: tour._id,
            departure_id: departure._id,
            tour_name: tour.title,
            tour_code: tour.code,
            main_image: tour.main_image,
            departure_date: departure.start_datetime,
            departure_location: 'TP.HCM',
            meeting_point: departure.meeting_point,
            duration: tour.duration,
            price_adult: tour.sale_price,
            price_child: tour.price_child || 0,
            price_baby: tour.price_baby || 0,
            quantity_adult: 2,
            quantity_child: 0,
            quantity_baby: 0,
            quantity: 2,
            subtotal: totalAmount,
          },
        ],
        booking_customers: [
          {
            order_item_id: orderItemId,
            full_name: customer.full_name,
            phone: customer.phone || '0912345678',
            email: customer.email,
          },
          {
            order_item_id: orderItemId,
            full_name: 'Trần Thị Bạn Đồng Hành',
            phone: '0987654321',
          },
        ],
        subtotal: totalAmount,
        discount_amount: 0,
        total_amount: totalAmount,
        payment_method: 'ZALOPAY',
        payment_type: 'FULL',
        paid_amount: totalAmount,
        remaining_amount: 0,
        payment_status: 'PAID',
        order_status: 'COMPLETED',
      });
      console.log('Đã tạo Đơn hàng COMPLETED:', order.order_code);
    } else {
      console.log('Đã sử dụng Đơn hàng COMPLETED hiện có:', order.order_code);
    }

    console.log('\n============================================================');
    console.log('HOÀN TẤT TẠO DỮ LIỆU MẪU TOUR ĐÃ HOÀN THÀNH');
    console.log('============================================================');
    console.log(`Tài khoản khách hàng : ${DEMO_CUSTOMER.email}`);
    console.log(`Mật khẩu             : ${DEMO_CUSTOMER.password}`);
    console.log(`Tour ID              : ${tour._id}`);
    console.log(`Link chi tiết Tour   : http://localhost:5173/tours/${tour._id}`);
    console.log(`Mã đơn hàng COMPLETED: ${order.order_code}`);
    console.log('============================================================\n');
  } catch (error) {
    console.error('Lỗi khi seed dữ liệu tour hoàn thành:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedCompletedTourDemo();
