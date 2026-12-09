const User = require('../../auth/models/user.model');
const Role = require('../../rbac/models/role.model');
const Order = require('../../bookings/models/order.model');
const Payment = require('../../payments/models/payment.model');
const auditLogService = require('../../audit/services/auditLog.service');
const { AUTH_ERROR_CODES } = require('../../../common/constants/error-codes');

function createCustomerError(statusCode, code, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

/**
 * Service quản trị tài khoản Khách hàng cho Admin (tách từ staffAccount.service.js - Phase 19, MED-03)
 */
class AdminCustomersService {
  async _getCustomerRoleFilter() {
    const customerRole = await Role.findOne({ code: 'customer' }).lean();
    if (customerRole) {
      return { role_id: customerRole._id };
    }
    return { roles: 'CUSTOMER' };
  }

  /**
   * Danh sách tài khoản Khách hàng có phân trang, tìm kiếm, lọc trạng thái (FR-ST-02)
   */
  async listCustomers({ page = 1, limit = 20, status, search } = {}) {
    const roleFilter = await this._getCustomerRoleFilter();
    const filter = { deleted_at: null, ...roleFilter };

    if (status) filter.status = status;
    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ full_name: regex }, { email: regex }, { phone: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const baseFilter = { deleted_at: null, ...roleFilter };
    const [users, total, statusAgg] = await Promise.all([
      User.find(filter)
        .populate('role_id', 'code name')
        .select('-password_hash')
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      User.countDocuments(filter),
      User.aggregate([
        { $match: baseFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const summary = {
      total: 0,
      active: 0,
      pending_verification: 0,
      locked: 0,
      inactive: 0,
    };
    const keyMap = {
      ACTIVE: 'active',
      PENDING_VERIFICATION: 'pending_verification',
      LOCKED: 'locked',
      INACTIVE: 'inactive',
    };
    statusAgg.forEach((item) => {
      summary.total += item.count;
      const key = keyMap[item._id];
      if (key) summary[key] = item.count;
    });

    return {
      items: users,
      summary,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        total_pages: Math.ceil(total / limitNum),
      },
    };
  }

  /**
   * Chi tiết 1 khách hàng kèm lịch sử đặt tour và lịch sử thanh toán (II.4 #5)
   */
  async getCustomerDetail(customerId) {
    const roleFilter = await this._getCustomerRoleFilter();
    const customer = await User.findOne({
      _id: customerId,
      deleted_at: null,
      ...roleFilter,
    })
      .populate('role_id', 'code name')
      .select('-password_hash')
      .lean();

    if (!customer) {
      throw createCustomerError(404, 'NOT_FOUND', 'Khách hàng không tồn tại');
    }

    const [orders, payments] = await Promise.all([
      Order.find({ user_id: customer._id })
        .select('order_code total_amount final_amount order_status payment_status created_at items')
        .sort({ created_at: -1 })
        .limit(50)
        .lean(),
      Payment.find({ customer_id: customer._id })
        .populate('order_id', 'order_code final_amount order_status')
        .select('order_id provider payment_type amount currency status app_trans_id paid_at createdAt')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
    ]);

    const totalSpent = payments
      .filter((p) => p.status === 'success')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    const fallbackOrderSpent =
      totalSpent > 0
        ? totalSpent
        : orders
            .filter((o) => ['paid', 'partially_paid'].includes(o.payment_status) && o.order_status !== 'cancelled')
            .reduce((sum, o) => sum + (Number(o.final_amount ?? o.total_amount) || 0), 0);

    return {
      ...customer,
      orders,
      payments,
      stats: {
        total_orders: orders.length,
        total_payments: payments.length,
        total_spent: fallbackOrderSpent,
      },
    };
  }

  /**
   * Khóa / Mở khóa tài khoản khách hàng (FR-ST-08, BR-09)
   */
  async changeCustomerStatus({ actor, customerId, status, reason = '', ip = '', userAgent = '' }) {
    const roleFilter = await this._getCustomerRoleFilter();
    const target = await User.findOne({
      _id: customerId,
      deleted_at: null,
      ...roleFilter,
    }).populate('role_id');

    if (!target) {
      throw createCustomerError(404, 'NOT_FOUND', 'Khách hàng không tồn tại');
    }

    if (actor._id.toString() === target._id.toString() && status !== 'ACTIVE') {
      throw createCustomerError(
        400,
        AUTH_ERROR_CODES.GRANT_SELF,
        'Bạn không thể tự khóa hoặc vô hiệu hóa tài khoản của chính mình'
      );
    }

    const oldStatus = target.status;
    target.status = status;
    await target.save();

    await auditLogService.log({
      actor_user_id: actor._id,
      target_user_id: target._id,
      department_id: null,
      action: 'CHANGE_STATUS',
      resource: 'User',
      old_value: { status: oldStatus },
      new_value: { status },
      reason,
      ip_address: ip,
      user_agent: userAgent,
    });

    return {
      _id: target._id,
      status: target.status,
    };
  }
}

module.exports = new AdminCustomersService();
