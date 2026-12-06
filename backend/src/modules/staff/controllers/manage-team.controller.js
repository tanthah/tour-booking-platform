const manageTeamService = require('../services/manage-team.service');
const grantService = require('../../rbac/services/grant.service');
const permissionService = require('../../rbac/services/permission.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

class ManageTeamController {
  getTeam = asyncHandler(async (req, res) => {
    const result = await manageTeamService.getTeamMembers(req.user);
    return ApiResponse.success(res, 200, 'Lấy danh sách nhân viên phòng ban thành công', result);
  });

  createTeamMember = asyncHandler(async (req, res) => {
    const { full_name, email, phone, temp_password, reason } = req.body;
    const user = await manageTeamService.createStaffByHead({
      actor: req.user,
      full_name,
      email,
      phone,
      temp_password,
      reason,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 201, 'Tạo tài khoản nhân viên mới cho phòng thành công', user);
  });

  getMemberPermissions = asyncHandler(async (req, res) => {
    const result = await manageTeamService.getTeamMemberPermissions(req.user, req.params.userId);
    return ApiResponse.success(res, 200, 'Lấy quyền của nhân viên thành công', result);
  });

  getGrantablePermissions = asyncHandler(async (req, res) => {
    const grantable = await permissionService.getGrantablePermissions(req.user, req.user.permissions);
    return ApiResponse.success(res, 200, 'Lấy danh sách quyền có thể ủy quyền thành công', {
      grantable_permissions: grantable,
    });
  });

  updateMemberPermissions = asyncHandler(async (req, res) => {
    const { grant, revoke, reason, expires_at, version } = req.body;
    const result = await grantService.updateMemberPermissionsByHead({
      actor: req.user,
      targetId: req.params.userId,
      grant,
      revoke,
      reason,
      expires_at,
      version,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, 'Cập nhật quyền cho nhân viên thành công', result);
  });

  applyPreset = asyncHandler(async (req, res) => {
    const { preset_id, preset_name, reason, expires_at, version } = req.body;
    const result = await grantService.applyPresetByHead({
      actor: req.user,
      targetId: req.params.userId,
      presetId: preset_id,
      presetName: preset_name,
      reason,
      expires_at,
      version,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, 'Áp dụng gói quyền gợi ý thành công', result);
  });

  getTeamHistory = asyncHandler(async (req, res) => {
    const result = await manageTeamService.getTeamHistory(req.user, req.query);
    return ApiResponse.success(res, 200, 'Lấy lịch sử phân quyền của phòng thành công', result);
  });
}

module.exports = new ManageTeamController();
