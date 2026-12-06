/**
 * Helper class chuẩn hóa định dạng JSON Response trả về cho Frontend
 */

class ApiResponse {
  /**
   * Phương thức trả về Response thành công (Success Response)
   * @param {object} res - Express Response object
   * @param {number} statusCode - Mã trạng thái HTTP (Default: 200)
   * @param {string} message - Thông điệp phản hồi
   * @param {object} data - Payload dữ liệu gửi kèm
   */
  static success(res, statusCode = 200, message = 'Thành công', data = null) {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
    });
  }

  /**
   * Phương thức trả về Response thất bại / lỗi (Error Response)
   * @param {object} res - Express Response object
   * @param {number} statusCode - Mã trạng thái HTTP (Default: 500)
   * @param {string} message - Thông điệp báo lỗi
   * @param {array} errors - Danh sách chi tiết lỗi Validation (nếu có)
   * @param {object|null} extra - Trường mở rộng (vd: { code, required })
   */
  static error(res, statusCode = 500, message = 'Lỗi hệ thống', errors = [], extra = null) {
    const payload = {
      success: false,
      message,
      errors,
    };
    if (extra && typeof extra === 'object') {
      Object.assign(payload, extra);
    }
    return res.status(statusCode).json(payload);
  }
}

module.exports = ApiResponse;
