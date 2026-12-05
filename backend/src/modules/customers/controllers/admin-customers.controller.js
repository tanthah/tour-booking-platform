const adminCustomersService = require('../services/admin-customers.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

class AdminCustomersController {
  listCustomers = asyncHandler(async (req, res) => {
    const result = await adminCustomersService.listCustomers(req.query);
    return ApiResponse.success(res, 200, 'Lấy danh sách khách hàng thành công', result);
  });

  getCustomerDetail = asyncHandler(async (req, res) => {
    const result = await adminCustomersService.getCustomerDetail(req.params.id);
    return ApiResponse.success(res, 200, 'Lấy chi tiết khách hàng thành công', result);
  });

  changeCustomerStatus = asyncHandler(async (req, res) => {
    const { status, reason } = req.body;
    const result = await adminCustomersService.changeCustomerStatus({
      actor: req.user,
      customerId: req.params.id,
      status,
      reason,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, 'Cập nhật trạng thái khách hàng thành công', result);
  });
}

module.exports = new AdminCustomersController();
