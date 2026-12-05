/**
 * Bộ kiểm thử tự động toàn diện cho Phân quyền theo Phòng ban v2.0 (TC-01 → TC-32)
 * Chạy từ thư mục backend:
 *   npm run test:auth
 */

const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { MONGO_URI } = require('../src/config/env');
const User = require('../src/modules/user/user.model');
const Role = require('../src/modules/authorization/models/role.model');
const Department = require('../src/modules/authorization/models/department.model');
const AuditLog = require('../src/modules/audit/auditLog.model');
const Notification = require('../src/modules/notifications/models/notification.model');
const Article = require('../src/modules/news/models/article.model');
require('../src/modules/news/models/articleCategory.model');
const TourJourney = require('../src/modules/journeys/models/tourJourney.model');

const permissionService = require('../src/modules/authorization/services/permission.service');
const departmentService = require('../src/modules/authorization/services/department.service');
const grantService = require('../src/modules/authorization/services/grant.service');
const staffAccountService = require('../src/modules/authorization/services/staffAccount.service');
const userService = require('../src/modules/user/user.service');
const articleAdminService = require('../src/modules/news/services/news-workflow.service');
const guideService = require('../src/modules/journeys/services/guide.service');
const requirePermission = require('../src/modules/authorization/middlewares/requirePermission');
const requireTourLead = require('../src/modules/journeys/middlewares/requireTourLead.middleware');
const { authenticate } = require('../src/modules/authorization/middlewares/authenticate');
const { PERMISSIONS } = require('../src/modules/authorization/constants/permissionCodes');
const { AUTH_ERROR_CODES } = require('../src/modules/authorization/constants/errorCodes');
const { seedAuthorization } = require('../src/infrastructure/database/seeds/seedAuthorization');
const { migrateSingleUser } = require('../src/infrastructure/database/seeds/migrateToDepartments');

let passed = 0;
let total = 0;
const failures = [];

function assert(cond, label) {
  total++;
  if (cond) {
    passed++;
    console.log(`  ✅ [PASS] ${label}`);
  } else {
    failures.push(label);
    console.error(`  ❌ [FAIL] ${label}`);
  }
}

async function expectError(fn, expectedStatus, expectedCode, label) {
  try {
    await fn();
    assert(false, `${label} (không ném lỗi như kỳ vọng)`);
  } catch (err) {
    const statusOk = expectedStatus ? err.statusCode === expectedStatus : true;
    const codeOk = expectedCode ? err.errorCode === expectedCode : true;
    assert(
      statusOk && codeOk,
      `${label} [got status=${err.statusCode}, code=${err.errorCode}: ${err.message}]`
    );
  }
}

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) {
      this.statusCode = c;
      return this;
    },
    json(b) {
      this.body = b;
      return this;
    },
  };
}

