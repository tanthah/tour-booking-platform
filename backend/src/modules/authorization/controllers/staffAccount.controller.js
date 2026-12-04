const staffAccountService = require('../services/staffAccount.service');
const grantService = require('../services/grant.service');
const ApiResponse = require('../../../utils/apiResponse');
const asyncHandler = require('../../../utils/asyncHandler');

class StaffAccountController {
  // === STAFF (/api/admin/staff) ===
  listStaff = asyncHandler(async (req, res) => {
    const result = await staffAccountService.listStaff(req.query);
    return ApiResponse.success(res, 200, 'Lấy danh sách nhân viên thành công', result);
  });

  createStaff = asyncHandler(async (req, res) => {
    const { full_name, email, phone, temp_password, department_id, position, reason } = req.body;
    const user = await staffAccountService.createStaffByAdmin({
      actor: req.user,
      full_name,
      email,
      phone,
      temp_password,
      department_id,
      position,
      reason,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 201, 'Tạo tài khoản nhân viên mới thành công', user);
  });

  assignDepartment = asyncHandler(async (req, res) => {
    const { action, department_id, position, reason, version } = req.body;
    const user = await staffAccountService.assignDepartment({
      actor: req.user,
      targetId: req.params.id,
      action,
      department_id,
      position,
      reason,
      version,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, 'Cập nhật phân công phòng ban thành công', user);
  });

  changeStatus = asyncHandler(async (req, res) => {
    const { status, reason } = req.body;
    const result = await staffAccountService.changeStatus({
      actor: req.user,
      targetId: req.params.id,
      status,
      reason,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, `Cập nhật trạng thái tài khoản thành ${status} thành công`, result);
  });

  getStaffPermissions = asyncHandler(async (req, res) => {
    const result = await staffAccountService.getStaffPermissions(req.params.id);
    return ApiResponse.success(res, 200, 'Lấy chi tiết quyền hiệu lực thành công', result);
  });

  setAdminOverrides = asyncHandler(async (req, res) => {
    const { overrides, reason, version } = req.body;
    const result = await grantService.setAdminOverrides({
      actor: req.user,
      targetId: req.params.id,
      overrides,
      reason,
      version,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, 'Cập nhật quyền riêng (overrides) thành công', result);
  });

  // === CUSTOMERS (/api/admin/customers) ===
  listCustomers = asyncHandler(async (req, res) => {
    const result = await staffAccountService.listCustomers(req.query);
    return ApiResponse.success(res, 200, 'Lấy danh sách khách hàng thành công', result);
  });

  getCustomerDetail = asyncHandler(async (req, res) => {
    const result = await staffAccountService.getCustomerDetail(req.params.id);
    return ApiResponse.success(res, 200, 'Lấy chi tiết khách hàng thành công', result);
  });
}

module.exports = new StaffAccountController();
