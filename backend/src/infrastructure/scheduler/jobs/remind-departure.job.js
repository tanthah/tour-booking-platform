const mongoose = require('mongoose');
const Order = require('../../../modules/bookings/models/order.model');
const Notification = require('../../../modules/notifications/models/notification.model');
const notificationService = require('../../../modules/notifications/services/notification.service');
const EVENTS = require('../../../modules/notifications/events/notification.events');
const NotificationEmailLog = require('../../mailer/notification-email-log.model');
const { sendMail } = require('../../mailer/mail-core.service');
const { getBrandSettings } = require('../../mailer/email-brand.helper');
const { customerNotificationTemplates } = require('../../mailer/templates');

const WINDOW_START_MS = 24 * 60 * 60 * 1000; // T-24h
const WINDOW_END_MS = 48 * 60 * 60 * 1000;   // T-48h

let isRunning = false;

/**
 * Job định kỳ: nhắc lịch trước khởi hành (Luồng 4 - X9):
 * - Quét đơn CONFIRMED + DEPOSIT_CONFIRMED có ngày khởi hành trong cửa sổ T-48h -> T-24h.
 * - Gửi 1 lần duy nhất cho người đặt + khách đi cùng có email (chỉ liệt kê hành khách thuộc chính đơn đó).
 * - Kèm thông báo chuông DEPARTURE_REMINDER cho tài khoản người đặt.
 */
async function run() {
  if (mongoose.connection.readyState !== 1) return { skipped: true };
  if (isRunning) return { skipped: true };
  isRunning = true;

  try {
    const now = Date.now();
    const minDeparture = new Date(now + WINDOW_START_MS);
    const maxDeparture = new Date(now + WINDOW_END_MS);

    const orders = await Order.find({
      order_status: { $in: ['CONFIRMED', 'DEPOSIT_CONFIRMED'] },
      'items.departure_date': { $gte: minDeparture, $lte: maxDeparture },
    })
      .select('_id order_code user_id customer_info items booking_customers')
      .lean();

    if (orders.length === 0) return { remindedOrders: 0, sentEmails: 0 };

    const footerContact = await getBrandSettings();
    let remindedOrders = 0;
    let sentEmails = 0;

    for (const order of orders) {
      const item = order.items?.[0];
      if (!item) continue;

      const orderIdStr = order._id.toString();
      const passengers = (order.booking_customers || []).map((p) => ({
        full_name: p.full_name,
      }));

      // Thu thập danh sách email duy nhất của CHÍNH ĐƠN NÀY (người đặt + khách đi cùng có email)
      const recipientsMap = new Map();
      if (order.customer_info?.email) {
        const email = order.customer_info.email.trim().toLowerCase();
        recipientsMap.set(email, {
          email,
          full_name: order.customer_info.full_name || 'bạn',
        });
      }
      for (const pax of order.booking_customers || []) {
        if (pax.email) {
          const email = pax.email.trim().toLowerCase();
          if (!recipientsMap.has(email)) {
            recipientsMap.set(email, {
              email,
              full_name: pax.full_name || 'bạn',
            });
          }
        }
      }

      let anyEmailSentForOrder = false;

      for (const recipient of recipientsMap.values()) {
        const eventKey = `DEPARTURE_REMINDER:${orderIdStr}:${recipient.email}`;
        const existing = await NotificationEmailLog.findOne({ event_key: eventKey }).lean();
        if (existing?.status === 'SENT') continue;
        if (
          existing?.status === 'SENDING' &&
          existing.updated_at &&
          Date.now() - existing.updated_at.getTime() < 5 * 60 * 1000
        ) {
          continue;
        }

        const built = customerNotificationTemplates.DEPARTURE_REMINDER(
          {
            orderId: orderIdStr,
            orderCode: order.order_code,
            tourName: item.tour_name || 'Tour du lịch',
            departureDate: item.departure_date,
            meetingPoint: item.meeting_point || item.departure_location || 'Xem trên chi tiết đơn',
            passengers,
          },
          recipient,
          footerContact
        );

        let logDoc;
        try {
          if (existing) {
            logDoc = await NotificationEmailLog.findByIdAndUpdate(
              existing._id,
              { $set: { status: 'SENDING', last_error: null, subject: built.subject } },
              { new: true }
            );
          } else {
            logDoc = await NotificationEmailLog.create({
              event_key: eventKey,
              event_type: EVENTS.DEPARTURE_REMINDER,
              recipient_id: order.user_id || null,
              recipient_email: recipient.email,
              subject: built.subject,
              status: 'SENDING',
            });
          }
        } catch (dupErr) {
          if (dupErr?.code === 11000) continue;
          throw dupErr;
        }

        try {
          const info = await sendMail({
            to: recipient.email,
            subject: built.subject,
            html: built.html,
            text: built.text,
            mode: 'auto',
            priority: 'transactional',
            eventType: EVENTS.DEPARTURE_REMINDER,
            eventKey,
            recipientName: recipient.full_name,
            recipientRef: order.user_id || null,
            idempotencyKey: eventKey,
          });
          if (logDoc) {
            logDoc.status = 'SENT';
            logDoc.provider_message_id = info?.messageId || null;
            logDoc.sent_at = new Date();
            await logDoc.save().catch(() => {});
          }
          sentEmails += 1;
          anyEmailSentForOrder = true;
        } catch (sendErr) {
          if (logDoc) {
            logDoc.status = 'FAILED';
            logDoc.last_error = String(sendErr.message || 'Gửi email thất bại').slice(0, 1000);
            await logDoc.save().catch(() => {});
          }
        }
      }

      // Gửi chuông DEPARTURE_REMINDER (tối đa 1 lần / đơn)
      if (order.user_id) {
        const bellExists = await Notification.exists({
          recipientId: order.user_id,
          recipientType: 'customer',
          eventType: EVENTS.DEPARTURE_REMINDER,
          'metadata.orderId': orderIdStr,
        });
        if (!bellExists) {
          await notificationService.sendCustomerNotification(
            EVENTS.DEPARTURE_REMINDER,
            order.user_id,
            {
              orderId: orderIdStr,
              orderCode: order.order_code,
              tourName: item.tour_name || 'Tour du lịch',
              departureDate: item.departure_date,
              skipEmail: true, // Email đã được gửi riêng ở trên cho cả người đặt & khách đi cùng
            }
          );
        }
      }

      if (anyEmailSentForOrder) remindedOrders += 1;
    }

    if (sentEmails > 0) {
      console.log(`[Scheduler][remind-departure] Đã nhắc lịch ${remindedOrders} đơn (${sentEmails} email).`);
    }
    return { remindedOrders, sentEmails };
  } catch (err) {
    console.error('[Scheduler][remind-departure] Lỗi nhắc lịch khởi hành:', err.message);
    return { remindedOrders: 0, sentEmails: 0, error: err.message };
  } finally {
    isRunning = false;
  }
}

module.exports = {
  name: 'remind-departure',
  intervalMs: 60 * 60 * 1000,
  enabled: true,
  run,
};
