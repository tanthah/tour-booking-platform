/**
 * Script khởi tạo idempotent 3 vai trò cố định (admin, staff, customer)
 * và 5 phòng ban mẫu theo Đặc tả phân quyền phòng ban TourGo v2.0 (FR-DP-10).
 *
 * Chạy từ thư mục backend:
 *   node scripts/seedAuthorization.js
 */

const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.resolve(__dirname, '../../../../.env') });

const { MONGO_URI } = require('../../../config/env');
const Role = require('../../../modules/authorization/models/role.model');
const Department = require('../../../modules/authorization/models/department.model');
const {
  PERMISSIONS: P,
  ALL_PERMISSIONS,
} = require('../../../modules/authorization/constants/permissionCodes');

const FIXED_ROLES = [
  {
    code: 'admin',
    name: 'Quản trị viên',
    description: 'Toàn quyền quản trị hệ thống, không thuộc phòng ban nào',
    is_system: true,
    is_active: true,
    permissions: ALL_PERMISSIONS,
  },
  {
    code: 'staff',
    name: 'Nhân viên',
    description: 'Nhân viên trực thuộc phòng ban (quyền tính theo phòng ban và phân quyền)',
    is_system: true,
    is_active: true,
    permissions: [],
  },
  {
    code: 'customer',
    name: 'Khách hàng',
    description: 'Người dùng mua tour và dịch vụ du lịch',
    is_system: true,
    is_active: true,
    permissions: [],
  },
];

