const mongoose = require('mongoose');
const Tour = require('../../tours/models/tour.model');
const mailerService = require('../../../infrastructure/mailer/mailer.service');

/**
 * DepartureNotificationService — Xử lý thông báo (email) cho khách hàng khi thông tin đợt khởi hành thay đổi.
 * Dùng mongoose.models.Order (nạp lười nếu chưa đăng ký) để tránh vòng lặp phụ thuộc `departures ↔ order`.
 */
class DepartureNotificationService {
  /**
   * Gửi email thông báo cho toàn bộ khách hàng có booking hợp lệ khi thay đổi địa điểm tập trung.
   */
  async notifyMeetingPointChange(departure, oldMeetingPoint, newMeetingPoint, reason) {
    try {
      const tour = await Tour.findById(departure.product_id).select('title').lean();
      const tourTitle = tour?.title || 'Tour du lịch';

      const OrderModel = mongoose.models.Order || require('../../bookings/models/order.model');
      const activeOrders = await OrderModel.find({
        'items.departure_id': departure._id,
        order_status: { $in: ['PENDING_PAYMENT', 'DEPOSIT_CONFIRMED', 'CONFIRMED'] },
      }).lean();

      if (!activeOrders || activeOrders.length === 0) return;

      const rawDate = departure.start_datetime || departure.departure_date;
      const dateStr = rawDate
        ? new Date(rawDate).toLocaleDateString('vi-VN', {
            weekday: 'long',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
        : '';

      // Thu thập danh sách email duy nhất (không trùng lặp)
      const recipientsMap = new Map();

      for (const order of activeOrders) {
        if (order.customer_info?.email) {
          const emailKey = order.customer_info.email.toLowerCase().trim();
          recipientsMap.set(emailKey, {
            email: order.customer_info.email.trim(),
            name: order.customer_info.full_name || 'Quý khách',
          });
        }

        if (Array.isArray(order.booking_customers)) {
          for (const cust of order.booking_customers) {
            if (cust.email) {
              const custEmail = cust.email.toLowerCase().trim();
              if (!recipientsMap.has(custEmail)) {
                recipientsMap.set(custEmail, {
                  email: cust.email.trim(),
                  name: cust.full_name || 'Quý khách',
                });
              }
            }
          }
        }
      }

      for (const recipient of recipientsMap.values()) {
        await mailerService.sendMeetingPointChangeEmail(recipient.email, recipient.name, {
          tourTitle,
          departureDate: dateStr,
          oldMeetingPoint,
          newMeetingPoint,
          reason,
        });
      }
    } catch (error) {
      console.error('[DepartureNotificationService.notifyMeetingPointChange] Lỗi:', error?.message);
    }
  }
}

module.exports = new DepartureNotificationService();
