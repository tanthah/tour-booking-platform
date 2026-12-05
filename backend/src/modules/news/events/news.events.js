const User = require('../../user/user.model');
const Role = require('../../authorization/models/role.model');
const notificationService = require('../../notifications/services/notification.service');
const EVENTS = require('../../notifications/events/notification.events');

/**
 * Phát thông báo Web realtime cho khách hàng đang hoạt động khi có tin tức mới xuất bản (I.7).
 * Chạy bất đồng bộ và nuốt lỗi cục bộ để không ảnh hưởng luồng xuất bản chính.
 */
async function notifyCustomersOnNewsPublished(article) {
  if (!article || !article._id) return { notified: 0 };

  try {
    const customerRole = await Role.findOne({ code: 'customer' }).select('_id').lean();
    const customerFilter = customerRole?._id
      ? {
          status: 'ACTIVE',
          deleted_at: null,
          $or: [
            { role_id: customerRole._id },
            { role_id: null, roles: 'CUSTOMER' },
          ],
        }
      : {
          status: 'ACTIVE',
          deleted_at: null,
          roles: 'CUSTOMER',
        };

    const customers = await User.find(customerFilter).select('_id').lean();
    if (!customers.length) return { notified: 0 };

    const payload = {
      articleId: article._id.toString(),
      title: article.title,
      slug: article.slug,
      summary: article.summary || '',
    };

    const results = await Promise.allSettled(
      customers.map((customer) =>
        notificationService.sendCustomerNotification(
          EVENTS.NEWS_PUBLISHED,
          customer._id.toString(),
          payload
        )
      )
    );

    const notified = results.filter((r) => r.status === 'fulfilled' && r.value).length;
    return { notified };
  } catch (err) {
    console.error('[NewsEvents] Lỗi gửi thông báo xuất bản tin tức:', err.message);
    return { notified: 0 };
  }
}

module.exports = {
  notifyCustomersOnNewsPublished,
};
