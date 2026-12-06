const mongoose = require('mongoose');
const Order = require('../../../modules/bookings/models/order.model');
const Notification = require('../../../modules/notifications/models/notification.model');
const notificationService = require('../../../modules/notifications/services/notification.service');
const EVENTS = require('../../../modules/notifications/events/notification.events');

const REMIND_WINDOW_MS = 3 * 24 * 60 * 60 * 1000; // Nhắc trước hạn D-16 trong vòng 72 giờ

/**
 * Job định kỳ: nhắc khách thanh toán phần còn lại (70%) cho đơn đã cọc 30% trước mốc hạn D-16 (MED-04).
 */
async function run() {
  if (mongoose.connection.readyState !== 1) return { skipped: true };
  try {
    const now = new Date();
    const upperBound = new Date(now.getTime() + REMIND_WINDOW_MS);

    const dueOrders = await Order.find({
      order_status: 'DEPOSIT_CONFIRMED',
      remaining_amount: { $gt: 0 },
      payment_deadline: { $ne: null, $gt: now, $lte: upperBound },
    })
      .select('_id order_code user_id customer_info items remaining_amount payment_deadline')
      .lean();

    let sentCount = 0;
    for (const order of dueOrders) {
      const alreadyReminded = await Notification.exists({
        recipientId: order.user_id,
        recipientType: 'customer',
        eventType: EVENTS.PAYMENT_REMINDER,
        'metadata.orderId': order._id.toString(),
      });
      if (alreadyReminded) continue;

      const firstTourName = order.items?.[0]?.tour_name || 'Tour du lịch';
      await notificationService.sendCustomerNotification(EVENTS.PAYMENT_REMINDER, order.user_id, {
        orderId: order._id.toString(),
        orderCode: order.order_code,
        tourName: firstTourName,
        remainingAmount: order.remaining_amount,
        paymentDeadline: order.payment_deadline,
        recipientName: order.customer_info?.full_name,
        recipientEmail: order.customer_info?.email,
      });
      sentCount++;
    }

    if (sentCount > 0) {
      console.log(`[Scheduler][remind-balance-payment] Đã gửi ${sentCount} thông báo nhắc thanh toán phần còn lại.`);
    }
    return { sentCount };
  } catch (err) {
    console.error('[Scheduler][remind-balance-payment] Lỗi gửi nhắc thanh toán:', err.message);
    return { sentCount: 0, error: err.message };
  }
}

module.exports = {
  name: 'remind-balance-payment',
  intervalMs: 60 * 60 * 1000,
  enabled: true,
  run,
};
