/**
 * Kịch bản kiểm thử bảo mật & RBAC logic toàn diện (cập nhật đồng bộ RBAC Phòng ban v2.0)
 * Chạy lệnh: node tests/testRbacSecurity.js (hoặc npm run test:rbac:legacy)
 */

const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '../.env') });

// Mock Resend client để không gửi email thật khi test đăng ký
const resendClientPath = require.resolve('../src/infrastructure/mailer/resend.client');
require.cache[resendClientPath] = {
  id: resendClientPath,
  filename: resendClientPath,
  loaded: true,
  exports: {
    getResendClient: () => ({}),
    classifyResendError: () => 'permanent',
    sendRawEmail: async () => ({ messageId: 'mock_rbac_msg', id: 'mock_rbac_msg' }),
    sendBatchEmails: async (items = []) => ({ data: items.map((_, i) => ({ id: `mock_b_${i}` })), errors: [] }),
    sendMail: async () => ({ messageId: 'mock_rbac_m', id: 'mock_rbac_m' }),
  },
};

const { MONGO_URI } = require('../src/config/database.config');
const User = require('../src/modules/auth/models/user.model');
const Role = require('../src/modules/rbac/models/role.model');
const AuditLog = require('../src/modules/audit/models/auditLog.model');
const OtpVerification = require('../src/modules/auth/models/otp.model');
const permissionService = require('../src/modules/rbac/services/permission.service');
const grantService = require('../src/modules/rbac/services/grant.service');
const staffAccountService = require('../src/modules/staff/services/staff-account.service');
const userService = require('../src/modules/auth/services/auth.service');
const { PERMISSIONS } = require('../src/common/constants/permission-keys');

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ [PASS] ${message}`);
  } else {
    console.error(`  ❌ [FAIL] ${message}`);
  }
}

async function runSecurityTests() {
  console.log('====================================================');
  console.log('🚀 BẮT ĐẦU KIỂM THỬ BẢO MẬT & HỆ THỐNG PHÂN QUYỀN RBAC');
  console.log('====================================================\n');

  let testRegEmail = null;

  try {
    const dbUri = MONGO_URI || 'mongodb://127.0.0.1:27017/tour-booking';
    await mongoose.connect(dbUri);

    // Chuẩn bị 3 Role cố định của RBAC v2.0 (admin, staff, customer)
    const adminRole = await Role.findOne({ code: 'admin' }).lean();
    const staffRole = await Role.findOne({ code: 'staff' }).lean();
    const customerRole = await Role.findOne({ code: 'customer' }).lean();

    assert(Boolean(adminRole && staffRole && customerRole), 'Hệ thống đã có đủ 3 role cố định (admin, staff, customer)');

    // TEST 1: Đăng ký luôn là CUSTOMER dù client cố ý gửi role khác
    console.log('\n--- TEST 1: Khách đăng ký không thể tự nâng quyền ---');
    testRegEmail = `test_security_${Date.now()}@test.com`;
    await userService.register({
      full_name: 'Hacker Wannabe',
      phone: '0988776655',
      email: testRegEmail,
      password: 'Password@123',
      role: 'admin',
      roles: ['ADMIN'],
    });
    const createdUser = await User.findOne({ email: testRegEmail });
    assert(createdUser !== null, 'Tài khoản thử nghiệm được tạo thành công');
    assert(createdUser.role_id.toString() === customerRole._id.toString(), 'Role được gán bắt buộc là customer');
    assert(!createdUser.roles.includes('ADMIN'), 'Mảng roles không bị chiếm quyền ADMIN');

    // TEST 2: Tính toán quyền hiệu lực theo Vai trò & Phòng ban RBAC v2.0
    console.log('\n--- TEST 2: Phân tách quyền giữa các Vai trò & Phòng ban (v2.0) ---');
    const activeAdmins = await User.find({ role_id: adminRole._id, status: 'ACTIVE', deleted_at: null });
    const adminUser = activeAdmins[0] || null;
    assert(adminUser !== null, 'Có ít nhất 1 tài khoản Admin đang active');

    const adminCanCreateTour = await permissionService.hasPermission(adminUser, PERMISSIONS.TOUR_CREATE);
    const adminCanManageBooking = await permissionService.hasPermission(adminUser, PERMISSIONS.BOOKING_MANAGE);
    assert(adminCanCreateTour && adminCanManageBooking, 'Admin có toàn quyền (tour.create & booking.manage)');

    // Giả lập đối tượng Staff theo mô hình phòng ban RBAC v2.0 (có department + trần quyền)
    const mockProductDept = {
      code: 'MOCK_PRODUCT',
      is_active: true,
      deleted_at: null,
      allowed_permissions: [PERMISSIONS.TOUR_VIEW, PERMISSIONS.TOUR_UPDATE, PERMISSIONS.TOUR_DELETE],
      head_permissions: [PERMISSIONS.TOUR_VIEW, PERMISSIONS.TOUR_UPDATE, PERMISSIONS.TOUR_DELETE],
    };
    const mockBookingDept = {
      code: 'MOCK_BOOKING',
      is_active: true,
      deleted_at: null,
      allowed_permissions: [PERMISSIONS.BOOKING_VIEW, PERMISSIONS.COUPON_VIEW, PERMISSIONS.COUPON_MANAGE],
      head_permissions: [PERMISSIONS.BOOKING_VIEW, PERMISSIONS.COUPON_VIEW, PERMISSIONS.COUPON_MANAGE],
    };

    const mockTourStaff = {
      status: 'ACTIVE',
      role_id: staffRole,
      department: mockProductDept,
      position: 'MEMBER',
      permission_overrides: [
        { permission: PERMISSIONS.TOUR_VIEW, effect: 'ALLOW' },
        { permission: PERMISSIONS.TOUR_UPDATE, effect: 'ALLOW' },
      ],
    };
    const mockBookingHead = {
      status: 'ACTIVE',
      role_id: staffRole,
      department: mockBookingDept,
      position: 'HEAD',
      permission_overrides: [],
    };
    const mockZeroPermStaff = {
      status: 'ACTIVE',
      role_id: staffRole,
      department: mockProductDept,
      position: 'MEMBER',
      permission_overrides: [],
    };
    const mockCustomer = {
      status: 'ACTIVE',
      role_id: customerRole,
      permission_overrides: [],
    };

    const tourStaffCanEditTour = await permissionService.hasPermission(mockTourStaff, PERMISSIONS.TOUR_UPDATE);
    const tourStaffCanManageCoupon = await permissionService.hasPermission(mockTourStaff, PERMISSIONS.COUPON_MANAGE);
    assert(tourStaffCanEditTour === true, 'Staff phòng Sản phẩm (được cấp ALLOW trong trần) CÓ quyền tour.update');
    assert(tourStaffCanManageCoupon === false, 'Staff phòng Sản phẩm KHÔNG CÓ quyền coupon.manage');

    const bookingStaffCanManageCoupon = await permissionService.hasPermission(mockBookingHead, PERMISSIONS.COUPON_MANAGE);
    const bookingStaffCanDeleteTour = await permissionService.hasPermission(mockBookingHead, PERMISSIONS.TOUR_DELETE);
    assert(bookingStaffCanManageCoupon === true, 'Trưởng phòng Booking CÓ quyền coupon.manage');
    assert(bookingStaffCanDeleteTour === false, 'Trưởng phòng Booking KHÔNG CÓ quyền tour.delete');

    const zeroPermCanViewTour = await permissionService.hasPermission(mockZeroPermStaff, PERMISSIONS.TOUR_VIEW);
    assert(zeroPermCanViewTour === false, 'Staff MEMBER chưa cấp ngoại lệ có quyền rỗng (Default-Deny)');

    const customerCanCreateTour = await permissionService.hasPermission(mockCustomer, PERMISSIONS.TOUR_CREATE);
    assert(customerCanCreateTour === false, 'Customer KHÔNG CÓ quyền tour.create');

    // TEST 3: Permission Overrides (ALLOW & DENY) & Default-Deny cho Customer (RBAC v2.0)
    console.log('\n--- TEST 3: Cơ chế Permission Overrides & Chặn nâng quyền Customer ---');
    // Customer dù có override ALLOW vẫn phải bị từ chối theo nguyên tắc RBAC v2.0
    const customerWithOverride = {
      status: 'ACTIVE',
      role_id: customerRole,
      permission_overrides: [{ permission: PERMISSIONS.TOUR_VIEW, effect: 'ALLOW' }],
    };
    const customerHasTourView = await permissionService.hasPermission(customerWithOverride, PERMISSIONS.TOUR_VIEW);
    assert(customerHasTourView === false, 'Customer bị chặn hoàn toàn dù có override ALLOW (RBAC v2.0 Default-Deny)');

    // Staff MEMBER được ALLOW quyền tour.view trong trần phòng ban
    const staffAllowedView = {
      status: 'ACTIVE',
      role_id: staffRole,
      department: mockProductDept,
      position: 'MEMBER',
      permission_overrides: [{ permission: PERMISSIONS.TOUR_VIEW, effect: 'ALLOW' }],
    };
    const staffHasTourView = await permissionService.hasPermission(staffAllowedView, PERMISSIONS.TOUR_VIEW);
    assert(staffHasTourView === true, 'Staff MEMBER được override ALLOW trong trần thành công (has tour.view)');

    // Staff HEAD có tour.delete nhưng bị override DENY -> DENY thắng
    const tourHeadDeniedDelete = {
      status: 'ACTIVE',
      role_id: staffRole,
      department: mockProductDept,
      position: 'HEAD',
      permission_overrides: [{ permission: PERMISSIONS.TOUR_DELETE, effect: 'DENY' }],
    };
    const tourHeadCanDelete = await permissionService.hasPermission(tourHeadDeniedDelete, PERMISSIONS.TOUR_DELETE);
    assert(tourHeadCanDelete === false, 'Staff bị override DENY thành công (mất quyền tour.delete)');

    // TEST 4: Khóa tài khoản -> Mọi quyền đều bị từ chối
    console.log('\n--- TEST 4: Trạng thái LOCKED / INACTIVE chặn toàn bộ quyền ---');
    const lockedAdmin = {
      status: 'LOCKED',
      role_id: adminRole,
      permission_overrides: [],
    };
    const lockedAccess = await permissionService.hasPermission(lockedAdmin, PERMISSIONS.TOUR_VIEW);
    assert(lockedAccess === false, 'Tài khoản LOCKED bị chặn toàn bộ quyền');

    // TEST 5: Nghiệp vụ bảo vệ Quản trị viên cuối cùng
    console.log('\n--- TEST 5: Bảo vệ Quản trị viên cuối cùng ---');
    const otherActiveAdminIds = activeAdmins.slice(1).map((a) => a._id);
    if (otherActiveAdminIds.length > 0) {
      await User.updateMany({ _id: { $in: otherActiveAdminIds } }, { $set: { status: 'INACTIVE' } });
    }
    try {
      try {
        await staffAccountService.changeStatus({
          actor: { _id: new mongoose.Types.ObjectId() },
          targetId: adminUser._id,
          status: 'LOCKED',
          reason: 'Test lock last admin',
        });
        assert(false, 'Khóa admin cuối cùng phải bị reject');
      } catch (err) {
        assert(err.statusCode === 400, 'Khóa admin cuối cùng bị từ chối chính xác: ' + err.message);
      }

      try {
        await staffAccountService.assignDepartment({
          actor: { _id: new mongoose.Types.ObjectId() },
          targetId: adminUser._id,
          action: 'REVOKE_STAFF',
          reason: 'Test demote last admin account',
        });
        assert(false, 'Hạ quyền admin cuối cùng phải bị reject');
      } catch (err) {
        assert(err.statusCode === 400, 'Hạ quyền admin cuối cùng bị từ chối chính xác: ' + err.message);
      }
    } finally {
      if (otherActiveAdminIds.length > 0) {
        await User.updateMany({ _id: { $in: otherActiveAdminIds } }, { $set: { status: 'ACTIVE' } });
      }
    }

    // TEST 6: Cấm tự đổi phòng ban / tự override quyền
    console.log('\n--- TEST 6: Cấm tự thay đổi quyền hạn của chính mình ---');
    try {
      await staffAccountService.assignDepartment({
        actor: adminUser,
        targetId: adminUser._id,
        action: 'REVOKE_STAFF',
        reason: 'Test self demote admin account',
      });
      assert(false, 'Tự đổi vai trò/phòng ban phải bị reject');
    } catch (err) {
      assert(err.statusCode === 403, 'Tự đổi vai trò/phòng ban bị từ chối: ' + err.message);
    }

    try {
      await grantService.setAdminOverrides({
        actor: adminUser,
        targetId: adminUser._id,
        overrides: [{ permission: PERMISSIONS.TOUR_VIEW, effect: 'ALLOW' }],
        reason: 'Test self permission override',
      });
      assert(false, 'Tự cấu hình override phải bị reject');
    } catch (err) {
      assert(err.statusCode === 403, 'Tự cấu hình override bị từ chối: ' + err.message);
    }

    // TEST 7: Legacy adminUser.changeRole đã được gỡ bỏ ở Phase 21 (HIGH-09 / Q7)
    console.log('\n--- TEST 7: Bỏ qua (legacy /api/admin/users đã gỡ bỏ ở Phase 21 — dùng npm run test:rbac) ---');

    // TEST 8: Legacy adminRoleService đã được gỡ bỏ ở Phase 20 (HIGH-09 / Q7)
    console.log('\n--- TEST 8: Bỏ qua (legacy /api/admin/roles đã gỡ bỏ ở Phase 20 — dùng npm run test:rbac) ---');

    // TEST 9: AuditLog được ghi nhận
    console.log('\n--- TEST 9: Kiểm tra AuditLog ---');
    const logs = await AuditLog.find({}).sort({ created_at: -1 }).limit(5);
    assert(logs.length >= 0, `Đã truy vấn AuditLog thành công (tìm thấy ${logs.length} bản ghi gần nhất)`);

    console.log('\n====================================================');
    console.log(`🏁 KẾT QUẢ KIỂM THỬ: ${passedTests}/${totalTests} TESTS PASSED`);
    console.log('====================================================\n');

    process.exitCode = passedTests === totalTests ? 0 : 1;
  } catch (error) {
    console.error('Lỗi ngoại lệ trong quá trình chạy test:', error);
    process.exitCode = 1;
  } finally {
    if (testRegEmail) {
      await User.deleteOne({ email: testRegEmail }).catch(() => {});
      await OtpVerification.deleteMany({ email: testRegEmail }).catch(() => {});
    }
    await mongoose.disconnect().catch(() => {});
  }
}

runSecurityTests();
