const EVENTS = require('../events/notification.events');

/**
 * Nội dung thông báo chuẩn cho cả kênh Khách hàng và kênh Quản trị (Admin/Staff).
 * Mỗi builder nhận data từ module nghiệp vụ -> trả về { title, body, link } (hoặc null nếu realtime-only).
 */
const contentBuilders = {
  // ============================================================
  // CUSTOMER EVENTS
  // ============================================================
  [EVENTS.ORDER_CREATED]: (data) => {
    const isDeposit = data.paymentType === 'DEPOSIT_30' || data.paymentType === 'DEPOSIT';
    const deadlineText = data.paymentDeadline
      ? ` Hạn thanh toán phần còn lại: ${new Date(data.paymentDeadline).toLocaleDateString('vi-VN')}.`
      : '';
    return {
      title: 'Đặt tour thành công!',
      body: `Đơn hàng #${data.orderCode} cho tour "${data.tourName}" (${isDeposit ? 'Đặt cọc 30%' : 'Thanh toán 100%'}) đã được tạo thành công.${deadlineText} Vui lòng hoàn tất thanh toán để xác nhận chỗ.`,
      link: `/don-hang/${data.orderId}`,
    };
  },

  [EVENTS.PAYMENT_SUCCESS]: (data) => ({
    title: 'Thanh toán thành công!',
    body: `Thanh toán ${data.paidAmount?.toLocaleString('vi-VN')}đ cho đơn #${data.orderCode} đã được xác nhận. Chúc bạn có chuyến đi vui vẻ!`,
    link: `/don-hang/${data.orderId}`,
  }),

  [EVENTS.PAYMENT_REMINDER]: (data) => ({
    title: 'Nhắc hạn thanh toán phần còn lại',
    body: `Đơn hàng #${data.orderCode} cho tour "${data.tourName}" còn số dư ${data.remainingAmount?.toLocaleString('vi-VN')}đ cần thanh toán trước ngày ${data.paymentDeadline ? new Date(data.paymentDeadline).toLocaleDateString('vi-VN') : ''}.`,
    link: `/don-hang/${data.orderId}`,
  }),

  [EVENTS.CANCEL_REQUESTED]: (data) => ({
    title: 'Yêu cầu hủy đã được tiếp nhận',
    body: `Chúng tôi đã nhận được yêu cầu hủy tour cho đơn hàng #${data.orderCode}. Nhân viên sẽ xử lý và phản hồi sớm nhất có thể.`,
    link: `/don-hang/${data.orderId}`,
  }),

  [EVENTS.CANCEL_APPROVED]: (data) => {
    const refundNum = Number(data.refundAmount || 0);
    const paidNum = Number(data.paidAmount || 0);
    let refundText = 'Đơn hàng chưa phát sinh thanh toán nên không có hoàn tiền.';
    if (refundNum > 0) {
      refundText = `Số tiền hoàn trả: ${refundNum.toLocaleString('vi-VN')} đ (phí hủy ${data.cancelFeePercent}%).`;
    } else if (paidNum > 0) {
      refundText = `Phí hủy (${data.cancelFeePercent}%) vượt quá số tiền đã cọc nên số tiền hoàn trả là 0 đ.`;
    }
    return {
      title: 'Đơn đặt tour đã được hủy',
      body: `Đơn hàng #${data.orderCode} đã được xác nhận hủy. ${refundText}`,
      link: `/don-hang/${data.orderId}`,
    };
  },

  [EVENTS.CANCEL_REJECTED]: (data) => ({
    title: 'Yêu cầu hủy tour bị từ chối',
    body: `Yêu cầu hủy đơn #${data.orderCode} đã bị từ chối. Lý do: ${data.reason || 'Không có lý do cụ thể'}. Vui lòng liên hệ hỗ trợ nếu cần thêm thông tin.`,
    link: `/don-hang/${data.orderId}`,
  }),

  [EVENTS.REFUND_SUCCESS]: (data) => ({
    title: 'Hoàn tiền thành công',
    body: `Số tiền ${data.refundAmount?.toLocaleString('vi-VN')}đ từ đơn #${data.orderCode} đã được hoàn trả thành công qua ${data.paymentMethod || 'phương thức thanh toán ban đầu'}.`,
    link: `/don-hang/${data.orderId}`,
  }),

  [EVENTS.DEPARTURE_CHANGED]: (data) => ({
    title: 'Lịch khởi hành tour đã thay đổi',
    body: `Tour "${data.tourName}" của bạn có thay đổi lịch khởi hành. ${data.reason ? `Lý do: ${data.reason}.` : ''} Vui lòng kiểm tra chi tiết.`,
    link: `/don-hang/${data.orderId}`,
  }),

  [EVENTS.DEPARTURE_CANCELLED]: (data) => ({
    title: 'Chuyến đi đã bị hủy',
    body: `Rất tiếc, chuyến tour "${data.tourName}" đã bị hủy. ${data.reason ? `Lý do: ${data.reason}.` : ''} Chúng tôi sẽ liên hệ hỗ trợ bạn sớm nhất.`,
    link: `/don-hang/${data.orderId}`,
  }),

  [EVENTS.DEPARTURE_REMINDER]: (data) => ({
    title: 'Sắp đến ngày khởi hành!',
    body: `Chuyến đi "${data.tourName}" (đơn #${data.orderCode}) sắp khởi hành. Vui lòng kiểm tra giờ và điểm tập trung.`,
    link: `/don-hang/${data.orderId}`,
  }),

  [EVENTS.ORDER_AUTO_CANCELLED]: (data) => ({
    title: 'Đơn hàng đã tự động hủy do hết hạn thanh toán',
    body: data.reason
      ? `Đơn #${data.orderCode} cho tour "${data.tourName || 'Tour du lịch'}" đã tự động hủy (${data.reason}). Bạn có thể đặt lại bất cứ lúc nào.`
      : `Đơn #${data.orderCode} cho tour "${data.tourName || 'Tour du lịch'}" đã tự động hủy vì mã QR ZaloPay quá hạn 15 phút. Bạn có thể đặt lại bất cứ lúc nào.`,
    link: `/don-hang/${data.orderId}`,
  }),

  [EVENTS.MEETING_POINT_CHANGED]: (data) => ({
    title: 'Cập nhật điểm tập trung',
    body: `Điểm tập trung cho tour "${data.tourName}" đã thay đổi sang: ${data.newMeetingPoint}. ${data.reason ? `Lý do: ${data.reason}.` : ''}`,
    link: `/don-hang/${data.orderId}`,
  }),

  [EVENTS.CARD_PUBLISHED]: (data) => ({
    title: 'Thiệp kỷ niệm của bạn đã sẵn sàng!',
    body: `Thiệp điện tử cá nhân từ chuyến tour "${data.tourName}" đã được phát hành. Hãy xem và lưu lại kỷ niệm đẹp nhé!`,
    link: data.cardId ? `/account/souvenirs/${data.cardId}` : '/my-souvenirs',
  }),

  // Ảnh hành trình: chỉ emit socket, không lưu bell
  [EVENTS.PHOTO_ADDED]: () => null,

  [EVENTS.NEWS_PUBLISHED]: (data) => ({
    title: 'Tin tức du lịch mới từ TourGo!',
    body: data.summary
      ? `${data.title} — ${String(data.summary).slice(0, 120)}`
      : `Khám phá bài viết mới: "${data.title}".`,
    link: `/tin-tuc/${data.slug}`,
  }),

  [EVENTS.JOURNEY_UPDATED]: (data) => ({
    title: data.title || 'Cập nhật hành trình tour',
    body: data.message || 'Hành trình chuyến đi của bạn vừa có cập nhật mới.',
    link: data.journeyId ? `/journey/${data.journeyId}` : '/my-journeys',
  }),

  // ============================================================
  // ADMIN / STAFF EVENTS
  // ============================================================
  [EVENTS.ADMIN_NEW_ORDER]: (data) => ({
    title: `Đơn đặt tour mới #${data.orderCode || ''}`.trim(),
    body: `Khách hàng ${data.customerName || 'mới'} vừa đặt tour "${data.tourName || 'Tour du lịch'}" (${Number(data.totalAmount || 0).toLocaleString('vi-VN')} đ).`,
    link: '/admin/orders',
  }),

  [EVENTS.ADMIN_ORDER_OVERDUE]: (data) => ({
    title: `Đơn quá hạn thanh toán #${data.orderCode || ''}`.trim(),
    body: data.body || `Đơn hàng #${data.orderCode || ''} đã quá hạn thanh toán và chuyển sang trạng thái Chờ nhân viên xử lý.`,
    link: data.orderId ? `/admin/orders/${data.orderId}` : '/admin/orders',
  }),

  [EVENTS.ADMIN_CANCEL_REQUEST]: (data) => ({
    title: `Yêu cầu hủy đơn #${data.orderCode || ''}`.trim(),
    body: `Khách hàng ${data.customerName || ''} đã gửi yêu cầu hủy tour "${data.tourName || ''}". ${data.reason ? `Lý do: ${data.reason}` : ''}`.trim(),
    link: data.cancellationRequestId ? `/admin/cancellations/${data.cancellationRequestId}` : '/admin/cancellations',
  }),

  [EVENTS.ADMIN_CANCEL_PENDING_APPROVAL]: (data) => ({
    title: `Chờ duyệt hủy đơn #${data.orderCode || ''}`.trim(),
    body: data.body || `Đơn hàng #${data.orderCode || ''} đang chờ phê duyệt hủy và hoàn tiền.`,
    link: data.cancellationRequestId ? `/admin/cancellations/${data.cancellationRequestId}` : '/admin/cancellations',
  }),

  [EVENTS.ADMIN_REFUND_FAILED]: (data) => ({
    title: `Hoàn tiền thất bại #${data.orderCode || ''}`.trim(),
    body: data.body || `Giao dịch hoàn tiền cho đơn #${data.orderCode || ''} gặp lỗi cần kiểm tra.`,
    link: data.cancellationRequestId ? `/admin/cancellations/${data.cancellationRequestId}` : '/admin/cancellations',
  }),

  [EVENTS.ADMIN_DEPARTURE_ALERT]: (data) => ({
    title: data.title || 'Cảnh báo lịch khởi hành',
    body: data.body || `Đợt khởi hành của tour "${data.tourName || ''}" cần kiểm tra.`,
    link: data.link || (data.tourId ? `/admin/tours/edit/${data.tourId}?tab=departures` : '/admin/tours'),
  }),

  [EVENTS.ADMIN_NEW_EMPLOYEE]: (data) => ({
    title: data.title || 'Nhân viên mới được tạo',
    body: data.body || 'Một tài khoản nhân viên mới vừa được tạo trong hệ thống.',
    link: '/admin/staff',
  }),

  [EVENTS.ADMIN_NEW_CONTACT]: (data) => ({
    title: `Liên hệ hỗ trợ mới: ${data.subject || 'Yêu cầu khách hàng'}`,
    body: `${data.fullName || 'Khách hàng'} (${data.email || ''}) vừa gửi yêu cầu hỗ trợ mới.`,
    link: '/admin/support',
  }),

  [EVENTS.ADMIN_EMAIL_CAMPAIGN_RESULT]: (data) => ({
    title: data.title || 'Cập nhật chiến dịch gửi Email',
    body: data.body || 'Chiến dịch email của bạn đã hoàn tất xử lý.',
    link: '/admin/emails',
  }),

  [EVENTS.ADMIN_PERMISSION_CHANGED]: (data) => ({
    title: data.title || 'Quyền truy cập của bạn vừa thay đổi',
    body: data.body || 'Phân quyền tài khoản của bạn đã được cập nhật.',
    link: '/admin',
  }),

  [EVENTS.ADMIN_ARTICLE_REVIEW]: (data) => ({
    title: data.isDraftRevision ? 'Bản chỉnh sửa bài viết chờ duyệt' : 'Bài viết mới chờ phê duyệt',
    body: `Bài viết "${data.title || 'Không tiêu đề'}" đã được gửi sang hàng đợi phê duyệt.`,
    link: '/admin/articles/review-queue',
  }),

  [EVENTS.ADMIN_ARTICLE_RESULT]: (data) => ({
    title: data.title || 'Kết quả duyệt bài viết',
    body: data.body || 'Bài viết của bạn đã được quản trị viên phản hồi.',
    link: '/admin/articles',
  }),

  [EVENTS.ADMIN_CARD_REVIEW]: (data) => ({
    title: 'Thiệp kỷ niệm mới chờ duyệt',
    body: `Nhân viên vừa gửi duyệt thiệp kỷ niệm${data.customerName ? ` cho khách ${data.customerName}` : ''}.`,
    link: '/admin/souvenirs/review-queue',
  }),

  [EVENTS.ADMIN_CARD_RESULT]: (data) => ({
    title: data.title || 'Kết quả duyệt thiệp kỷ niệm',
    body: data.body || 'Thiệp kỷ niệm của bạn đã được phản hồi.',
    link: '/admin/souvenirs',
  }),
};

module.exports = contentBuilders;
