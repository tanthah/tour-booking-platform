/**
 * Script di chuyển dữ liệu nhân viên cũ (tour_staff, booking_staff, custom roles)
 * sang mô hình Phòng ban v2.0 (role = staff + department_id + ALLOW overrides trong trần).
 *
 * Cách dùng (từ thư mục backend):
 *   node scripts/migrateToDepartments.js --dry-run
 *   node scripts/migrateToDepartments.js
 *   node scripts/migrateToDepartments.js --map=nv1@tourgo.vn:operations,nv2@tourgo.vn:sales_cs
 */

const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.resolve(__dirname, '../../../../.env') });

const { MONGO_URI } = require('../../../config/database.config');
const User = require('../../../modules/auth/models/user.model');
const Role = require('../../../modules/rbac/models/role.model');
const Department = require('../../../modules/rbac/models/department.model');
const { seedAuthorization } = require('./seedAuthorization');

const DEFAULT_ROLE_TO_DEPT = {
  booking_staff: 'sales_cs',
  tour_staff: 'product',
};

function parseArgs(argv) {
  const dryRun = argv.includes('--dry-run');
  const mapArg = argv.find((a) => a.startsWith('--map='));
  const customMap = {};
  if (mapArg) {
    const raw = mapArg.slice('--map='.length);
    for (const pair of raw.split(',')) {
      const [email, deptCode] = pair.split(':').map((s) => (s || '').trim().toLowerCase());
      if (email && deptCode) customMap[email] = deptCode;
    }
  }
  return { dryRun, customMap };
}

/**
 * Chuyển đổi 1 user legacy sang mô hình phòng ban (tách hàm để tái dùng trong test TC-25)
 */
async function migrateSingleUser({ user, targetDept, staffRole, dryRun = false }) {
  const oldRole = user.role_id && typeof user.role_id === 'object' ? user.role_id : null;
  const oldRolePerms = Array.isArray(oldRole?.permissions) ? oldRole.permissions : [];

  // Tính tập quyền cũ của user (role + ALLOW - DENY)
  const oldPerms = new Set(oldRolePerms);
  const existingOverrides = Array.isArray(user.permission_overrides) ? user.permission_overrides : [];
  for (const o of existingOverrides) {
    if (o.effect === 'ALLOW') oldPerms.add(o.permission);
  }
  for (const o of existingOverrides) {
    if (o.effect === 'DENY') oldPerms.delete(o.permission);
  }

  // Đặc biệt: user.view cũ ở booking_staff đổi sang customer.view trong v2.0
  if (oldPerms.has('user.view') && targetDept.code === 'sales_cs') {
    oldPerms.delete('user.view');
    oldPerms.add('customer.view');
  }

  const ceilingSet = new Set(targetDept.allowed_permissions || []);
  const grantedInCeiling = [];
  const outOfCeiling = [];

  for (const perm of oldPerms) {
    if (ceilingSet.has(perm)) {
      grantedInCeiling.push(perm);
    } else {
      outOfCeiling.push(perm);
    }
  }

  const now = new Date();
  const newOverrides = grantedInCeiling.map((perm) => ({
    permission: perm,
    effect: 'ALLOW',
    granted_by: null,
    granted_at: now,
    reason: 'Di chuyển dữ liệu sang mô hình phòng ban',
    expires_at: null,
    locked_by_admin: false,
  }));

  if (!dryRun) {
    user.role_id = staffRole._id;
    user.roles = ['STAFF'];
    user.department_id = targetDept._id;
    user.position = user.position || 'MEMBER';
    user.joined_department_at = user.joined_department_at || now;
    user.permission_overrides = newOverrides;
    user.version = (user.version || 1) + 1;
    await user.save();
  }

  return {
    user_id: user._id.toString(),
    email: user.email,
    old_role: oldRole?.code || 'unknown',
    target_department: targetDept.code,
    granted_in_ceiling: grantedInCeiling,
    out_of_ceiling: outOfCeiling,
  };
}

async function migrateToDepartments({ dryRun = false, customMap = {}, disconnect = true } = {}) {
  if (mongoose.connection.readyState === 0) {
    const dbUri = MONGO_URI || 'mongodb://127.0.0.1:27017/tour-booking';
    await mongoose.connect(dbUri);
  }

  // Đảm bảo đã có 3 role cố định và 5 phòng mẫu
  await seedAuthorization({ disconnect: false });

  const staffRole = await Role.findOne({ code: 'staff' });
  const departments = await Department.find({ deleted_at: null });
  const deptByCode = {};
  departments.forEach((d) => {
    deptByCode[d.code] = d;
  });

  // Tìm tất cả tài khoản không phải admin/customer mà chưa có department_id (hoặc còn role cũ)
  const legacyRoles = await Role.find({ code: { $nin: ['admin', 'customer', 'staff'] } }).lean();
  const legacyRoleIds = legacyRoles.map((r) => r._id);

  const usersToMigrate = await User.find({
    deleted_at: null,
    $or: [
      { role_id: { $in: legacyRoleIds } },
      { role_id: staffRole._id, department_id: null },
    ],
  }).populate('role_id');

  console.log(`\n=== Migration sang Phòng ban (${dryRun ? 'DRY RUN' : 'APPLY'}) ===`);
  console.log(`Tìm thấy ${usersToMigrate.length} tài khoản cần di chuyển.`);

  const report = [];
  for (const user of usersToMigrate) {
    const oldCode = user.role_id?.code || '';
    const mappedDeptCode =
      customMap[user.email.toLowerCase()] ||
      DEFAULT_ROLE_TO_DEPT[oldCode] ||
      'product';
    const targetDept = deptByCode[mappedDeptCode];
    if (!targetDept) {
      console.warn(`  [!] Bỏ qua ${user.email}: không tìm thấy phòng '${mappedDeptCode}'`);
      continue;
    }

    const res = await migrateSingleUser({ user, targetDept, staffRole, dryRun });
    report.push(res);
    console.log(
      `  [${dryRun ? 'DRY' : 'OK'}] ${res.email} (${res.old_role}) -> dept=${res.target_department} | ALLOW=${res.granted_in_ceiling.length} | Ngoài trần=${res.out_of_ceiling.length}`
    );
    if (res.out_of_ceiling.length > 0) {
      console.log(`       ↳ Quyền ngoài trần cần Admin rà soát: ${res.out_of_ceiling.join(', ')}`);
    }
  }

  if (disconnect) {
    await mongoose.disconnect();
  }

  return report;
}

if (require.main === module) {
  const { dryRun, customMap } = parseArgs(process.argv.slice(2));
  migrateToDepartments({ dryRun, customMap, disconnect: true })
    .then(() => {
      console.log('=== Migration hoàn tất ===');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration lỗi:', err);
      process.exit(1);
    });
}

module.exports = { migrateToDepartments, migrateSingleUser };
