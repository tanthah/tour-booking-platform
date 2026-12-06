const {
  formatMoney,
  formatDate,
  renderNotificationEmailLayout,
} = require('./email-layout.template');

const orderPath = (data) =>
  data.orderId ? `/don-hang/${encodeURIComponent(data.orderId)}` : '/ho-so-ca-nhan?tab=orders';

const customerNotificationTemplates = {
  ORDER_CREATED: (data, user) => {
    const isDeposit = data.paymentType === 'DEPOSIT_30' || data.paymentType === 'DEPOSIT';
    const details = [
      ['Mã đơn', data.orderCode],
      ['Tour', data.tourName],
      ['Khởi hành', formatDate(data.departureDate)],
      ['Hình thức thanh toán', isDeposit ? 'Đặt cọc 30%' : 'Thanh toán toàn bộ 100%'],
      ['Tổng tiền', formatMoney(data.totalAmount)],
    ];
    if (isDeposit && data.depositAmount) {
      details.push(['Tiền cọc đợt 1 (30%)', formatMoney(data.depositAmount)]);
    }
    if (data.paymentDeadline) {
      details.push(['Hạn thanh toán phần còn lại', formatDate(data.paymentDeadline)]);
    }
    return {
      subject: `🎉 Đặt tour thành công${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
      html: renderNotificationEmailLayout({
        title: 'TourGo đã nhận đơn đặt tour của bạn',
        intro: {
          name: user.full_name,
          message: isDeposit && data.paymentDeadline
            ? `Đơn đặt tour của bạn đã được tạo theo hình thức đặt cọc 30%. Vui lòng thanh toán phần còn lại trước ngày ${formatDate(data.paymentDeadline)} để giữ chỗ.`
            : 'Đơn đặt tour của bạn đã được tạo. Vui lòng kiểm tra thông tin và hoàn tất thanh toán để giữ chỗ.',
        },
        details,
        ctaLabel: 'Xem đơn hàng',
        ctaPath: orderPath(data),
      }),
    };
  },

  PAYMENT_REMINDER: (data, user) => ({
    subject: `⏰ Nhắc hạn thanh toán phần còn lại${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
    html: renderNotificationEmailLayout({
      title: 'Sắp đến hạn thanh toán phần còn lại',
      intro: {
        name: user.full_name,
        message: 'Đơn đặt tour đã cọc 30% của bạn sắp đến hạn thanh toán số dư còn lại. Vui lòng hoàn tất đúng hạn để đảm bảo giữ chỗ.',
      },
      details: [
        ['Mã đơn', data.orderCode],
        ['Tour', data.tourName],
        ['Số dư cần thanh toán', formatMoney(data.remainingAmount)],
        ['Hạn thanh toán', formatDate(data.paymentDeadline)],
      ],
      ctaLabel: 'Thanh toán ngay',
      ctaPath: orderPath(data),
      accent: '#d97706',
    }),
  }),

  PAYMENT_SUCCESS: (data, user) => ({
    subject: `✅ Thanh toán thành công${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
    html: renderNotificationEmailLayout({
      title: 'Thanh toán của bạn đã được xác nhận',
      intro: {
        name: user.full_name,
        message: 'TourGo đã nhận được khoản thanh toán cho đơn tour của bạn.',
      },
      details: [
        ['Mã đơn', data.orderCode],
        ['Tour', data.tourName],
        ['Số tiền', formatMoney(data.paidAmount)],
        ['Phương thức', data.paymentMethod],
        ['Mã giao dịch', data.transactionId],
      ],
      ctaLabel: 'Xem đơn hàng',
      ctaPath: orderPath(data),
    }),
  }),

  CANCEL_REQUESTED: (data, user) => ({
    subject: `Đã nhận yêu cầu hủy tour${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
    html: renderNotificationEmailLayout({
      title: 'TourGo đã nhận yêu cầu hủy',
      intro: {
        name: user.full_name,
        message: 'Yêu cầu hủy tour của bạn đã được ghi nhận. Chúng tôi sẽ cập nhật kết quả xử lý qua tài khoản và email này.',
      },
      details: [
        ['Mã đơn', data.orderCode],
        ['Tour', data.tourName],
        ['Lý do', data.reason],
      ],
      ctaLabel: 'Xem đơn hàng',
      ctaPath: orderPath(data),
    }),
  }),

  CANCEL_APPROVED: (data, user) => ({
    subject: `Yêu cầu hủy được chấp nhận${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
    html: renderNotificationEmailLayout({
      title: 'Yêu cầu hủy tour đã được chấp nhận',
      intro: {
        name: user.full_name,
        message: 'Yêu cầu hủy đơn tour của bạn đã được chấp nhận.',
      },
      details: [
        ['Mã đơn', data.orderCode],
        ['Tour', data.tourName],
        ['Số tiền dự kiến hoàn', formatMoney(data.refundAmount)],
        ['Phí hủy', data.cancelFeePercent != null ? `${data.cancelFeePercent}%` : ''],
        ['Ghi chú', data.reason],
      ],
      ctaLabel: 'Xem đơn hàng',
      ctaPath: orderPath(data),
    }),
  }),

  CANCEL_REJECTED: (data, user) => ({
    subject: `Cập nhật yêu cầu hủy${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
    html: renderNotificationEmailLayout({
      title: 'Yêu cầu hủy tour chưa được chấp nhận',
      intro: {
        name: user.full_name,
        message: 'Yêu cầu hủy đơn tour của bạn chưa được chấp nhận. Vui lòng xem lý do và liên hệ bộ phận hỗ trợ nếu cần.',
      },
      details: [
        ['Mã đơn', data.orderCode],
        ['Tour', data.tourName],
        ['Lý do', data.reason],
      ],
      ctaLabel: 'Xem đơn hàng',
      ctaPath: orderPath(data),
      accent: '#dc2626',
    }),
  }),

  REFUND_SUCCESS: (data, user) => ({
    subject: `💰 Hoàn tiền thành công${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
    html: renderNotificationEmailLayout({
      title: 'Khoản hoàn tiền đã được xử lý',
      intro: {
        name: user.full_name,
        message: 'Khoản tiền hoàn của bạn đã được xử lý thành công.',
      },
      details: [
        ['Mã đơn', data.orderCode],
        ['Số tiền hoàn', formatMoney(data.refundAmount)],
        ['Phương thức', data.paymentMethod],
        ['Mã giao dịch', data.transactionId],
      ],
      ctaLabel: 'Xem đơn hàng',
      ctaPath: orderPath(data),
    }),
  }),

  DEPARTURE_CHANGED: (data, user) => ({
    subject: `📢 Lịch khởi hành thay đổi${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
    html: renderNotificationEmailLayout({
      title: 'Lịch khởi hành tour đã thay đổi',
      intro: {
        name: user.full_name,
        message: 'TourGo cập nhật thông tin mới cho chuyến đi của bạn.',
      },
      details: [
        ['Mã đơn', data.orderCode],
        ['Tour', data.tourName],
        ['Ngày cũ', formatDate(data.oldDate)],
        ['Ngày mới', formatDate(data.newDate)],
        ['Lý do', data.reason],
      ],
      ctaLabel: 'Xem đơn hàng',
      ctaPath: orderPath(data),
    }),
  }),

  DEPARTURE_CANCELLED: (data, user) => ({
    subject: `Thông báo chuyến đi bị hủy${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
    html: renderNotificationEmailLayout({
      title: 'TourGo rất tiếc phải thông báo chuyến đi bị hủy',
      intro: {
        name: user.full_name,
        message: 'Chúng tôi sẽ liên hệ để hướng dẫn phương án đổi chuyến hoặc hoàn tiền.',
      },
      details: [
        ['Mã đơn', data.orderCode],
        ['Tour', data.tourName],
        ['Ngày khởi hành', formatDate(data.departureDate)],
        ['Lý do', data.reason],
      ],
      ctaLabel: 'Xem đơn hàng',
      ctaPath: orderPath(data),
      accent: '#dc2626',
    }),
  }),

  PASSWORD_CHANGED: (data, user) => ({
    subject: '🔒 Mật khẩu TourGo đã được thay đổi',
    html: renderNotificationEmailLayout({
      title: 'Mật khẩu tài khoản đã thay đổi',
      details: [['Thời gian', formatDate(data.changedAt || new Date())]],
      intro: {
        name: user.full_name,
        message: 'Mật khẩu tài khoản TourGo của bạn vừa được cập nhật thành công.',
        note: 'Nếu bạn không thực hiện thay đổi này, hãy liên hệ bộ phận hỗ trợ ngay.',
      },
      accent: '#475569',
    }),
  }),
};

module.exports = {
  customerNotificationTemplates,
};