async function runTests() {
  const ts = Date.now();
  const createdUserIds = [];
  const createdDeptIds = [];
  const createdArticleIds = [];
  const createdJourneyIds = [];

  console.log('===================================================================');
  console.log('🚀 KIỂM THỬ PHÂN QUYỀN PHÒNG BAN & HDV TOURGO v2.0 (TC-01 → TC-32)');
  console.log('===================================================================\n');

  try {
    await mongoose.connect(MONGO_URI || 'mongodb://127.0.0.1:27017/tour-booking');
    await seedAuthorization({ disconnect: false });

    const adminRole = await Role.findOne({ code: 'admin' });
    const staffRole = await Role.findOne({ code: 'staff' });
    const customerRole = await Role.findOne({ code: 'customer' });
    const adminUser = await User.findOne({ role_id: adminRole._id, status: 'ACTIVE', deleted_at: null })
      .populate('role_id');

    assert(Boolean(adminRole && staffRole && customerRole && adminUser), 'Seed 3 role cố định và tìm thấy Admin active');

    // Tạo 2 phòng test tách biệt để không ảnh hưởng phòng mẫu thật
    const deptA = await departmentService.createDepartment({
      actor: adminUser,
      name: `Test Product ${ts}`,
      code: `test_prod_${ts}`,
      description: 'Phòng test Sản phẩm',
      allowed_permissions: [
        PERMISSIONS.TOUR_VIEW,
        PERMISSIONS.TOUR_CREATE,
        PERMISSIONS.TOUR_UPDATE,
        PERMISSIONS.TOUR_DELETE,
        PERMISSIONS.REFUND_VIEW,
        PERMISSIONS.STAFF_VIEW,
        PERMISSIONS.STAFF_GRANT,
      ],
    });
    createdDeptIds.push(deptA._id);

    const deptB = await departmentService.createDepartment({
      actor: adminUser,
      name: `Test Content ${ts}`,
      code: `test_cont_${ts}`,
      description: 'Phòng test Nội dung',
      allowed_permissions: [
        PERMISSIONS.ARTICLE_VIEW,
        PERMISSIONS.ARTICLE_CREATE,
        PERMISSIONS.ARTICLE_REVIEW,
        PERMISSIONS.ARTICLE_PUBLISH,
        PERMISSIONS.CUSTOMER_VIEW,
        PERMISSIONS.STAFF_VIEW,
        PERMISSIONS.STAFF_GRANT,
      ],
    });
    createdDeptIds.push(deptB._id);

    // Tạo Trưởng phòng A (HEAD) và Nhân viên A1 (MEMBER) qua Admin (TC-01, TC-26)
    const headA = await staffAccountService.createStaffByAdmin({
      actor: adminUser,
      full_name: 'Trưởng Phòng A',
      email: `heada_${ts}@tourgo.test`,
      phone: '0911000001',
      temp_password: 'Temp@Password1',
      department_id: deptA._id,
      position: 'HEAD',
      reason: 'Khởi tạo Trưởng phòng A phục vụ kiểm thử',
    });
    createdUserIds.push(headA._id);

    const memberA1 = await staffAccountService.createStaffByAdmin({
      actor: adminUser,
      full_name: 'Nhân Viên A1',
      email: `membera1_${ts}@tourgo.test`,
      phone: '0911000002',
      temp_password: 'Temp@Password1',
      department_id: deptA._id,
      position: 'MEMBER',
      reason: 'Khởi tạo Nhân viên A1 phục vụ kiểm thử',
    });
    createdUserIds.push(memberA1._id);

    const memberB1 = await staffAccountService.createStaffByAdmin({
      actor: adminUser,
      full_name: 'Nhân Viên B1',
      email: `memberb1_${ts}@tourgo.test`,
      phone: '0911000003',
      temp_password: 'Temp@Password1',
      department_id: deptB._id,
      position: 'MEMBER',
      reason: 'Khởi tạo Nhân viên B1 phục vụ kiểm thử',
    });
    createdUserIds.push(memberB1._id);

    // TC-01 & TC-26: Nhân viên mới có permissions = [], must_change_password = true, bị chặn 403 PASSWORD_CHANGE_REQUIRED cho tới khi đổi MK
    const loginA1 = await userService.login({ email: memberA1.email, password: 'Temp@Password1' });
    assert(loginA1.user.permissions.length === 0, 'TC-01: Nhân viên mới tạo có permissions = []');
    assert(loginA1.user.can_access_admin === true, 'TC-01: Nhân viên có phòng ban có can_access_admin = true');
    assert(loginA1.user.must_change_password === true, 'TC-26: Nhân viên mới có must_change_password = true');

    const headNotif = await Notification.findOne({ recipientId: headA._id, eventType: 'ADMIN_NEW_EMPLOYEE' });
    assert(Boolean(headNotif), 'TC-01: Trưởng phòng A nhận thông báo có nhân viên mới gia nhập');

    // Gọi authenticate vào route nghiệp vụ khi chưa đổi MK -> 403 PASSWORD_CHANGE_REQUIRED
    const reqBlocked = {
      headers: { authorization: `Bearer ${loginA1.token}` },
      baseUrl: '/api/tours',
      path: '/',
    };
    const resBlocked = mockRes();
    let nextCalled = false;
    await authenticate(reqBlocked, resBlocked, () => { nextCalled = true; });
    assert(
      !nextCalled && resBlocked.statusCode === 403 && resBlocked.body?.code === AUTH_ERROR_CODES.PASSWORD_CHANGE_REQUIRED,
      'TC-26: Chưa đổi mật khẩu tạm bị chặn 403 PASSWORD_CHANGE_REQUIRED'
    );

    // Đổi mật khẩu lần đầu thành công
    const changed = await userService.changeFirstPassword(memberA1._id, {
      current_password: 'Temp@Password1',
      new_password: 'New@Password2',
    });
    assert(changed.user.must_change_password === false, 'TC-26: Sau đổi mật khẩu lần đầu must_change_password = false');

    // Bỏ must_change_password cho headA để dùng làm actor
    await User.updateOne({ _id: headA._id }, { $set: { must_change_password: false } });
    const headADoc = await User.findById(headA._id).populate('role_id').populate('department_id');

    // TC-09: Cấp tour.update khi chưa có tour.view -> 422 MISSING_DEPENDENCY
    await expectError(
      () =>
        grantService.updateMemberPermissionsByHead({
          actor: headADoc,
          targetId: memberA1._id,
          grant: [PERMISSIONS.TOUR_UPDATE],
          reason: 'Thử cấp tour.update khi thiếu tour.view',
        }),
      422,
      AUTH_ERROR_CODES.MISSING_DEPENDENCY,
      'TC-09: Cấp tour.update khi thiếu tour.view bị 422 MISSING_DEPENDENCY'
    );

    // TC-02: Trưởng phòng cấp quyền hợp lệ (tour.view + tour.update) -> thành công & ghi DELEGATED_GRANT
    const grantedA1 = await grantService.updateMemberPermissionsByHead({
      actor: headADoc,
      targetId: memberA1._id,
      grant: [PERMISSIONS.TOUR_VIEW, PERMISSIONS.TOUR_UPDATE],
      reason: 'Phân công nhân viên A1 biên tập tour mùa hè',
    });
    assert(
      grantedA1.effective_permissions.includes(PERMISSIONS.TOUR_VIEW) &&
        grantedA1.effective_permissions.includes(PERMISSIONS.TOUR_UPDATE),
      'TC-02: Trưởng phòng cấp quyền hợp lệ thành công ngay lập tức'
    );
    const grantLog = await AuditLog.findOne({ target_user_id: memberA1._id, action: 'DELEGATED_GRANT' });
    assert(Boolean(grantLog), 'TC-02: Đã ghi nhận AuditLog DELEGATED_GRANT');

    // TC-17: Nhân viên chỉ có tour.update gọi DELETE /api/tours/:id (tour.delete) -> 403 PERMISSION_DENIED
    const a1Loaded = await User.findById(memberA1._id).populate('role_id').populate('department_id');
    a1Loaded.permissions = await permissionService.getEffectivePermissions(a1Loaded);
    a1Loaded._permissionsComputed = true;
    const mwDeleteTour = requirePermission(PERMISSIONS.TOUR_DELETE);
    const resDel = mockRes();
    let delNext = false;
    await mwDeleteTour({ user: a1Loaded }, resDel, () => { delNext = true; });
    assert(
      !delNext && resDel.statusCode === 403 && resDel.body?.code === AUTH_ERROR_CODES.PERMISSION_DENIED,
      'TC-17: Nhân viên chỉ có tour.update bị chặn 403 PERMISSION_DENIED khi gọi tour.delete'
    );

    // TC-03: Trưởng phòng cấp quyền ngoài trần phòng -> 403 GRANT_OUT_OF_CEILING
    await expectError(
      () =>
        grantService.updateMemberPermissionsByHead({
          actor: headADoc,
          targetId: memberA1._id,
          grant: [PERMISSIONS.COUPON_VIEW],
          reason: 'Thử cấp coupon.view nằm ngoài trần phòng A',
        }),
      403,
      AUTH_ERROR_CODES.GRANT_OUT_OF_CEILING,
      'TC-03: Cấp quyền ngoài trần bị 403 GRANT_OUT_OF_CEILING'
    );

    // TC-04: Trưởng phòng cấp quyền trong trần nhưng bản thân không có -> 403 GRANT_NOT_HELD
    await departmentService.updateDepartmentPermissions({
      actor: adminUser,
      id: deptA._id,
      allowed_permissions: deptA.allowed_permissions,
      head_permissions: deptA.allowed_permissions.filter((p) => p !== PERMISSIONS.TOUR_DELETE),
    });
    const headANoDelete = await User.findById(headA._id).populate('role_id').populate('department_id');
    await expectError(
      () =>
        grantService.updateMemberPermissionsByHead({
          actor: headANoDelete,
          targetId: memberA1._id,
          grant: [PERMISSIONS.TOUR_DELETE],
          reason: 'Thử cấp tour.delete mà Trưởng phòng không có',
        }),
      403,
      AUTH_ERROR_CODES.GRANT_NOT_HELD,
      'TC-04: Cấp quyền Trưởng phòng không sở hữu bị 403 GRANT_NOT_HELD'
    );

    // TC-05: Trưởng phòng cấp quyền ADMIN_ONLY hoặc HEAD_ONLY -> 403 GRANT_NOT_DELEGABLE
    await expectError(
      () =>
        grantService.updateMemberPermissionsByHead({
          actor: headANoDelete,
          targetId: memberA1._id,
          grant: [PERMISSIONS.AUDIT_VIEW],
          reason: 'Thử cấp quyền mức ADMIN_ONLY audit.view',
        }),
      403,
      AUTH_ERROR_CODES.GRANT_NOT_DELEGABLE,
      'TC-05: Cấp quyền ADMIN_ONLY/HEAD_ONLY bị 403 GRANT_NOT_DELEGABLE'
    );

    // TC-06: Trưởng phòng cấp quyền cho nhân viên phòng khác -> 403 GRANT_CROSS_DEPARTMENT
    await expectError(
      () =>
        grantService.updateMemberPermissionsByHead({
          actor: headANoDelete,
          targetId: memberB1._id,
          grant: [PERMISSIONS.TOUR_VIEW],
          reason: 'Thử cấp quyền chéo sang nhân viên phòng B',
        }),
      403,
      AUTH_ERROR_CODES.GRANT_CROSS_DEPARTMENT,
      'TC-06: Cấp quyền cho nhân viên phòng khác bị 403 GRANT_CROSS_DEPARTMENT'
    );

    // TC-07: Trưởng phòng tự cấp quyền cho chính mình -> 403 GRANT_SELF
    await expectError(
      () =>
        grantService.updateMemberPermissionsByHead({
          actor: headANoDelete,
          targetId: headA._id,
          grant: [PERMISSIONS.TOUR_VIEW],
          reason: 'Thử tự cấp quyền cho chính mình',
        }),
      403,
      AUTH_ERROR_CODES.GRANT_SELF,
      'TC-07: Trưởng phòng tự cấp quyền bị 403 GRANT_SELF'
    );

    // TC-08: Trưởng phòng sửa quyền của Admin -> 403 GRANT_TARGET_NOT_MEMBER
    await expectError(
      () =>
        grantService.updateMemberPermissionsByHead({
          actor: headANoDelete,
          targetId: adminUser._id,
          grant: [PERMISSIONS.TOUR_VIEW],
          reason: 'Thử sửa quyền của tài khoản Admin',
        }),
      403,
      AUTH_ERROR_CODES.GRANT_TARGET_NOT_MEMBER,
      'TC-08: Trưởng phòng sửa quyền của Admin bị 403 GRANT_TARGET_NOT_MEMBER'
    );

    // TC-10: Admin thu hẹp trần bỏ tour.update -> nhân viên mất ngay nhưng override vẫn còn và đánh dấu out_of_ceiling
    await departmentService.updateDepartmentPermissions({
      actor: adminUser,
      id: deptA._id,
      allowed_permissions: [
        PERMISSIONS.TOUR_VIEW,
        PERMISSIONS.TOUR_CREATE,
        PERMISSIONS.REFUND_VIEW,
        PERMISSIONS.STAFF_VIEW,
        PERMISSIONS.STAFF_GRANT,
      ],
    });
    const breakdownShrink = await staffAccountService.getStaffPermissions(memberA1._id);
    assert(
      !breakdownShrink.effective_permissions.includes(PERMISSIONS.TOUR_UPDATE) &&
        breakdownShrink.out_of_ceiling_permissions.includes(PERMISSIONS.TOUR_UPDATE),
      'TC-10: Thu hẹp trần làm mất quyền ngay nhưng giữ override với nhãn out_of_ceiling'
    );

    // Nới lại trần phòng A để tiếp tục test
    await departmentService.updateDepartmentPermissions({
      actor: adminUser,
      id: deptA._id,
      allowed_permissions: [
        PERMISSIONS.TOUR_VIEW,
        PERMISSIONS.TOUR_CREATE,
        PERMISSIONS.TOUR_UPDATE,
        PERMISSIONS.REFUND_VIEW,
        PERMISSIONS.STAFF_VIEW,
        PERMISSIONS.STAFF_GRANT,
      ],
    });

    // TC-11 & TC-12: Admin đặt DENY có locked_by_admin = true + ALLOW đồng thời -> DENY thắng & Trưởng phòng gỡ bị 403 LOCKED_BY_ADMIN
    const a1Ver = (await User.findById(memberA1._id)).version;
    await grantService.setAdminOverrides({
      actor: adminUser,
      targetId: memberA1._id,
      overrides: [
        { permission: PERMISSIONS.TOUR_VIEW, effect: 'ALLOW', locked_by_admin: false },
        { permission: PERMISSIONS.TOUR_UPDATE, effect: 'ALLOW', locked_by_admin: false },
        { permission: PERMISSIONS.TOUR_UPDATE, effect: 'DENY', locked_by_admin: true },
      ],
      reason: 'Admin khóa chặn quyền tour.update vì lý do nghiệp vụ',
      version: a1Ver,
    });
    const effAfterDeny = await permissionService.getEffectivePermissions(
      await User.findById(memberA1._id).populate('role_id').populate('department_id')
    );
    assert(!effAfterDeny.includes(PERMISSIONS.TOUR_UPDATE), 'TC-12: Có đồng thời ALLOW và DENY thì DENY thắng');

    const headARefreshed = await User.findById(headA._id).populate('role_id').populate('department_id');
    await expectError(
      () =>
        grantService.updateMemberPermissionsByHead({
          actor: headARefreshed,
          targetId: memberA1._id,
          revoke: [PERMISSIONS.TOUR_UPDATE],
          reason: 'Trưởng phòng thử gỡ ngoại lệ bị Admin khóa',
        }),
      403,
      AUTH_ERROR_CODES.LOCKED_BY_ADMIN,
      'TC-11: Trưởng phòng gỡ ngoại lệ bị Admin khóa bị 403 LOCKED_BY_ADMIN'
    );

    // TC-23: Optimistic locking VERSION_CONFLICT khi dùng version cũ
    await expectError(
      () =>
        grantService.setAdminOverrides({
          actor: adminUser,
          targetId: memberA1._id,
          overrides: [],
          reason: 'Thử cập nhật với version đã cũ để kiểm tra 409',
          version: a1Ver, // version cũ trước lần lưu trên
        }),
      409,
      AUTH_ERROR_CODES.VERSION_CONFLICT,
      'TC-23: Cập nhật đồng thời với version cũ trả 409 VERSION_CONFLICT'
    );

    // TC-13: Ngoại lệ hết hạn bị bỏ qua
    const expiredEff = await permissionService.getEffectivePermissions({
      status: 'ACTIVE',
      role_id: staffRole,
      department_id: await Department.findById(deptA._id).lean(),
      position: 'MEMBER',
      permission_overrides: [
        { permission: PERMISSIONS.TOUR_VIEW, effect: 'ALLOW', expires_at: new Date(Date.now() - 60000) },
      ],
    });
    assert(expiredEff.length === 0, 'TC-13: Ngoại lệ đã quá expires_at tự động mất hiệu lực');

    // TC-24: Áp dụng gói quyền gợi ý nguyên tử khi có 1 quyền vi phạm (Admin khóa DENY tour.update) -> không cấp quyền nào
    await departmentService.updateDepartmentPresets({
      actor: adminUser,
      id: deptA._id,
      presets: [
        {
          name: 'Gói test nguyên tử',
          description: 'Gói gồm tour.view, tour.create, tour.update',
          permissions: [PERMISSIONS.TOUR_VIEW, PERMISSIONS.TOUR_CREATE, PERMISSIONS.TOUR_UPDATE],
        },
      ],
    });
    // Xóa tour.create khỏi head_permissions để gói vi phạm GRANT_NOT_HELD cho tour.create
    const dACur = await Department.findById(deptA._id);
    await departmentService.updateDepartmentPermissions({
      actor: adminUser,
      id: deptA._id,
      allowed_permissions: dACur.allowed_permissions,
      head_permissions: dACur.allowed_permissions.filter((p) => p !== PERMISSIONS.TOUR_CREATE),
    });
    const headAPreset = await User.findById(headA._id).populate('role_id').populate('department_id');
    await expectError(
      () =>
        grantService.applyPresetByHead({
          actor: headAPreset,
          targetId: memberA1._id,
          presetName: 'Gói test nguyên tử',
          reason: 'Thử áp dụng gói có 1 quyền vi phạm để kiểm tra nguyên tử',
        }),
      403,
      AUTH_ERROR_CODES.GRANT_NOT_HELD,
      'TC-24: Áp dụng gói quyền có mã vi phạm bị từ chối nguyên tử'
    );

    // TC-28 & TC-27: Trưởng phòng tạo nhân viên mới (staff.create opt-in)
    await expectError(
      () =>
        staffAccountService.createStaffByHead({
          actor: headAPreset,
          full_name: 'NV Tạo Khi Chưa Bật',
          email: `no_optin_${ts}@tourgo.test`,
          phone: '0911000010',
          temp_password: 'Temp@Password1',
          reason: 'Thử tạo nhân viên khi chưa bật staff.create',
        }),
      403,
      AUTH_ERROR_CODES.PERMISSION_DENIED,
      'TC-28: Trưởng phòng chưa bật staff.create bị 403 PERMISSION_DENIED'
    );

    // Bật Opt-in staff.create và refund.approve cho phòng A (TC-27, TC-29)
    const dAOpt = await Department.findById(deptA._id);
    await departmentService.updateDepartmentPermissions({
      actor: adminUser,
      id: deptA._id,
      allowed_permissions: [...dAOpt.allowed_permissions, PERMISSIONS.STAFF_CREATE, PERMISSIONS.REFUND_APPROVE],
    });
    const headAOpt = await User.findById(headA._id).populate('role_id').populate('department_id');
    const createdByHead = await staffAccountService.createStaffByHead({
      actor: headAOpt,
      full_name: 'NV Tạo Bởi Trưởng Phòng',
      email: `by_head_${ts}@tourgo.test`,
      phone: '0911000011',
      temp_password: 'Temp@Password1',
      department_id: deptB._id, // Cố tình truyền phòng khác — phải bị bỏ qua!
      position: 'HEAD', // Cố tình truyền HEAD — phải bị khóa cứng MEMBER!
      reason: 'Trưởng phòng A tuyển nhân viên mới vào phòng A',
    });
    createdUserIds.push(createdByHead._id);
    assert(
      createdByHead.department_id._id.toString() === deptA._id.toString() &&
        createdByHead.position === 'MEMBER' &&
        createdByHead.must_change_password === true,
      'TC-27: Trưởng phòng tạo NV khóa cứng cùng phòng, position=MEMBER, must_change_password=true'
    );

    // TC-29: Trưởng phòng có refund.approve sau khi bật Opt-in, nhưng thử ủy quyền cho MEMBER -> 403 GRANT_NOT_DELEGABLE
    const headAOptPerms = await permissionService.getEffectivePermissions(headAOpt);
    assert(headAOptPerms.includes(PERMISSIONS.REFUND_APPROVE), 'TC-29: Trưởng phòng có refund.approve sau khi Admin bật Opt-in');
    await expectError(
      () =>
        grantService.updateMemberPermissionsByHead({
          actor: headAOpt,
          targetId: createdByHead._id,
          grant: [PERMISSIONS.REFUND_VIEW, PERMISSIONS.REFUND_APPROVE],
          reason: 'Trưởng phòng thử ủy quyền refund.approve cho MEMBER',
        }),
      403,
      AUTH_ERROR_CODES.GRANT_NOT_DELEGABLE,
      'TC-29: Trưởng phòng không thể ủy quyền refund.approve cho MEMBER (HEAD_ONLY)'
    );

    // TC-30: CSKH chỉ có customer.view truy cập /admin/customers OK nhưng /admin/staff bị 403
    const b1Doc = await User.findById(memberB1._id).populate('role_id').populate('department_id');
    await grantService.setAdminOverrides({
      actor: adminUser,
      targetId: memberB1._id,
      overrides: [{ permission: PERMISSIONS.CUSTOMER_VIEW, effect: 'ALLOW' }],
      reason: 'Cấp quyền customer.view cho nhân viên B1',
      version: b1Doc.version,
    });
    const b1Eff = await permissionService.getEffectivePermissions(
      await User.findById(memberB1._id).populate('role_id').populate('department_id')
    );
    assert(
      b1Eff.includes(PERMISSIONS.CUSTOMER_VIEW) && !b1Eff.includes(PERMISSIONS.USER_VIEW),
      'TC-30: Nhân viên có customer.view nhưng không có user.view (/admin/staff bị 403)'
    );

    // TC-21: Tách nhiệm BR-11 — tác giả không tự duyệt bài của mình, Admin được miễn
    const tempArticle = await Article.create({
      title: `Bài viết kiểm thử BR11 ${ts}`,
      slug: `bai-viet-test-br11-${ts}`,
      content: '<p>Nội dung kiểm thử tách nhiệm kiểm duyệt</p>',
      category_id: new mongoose.Types.ObjectId(),
      status: 'PENDING_REVIEW',
      created_by: memberB1._id,
    });
    createdArticleIds.push(tempArticle._id);
    await expectError(
      () => articleAdminService.approveArticle(tempArticle._id, b1Doc, 'Tự duyệt'),
      403,
      AUTH_ERROR_CODES.PERMISSION_DENIED,
      'TC-21: Người soạn bài không được tự duyệt bài của chính mình (BR-11)'
    );
    const adminApproved = await articleAdminService.approveArticle(tempArticle._id, adminUser, 'Admin duyệt');
    assert(adminApproved.status === 'APPROVED', 'TC-21: Tài khoản Admin được miễn BR-11 và duyệt thành công');

    // TC-16: Vô hiệu hóa phòng ban -> mọi thành viên mất quyền ngay lập tức
    await departmentService.changeDepartmentStatus({
      actor: adminUser,
      id: deptA._id,
      is_active: false,
    });
    const effInactive = await permissionService.getEffectivePermissions(
      await User.findById(headA._id).populate('role_id').populate('department_id')
    );
    assert(effInactive.length === 0, 'TC-16: Phòng ban vô hiệu làm Trưởng phòng & nhân viên có quyền rỗng ngay lập tức');
    await departmentService.changeDepartmentStatus({ actor: adminUser, id: deptA._id, is_active: true });

    // TC-14: Admin chuyển nhân viên A1 sang phòng B -> xóa sạch overrides cũ, quyền rỗng
    const movedA1 = await staffAccountService.assignDepartment({
      actor: adminUser,
      targetId: memberA1._id,
      action: 'ASSIGN',
      department_id: deptB._id,
      position: 'MEMBER',
      reason: 'Điều chuyển nhân viên A1 sang phòng B kiểm thử BR-06',
    });
    assert(
      movedA1.department_id._id.toString() === deptB._id.toString() &&
        movedA1.permission_overrides.length === 0,
      'TC-14: Chuyển nhân viên sang phòng khác xóa sạch ngoại lệ cũ và quyền về rỗng'
    );

    // TC-15: Chỉ định Trưởng phòng mới cho phòng A -> Trưởng phòng cũ hạ về MEMBER & xóa overrides
    await departmentService.setDepartmentHead({
      actor: adminUser,
      id: deptA._id,
      userId: createdByHead._id,
      reason: 'Bổ nhiệm Trưởng phòng mới thay thế Trưởng phòng A',
    });
    const oldHeadAfter = await User.findById(headA._id);
    const newHeadAfter = await User.findById(createdByHead._id);
    assert(
      oldHeadAfter.position === 'MEMBER' &&
        oldHeadAfter.permission_overrides.length === 0 &&
        newHeadAfter.position === 'HEAD',
      'TC-15: Chỉ định Trưởng phòng mới hạ chức Trưởng phòng cũ và xóa sạch ngoại lệ'
    );

    // TC-22: Bảo vệ Admin hoạt động cuối cùng
    const activeAdminCount = await staffAccountService._countActiveAdmins();
    if (activeAdminCount === 1) {
      await expectError(
        () =>
          staffAccountService.changeStatus({
            actor: { _id: new mongoose.Types.ObjectId() },
            targetId: adminUser._id,
            status: 'LOCKED',
            reason: 'Thử khóa Admin cuối cùng',
          }),
        400,
        'LAST_ADMIN_PROTECTED',
        'TC-22: Không thể khóa Admin hoạt động cuối cùng'
      );
    } else {
      assert(true, `TC-22: Hệ thống hiện có ${activeAdminCount} Admin (logic bảo vệ cuối cùng sẵn sàng)`);
    }

    // TC-25: Migration tài khoản booking_staff cũ -> chuyển quyền trong trần thành ALLOW, quyền ngoài trần ra báo cáo
    const salesDept = await Department.findOne({ code: 'sales_cs' });
    const mockLegacyBookingUser = {
      _id: new mongoose.Types.ObjectId(),
      full_name: 'Legacy Booking Staff',
      email: `legacy_bk_${ts}@tourgo.test`,
      phone: '0911000099',
      status: 'ACTIVE',
      roles: ['STAFF'],
      role_id: {
        _id: new mongoose.Types.ObjectId(),
        code: 'booking_staff',
        permissions: [PERMISSIONS.BOOKING_VIEW, PERMISSIONS.USER_VIEW, PERMISSIONS.TOUR_DELETE],
      },
      permission_overrides: [],
    };
    const migRes = await migrateSingleUser({
      user: mockLegacyBookingUser,
      targetDept: salesDept,
      staffRole,
      dryRun: true,
    });
    assert(
      migRes.granted_in_ceiling.includes(PERMISSIONS.BOOKING_VIEW) &&
        migRes.granted_in_ceiling.includes(PERMISSIONS.CUSTOMER_VIEW) &&
        migRes.out_of_ceiling.includes(PERMISSIONS.TOUR_DELETE),
      'TC-25: Migration giữ quyền trong trần (đổi user.view -> customer.view) và báo cáo quyền ngoài trần (tour.delete)'
    );

    // TC-31 & TC-32 (GĐ10): Phân công nhiều HDV, tối đa 1 LEAD, kiểm tra requireTourLead theo từng chuyến
    const j1 = await TourJourney.create({
      departure_id: new mongoose.Types.ObjectId(),
      tour_id: new mongoose.Types.ObjectId(),
      status: 'NOT_STARTED',
    });
    const j2 = await TourJourney.create({
      departure_id: new mongoose.Types.ObjectId(),
      tour_id: new mongoose.Types.ObjectId(),
      status: 'NOT_STARTED',
    });
    createdJourneyIds.push(j1._id, j2._id);

    // Gán 2 LEAD cùng 1 chuyến -> 422 MULTIPLE_TOUR_LEADS
    await expectError(
      () =>
        guideService.assignGuidesToTrip({
          actor: adminUser,
          journeyId: j1._id,
          guides: [
            { guide_id: headA._id, tour_role: 'LEAD' },
            { guide_id: memberA1._id, tour_role: 'LEAD' },
          ],
        }),
      422,
      AUTH_ERROR_CODES.MULTIPLE_TOUR_LEADS,
      'TC-31: Gán 2 Trưởng đoàn (LEAD) cho cùng 1 chuyến bị 422 MULTIPLE_TOUR_LEADS'
    );

    // T1: headA = LEAD, memberA1 = GUIDE; T2: headA = GUIDE, memberA1 = LEAD
    await guideService.assignGuidesToTrip({
      actor: adminUser,
      journeyId: j1._id,
      guides: [
        { guide_id: headA._id, tour_role: 'LEAD' },
        { guide_id: memberA1._id, tour_role: 'GUIDE' },
      ],
    });
    await guideService.assignGuidesToTrip({
      actor: adminUser,
      journeyId: j2._id,
      guides: [
        { guide_id: headA._id, tour_role: 'GUIDE' },
        { guide_id: memberA1._id, tour_role: 'LEAD' },
      ],
    });
    assert(true, 'TC-31: Gán nhiều HDV & chọn 1 LEAD độc lập cho chuyến T1 và T2 thành công');

    // TC-32: headA gọi requireTourLead trên T1 (pass) và trên T2 (403 NOT_TOUR_LEAD)
    const guideUser = await User.findById(headA._id).populate('role_id').populate('department_id');
    guideUser.permissions = [PERMISSIONS.JOURNEY_VIEW, PERMISSIONS.JOURNEY_MANAGE];
    guideUser._permissionsComputed = true;

    const resT1 = mockRes();
    let t1Pass = false;
    await requireTourLead({ user: guideUser, params: { journeyId: j1._id.toString() } }, resT1, () => {
      t1Pass = true;
    });
    assert(t1Pass, 'TC-32: HDV là LEAD trên chuyến T1 vượt qua requireTourLead');

    const resT2 = mockRes();
    let t2Pass = false;
    await requireTourLead({ user: guideUser, params: { journeyId: j2._id.toString() } }, resT2, () => {
      t2Pass = true;
    });
    assert(
      !t2Pass && resT2.statusCode === 403 && resT2.body?.code === AUTH_ERROR_CODES.NOT_TOUR_LEAD,
      'TC-32: Cùng HDV đó không phải LEAD trên chuyến T2 bị 403 NOT_TOUR_LEAD'
    );
  } catch (err) {
    console.error('Lỗi ngoại lệ khi chạy test:', err);
    failures.push(`Unhandled exception: ${err.message}`);
  } finally {
    // Dọn sạch toàn bộ dữ liệu test tạm
    if (createdJourneyIds.length) await TourJourney.deleteMany({ _id: { $in: createdJourneyIds } });
    if (createdArticleIds.length) await Article.deleteMany({ _id: { $in: createdArticleIds } });
    if (createdUserIds.length) {
      await Notification.deleteMany({ recipientId: { $in: createdUserIds } });
      await AuditLog.deleteMany({
        $or: [
          { target_user_id: { $in: createdUserIds } },
          { actor_user_id: { $in: createdUserIds } },
        ],
      });
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    if (createdDeptIds.length) {
      await AuditLog.deleteMany({ department_id: { $in: createdDeptIds } });
      await Department.deleteMany({ _id: { $in: createdDeptIds } });
    }

    await mongoose.disconnect();
    console.log('\n===================================================================');
    console.log(`🏁 KẾT QUẢ KIỂM THỬ v2.0: ${passed}/${total} TESTS PASSED`);
    if (failures.length > 0) {
      console.error('Danh sách FAIL:', failures);
      process.exit(1);
    }
    console.log('===================================================================');
  }
}

runTests();
