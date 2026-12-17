const {
  formatMoney,
  formatDate,
  renderNotificationEmail,
} = require('./email-layout.template');

const orderPath = (data) =>
  data.orderId ? `/don-hang/${encodeURIComponent(data.orderId)}` : '/ho-so-ca-nhan?tab=orders';

const customerNotificationTemplates = {
  ORDER_CREATED: (data, user, footerContact) => {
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
      details.push(['Hạn thanh toán phần còn lại (70%)', formatDate(data.paymentDeadline)]);
    }
    const depositOverdueNote = isDeposit
      ? 'Lưu ý: Đơn chưa thanh toán được giữ chỗ tối đa 30 phút (trừ khi có mã QR đang còn hiệu lực). Sau khi đặt cọc 30%, bạn cần thanh toán đủ 70% còn lại trước hết ngày D-16; nếu đơn bị hủy do quá hạn sau mốc D-16, phí hủy theo biểu phí chuẩn là từ 50% tổng giá trị đơn (cao hơn khoản cọc 30%), nên số tiền hoàn lại sẽ là 0 đ.'
      : 'Lưu ý: Đơn chưa thanh toán được giữ chỗ tối đa 30 phút kể từ lúc tạo đơn (mã QR ZaloPay có hiệu lực 15 phút). Sau thời hạn này, đơn chưa thanh toán sẽ tự động hủy để giải phóng chỗ.';
    const { html, text } = renderNotificationEmail({
      title: 'TourGo đã nhận đơn đặt tour của bạn',
      intro: {
        name: user.full_name,
        message:
          isDeposit && data.paymentDeadline
            ? `Đơn đặt tour của bạn đã được tạo theo hình thức đặt cọc 30%. Vui lòng thanh toán tiền cọc và hoàn tất phần còn lại trước hết ngày ${formatDate(data.paymentDeadline)} để giữ chỗ.`
            : 'Đơn đặt tour của bạn đã được tạo. Vui lòng kiểm tra thông tin và hoàn tất thanh toán để giữ chỗ.',
        note: depositOverdueNote,
      },
      details,
      ctaLabel: 'Xem đơn hàng',
      ctaPath: orderPath(data),
      footerContact,
    });
    return {
      subject: `Đặt tour thành công${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
      html,
      text,
    };
  },

  PAYMENT_REMINDER: (data, user, footerContact) => {
    const { html, text } = renderNotificationEmail({
      title: 'Sắp đến hạn thanh toán phần còn lại',
      intro: {
        name: user.full_name,
        message:
          'Đơn đặt tour đã cọc 30% của bạn sắp đến hạn thanh toán 70% số dư còn lại. Vui lòng hoàn tất đúng hạn D-16 để đảm bảo giữ chỗ cho chuyến đi.',
        note: 'Lưu ý chính sách hủy quá hạn: Nếu quá hạn ngày D-16 chưa thanh toán đủ và đơn bị hủy, hệ thống áp dụng biểu phí hủy chuẩn tính trên tổng giá trị đơn hàng (từ 50% khi còn ≤ 15 ngày trước khởi hành). Vì mức phí hủy cao hơn khoản cọc 30% đã thanh toán, số tiền hoàn lại sẽ là 0 đ.',
      },
      details: [
        ['Mã đơn', data.orderCode],
        ['Tour', data.tourName],
        ['Số dư cần thanh toán', formatMoney(data.remainingAmount)],
        ['Hạn thanh toán (D-16)', formatDate(data.paymentDeadline)],
      ],
      ctaLabel: 'Thanh toán ngay',
      ctaPath: orderPath(data),
      accent: '#d97706',
      footerContact,
    });
    return {
      subject: `Nhắc hạn thanh toán phần còn lại${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
      html,
      text,
    };
  },

  PAYMENT_SUCCESS: (data, user, footerContact) => {
    const isDepositPayment =
      data.paymentType === 'deposit' ||
      (Number(data.remainingAmount || 0) > 0 && Boolean(data.paymentDeadline));
    const details = [
      ['Mã đơn', data.orderCode],
      ['Tour', data.tourName],
      ['Số tiền đã thanh toán', formatMoney(data.paidAmount)],
      ['Phương thức', data.paymentMethod],
      ['Mã giao dịch', data.transactionId],
    ];
    if (isDepositPayment && Number(data.remainingAmount || 0) > 0) {
      details.push(['Số dư còn lại (70%)', formatMoney(data.remainingAmount)]);
    }
    if (isDepositPayment && data.paymentDeadline) {
      details.push(['Hạn thanh toán phần còn lại (D-16)', formatDate(data.paymentDeadline)]);
    }
    const { html, text } = renderNotificationEmail({
      title: isDepositPayment
        ? 'Xác nhận đã nhận tiền đặt cọc 30%'
        : 'Thanh toán của bạn đã được xác nhận',
      intro: {
        name: user.full_name,
        message: isDepositPayment
          ? `TourGo đã nhận khoản đặt cọc 30% cho đơn tour của bạn. Vui lòng thanh toán phần còn lại đúng hạn${data.paymentDeadline ? ` (${formatDate(data.paymentDeadline)})` : ' D-16'} để hoàn tất xác nhận chuyến đi.`
          : 'TourGo đã nhận được khoản thanh toán cho đơn tour của bạn.',
        note: isDepositPayment
          ? 'Lưu ý chính sách hủy quá hạn: Nếu quá hạn D-16 chưa thanh toán đủ 70% còn lại và đơn bị hủy, hệ thống áp dụng biểu phí hủy chuẩn tính trên tổng giá trị đơn hàng (từ 50% khi còn ≤ 15 ngày trước khởi hành). Vì mức phí hủy cao hơn khoản cọc 30% đã thanh toán, số tiền hoàn lại sẽ là 0 đ.'
          : '',
      },
      details,
      ctaLabel: 'Xem đơn hàng',
      ctaPath: orderPath(data),
      footerContact,
    });
    return {
      subject: `${isDepositPayment ? 'Xác nhận đặt cọc 30%' : 'Thanh toán thành công'}${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
      html,
      text,
    };
  },

  CANCEL_REQUESTED: (data, user, footerContact) => {
    const { html, text } = renderNotificationEmail({
      title: 'TourGo đã nhận yêu cầu hủy',
      intro: {
        name: user.full_name,
        message:
          'Yêu cầu hủy tour của bạn đã được ghi nhận. Nhân viên TourGo sẽ kiểm tra và cập nhật kết quả xử lý qua tài khoản và email này.',
      },
      details: [
        ['Mã đơn', data.orderCode],
        ['Tour', data.tourName],
        ['Lý do', data.reason],
      ],
      ctaLabel: 'Xem đơn hàng',
      ctaPath: orderPath(data),
      footerContact,
    });
    return {
      subject: `Đã nhận yêu cầu hủy tour${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
      html,
      text,
    };
  },

  CANCEL_APPROVED: (data, user, footerContact) => {
    const refundNum = Number(data.refundAmount || 0);
    const paidNum = Number(data.paidAmount || 0);
    const feePct = data.cancelFeePercent != null ? Number(data.cancelFeePercent) : null;

    let note = '';
    if (refundNum === 0 && paidNum > 0 && feePct !== null) {
      note = `Theo chính sách hủy tour của TourGo, mức phí hủy áp dụng là ${feePct}% tổng giá trị đơn, vượt quá số tiền đã thanh toán (${formatMoney(paidNum)}), do đó số tiền hoàn lại là 0 đ.`;
    }

    const { html, text } = renderNotificationEmail({
      title: 'Đơn đặt tour đã được hủy',
      intro: {
        name: user.full_name,
        message: 'Đơn đặt tour của bạn đã được xác nhận hủy.',
        note,
      },
      details: [
        ['Mã đơn', data.orderCode],
        ['Tour', data.tourName],
        ['Số tiền dự kiến hoàn', formatMoney(refundNum)],
        ['Phí hủy áp dụng', feePct !== null ? `${feePct}%` : ''],
        ['Ghi chú', data.reason],
      ],
      ctaLabel: 'Xem đơn hàng',
      ctaPath: orderPath(data),
      footerContact,
    });
    return {
      subject: `Xác nhận hủy đơn tour${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
      html,
      text,
    };
  },

  CANCEL_REJECTED: (data, user, footerContact) => {
    const { html, text } = renderNotificationEmail({
      title: 'Yêu cầu hủy tour chưa được chấp nhận',
      intro: {
        name: user.full_name,
        message:
          'Yêu cầu hủy đơn tour của bạn chưa được chấp nhận. Vui lòng xem lý do bên dưới và liên hệ bộ phận hỗ trợ nếu cần thêm thông tin.',
      },
      details: [
        ['Mã đơn', data.orderCode],
        ['Tour', data.tourName],
        ['Lý do', data.reason],
      ],
      ctaLabel: 'Xem đơn hàng',
      ctaPath: orderPath(data),
      accent: '#dc2626',
      footerContact,
    });
    return {
      subject: `Cập nhật yêu cầu hủy${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
      html,
      text,
    };
  },

  REFUND_SUCCESS: (data, user, footerContact) => {
    const { html, text } = renderNotificationEmail({
      title: 'Khoản hoàn tiền đã được xử lý',
      intro: {
        name: user.full_name,
        message: 'Khoản tiền hoàn cho đơn tour của bạn đã được xử lý thành công.',
      },
      details: [
        ['Mã đơn', data.orderCode],
        ['Số tiền hoàn', formatMoney(data.refundAmount)],
        ['Phương thức', data.paymentMethod],
        ['Mã giao dịch', data.transactionId],
      ],
      ctaLabel: 'Xem đơn hàng',
      ctaPath: orderPath(data),
      footerContact,
    });
    return {
      subject: `Hoàn tiền thành công${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
      html,
      text,
    };
  },

  DEPARTURE_CHANGED: (data, user, footerContact) => {
    const { html, text } = renderNotificationEmail({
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
      footerContact,
    });
    return {
      subject: `Lịch khởi hành thay đổi${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
      html,
      text,
    };
  },

  DEPARTURE_CANCELLED: (data, user, footerContact) => {
    const { html, text } = renderNotificationEmail({
      title: 'TourGo rất tiếc phải thông báo chuyến đi bị hủy',
      intro: {
        name: user.full_name,
        message: 'Chúng tôi sẽ liên hệ để hướng dẫn phương án đổi chuyến hoặc hoàn tiền cho bạn.',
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
      footerContact,
    });
    return {
      subject: `Thông báo chuyến đi bị hủy${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
      html,
      text,
    };
  },

  DEPARTURE_REMINDER: (data, user, footerContact) => {
    const passengerRows = Array.isArray(data.passengers)
      ? data.passengers.map((p, idx) => [`Hành khách ${idx + 1}`, p.full_name || p])
      : [];
    const extraBlocks =
      passengerRows.length > 0
        ? [{ type: 'details', heading: 'Danh sách hành khách trong đơn của bạn', rows: passengerRows }]
        : [];
    const { html, text } = renderNotificationEmail({
      title: 'Sắp đến ngày khởi hành chuyến đi của bạn!',
      intro: {
        name: user.full_name,
        message:
          'Chuyến đi của bạn sắp khởi hành. Vui lòng kiểm tra lại thời gian, điểm tập trung và chuẩn bị giấy tờ tùy thân cần thiết.',
        note: 'Vui lòng có mặt tại điểm tập trung sớm tối thiểu 15–30 phút để làm thủ tục lên xe/đoàn.',
      },
      details: [
        ['Mã đơn', data.orderCode],
        ['Tour', data.tourName],
        ['Thời gian khởi hành', formatDate(data.departureDate)],
        ['Điểm tập trung', data.meetingPoint],
      ],
      blocks: extraBlocks,
      ctaLabel: 'Xem chi tiết đơn hàng',
      ctaPath: orderPath(data),
      accent: '#ea580c',
      footerContact,
    });
    return {
      subject: `Nhắc lịch khởi hành tour ${data.tourName || ''}${data.orderCode ? ` - ${data.orderCode}` : ''} | TourGo`,
      html,
      text,
    };
  },

  PASSWORD_CHANGED: (data, user, footerContact) => {
    const { html, text } = renderNotificationEmail({
      title: 'Mật khẩu tài khoản đã thay đổi',
      details: [['Thời gian', formatDate(data.changedAt || new Date())]],
      intro: {
        name: user.full_name,
        message: 'Mật khẩu tài khoản TourGo của bạn vừa được cập nhật thành công.',
        note: 'Nếu bạn không thực hiện thay đổi này, hãy liên hệ bộ phận hỗ trợ ngay.',
      },
      accent: '#475569',
      footerContact,
    });
    return {
      subject: 'Mật khẩu tài khoản TourGo đã được thay đổi',
      html,
      text,
    };
  },
};

/**
 * Template email xác nhận tự động khi khách gửi form Liên hệ / Hỗ trợ
 */
const buildContactConfirmationEmail = ({ fullName, subject: contactSubject, message }, footerContact) => {
  const { html, text } = renderNotificationEmail({
    title: 'TourGo đã nhận được yêu cầu hỗ trợ của bạn',
    intro: {
      name: fullName || 'bạn',
      message:
        'Cảm ơn bạn đã liên hệ với TourGo. Đội ngũ chăm sóc khách hàng đã tiếp nhận yêu cầu và sẽ phản hồi trong thời gian sớm nhất.',
      note: 'Bạn có thể phản hồi trực tiếp lại email này nếu muốn bổ sung thêm thông tin.',
    },
    details: [
      ['Chủ đề', contactSubject || ''],
      ['Nội dung đã gửi', String(message || '').slice(0, 300)],
    ],
    ctaLabel: 'Xem câu hỏi thường gặp',
    ctaPath: '/cau-hoi-thuong-gap',
    accent: '#ea580c',
    footerContact,
  });
  return {
    subject: `TourGo đã tiếp nhận yêu cầu: ${contactSubject || 'Hỗ trợ khách hàng'}`,
    html,
    text,
  };
};

/**
 * Template email cảnh báo nội bộ cho Admin/Kế toán khi hoàn tiền thất bại (`ADMIN_REFUND_FAILED`)
 */
const buildAdminRefundFailedEmail = (
  { recipientName, orderCode, refundAmount, reason, cancellationRequestId },
  footerContact
) => {
  const adminPath = cancellationRequestId
    ? `/admin/cancellations/${encodeURIComponent(cancellationRequestId)}`
    : '/admin/cancellations';
  const { html, text } = renderNotificationEmail({
    title: `Cảnh báo: Hoàn tiền thất bại đơn #${orderCode || ''}`.trim(),
    intro: {
      name: recipientName || 'bạn',
      message:
        'Hệ thống ghi nhận một giao dịch hoàn tiền bị thất bại và cần kiểm tra xử lý thủ công kịp thời.',
    },
    details: [
      ['Mã đơn hàng', orderCode || ''],
      ['Số tiền cần hoàn', formatMoney(refundAmount)],
      ['Nguyên nhân lỗi', reason || 'Không xác định'],
    ],
    ctaLabel: 'Mở trang quản lý hoàn tiền',
    ctaPath: adminPath,
    accent: '#dc2626',
    footerContact,
  });
  return {
    subject: `[Cảnh báo] Hoàn tiền thất bại #${orderCode || ''} | TourGo Admin`,
    html,
    text,
  };
};

module.exports = {
  customerNotificationTemplates,
  buildContactConfirmationEmail,
  buildAdminRefundFailedEmail,
};