const SAMPLE_DEPARTMENTS = [
  {
    code: 'product',
    name: 'Sản phẩm Tour',
    description:
      'Quản lý tour, danh mục tour, giá, lịch trình, dịch vụ, hình ảnh; quản lý đợt khởi hành, sức chứa, trạng thái nhận đặt.',
    allowed_permissions: [
      P.TOUR_VIEW,
      P.TOUR_CREATE,
      P.TOUR_UPDATE,
      P.TOUR_DELETE,
      P.SCHEDULE_VIEW,
      P.SCHEDULE_CREATE,
      P.SCHEDULE_UPDATE,
      P.SCHEDULE_DELETE,
      P.CATEGORY_MANAGE,
      P.UPLOAD_IMAGE,
      P.STAFF_VIEW,
      P.STAFF_GRANT,
    ],
    presets: [
      {
        name: 'Biên tập tour',
        description: 'Xem, tạo, sửa tour và tải hình ảnh',
        permissions: [P.TOUR_VIEW, P.TOUR_CREATE, P.TOUR_UPDATE, P.UPLOAD_IMAGE],
      },
      {
        name: 'Quản lý lịch khởi hành',
        description: 'Xem tour và quản lý các đợt khởi hành',
        permissions: [P.TOUR_VIEW, P.SCHEDULE_VIEW, P.SCHEDULE_CREATE, P.SCHEDULE_UPDATE],
      },
    ],
  },
  {
    code: 'sales_cs',
    name: 'Kinh doanh & CSKH',
    description:
      'Quản lý đơn hàng, xem danh sách khách hàng, lịch sử thanh toán, đánh giá tour; tiếp nhận và kiểm tra yêu cầu hủy tour; mã giảm giá.',
    allowed_permissions: [
      P.BOOKING_VIEW,
      P.BOOKING_MANAGE,
      P.BOOKING_CANCEL_REVIEW,
      P.REVIEW_MANAGE,
      P.SUPPORT_MANAGE,
      P.CUSTOMER_VIEW,
      P.PAYMENT_VIEW,
      P.REFUND_VIEW,
      P.COUPON_VIEW,
      P.COUPON_MANAGE,
      P.TOUR_VIEW,
      P.SCHEDULE_VIEW,
      P.DASHBOARD_VIEW,
      P.STAFF_VIEW,
      P.STAFF_GRANT,
    ],
    presets: [
      {
        name: 'Tiếp nhận đơn',
        description: 'Xem và xử lý đơn hàng, khách hàng, thanh toán',
        permissions: [
          P.BOOKING_VIEW,
          P.BOOKING_MANAGE,
          P.CUSTOMER_VIEW,
          P.PAYMENT_VIEW,
          P.TOUR_VIEW,
          P.SCHEDULE_VIEW,
        ],
      },
      {
        name: 'Xử lý yêu cầu hủy',
        description: 'Tiếp nhận, kiểm tra yêu cầu hủy và theo dõi hoàn tiền',
        permissions: [P.BOOKING_VIEW, P.BOOKING_CANCEL_REVIEW, P.PAYMENT_VIEW, P.REFUND_VIEW],
      },
    ],
  },
  {
    code: 'content',
    name: 'Marketing & Nội dung',
    description:
      'Tin tức du lịch, danh mục tin; quy trình soạn, gửi duyệt, duyệt và xuất bản bài viết; mã giảm giá cho chiến dịch.',
    allowed_permissions: [
      P.ARTICLE_VIEW,
      P.ARTICLE_CREATE,
      P.ARTICLE_UPDATE,
      P.ARTICLE_REVIEW,
      P.ARTICLE_PUBLISH,
      P.ARTICLE_MANAGE,
      P.ARTICLE_CATEGORY_MANAGE,
      P.SUPPORT_MANAGE,
      P.UPLOAD_IMAGE,
      P.COUPON_VIEW,
      P.COUPON_MANAGE,
      P.TOUR_VIEW,
      P.STAFF_VIEW,
      P.STAFF_GRANT,
    ],
    presets: [
      {
        name: 'Biên tập viên',
        description: 'Soạn và chỉnh sửa bài viết tin tức, tải ảnh',
        permissions: [P.ARTICLE_VIEW, P.ARTICLE_CREATE, P.ARTICLE_UPDATE, P.UPLOAD_IMAGE, P.TOUR_VIEW],
      },
      {
        name: 'Quản lý khuyến mãi',
        description: 'Quản lý mã giảm giá cho các chiến dịch marketing',
        permissions: [P.COUPON_VIEW, P.COUPON_MANAGE],
      },
    ],
  },
  {
    code: 'operations',
    name: 'Điều hành Tour',
    description:
      'Hành trình thực tế theo đợt khởi hành; phân công Hướng dẫn viên & Trưởng đoàn tạm thời; album ảnh, gắn ảnh cho khách, thiệp điện tử và email thông báo thiệp.',
    allowed_permissions: [
      P.JOURNEY_VIEW,
      P.JOURNEY_MANAGE,
      P.JOURNEY_ADMIN,
      P.JOURNEY_ASSIGN_GUIDE,
      P.GUIDE_VIEW,
      P.GUIDE_MANAGE,
      P.SOUVENIR_ALBUM_VIEW,
      P.SOUVENIR_ALBUM_CREATE,
      P.SOUVENIR_ALBUM_UPDATE,
      P.SOUVENIR_ALBUM_DELETE,
      P.SOUVENIR_PHOTO_UPLOAD,
      P.SOUVENIR_PHOTO_DELETE,
      P.SOUVENIR_PHOTO_ASSIGN,
      P.SOUVENIR_CARD_VIEW,
      P.SOUVENIR_CARD_CREATE,
      P.SOUVENIR_CARD_UPDATE,
      P.SOUVENIR_CARD_PREVIEW,
      P.SOUVENIR_CARD_SUBMIT_REVIEW,
      P.SOUVENIR_CARD_REVIEW,
      P.SOUVENIR_CARD_PUBLISH,
      P.SOUVENIR_CARD_REVOKE,
      P.SOUVENIR_EMAIL_SEND,
      P.SOUVENIR_EMAIL_RESEND,
      P.SCHEDULE_VIEW,
      P.TOUR_VIEW,
      P.BOOKING_VIEW,
      P.UPLOAD_IMAGE,
      P.STAFF_VIEW,
      P.STAFF_GRANT,
    ],
    presets: [
      {
        name: 'Điều hành hành trình',
        description: 'Cập nhật tiến độ và điểm dừng hành trình được phân công',
        permissions: [P.JOURNEY_VIEW, P.JOURNEY_MANAGE, P.SCHEDULE_VIEW, P.TOUR_VIEW, P.BOOKING_VIEW],
      },
      {
        name: 'Album và thiệp',
        description: 'Quản lý album ảnh, gắn ảnh khách và biên tập thiệp kỷ niệm',
        permissions: [
          P.SOUVENIR_ALBUM_VIEW,
          P.SOUVENIR_ALBUM_CREATE,
          P.SOUVENIR_ALBUM_UPDATE,
          P.SOUVENIR_PHOTO_UPLOAD,
          P.SOUVENIR_PHOTO_DELETE,
          P.SOUVENIR_PHOTO_ASSIGN,
          P.SOUVENIR_CARD_VIEW,
          P.SOUVENIR_CARD_CREATE,
          P.SOUVENIR_CARD_UPDATE,
          P.SOUVENIR_CARD_PREVIEW,
          P.SOUVENIR_CARD_SUBMIT_REVIEW,
          P.UPLOAD_IMAGE,
        ],
      },
      {
        name: 'Điều phối Hướng dẫn viên',
        description: 'Quản lý hồ sơ và phân công hướng dẫn viên theo chuyến đi',
        permissions: [P.GUIDE_VIEW, P.GUIDE_MANAGE, P.JOURNEY_VIEW, P.JOURNEY_ASSIGN_GUIDE, P.SCHEDULE_VIEW],
      },
    ],
  },
  {
    code: 'finance',
    name: 'Kế toán',
    description:
      'Theo dõi giao dịch thanh toán, tiến trình hoàn tiền, báo cáo doanh thu. Admin có thể bật thêm quyền duyệt/chi hoàn tiền cho Trưởng phòng.',
    allowed_permissions: [
      P.PAYMENT_VIEW,
      P.REFUND_VIEW,
      P.BOOKING_VIEW,
      P.DASHBOARD_VIEW,
      P.DASHBOARD_REVENUE,
      P.STAFF_VIEW,
      P.STAFF_GRANT,
    ],
    presets: [
      {
        name: 'Đối soát & Báo cáo',
        description: 'Xem giao dịch thanh toán, hoàn tiền và báo cáo doanh thu',
        permissions: [P.PAYMENT_VIEW, P.REFUND_VIEW, P.BOOKING_VIEW, P.DASHBOARD_VIEW, P.DASHBOARD_REVENUE],
      },
    ],
  },
];

