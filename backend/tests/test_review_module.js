/**
 * Test script cho Review Module (AC-02..05, 08..12, 14..17, 19..22, FIX-01..13)
 * Dọn sạch toàn bộ dữ liệu mock trong finally, không ảnh hưởng dữ liệu thật.
 */
const assert = require('assert');
const http = require('http');
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const { MONGO_URI } = require('../src/config/database.config');
const { JWT_SECRET } = require('../src/config/jwt.config');
const app = require('../src/app');
const Review = require('../src/modules/reviews/models/review.model');
const Tour = require('../src/modules/tours/models/tour.model');
const Category = require('../src/modules/tours/models/category.model');
const User = require('../src/modules/auth/models/user.model');
const Order = require('../src/modules/bookings/models/order.model');
const reviewService = require('../src/modules/reviews/services/review.service');
const reviewPublicService = require('../src/modules/reviews/services/reviewPublic.service');
const reviewAdminService = require('../src/modules/reviews/services/reviewAdmin.service');
const { createRateLimiter } = require('../src/common/middlewares/rateLimit.middleware');

const requestJson = (port, reqPath, { method = 'GET', token = null } = {}) =>
  new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, path: reqPath, method, headers: token ? { Authorization: `Bearer ${token}` } : {} },
      (res) => {
        let data = '';
        res.on('data', (c) => { data += c; });
        res.on('end', () => {
          try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
          catch { resolve({ status: res.statusCode, body: data }); }
        });
      }
    );
    req.on('error', reject);
    req.end();
  });

const makeOrder = (userId, tourDoc, status, suffix, idx) =>
  Order.create({
    order_code: `ORD-RV-${suffix}-${idx}`,
    user_id: userId,
    customer_info: {
      full_name: 'Test Customer',
      email: 'test@test.local',
      phone: '0900000000',
    },
    items: [{
      tour_id: tourDoc._id,
      departure_id: new mongoose.Types.ObjectId(),
      tour_name: tourDoc.title,
      tour_code: tourDoc.code,
      departure_date: new Date(),
      quantity: 1,
      quantity_adult: 1,
      price_adult: tourDoc.sale_price,
      subtotal: tourDoc.sale_price,
    }],
    subtotal: tourDoc.sale_price,
    total_amount: tourDoc.sale_price,
    final_amount: tourDoc.sale_price,
    order_status: status,
    payment_status: status === 'COMPLETED' ? 'PAID' : 'PENDING',
  });

