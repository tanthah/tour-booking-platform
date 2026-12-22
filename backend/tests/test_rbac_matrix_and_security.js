/**
 * Automated Integration Test — Tin tức, Ma trận RBAC 5×6, Bảo mật, IDOR, Upload Cloudinary & Hành trình (File 5)
 * Phủ các Test Case: TC-26, TC-30, TC-31, TC-32, TC-33, TC-34, TC-35, TC-47.1, TC-47.2, TC-47.3, TC-48.1, TC-48.3, TC-49.1, TC-49.3
 * - Mock Resend; chạy thật upload/cleanup Cloudinary cho TC-47.3 (dọn sạch mọi tài nguyên đã upload ở khối finally)
 * - Cleanup sạch toàn bộ dữ liệu test ở khối finally
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const assert = require('assert');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { ensureTourgoTestDir } = require('./setup_tourgo_test');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// 1. Mock Resend & Cloudinary service trước khi require app/services
const resendClientPath = require.resolve('../src/infrastructure/mailer/resend.client');
require.cache[resendClientPath] = {
  id: resendClientPath,
  filename: resendClientPath,
  loaded: true,
  exports: {
    getResendClient: () => ({}),
    classifyResendError: () => 'permanent',
    sendRawEmail: async () => ({ messageId: 'mock_sec_msg', id: 'mock_sec_msg' }),
    sendBatchEmails: async (items = []) => ({ data: items.map((_, i) => ({ id: `mock_b_${i}` })), errors: [] }),
    sendMail: async () => ({ messageId: 'mock_sec_m', id: 'mock_sec_m' }),
  },
};

const cloudinaryServicePath = require.resolve('../src/infrastructure/storage/cloudinary.service');
const realCloudinarySvc = require(cloudinaryServicePath);
require.cache[cloudinaryServicePath] = {
  id: cloudinaryServicePath,
  filename: cloudinaryServicePath,
  loaded: true,
  exports: {
    ...realCloudinarySvc,
    deleteImage: async () => ({ result: 'ok' }),
    deleteImages: async () => ({ deleted: {} }),
    cleanupRemovedImages: async () => {},
  },
};

const { MONGO_URI } = require('../src/config/database.config');
const { JWT_SECRET } = require('../src/config/jwt.config');
const { getConfig: getZaloPayConfig } = require('../src/infrastructure/zalopay/zalopay.client');
const { authRateLimiter, otpRateLimiter } = require('../src/common/middlewares/rateLimit.middleware');
const app = require('../src/app');

const User = require('../src/modules/auth/models/user.model');
const Role = require('../src/modules/rbac/models/role.model');
const Department = require('../src/modules/rbac/models/department.model');
const Category = require('../src/modules/tours/models/category.model');
const Tour = require('../src/modules/tours/models/tour.model');
const TourDeparture = require('../src/modules/departures/models/tourDeparture.model');
const Order = require('../src/modules/bookings/models/order.model');
const OrderLog = require('../src/modules/bookings/models/orderLog.model');
const Payment = require('../src/modules/payments/models/payment.model');
const CancellationRequest = require('../src/modules/cancellations/models/cancellationRequest.model');
const Refund = require('../src/modules/cancellations/models/refund.model');
const TourJourney = require('../src/modules/journeys/models/tourJourney.model');
const JourneyStop = require('../src/modules/journeys/models/journeyStop.model');
const JourneyLog = require('../src/modules/journeys/models/journeyLog.model');
const Album = require('../src/modules/albums/models/album.model');
const AlbumPhoto = require('../src/modules/albums/models/albumPhoto.model');
const ArticleCategory = require('../src/modules/news/models/articleCategory.model');
const Article = require('../src/modules/news/models/article.model');
const ArticleReview = require('../src/modules/news/models/articleReview.model');
const ContactMessage = require('../src/modules/support/models/contact.model');
const Notification = require('../src/modules/notifications/models/notification.model');
const AuditLog = require('../src/modules/audit/models/auditLog.model');

const newsService = require('../src/modules/news/services/news.service');
const newsWorkflowService = require('../src/modules/news/services/news-workflow.service');
const grantValidationService = require('../src/modules/rbac/services/grant-validation.service');
const { renderSafeEmailMarkdown } = require('../src/modules/emails/services/email-markdown.service');

const RUN_ID = Date.now().toString();
const createdUserIds = [];
const createdDeptIds = [];
const createdTourIds = [];
const createdDepartureIds = [];
const createdOrderIds = [];
const createdJourneyIds = [];
const createdAlbumIds = [];
const createdArticleIds = [];
const createdContactIds = [];
const uploadedCloudinaryResources = [];
let server = null;
let baseUrl = '';

let passed = 0;
let failed = 0;
let skipped = 0;
const failures = [];

function check(label, cond, detail = '') {
  if (cond) {
    passed++;
    console.log(`  ✅ [PASS] ${label}${detail ? ` (${detail})` : ''}`);
  } else {
    failed++;
    const msg = `${label}${detail ? ` — ${detail}` : ''}`;
    failures.push(msg);
    console.error(`  ❌ [FAIL] ${msg}`);
  }
}

function skip(label, reason) {
  skipped++;
  console.log(`  ⏭️ [SKIP] ${label} — ${reason}`);
}

async function expectThrows(label, fn, expectedStatus, expectedCode = null) {
  try {
    await fn();
    check(label, false, `Mong đợi lỗi ${expectedStatus} nhưng lại thành công`);
  } catch (err) {
    const actualCode = err.errorCode || err.code;
    const statusOk = expectedStatus ? err.statusCode === expectedStatus : true;
    const codeOk = expectedCode ? actualCode === expectedCode : true;
    check(label, statusOk && codeOk, `status=${err.statusCode}${actualCode ? `, code=${actualCode}` : ''}: ${err.message}`);
  }
}

function httpRequest(method, urlPath, { token = null, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body !== null ? JSON.stringify(body) : null;
    const req = http.request(
      `${baseUrl}${urlPath}`,
      {
        method,
        headers: {
          Accept: 'application/json',
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          let json = null;
          try {
            json = raw ? JSON.parse(raw) : null;
          } catch {
            json = { raw };
          }
          resolve({ status: res.statusCode, headers: res.headers, body: json, raw });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function httpMultipartRequest(method, urlPath, { token = null, fields = {}, files = [] } = {}) {
  return new Promise((resolve, reject) => {
    const boundary = `----TourGoTestBoundary${crypto.randomBytes(8).toString('hex')}`;
    const chunks = [];

    for (const [key, value] of Object.entries(fields)) {
      chunks.push(
        Buffer.from(
          `--${boundary}\r\n` +
            `Content-Disposition: form-data; name="${key}"\r\n\r\n` +
            `${String(value)}\r\n`
        )
      );
    }

    for (const f of files) {
      const fileBuf = Buffer.isBuffer(f.buffer) ? f.buffer : fs.readFileSync(f.filePath);
      const filename = f.filename || path.basename(f.filePath);
      const contentType = f.contentType || 'application/octet-stream';
      chunks.push(
        Buffer.from(
          `--${boundary}\r\n` +
            `Content-Disposition: form-data; name="${f.field}"; filename="${filename}"\r\n` +
            `Content-Type: ${contentType}\r\n\r\n`
        )
      );
      chunks.push(fileBuf);
      chunks.push(Buffer.from('\r\n'));
    }

    chunks.push(Buffer.from(`--${boundary}--\r\n`));
    const bodyBuf = Buffer.concat(chunks);

    const req = http.request(
      `${baseUrl}${urlPath}`,
      {
        method,
        headers: {
          Accept: 'application/json',
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          'Content-Length': bodyBuf.length,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          let json = null;
          try {
            json = raw ? JSON.parse(raw) : null;
          } catch {
            json = { raw };
          }
          resolve({ status: res.statusCode, headers: res.headers, body: json, raw });
        });
      }
    );
    req.on('error', reject);
    req.write(bodyBuf);
    req.end();
  });
}

function makeJwt(userId, opts = { expiresIn: '1h' }) {
  return jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET || JWT_SECRET, opts);
}

function vnDateOffset(offsetDays, hour = 7) {
  const now = new Date();
  const vnParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const y = Number(vnParts.find((p) => p.type === 'year').value);
  const m = Number(vnParts.find((p) => p.type === 'month').value);
  const d = Number(vnParts.find((p) => p.type === 'day').value);
  return new Date(Date.UTC(y, m - 1, d + offsetDays, hour - 7, 0, 0, 0));
}

async function runTests() {
  console.log('===================================================================');
  console.log('🚀 FILE 5: KIỂM THỬ TIN TỨC, MA TRẬN RBAC 5×6, BẢO MẬT & HÀNH TRÌNH');
  console.log('   Phạm vi: TC-26, TC-30..35, TC-47.1..3 (Cloudinary), TC-48.1/3, TC-49.1/3');
  console.log('===================================================================\n');

  await mongoose.connect(MONGO_URI);
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  try {
    const [adminRole, staffRole, customerRole, anyCategory, anyArticleCat] = await Promise.all([
      Role.findOne({ code: 'admin' }).lean(),
      Role.findOne({ code: 'staff' }).lean(),
      Role.findOne({ code: 'customer' }).lean(),
      Category.findOne({ deleted_at: null }).lean(),
      ArticleCategory.findOne({ deleted_at: null }).lean(),
    ]);
    assert(adminRole && staffRole && customerRole && anyCategory && anyArticleCat, 'Thiếu dữ liệu nền DB');

    // Phòng ban test: Sản phẩm (chỉ cấp trần tour/schedule) và phòng bị tạm ngưng
    const deptProduct = await Department.create({
      code: `f5_prod_${RUN_ID}`,
      name: `Phòng Sản phẩm F5 ${RUN_ID}`,
      allowed_permissions: ['tour.view', 'tour.create', 'tour.update', 'schedule.view', 'staff.view', 'staff.grant'],
      head_permissions: ['tour.view', 'tour.create', 'tour.update', 'schedule.view', 'staff.view', 'staff.grant'],
      is_active: true,
    });
    const deptInactive = await Department.create({
      code: `f5_inact_${RUN_ID}`,
      name: `Phòng Tạm Ngưng F5 ${RUN_ID}`,
      allowed_permissions: ['tour.view', 'booking.view'],
      head_permissions: ['tour.view', 'booking.view'],
      is_active: false,
    });
    createdDeptIds.push(deptProduct._id, deptInactive._id);

    const createUser = async (prefix, roleObj, extra = {}) => {
      const u = await User.create({
        full_name: `User ${prefix}`,
        email: `${prefix}_${RUN_ID}@tourgo.test`,
        phone: `09${Math.floor(10000000 + Math.random() * 89999999)}`,
        password_hash: 'TourGo@123',
        status: 'ACTIVE',
        roles: [roleObj.code.toUpperCase()],
        role_id: roleObj._id,
        must_change_password: false,
        ...extra,
      });
      createdUserIds.push(u._id);
      return u;
    };

    const adminUser = await createUser('f5_admin', adminRole);
    const headProd = await createUser('f5_head_prod', staffRole, { department_id: deptProduct._id, position: 'HEAD' });
    deptProduct.head_id = headProd._id;
    await deptProduct.save();

    const staffTourOnly = await createUser('f5_staff_tour', staffRole, {
      department_id: deptProduct._id,
      position: 'MEMBER',
      permission_overrides: [
        { permission: 'tour.view', effect: 'ALLOW', granted_by: adminUser._id, granted_at: new Date() },
      ],
    });
    const staffZero = await createUser('f5_staff_zero', staffRole, {
      department_id: deptProduct._id,
      position: 'MEMBER',
      permission_overrides: [],
    });
    const custA = await createUser('f5_custa', customerRole);
    const custB = await createUser('f5_custb', customerRole);
    const staffAuthor = await createUser('f5_author', staffRole, { department_id: deptProduct._id, position: 'MEMBER' });
    const staffReviewer = await createUser('f5_reviewer', staffRole, { department_id: deptProduct._id, position: 'MEMBER' });

    const tokens = {
      Customer: makeJwt(custA._id),
      'Staff 0 quyền': makeJwt(staffZero._id),
      'Staff tour.view': makeJwt(staffTourOnly._id),
      'HEAD Sản phẩm': makeJwt(headProd._id),
      Admin: makeJwt(adminUser._id),
    };

    // =====================================================================
    // TC-26: Tin tức — bài tổng hợp thiếu nguồn, BR-11 tự duyệt & draft_version
    // =====================================================================
    console.log('\n--- [TC-26] Tin tức: bài tổng hợp, BR-11 tự duyệt & draft_version ---');
    await expectThrows(
      'TC-26: Bài curated thiếu sources bị chặn 400',
      () =>
        newsService.createArticle(
          {
            title: `Bài tổng hợp thiếu nguồn ${RUN_ID}`,
            summary: 'Sapo test',
            cover_image: { url: 'https://example.com/cov.jpg' },
            content: [{ type: 'paragraph', text: 'Nội dung test' }],
            content_source_type: 'curated',
            sources: [],
            category_id: anyArticleCat._id,
          },
          staffAuthor._id
        ),
      400
    );

    // Tạo bài tổng hợp hợp lệ -> gửi duyệt -> tác giả tự duyệt bị 403 -> người khác duyệt & xuất bản
    const art = await newsService.createArticle(
      {
        title: `Bài tổng hợp hợp lệ ${RUN_ID}`,
        summary: 'Sapo ban đầu',
        cover_image: { url: 'https://example.com/cov1.jpg' },
        content: [{ type: 'paragraph', text: 'Nội dung bản gốc công khai' }],
        content_source_type: 'curated',
        sources: [{ name: 'VnExpress Du lịch', url: 'https://vnexpress.net/du-lich' }],
        category_id: anyArticleCat._id,
      },
      staffAuthor._id
    );
    createdArticleIds.push(art._id);

    await newsWorkflowService.submitForReview(art._id, staffAuthor._id);
    const authorPop = await User.findById(staffAuthor._id).populate('role_id');
    const reviewerPop = await User.findById(staffReviewer._id).populate('role_id');

    await expectThrows(
      'TC-26: Tác giả (MEMBER) tự duyệt bài của mình bị chặn 403 (BR-11)',
      () => newsWorkflowService.approveArticle(art._id, authorPop, 'Tự duyệt'),
      403,
      'PERMISSION_DENIED'
    );

    await newsWorkflowService.approveArticle(art._id, reviewerPop, 'Người khác duyệt hợp lệ');
    const published = await newsWorkflowService.publishArticle(art._id, reviewerPop);
    check('TC-26: Người duyệt khác duyệt & xuất bản bài thành công (PUBLISHED)', published.status === 'PUBLISHED');

    // Sửa bài đang PUBLISHED -> lưu riêng vào draft_version, bản public giữ nguyên nội dung cũ
    const edited = await newsService.updateArticle(
      art._id,
      { title: `Tiêu đề chỉnh sửa nháp ${RUN_ID}`, summary: 'Sapo bản nháp mới' },
      staffAuthor._id
    );
    const pubBeforeApprove = await Article.findById(art._id).lean();
    check(
      'TC-26: Sửa bài PUBLISHED lưu vào draft_version, bản public giữ nguyên tiêu đề & sapo cũ',
      edited.title === `Bài tổng hợp hợp lệ ${RUN_ID}` &&
        pubBeforeApprove.summary === 'Sapo ban đầu' &&
        pubBeforeApprove.draft_version?.title === `Tiêu đề chỉnh sửa nháp ${RUN_ID}` &&
        pubBeforeApprove.draft_version?.status === 'DRAFT'
    );

    // Gửi duyệt & duyệt xuất bản draft_version -> cập nhật lên bản public và xóa draft_version
    await newsWorkflowService.submitForReview(art._id, staffAuthor._id);
    await newsWorkflowService.approveArticle(art._id, reviewerPop, 'Duyệt bản chỉnh sửa');
    const pubAfterDraft = await newsWorkflowService.publishArticle(art._id, reviewerPop);
    check(
      'TC-26: Sau khi duyệt xuất bản draft_version, bản public cập nhật tiêu đề mới & xóa draft_version',
      pubAfterDraft.title === `Tiêu đề chỉnh sửa nháp ${RUN_ID}` && pubAfterDraft.draft_version === null
    );

    // =====================================================================
    // TC-30, TC-31, TC-48.1: JWT Guard & Ma trận RBAC 5 nhóm × 6 module
    // =====================================================================
    console.log('\n--- [TC-30, TC-31, TC-48.1] JWT Guard & Ma trận RBAC 5 nhóm × 6 module ---');
    const rNoTok = await httpRequest('GET', '/api/v1/admin/tours');
    const rBadTok = await httpRequest('GET', '/api/v1/admin/tours', { token: 'invalid.jwt.token' });
    const expiredTok = makeJwt(adminUser._id, { expiresIn: '-10s' });
    const rExpTok = await httpRequest('GET', '/api/v1/admin/tours', { token: expiredTok });
    const noStackLeak = !/at\s+\w+\s+\(/.test(rNoTok.raw + rBadTok.raw + rExpTok.raw);
    check(
      'TC-30: Không token / token sai / token hết hạn đều trả 401 & không lộ stack trace',
      rNoTok.status === 401 && rBadTok.status === 401 && rExpTok.status === 401 && noStackLeak,
      `noTok=${rNoTok.status}, badTok=${rBadTok.status}, expTok=${rExpTok.status}`
    );

    const matrixModules = [
      { key: 'tours', path: '/api/v1/admin/tours' },
      { key: 'bookings', path: '/api/v1/admin/bookings/list' },
      { key: 'cancellations', path: '/api/v1/admin/cancellations' },
      { key: 'news', path: '/api/v1/admin/news' },
      { key: 'journeys', path: '/api/v1/admin/journeys' },
      { key: 'emails', path: '/api/v1/admin/emails/quota' },
    ];
    const expectedMatrix = {
      Customer: { tours: 403, bookings: 403, cancellations: 403, news: 403, journeys: 403, emails: 403 },
      'Staff 0 quyền': { tours: 403, bookings: 403, cancellations: 403, news: 403, journeys: 403, emails: 403 },
      'Staff tour.view': { tours: 200, bookings: 403, cancellations: 403, news: 403, journeys: 403, emails: 403 },
      'HEAD Sản phẩm': { tours: 200, bookings: 403, cancellations: 403, news: 403, journeys: 403, emails: 403 },
      Admin: { tours: 200, bookings: 200, cancellations: 200, news: 200, journeys: 200, emails: 200 },
    };

    let matrixAllMatch = true;
    const matrixRows = [];
    for (const [roleName, tok] of Object.entries(tokens)) {
      const cells = [];
      for (const mod of matrixModules) {
        const res = await httpRequest('GET', mod.path, { token: tok });
        const exp = expectedMatrix[roleName][mod.key];
        const ok = res.status === exp;
        if (!ok) matrixAllMatch = false;
        cells.push(`${mod.key}:${res.status}${ok ? '✓' : `≠${exp}`}`);
      }
      matrixRows.push(`     ${roleName.padEnd(16)} | ${cells.join(' | ')}`);
    }
    console.log('  📋 Bảng kết quả Ma trận RBAC 5×6:');
    matrixRows.forEach((r) => console.log(r));
    check('TC-31 & TC-48.1: Ma trận RBAC 5 nhóm tài khoản × 6 module (30 ô) khớp 100% (200 / 403)', matrixAllMatch);

    // =====================================================================
    // TC-32, TC-35, TC-49.1, TC-49.3: Chống IDOR, Ẩn dữ liệu nhạy cảm & Hành trình
    // =====================================================================
    console.log('\n--- [TC-32, TC-35, TC-49.1, TC-49.3] Chống IDOR, Ẩn nhạy cảm & Hành trình ---');
    const tourSec = await Tour.create({
      code: `F5-TOUR-${RUN_ID}`,
      title: 'Sapa Test Bảo Mật 3N2Đ',
      category_id: anyCategory._id,
      category: 'DOMESTIC',
      region: 'MIEN_BAC',
      destination_location: 'Sapa',
      duration: '3N2Đ',
      original_price: 4000000,
      sale_price: 4000000,
      main_image: 'https://example.com/sp.jpg',
      status: 'ACTIVE',
    });
    createdTourIds.push(tourSec._id);

    const depSec = await TourDeparture.create({
      product_id: tourSec._id,
      start_datetime: vnDateOffset(10, 7),
      meeting_point: `Ga Hà Nội (${RUN_ID})`,
      total_slots: 20,
      booked_slots: 2,
      reserved_slots: 0,
      status: 'OPEN',
    });
    createdDepartureIds.push(depSec._id);

    const itemBId = new mongoose.Types.ObjectId();
    const orderB = await Order.create({
      order_code: `ORD-F5-B-${RUN_ID}`,
      user_id: custB._id,
      customer_info: { full_name: custB.full_name, phone: custB.phone, email: custB.email },
      items: [
        {
          _id: itemBId,
          tour_id: tourSec._id,
          departure_id: depSec._id,
          tour_name: tourSec.title,
          tour_code: tourSec.code,
          departure_date: depSec.start_datetime,
          price_adult: 4000000,
          quantity_adult: 1,
          quantity: 1,
          subtotal: 4000000,
        },
      ],
      booking_customers: [
        {
          order_item_id: itemBId,
          full_name: 'Khách B Bí Mật',
          phone: '0909111222',
          id_number: '079099888777',
        },
      ],
      subtotal: 4000000,
      total_amount: 4000000,
      payment_method: 'ZALOPAY',
      payment_type: 'FULL',
      paid_amount: 4000000,
      remaining_amount: 0,
      payment_status: 'PAID',
      order_status: 'CONFIRMED',
    });
    createdOrderIds.push(orderB._id);

    const payB = await Payment.create({
      order_id: orderB._id,
      customer_id: custB._id,
      provider: 'zalopay',
      payment_type: 'full',
      amount: 4000000,
      status: 'success',
      app_trans_id: `261220_F5IDOR_${RUN_ID.slice(-6)}`,
      zp_trans_id: '261220F5B01',
      expires_at: new Date(Date.now() + 900000),
    });

    const journeySec = await TourJourney.create({
      departure_id: depSec._id,
      tour_id: tourSec._id,
      status: 'NOT_STARTED',
      created_by: adminUser._id,
    });
    createdJourneyIds.push(journeySec._id);

    const albumSec = await Album.create({
      departure_id: depSec._id,
      tour_id: tourSec._id,
      title: `Album F5 ${RUN_ID}`,
      created_by: adminUser._id,
    });
    createdAlbumIds.push(albumSec._id);
    const photoB = await AlbumPhoto.create({
      album_id: albumSec._id,
      departure_id: depSec._id,
      url: 'https://example.com/photoB.jpg',
      public_id: `mock_f5_photoB_${RUN_ID}`,
      visibility: 'PERSONAL_ONLY',
      assigned_passengers: [{ order_id: orderB._id, customer_id: custB._id, passenger_name: 'Khách B Bí Mật' }],
      uploaded_by: adminUser._id,
    });

    const tokCustA = makeJwt(custA._id);
    const tokCustB = makeJwt(custB._id);

    // Khách A thử truy cập toàn bộ tài nguyên riêng của Khách B -> 403/404
    const idorOrder = await httpRequest('GET', `/api/v1/customer/bookings/${orderB._id}`, { token: tokCustA });
    const idorLogs = await httpRequest('GET', `/api/v1/customer/bookings/${orderB._id}/logs`, { token: tokCustA });
    const idorCancels = await httpRequest('GET', `/api/v1/customer/bookings/${orderB._id}/cancellations`, { token: tokCustA });
    const idorRefunds = await httpRequest('GET', `/api/v1/customer/bookings/${orderB._id}/refunds`, { token: tokCustA });
    const idorPay = await httpRequest('GET', `/api/v1/customer/payments/${payB._id}/status`, { token: tokCustA });
    const idorJourney = await httpRequest('GET', `/api/v1/customer/journeys/${journeySec._id}`, { token: tokCustA });
    const idorPhoto = await httpRequest('GET', `/api/v1/customer/albums/photos/${photoB._id}/download`, { token: tokCustA });

    const isBlocked = (s) => s === 403 || s === 404;
    check(
      'TC-32: Khách A truy cập đơn/log/hủy/hoàn tiền/thanh toán/hành trình/ảnh của Khách B đều bị chặn 403/404',
      [idorOrder, idorLogs, idorCancels, idorRefunds, idorPay, idorJourney, idorPhoto].every((r) => isBlocked(r.status)),
      `order=${idorOrder.status}, logs=${idorLogs.status}, cancel=${idorCancels.status}, refund=${idorRefunds.status}, pay=${idorPay.status}, journey=${idorJourney.status}, photo=${idorPhoto.status}`
    );

    // TC-35: Response không lộ password_hash & đơn hàng khách không lộ id_number
    const ownProfileB = await httpRequest('GET', '/api/v1/customer/profile', { token: tokCustB });
    const ownOrderB = await httpRequest('GET', `/api/v1/customer/bookings/${orderB._id}`, { token: tokCustB });
    check(
      'TC-35: Response profile & đơn hàng KHÔNG bao giờ lộ password_hash và booking_customers.id_number',
      !ownProfileB.raw.includes('password_hash') &&
        !ownOrderB.raw.includes('password_hash') &&
        !ownOrderB.raw.includes('079099888777')
    );

    // TC-49.1: Khách B có đơn CONFIRMED xem được hành trình trước ngày khởi hành (200); Khách A có đơn PENDING_PAYMENT bị 403
    const orderAPending = await Order.create({
      order_code: `ORD-F5-APEND-${RUN_ID}`,
      user_id: custA._id,
      customer_info: { full_name: custA.full_name, phone: custA.phone, email: custA.email },
      items: [
        {
          tour_id: tourSec._id,
          departure_id: depSec._id,
          tour_name: tourSec.title,
          tour_code: tourSec.code,
          departure_date: depSec.start_datetime,
          price_adult: 4000000,
          quantity_adult: 1,
          quantity: 1,
          subtotal: 4000000,
        },
      ],
      subtotal: 4000000,
      total_amount: 4000000,
      payment_method: 'COUNTER',
      payment_type: 'FULL',
      paid_amount: 0,
      remaining_amount: 4000000,
      payment_status: 'PENDING',
      order_status: 'PENDING_PAYMENT',
    });
    createdOrderIds.push(orderAPending._id);

    const jViewConfirmed = await httpRequest('GET', `/api/v1/customer/journeys/${journeySec._id}`, { token: tokCustB });
    const jViewPending = await httpRequest('GET', `/api/v1/customer/journeys/${journeySec._id}`, { token: tokCustA });
    check(
      'TC-49.1: Khách có đơn CONFIRMED xem hành trình trước ngày đi (200); khách chỉ có PENDING_PAYMENT bị chặn (403)',
      jViewConfirmed.status === 200 && jViewPending.status === 403,
      `confirmed=${jViewConfirmed.status}, pending=${jViewPending.status}`
    );

    // TC-49.3: Nhân viên thiếu journey.admin hủy hành trình -> 403; Admin (có journey.admin) hủy -> 200 & lưu JourneyLog
    const jCancelNoPerm = await httpRequest('PATCH', `/api/v1/admin/journeys/${journeySec._id}/cancel`, {
      token: tokens['Staff tour.view'],
      body: { reason: 'Nhân viên không có quyền thử hủy hành trình' },
    });
    const jCancelAdmin = await httpRequest('PATCH', `/api/v1/admin/journeys/${journeySec._id}/cancel`, {
      token: tokens.Admin,
      body: { reason: 'Hủy hành trình do bão lớn để kiểm thử TC-49.3' },
    });
    const jLogsCount = await JourneyLog.countDocuments({ journey_id: journeySec._id });
    check(
      'TC-49.3: Staff thiếu journey.admin hủy hành trình bị 403; Admin hủy thành công (200) & ghi JourneyLog',
      jCancelNoPerm.status === 403 && jCancelAdmin.status === 200 && jLogsCount >= 1,
      `noPerm=${jCancelNoPerm.status}, admin=${jCancelAdmin.status}, logs=${jLogsCount}`
    );

    // =====================================================================
    // TC-33: Webhook ZaloPay (HMAC sai -> -1; HMAC đúng lặp 2 lần -> idempotent)
    // =====================================================================
    console.log('\n--- [TC-33] Webhook ZaloPay HMAC & Idempotency ---');
    const ordWebhook = await Order.create({
      order_code: `ORD-F5-WH-${RUN_ID}`,
      user_id: custA._id,
      customer_info: { full_name: custA.full_name, phone: custA.phone, email: custA.email },
      items: [
        {
          tour_id: tourSec._id,
          departure_id: depSec._id,
          tour_name: tourSec.title,
          tour_code: tourSec.code,
          departure_date: depSec.start_datetime,
          price_adult: 4000000,
          quantity_adult: 1,
          quantity: 1,
          subtotal: 4000000,
        },
      ],
      subtotal: 4000000,
      total_amount: 4000000,
      payment_method: 'ZALOPAY',
      payment_type: 'FULL',
      paid_amount: 0,
      remaining_amount: 4000000,
      payment_status: 'PENDING',
      order_status: 'PENDING_PAYMENT',
    });
    createdOrderIds.push(ordWebhook._id);

    const whTransId = `261220_F5WH_${RUN_ID.slice(-6)}`;
    await Payment.create({
      order_id: ordWebhook._id,
      customer_id: custA._id,
      provider: 'zalopay',
      payment_type: 'full',
      amount: 4000000,
      status: 'pending',
      app_trans_id: whTransId,
      expires_at: new Date(Date.now() + 900000),
    });

    const whDataStr = JSON.stringify({ app_trans_id: whTransId, zp_trans_id: '261220F5WH99', amount: 4000000 });
    const badMacRes = await httpRequest('POST', '/api/v1/webhooks/zalopay/callback', {
      body: { data: whDataStr, mac: '0'.repeat(64) },
    });
    const validMac = crypto.createHmac('sha256', getZaloPayConfig().key2).update(whDataStr).digest('hex');
    const okMac1 = await httpRequest('POST', '/api/v1/webhooks/zalopay/callback', {
      body: { data: whDataStr, mac: validMac },
    });
    const okMac2 = await httpRequest('POST', '/api/v1/webhooks/zalopay/callback', {
      body: { data: whDataStr, mac: validMac },
    });
    const ordWhAfter = await Order.findById(ordWebhook._id).lean();
    check(
      'TC-33: Webhook MAC sai trả return_code=-1; MAC đúng gửi lặp 2 lần idempotent, paid_amount chỉ cộng đúng 1 lần',
      badMacRes.body?.return_code === -1 &&
        okMac1.body?.return_code === 1 &&
        okMac2.body?.return_code === 1 &&
        ordWhAfter.paid_amount === 4000000,
      `badMac=${badMacRes.body?.return_code}, paid=${ordWhAfter.paid_amount}`
    );

    // =====================================================================
    // TC-48.3: Biên hiệu lực ngoại lệ expires_at & phòng ban tạm ngưng
    // =====================================================================
    console.log('\n--- [TC-48.3] Biên expires_at (>365 ngày / quá khứ) & ngoại lệ hết hạn / phòng ngưng ---');
    const over365 = new Date(Date.now() + 366 * 24 * 3600 * 1000).toISOString();
    const inPast = new Date(Date.now() - 60 * 1000).toISOString();
    await expectThrows(
      'TC-48.3: expires_at > 365 ngày bị chặn 400 VALIDATION_ERROR',
      () => Promise.resolve().then(() => grantValidationService.validateExpiresAt(over365)),
      400,
      'VALIDATION_ERROR'
    );
    await expectThrows(
      'TC-48.3: expires_at trong quá khứ bị chặn 400 VALIDATION_ERROR',
      () => Promise.resolve().then(() => grantValidationService.validateExpiresAt(inPast)),
      400,
      'VALIDATION_ERROR'
    );

    // Ngoại lệ ALLOW đã hết hạn + ngoại lệ vượt trần phòng -> gọi API bị 403
    const staffExpiredOverride = await createUser('f5_staff_exp_ov', staffRole, {
      department_id: deptProduct._id,
      position: 'MEMBER',
      permission_overrides: [
        {
          permission: 'tour.view',
          effect: 'ALLOW',
          granted_by: adminUser._id,
          granted_at: new Date(Date.now() - 7200000),
          expires_at: new Date(Date.now() - 60000), // Đã hết hạn
        },
        {
          permission: 'booking.view', // Vượt trần deptProduct
          effect: 'ALLOW',
          granted_by: adminUser._id,
          granted_at: new Date(),
        },
      ],
    });
    const staffInactiveDept = await createUser('f5_staff_inact', staffRole, {
      department_id: deptInactive._id,
      position: 'HEAD',
    });

    const rExpOv = await httpRequest('GET', '/api/v1/admin/tours', { token: makeJwt(staffExpiredOverride._id) });
    const rOutCeil = await httpRequest('GET', '/api/v1/admin/bookings/list', { token: makeJwt(staffExpiredOverride._id) });
    const rInactDept = await httpRequest('GET', '/api/v1/admin/tours', { token: makeJwt(staffInactiveDept._id) });
    check(
      'TC-48.3: Ngoại lệ hết hạn, ngoại lệ vượt trần & phòng ban tạm ngưng gọi API HTTP đều trả 403',
      rExpOv.status === 403 && rOutCeil.status === 403 && rInactDept.status === 403,
      `expired=${rExpOv.status}, outCeiling=${rOutCeil.status}, inactiveDept=${rInactDept.status}`
    );

    // =====================================================================
    // TC-47.1, TC-47.2 & TC-47.3: XSS, NoSQL Injection & Upload Cloudinary
    // =====================================================================
    console.log('\n--- [TC-47.1 -> TC-47.3] Bảo mật XSS, NoSQL Injection & Upload Cloudinary ---');
    const xssPayload = '<script>alert(1)</script> <img src=x onerror=alert(1)>';
    const renderedMd = renderSafeEmailMarkdown(`Xin chào {{fullName}} ${xssPayload}`, { fullName: '<script>x</script>' });
    check(
      'TC-47.1: Email Markdown escape hoàn toàn <script> & <img onerror=...>',
      !renderedMd.html.includes('<script>') &&
        !renderedMd.html.includes('<img src=x onerror=') &&
        renderedMd.html.includes('&lt;script&gt;')
    );

    const contactRes = await httpRequest('POST', '/api/v1/customer/support/contacts', {
      body: {
        full_name: 'Khách XSS Test',
        email: `xss_${RUN_ID}@tourgo.test`,
        phone: '0901234567',
        subject: 'Kiểm thử XSS',
        message: xssPayload,
      },
    });
    if (contactRes.body?.data?._id) createdContactIds.push(contactRes.body.data._id);
    check(
      'TC-47.1: Gửi payload XSS vào form liên hệ không làm crash JSON/DB (status 201/200)',
      contactRes.status === 201 || contactRes.status === 200,
      `status=${contactRes.status}`
    );

    // TC-47.2: NoSQL Injection trên login & search (route public: /api/v1/customer/tours/public)
    authRateLimiter.resetStore();
    const nosqlLogin = await httpRequest('POST', '/api/v1/auth/login', {
      body: { email: { $ne: null }, password: { $ne: null } },
    });
    const nosqlSearch = await httpRequest('GET', '/api/v1/customer/tours/public?search[$regex]=.*');
    check(
      'TC-47.2: NoSQL Injection trên /auth/login bị chặn (400/401, không đăng nhập được) & /tours/public?search[$regex]=.* an toàn (200)',
      (nosqlLogin.status === 400 || nosqlLogin.status === 401) &&
        !nosqlLogin.body?.data?.token &&
        nosqlSearch.status === 200,
      `login=${nosqlLogin.status}, search=${nosqlSearch.status}`
    );

    // TC-47.3: Upload ảnh/audio giả MIME, vượt dung lượng >5MB/>2MB, >5 ảnh đánh giá & upload hợp lệ lên Cloudinary
    const { files: assetFiles } = ensureTourgoTestDir();

    // 47.3a: RBAC upload — Customer & Staff thiếu quyền bị chặn 403
    const uploadImgCustRes = await httpMultipartRequest('POST', '/api/v1/upload/image?folder=tours', {
      token: tokCustA,
      files: [{ field: 'image', filePath: assetFiles.validImages[5], contentType: 'image/png' }],
    });
    const uploadAudioNoPermRes = await httpMultipartRequest('POST', '/api/v1/upload/audio?folder=settings', {
      token: tokens['Staff tour.view'],
      files: [{ field: 'audio', filePath: assetFiles.validWav, contentType: 'audio/wav' }],
    });
    check(
      'TC-47.3: Chặn Customer/Staff thiếu quyền gọi API upload ảnh & âm thanh (403)',
      uploadImgCustRes.status === 403 && uploadAudioNoPermRes.status === 403,
      `custImg=${uploadImgCustRes.status}, staffAudio=${uploadAudioNoPermRes.status}`
    );

    // 47.3b: Chặn SVG XSS & ảnh vượt 5MB tại Multer middleware (400)
    const svgRes = await httpMultipartRequest('POST', '/api/v1/upload/image?folder=tours', {
      token: tokens.Admin,
      files: [{ field: 'image', filePath: assetFiles.xssSvg, contentType: 'image/svg+xml' }],
    });
    const oversizeImgRes = await httpMultipartRequest('POST', '/api/v1/upload/image?folder=tours', {
      token: tokens.Admin,
      files: [{ field: 'image', filePath: assetFiles.oversizeImage, contentType: 'image/jpeg' }],
    });
    check(
      'TC-47.3: Chặn file SVG XSS (image/svg+xml) và ảnh vượt 5MB tại Multer (400)',
      svgRes.status === 400 && oversizeImgRes.status === 400,
      `svg=${svgRes.status}, oversizeImg=${oversizeImgRes.status}`
    );

    // 47.3c: Chặn file .exe đổi đuôi .jpg giả MIME image/jpeg (Cloudinary từ chối nội dung nhị phân sai định dạng)
    const fakeExeRes = await httpMultipartRequest('POST', '/api/v1/upload/image?folder=tours', {
      token: tokens.Admin,
      files: [{ field: 'image', filePath: assetFiles.fakeExeImage, contentType: 'image/jpeg' }],
    });
    if (fakeExeRes.body?.data?.public_id) {
      uploadedCloudinaryResources.push({ publicId: fakeExeRes.body.data.public_id, resourceType: 'image' });
    }
    check(
      'TC-47.3: Từ chối file .exe đổi đuôi .jpg giả MIME image/jpeg (không lưu được lên Cloudinary)',
      fakeExeRes.status !== 200 && fakeExeRes.body?.success === false && !fakeExeRes.body?.data?.url,
      `status=${fakeExeRes.status}, msg=${fakeExeRes.body?.message || ''}`
    );

    // 47.3d: Chặn audio sai MIME (.txt), quá 2MB (audio_3mb.mp3) và .txt đổi đuôi .mp3 giả MIME audio/mpeg
    const invalidAudioTxtRes = await httpMultipartRequest('POST', '/api/v1/upload/audio?folder=settings', {
      token: tokens.Admin,
      files: [{ field: 'audio', filePath: assetFiles.invalidAudioTxt, contentType: 'text/plain' }],
    });
    const oversizeAudioRes = await httpMultipartRequest('POST', '/api/v1/upload/audio?folder=settings', {
      token: tokens.Admin,
      files: [{ field: 'audio', filePath: assetFiles.oversizeAudio, contentType: 'audio/mpeg' }],
    });
    const fakeMp3Res = await httpMultipartRequest('POST', '/api/v1/upload/audio?folder=settings', {
      token: tokens.Admin,
      files: [{ field: 'audio', filePath: assetFiles.invalidAudioMp3, contentType: 'audio/mpeg' }],
    });
    if (fakeMp3Res.body?.data?.public_id) {
      uploadedCloudinaryResources.push({ publicId: fakeMp3Res.body.data.public_id, resourceType: 'video' });
    }
    check(
      'TC-47.3: Chặn audio sai MIME (.txt=400), quá 2MB (400) và .txt đổi đuôi .mp3 giả audio/mpeg',
      invalidAudioTxtRes.status === 400 &&
        oversizeAudioRes.status === 400 &&
        fakeMp3Res.status !== 200 &&
        fakeMp3Res.body?.success === false &&
        !fakeMp3Res.body?.data?.url,
      `txt=${invalidAudioTxtRes.status}, oversize=${oversizeAudioRes.status}, fakeMp3=${fakeMp3Res.status} (${fakeMp3Res.body?.message || ''})`
    );

    // 47.3e: Chặn upload 6 ảnh đánh giá (vượt giới hạn tối đa 5 ảnh)
    const sixReviewImagesRes = await httpMultipartRequest('POST', '/api/v1/customer/reviews/upload-images', {
      token: tokCustA,
      fields: { tour_id: tourSec._id.toString() },
      files: assetFiles.validImages.map((fp, idx) => ({
        field: 'images',
        filePath: fp,
        contentType: idx === 5 ? 'image/png' : 'image/jpeg',
      })),
    });
    check(
      'TC-47.3: Chặn gửi 6 ảnh đánh giá (vượt giới hạn tối đa 5 ảnh) với HTTP 400',
      sixReviewImagesRes.status === 400 && sixReviewImagesRes.body?.success === false,
      `status=${sixReviewImagesRes.status}, msg=${sixReviewImagesRes.body?.message || ''}`
    );

    // 47.3f: Upload thật 1 ảnh PNG hợp lệ & 1 file WAV hợp lệ lên Cloudinary và tự động xóa sạch ở finally
    const validImgRes = await httpMultipartRequest('POST', '/api/v1/upload/image?folder=tours', {
      token: tokens.Admin,
      files: [{ field: 'image', filePath: assetFiles.validImages[5], contentType: 'image/png' }],
    });
    if (validImgRes.body?.data?.public_id) {
      uploadedCloudinaryResources.push({ publicId: validImgRes.body.data.public_id, resourceType: 'image' });
    }
    const validAudioRes = await httpMultipartRequest('POST', '/api/v1/upload/audio?folder=settings', {
      token: tokens.Admin,
      files: [{ field: 'audio', filePath: assetFiles.validWav, contentType: 'audio/wav' }],
    });
    if (validAudioRes.body?.data?.public_id) {
      uploadedCloudinaryResources.push({ publicId: validAudioRes.body.data.public_id, resourceType: 'video' });
    }
    check(
      'TC-47.3: Upload ảnh PNG hợp lệ & âm thanh WAV hợp lệ lên Cloudinary thành công đúng thư mục',
      validImgRes.status === 200 &&
        String(validImgRes.body?.data?.url || '').includes('cloudinary.com') &&
        String(validImgRes.body?.data?.public_id || '').startsWith('tour-booking/tours/') &&
        validAudioRes.status === 200 &&
        String(validAudioRes.body?.data?.url || '').includes('cloudinary.com') &&
        String(validAudioRes.body?.data?.public_id || '').startsWith('tour-booking/settings/'),
      `img=${validImgRes.status} (${validImgRes.body?.data?.public_id || validImgRes.body?.message || 'none'}), audio=${validAudioRes.status} (${validAudioRes.body?.data?.public_id || validAudioRes.body?.message || 'none'})`
    );

    // =====================================================================
    // TC-34: Rate Limit (auth 10/15p, otp 5/10p) & Validation chuẩn 400
    // =====================================================================
    console.log('\n--- [TC-34] Rate Limit (429 + Retry-After) & Validation 400 ---');
    authRateLimiter.resetStore();
    otpRateLimiter.resetStore();

    let login11Res = null;
    for (let i = 1; i <= 11; i++) {
      login11Res = await httpRequest('POST', '/api/v1/auth/login', {
        body: { email: `nonexistent_${RUN_ID}@tourgo.test`, password: 'WrongPassword@1' },
      });
    }
    check(
      'TC-34: Request POST /api/v1/auth/login thứ 11 trả 429 kèm header Retry-After',
      login11Res.status === 429 && Boolean(login11Res.headers['retry-after']),
      `status=${login11Res.status}, Retry-After=${login11Res.headers['retry-after']}`
    );

    let forgot6Res = null;
    for (let i = 1; i <= 6; i++) {
      forgot6Res = await httpRequest('POST', '/api/v1/auth/forgot-password', {
        body: { email: `nonexistent_${RUN_ID}@tourgo.test` },
      });
    }
    check(
      'TC-34: Request POST /api/v1/auth/forgot-password thứ 6 trả 429 kèm header Retry-After',
      forgot6Res.status === 429 && Boolean(forgot6Res.headers['retry-after']),
      `status=${forgot6Res.status}, Retry-After=${forgot6Res.headers['retry-after']}`
    );

    // Validation 400 chuẩn JSON
    const badReviewRes = await httpRequest('POST', '/api/v1/customer/reviews', {
      token: tokCustA,
      body: { tourId: tourSec._id.toString(), rating: 6, comment: '' },
    });
    const badCartRes = await httpRequest('POST', '/api/v1/customer/cart/items', {
      token: tokCustA,
      body: { tour_id: tourSec._id.toString(), quantity_adult: -1 },
    });
    check(
      'TC-34: Payload sai kiểu (rating=6, quantity_adult=-1) trả 400 chuẩn JSON',
      badReviewRes.status === 400 && badCartRes.status === 400 && badCartRes.body?.success === false,
      `review=${badReviewRes.status}, cart=${badCartRes.status}`
    );

    authRateLimiter.resetStore();
    otpRateLimiter.resetStore();
  } finally {
    if (createdArticleIds.length > 0) {
      await Promise.all([
        ArticleReview.deleteMany({ article_id: { $in: createdArticleIds } }),
        Article.deleteMany({ _id: { $in: createdArticleIds } }),
      ]).catch(() => {});
    }
    if (createdAlbumIds.length > 0) {
      await Promise.all([
        AlbumPhoto.deleteMany({ album_id: { $in: createdAlbumIds } }),
        Album.deleteMany({ _id: { $in: createdAlbumIds } }),
      ]).catch(() => {});
    }
    if (createdJourneyIds.length > 0) {
      await Promise.all([
        JourneyStop.deleteMany({ journey_id: { $in: createdJourneyIds } }),
        JourneyLog.deleteMany({ journey_id: { $in: createdJourneyIds } }),
        TourJourney.deleteMany({ _id: { $in: createdJourneyIds } }),
      ]).catch(() => {});
    }
    if (createdOrderIds.length > 0) {
      await Promise.all([
        OrderLog.deleteMany({ order_id: { $in: createdOrderIds } }),
        Payment.deleteMany({ order_id: { $in: createdOrderIds } }),
        CancellationRequest.deleteMany({ order_id: { $in: createdOrderIds } }),
        Refund.deleteMany({ order_id: { $in: createdOrderIds } }),
        Order.deleteMany({ _id: { $in: createdOrderIds } }),
      ]).catch(() => {});
    }
    if (createdContactIds.length > 0) {
      await ContactMessage.deleteMany({ _id: { $in: createdContactIds } }).catch(() => {});
    }
    if (createdUserIds.length > 0) {
      await Promise.all([
        Notification.deleteMany({ recipientId: { $in: createdUserIds } }),
        AuditLog.deleteMany({
          $or: [{ actor_user_id: { $in: createdUserIds } }, { target_user_id: { $in: createdUserIds } }],
        }),
        User.deleteMany({ _id: { $in: createdUserIds } }),
      ]).catch(() => {});
    }
    if (createdDepartureIds.length > 0) {
      await TourDeparture.deleteMany({ _id: { $in: createdDepartureIds } }).catch(() => {});
    }
    if (createdTourIds.length > 0) {
      await Tour.deleteMany({ _id: { $in: createdTourIds } }).catch(() => {});
    }
    if (createdDeptIds.length > 0) {
      await Department.deleteMany({ _id: { $in: createdDeptIds } }).catch(() => {});
    }
    if (uploadedCloudinaryResources.length > 0) {
      await Promise.allSettled(
        uploadedCloudinaryResources.map((item) =>
          realCloudinarySvc.deleteFromCloudinary(item.publicId, { resourceType: item.resourceType })
        )
      );
    }

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
  }

  console.log('\n===================================================================');
  console.log(`🏁 KẾT QUẢ FILE 5 (RBAC MATRIX & SECURITY): ${passed}/${passed + failed} TESTS PASSED (${skipped} SKIPPED)`);
  if (failed > 0) {
    console.error('❌ Danh sách FAIL:', failures);
    process.exit(1);
  }
  console.log('===================================================================\n');
}

runTests().catch((err) => {
  console.error('❌ Lỗi nghiêm trọng File 5:', err);
  process.exit(1);
});