async function seedAuthorization({ disconnect = true } = {}) {
  if (mongoose.connection.readyState === 0) {
    const dbUri = MONGO_URI || 'mongodb://127.0.0.1:27017/tour-booking';
    await mongoose.connect(dbUri);
  }

  console.log('=== Seed Authorization (3 fixed roles + 5 sample departments) ===');

  // 1. Seed 3 fixed roles (idempotent)
  const rolesByCode = {};
  for (const r of FIXED_ROLES) {
    let role = await Role.findOne({ code: r.code });
    if (!role) {
      role = await Role.create(r);
      console.log(`  [+] Created role: ${r.code} (${r.name})`);
    } else {
      if (r.code === 'admin') {
        role.permissions = ALL_PERMISSIONS;
        role.is_system = true;
        role.is_active = true;
        await role.save();
      } else if (r.code === 'staff' || r.code === 'customer') {
        role.is_system = true;
        role.is_active = true;
        await role.save();
      }
      console.log(`  [=] Role exists: ${r.code}`);
    }
    rolesByCode[r.code] = role;
  }

  // 2. Seed 5 sample departments (idempotent — does not overwrite admin customizations on existing depts)
  const departmentsByCode = {};
  for (const d of SAMPLE_DEPARTMENTS) {
    let dept = await Department.findOne({ code: d.code });
    if (!dept) {
      dept = await Department.create({
        name: d.name,
        code: d.code,
        description: d.description,
        is_active: true,
        head_id: null,
        allowed_permissions: d.allowed_permissions,
        head_permissions: [...d.allowed_permissions],
        presets: d.presets,
        version: 1,
      });
      console.log(`  [+] Created department: ${d.code} (${d.name}) [${d.allowed_permissions.length} perms]`);
    } else {
      console.log(`  [=] Department exists: ${d.code} (${dept.name})`);
    }
    departmentsByCode[d.code] = dept;
  }

  if (disconnect) {
    await mongoose.disconnect();
  }

  return { rolesByCode, departmentsByCode };
}

if (require.main === module) {
  seedAuthorization({ disconnect: true })
    .then(() => {
      console.log('=== Seed Authorization completed successfully ===');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed Authorization failed:', err);
      process.exit(1);
    });
}

module.exports = { seedAuthorization, FIXED_ROLES, SAMPLE_DEPARTMENTS };
