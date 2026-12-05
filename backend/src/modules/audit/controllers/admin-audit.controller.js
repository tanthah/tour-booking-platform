const auditLogService = require('../services/auditLog.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

/**
 * [Admin] Truy vấn danh sách nhật ký kiểm toán hệ thống (có phân trang & bộ lọc)
 * GET /api/admin/audit-logs
 */
const getAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, actor_id, target_id, department_id, action, resource, from_date, to_date } = req.query;
  const result = await auditLogService.getLogs({
    page,
    limit,
    actor_id,
    target_id,
    department_id,
    action,
    resource,
    from_date,
    to_date,
  });
  return ApiResponse.success(res, 200, 'Lấy danh sách nhật ký kiểm toán thành công', result);
});

module.exports = { getAuditLogs };