async function runTests() {
  const ids = { reviews: [], orders: [], tours: [], users: [], categories: [] };
  let server = null;

  try {
    console.log('=== BẮT ĐẦU KIỂM THỬ REVIEW MODULE ===');
    await mongoose.connect(MONGO_URI);
    await Review.syncIndexes();

    const suffix = Date.now();
    const category = await Category.create({ name: `Test Cat Review ${suffix}`, slug: `test-cat-rv-${suffix}`, type: 'DOMESTIC' });
    ids.categories.push(category._id);

    const [userA, userB] = await Promise.all([
      User.create({ full_name: 'Nguyễn Văn Hùng', email: `rv_a_${suffix}@test.local`, phone: `091${String(suffix).slice(-7)}`, password_hash: 'mockhash', avatar_url: 'https://example.com/a.jpg', roles: ['CUSTOMER'], status: 'ACTIVE' }),
      User.create({ full_name: 'Trần Thị Mai', email: `rv_b_${suffix}@test.local`, phone: `092${String(suffix).slice(-7)}`, password_hash: 'mockhash', roles: ['CUSTOMER'], status: 'ACTIVE' }),
    ]);
    ids.users.push(userA._id, userB._id);

    const baseTour = { category_id: category._id, category: 'DOMESTIC', duration: '3N2Đ', original_price: 2500000, sale_price: 2500000, main_image: 'https://example.com/t.jpg' };
    const [tourActive, tourHidden, tourEmpty] = await Promise.all([
      Tour.create({ ...baseTour, code: `RVACT${suffix}`, title: `Tour Review Active ${suffix}`, destination_location: 'Đà Lạt', status: 'ACTIVE' }),
      Tour.create({ ...baseTour, code: `RVHID${suffix}`, title: `Tour Review Ẩn ${suffix}`, destination_location: 'Nha Trang', status: 'INACTIVE' }),
      Tour.create({ ...baseTour, code: `RVEMP${suffix}`, title: `Tour Chưa Có Review ${suffix}`, destination_location: 'Phú Quốc', status: 'ACTIVE' }),
    ]);
    ids.tours.push(tourActive._id, tourHidden._id, tourEmpty._id);

    const [ord1, ord2, ordPending, ordHidden] = await Promise.all([
      makeOrder(userA._id, tourActive, 'COMPLETED', suffix, 1),
      makeOrder(userA._id, tourActive, 'COMPLETED', suffix, 2),
      makeOrder(userB._id, tourActive, 'PENDING_PAYMENT', suffix, 3),
      makeOrder(userA._id, tourHidden, 'COMPLETED', suffix, 4),
    ]);
    ids.orders.push(ord1._id, ord2._id, ordPending._id, ordHidden._id);

    // 1. AC-10: Chặn tạo review khi chưa có đơn COMPLETED
    assert.strictEqual((await reviewService.checkReviewEligibility(userB._id, tourActive._id)).canReview, false);
    await assert.rejects(() => reviewService.createReview(userB._id, { tour_id: tourActive._id, rating: 5, comment: 'Trái phép' }), (e) => e.statusCode === 403);
    console.log('PASS [AC-10]: Chặn tạo review khi chưa có đơn COMPLETED');

    // 2. AC-20 / FIX-05: Từ chối comment rỗng hoặc quá 1000 ký tự
    await assert.rejects(() => reviewService.createReview(userA._id, { tour_id: tourActive._id, rating: 5, comment: '   ' }), (e) => e.statusCode === 400);
    await assert.rejects(() => reviewService.createReview(userA._id, { tour_id: tourActive._id, rating: 5, comment: 'a'.repeat(1001) }), (e) => e.statusCode === 400);
    console.log('PASS [AC-20]: Reject comment rỗng và >1000 ký tự');

    // 3. AC-11 & AC-21: Gửi 2 request đồng thời cùng (order_id, tour_id) -> chỉ 1 review được tạo
    const concurrent = await Promise.allSettled([
      reviewService.createReview(userA._id, { tour_id: tourActive._id, order_id: ord1._id, rating: 5, comment: 'Đà Lạt rất tuyệt vời!' }),
      reviewService.createReview(userA._id, { tour_id: tourActive._id, order_id: ord1._id, rating: 5, comment: 'Request trùng đồng thời' }),
    ]);
    const ok = concurrent.filter((r) => r.status === 'fulfilled');
    const fail = concurrent.filter((r) => r.status === 'rejected');
    assert.strictEqual(ok.length, 1);
    assert.strictEqual(fail.length, 1);
    assert.strictEqual(fail[0].reason.statusCode, 400);
    ids.reviews.push(ok[0].value._id);
    console.log('PASS [AC-11 & AC-21]: Chống tạo trùng khi gửi đồng thời');

    // Tạo thêm review 3 sao, review tour ẩn và các review pending/rejected/deleted
    const [rev3, revHid, revPend, revRej, revDel] = await Promise.all([
      reviewService.createReview(userA._id, { tour_id: tourActive._id, order_id: ord2._id, rating: 3, comment: 'Lịch trình ổn nhưng hơi gấp.' }),
      reviewService.createReview(userA._id, { tour_id: tourHidden._id, order_id: ordHidden._id, rating: 4, comment: 'Tour Nha Trang rất vui' }),
      Review.create({ tour_id: tourActive._id, user_id: userB._id, rating: 1, comment: 'Pending', status: 'pending' }),
      Review.create({ tour_id: tourActive._id, user_id: userB._id, rating: 1, comment: 'Rejected', status: 'rejected' }),
      Review.create({ tour_id: tourActive._id, user_id: userB._id, rating: 1, comment: 'Deleted', status: 'approved', deleted_at: new Date() }),
    ]);
    ids.reviews.push(rev3._id, revHid._id, revPend._id, revRej._id, revDel._id);

    // 4. AC-02, AC-12, AC-15, FIX-01, DEC-08
    const tourRes = await reviewService.getReviewsByTour(tourActive._id, { page: 1, limit: 10 });
    assert.strictEqual(tourRes.reviews.length, 2);
    assert.strictEqual(tourRes.stats.totalReviews, 2);
    assert.strictEqual(tourRes.stats.averageRating, 4);
    assert.strictEqual(tourRes.reviews[0].user_id.email, undefined);
    assert.strictEqual(tourRes.reviews[0].user_id.avatar_url, 'https://example.com/a.jpg');
    assert.strictEqual(tourRes.reviews[0].user_id.full_name, 'Nguyễn V. Hùng');
    console.log('PASS [AC-02, AC-12, AC-15, FIX-01, DEC-08]: Public filter, avatar_url, không lộ email, rút gọn tên');

    // 5. AC-08: Tour chưa có review -> averageRating = 0
    const emptyRes = await reviewService.getReviewsByTour(tourEmpty._id);
    assert.strictEqual(emptyRes.stats.totalReviews, 0);
    assert.strictEqual(emptyRes.stats.averageRating, 0);
    console.log('PASS [AC-08]: Tour chưa có review trả averageRating = 0');

    // 6. AC-03, AC-04, AC-05, AC-17, AC-22
    const pubFiltered = await reviewPublicService.getPublicReviews({ tourId: String(tourActive._id), rating: 5, includeStats: true });
    assert.strictEqual(pubFiltered.items.length, 1);
    assert.strictEqual(pubFiltered.stats.totalReviews, 2);
    assert.strictEqual(pubFiltered.stats.distribution[3], 1);
    assert.strictEqual(pubFiltered.stats.distribution[5], 1);

    const pubLow = await reviewPublicService.getPublicReviews({ tourId: String(tourActive._id), sort: 'lowest' });
    assert.strictEqual(pubLow.items[0].rating, 3);
    assert.strictEqual(pubLow.items[1].rating, 5);
    assert.strictEqual((await reviewPublicService.getPublicReviews({ search: tourActive.code })).items.length, 2);
    assert.strictEqual((await reviewPublicService.getPublicReviews({ search: '.*(abc)[test]' + 'x'.repeat(150) })).items.length, 0);
    console.log('PASS [AC-03, AC-04, AC-05, AC-17, AC-22]: Lọc sao, stats đầy đủ, sort, search an toàn');

    // 7. AC-16 & DEC-10: Review tour ẩn vẫn hiển thị với isAvailable = false
    const pubHidden = await reviewPublicService.getPublicReviews({ tourId: String(tourHidden._id), includeStats: true });
    assert.strictEqual(pubHidden.items.length, 1);
    assert.strictEqual(pubHidden.items[0].tour.isAvailable, false);
    assert.strictEqual(pubHidden.stats.totalReviews, 1);
    console.log('PASS [AC-16 & DEC-10]: Review tour ẩn hiển thị với isAvailable = false');

    // 8. AC-19: Trang chủ limit=3 không chạy thống kê thừa
    const pubHome = await reviewPublicService.getPublicReviews({ limit: 3 });
    assert.ok(Array.isArray(pubHome.items) && pubHome.items.length <= 3);
    assert.strictEqual(pubHome.stats, undefined);
    console.log('PASS [AC-19]: Gọi limit=3 tương thích HomePage và không chạy stats');

    // 9. DEC-11: Xóa mềm rồi không được review lại cùng đơn/tour
    await Review.findByIdAndUpdate(rev3._id, { deleted_at: new Date() });
    const eligAfterDel = await reviewService.checkReviewEligibility(userA._id, tourActive._id, ord2._id);
    assert.strictEqual(eligAfterDel.canReview, false);
    assert.strictEqual(eligAfterDel.reason, 'ALREADY_REVIEWED');
    console.log('PASS [DEC-11]: Không cho đánh giá lại sau khi xóa mềm');

    // 10. AC-14: Admin search theo tên khách & mã tour
    const adminByUser = await reviewAdminService.getAdminReviews({ search: 'Nguyễn Văn Hùng' });
    assert.ok(adminByUser.reviews.some((r) => String(r._id) === String(ok[0].value._id)));
    assert.ok((await reviewAdminService.getAdminReviews({ search: tourActive.code })).reviews.length >= 1);
    console.log('PASS [AC-14]: Admin tìm kiếm theo tên khách và mã tour');

    // 11. FIX-13: Kiểm tra index bằng explain()
    const explain = await Review.find({ status: 'approved', deleted_at: null }).sort({ created_at: -1, _id: -1 }).limit(10).explain('executionStats');
    assert.ok(JSON.stringify(explain.queryPlanner?.winningPlan || {}).includes('IXSCAN'), 'Truy vấn public cần sử dụng IXSCAN');
    console.log('PASS [FIX-13]: Truy vấn public sử dụng IXSCAN');

    // 12. FIX-02 & HTTP routes
    server = app.listen(0);
    const { port } = server.address();
    const tokenA = jwt.sign({ id: userA._id }, JWT_SECRET, { expiresIn: '5m' });
    assert.strictEqual((await requestJson(port, '/api/reviews/eligibility/not-a-mongo-id', { token: tokenA })).status, 400);
    const pubHttp = await requestJson(port, '/api/reviews/public?limit=3');
    assert.strictEqual(pubHttp.status, 200);
    assert.ok(Array.isArray(pubHttp.body?.data?.items));
    console.log('PASS [FIX-02 & HTTP]: eligibility MongoId trả 400 & /reviews/public trả 200');

    // 13. FIX-12: Rate limiter trả 429
    const limiter = createRateLimiter({ windowMs: 60000, max: 2 });
    let statusCode = 0;
    const mockRes = { set: () => {}, status: (c) => ({ json: () => { statusCode = c; } }) };
    const mockReq = { user: { _id: 'u1' }, ip: '127.0.0.1' };
    limiter(mockReq, mockRes, () => {});
    limiter(mockReq, mockRes, () => {});
    limiter(mockReq, mockRes, () => {});
    assert.strictEqual(statusCode, 429);
    console.log('PASS [FIX-12]: Rate limiter trả 429 khi vượt ngưỡng');

    console.log('\n=== TẤT CẢ 13 NHÓM KIỂM THỬ REVIEW MODULE ĐỀU THÀNH CÔNG! ===');
  } finally {
    if (server) server.close();
    if (ids.reviews.length) await Review.deleteMany({ _id: { $in: ids.reviews } });
    if (ids.orders.length) await Order.deleteMany({ _id: { $in: ids.orders } });
    if (ids.tours.length) await Tour.deleteMany({ _id: { $in: ids.tours } });
    if (ids.users.length) await User.deleteMany({ _id: { $in: ids.users } });
    if (ids.categories.length) await Category.deleteMany({ _id: { $in: ids.categories } });
    await mongoose.disconnect().catch(() => {});
  }
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
