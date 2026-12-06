const departmentService = require('../services/department.service');
const departmentCeilingService = require('../services/department-ceiling.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');
const {
  ALL_PERMISSIONS,
  PERMISSION_GROUPS,
  PERMISSION_META,
  ADMIN_ONLY_PERMISSIONS,
  HEAD_ONLY_PERMISSIONS,
  HEAD_OPT_IN_PERMISSIONS,
  MANDATORY_DEPT_PERMISSIONS,
} = require('../../../common/constants/permission-keys');

class DepartmentController {
  listDepartments = asyncHandler(async (req, res) => {
    const result = await departmentService.listDepartments(req.query);
    return ApiResponse.success(res, 200, 'Lấy danh sách phòng ban thành công', result);
  });

  getDepartmentById = asyncHandler(async (req, res) => {
    const dept = await departmentService.getDepartmentById(req.params.id);
    return ApiResponse.success(res, 200, 'Lấy chi tiết phòng ban thành công', dept);
  });

  createDepartment = asyncHandler(async (req, res) => {
    const { name, code, description, allowed_permissions, head_permissions } = req.body;
    const dept = await departmentService.createDepartment({
      actor: req.user,
      name,
      code,
      description,
      allowed_permissions,
      head_permissions,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 201, 'Tạo phòng ban mới thành công', dept);
  });

  updateDepartment = asyncHandler(async (req, res) => {
    const { name, description, code, version } = req.body;
    const dept = await departmentService.updateDepartment({
      actor: req.user,
      id: req.params.id,
      name,
      description,
      code,
      version,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, 'Cập nhật thông tin phòng ban thành công', dept);
  });

  changeDepartmentStatus = asyncHandler(async (req, res) => {
    const { is_active, reason, version } = req.body;
    const dept = await departmentService.changeDepartmentStatus({
      actor: req.user,
      id: req.params.id,
      is_active,
      reason,
      version,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, 'Cập nhật trạng thái phòng ban thành công', dept);
  });

  softDeleteDepartment = asyncHandler(async (req, res) => {
    const result = await departmentService.softDeleteDepartment({
      actor: req.user,
      id: req.params.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, result.message, null);
  });

  updateDepartmentPermissions = asyncHandler(async (req, res) => {
    const { allowed_permissions, head_permissions, version, reason } = req.body;
    const dept = await departmentCeilingService.updateDepartmentPermissions({
      actor: req.user,
      id: req.params.id,
      allowed_permissions,
      head_permissions,
      version,
      reason,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, 'Cập nhật trần quyền & quyền nền Trưởng phòng thành công', dept);
  });

  updateDepartmentPresets = asyncHandler(async (req, res) => {
    const { presets, version } = req.body;
    const dept = await departmentCeilingService.updateDepartmentPresets({
      actor: req.user,
      id: req.params.id,
      presets,
      version,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, 'Cập nhật gói quyền gợi ý thành công', dept);
  });

  setDepartmentHead = asyncHandler(async (req, res) => {
    const { user_id, reason, version } = req.body;
    const dept = await departmentService.setDepartmentHead({
      actor: req.user,
      id: req.params.id,
      userId: user_id ?? null,
      reason,
      version,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, 'Cập nhật Trưởng phòng thành công', dept);
  });

  getPermissionCatalog = asyncHandler(async (req, res) => {
    return ApiResponse.success(res, 200, 'Lấy danh mục quyền thành công', {
      permissions: ALL_PERMISSIONS,
      groups: PERMISSION_GROUPS,
      meta: PERMISSION_META,
      admin_only: ADMIN_ONLY_PERMISSIONS,
      head_only: HEAD_ONLY_PERMISSIONS,
      head_opt_in: HEAD_OPT_IN_PERMISSIONS,
      mandatory_dept: MANDATORY_DEPT_PERMISSIONS,
    });
  });
}

module.exports = new DepartmentController();
