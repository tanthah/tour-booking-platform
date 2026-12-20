export const EMAIL_SOURCE_OPTIONS = [
  { value: 'manual', label: 'Nhập email thủ công' },
  { value: 'departure_filter', label: 'Khách theo Tour / Đợt khởi hành' },
  { value: 'newsletter_subscribers', label: 'Khách đăng ký nhận tin' },
];

export const EMAIL_SOURCE_BADGE_MAP = {
  manual: { label: 'Nhập thủ công', tone: 'neutral' },
  departure_filter: { label: 'Theo Tour / Đợt', tone: 'primary' },
  newsletter_subscribers: { label: 'Đăng ký nhận tin', tone: 'success' },
};

export const ORDER_STATUS_OPTIONS = [
  { value: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { value: 'DEPOSIT_CONFIRMED', label: 'Đã cọc' },
  { value: 'CONFIRMED', label: 'Đã xác nhận' },
  { value: 'AWAITING_STAFF', label: 'Chờ nhân viên xử lý' },
  { value: 'COMPLETED', label: 'Hoàn tất' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

export const DEFAULT_ORDER_STATUSES = ['DEPOSIT_CONFIRMED', 'CONFIRMED'];

export const EMAIL_THEME_COLORS = [
  { value: '#ea580c', label: 'Cam thương hiệu', swatchClass: 'admin-email-swatch--orange' },
  { value: '#0284c7', label: 'Xanh vận hành', swatchClass: 'admin-email-swatch--blue' },
  { value: '#d97706', label: 'Vàng cảnh báo', swatchClass: 'admin-email-swatch--amber' },
  { value: '#dc2626', label: 'Đỏ khẩn cấp', swatchClass: 'admin-email-swatch--red' },
];

export const MERGE_TAGS_BY_SOURCE = {
  manual: [{ key: 'fullName', token: '{{fullName|Bạn}}', label: 'Tên người nhận' }],
  newsletter_subscribers: [{ key: 'fullName', token: '{{fullName|Bạn}}', label: 'Tên người đăng ký' }],
  departure_filter: [
    { key: 'fullName', token: '{{fullName|Bạn}}', label: 'Tên khách' },
    { key: 'orderCode', token: '{{orderCode}}', label: 'Mã đơn' },
    { key: 'tourName', token: '{{tourName}}', label: 'Tên tour' },
    { key: 'departureDate', token: '{{departureDate}}', label: 'Ngày khởi hành' },
    { key: 'meetingPoint', token: '{{meetingPoint}}', label: 'Điểm tập trung' },
  ],
};

export const EMAIL_PRESETS = [
  {
    id: 'blank',
    label: 'Trống (tự soạn)',
    sourceTypes: ['manual', 'departure_filter', 'newsletter_subscribers'],
    themeColor: '#ea580c',
    subject: '',
    bodySource: '',
    ctaLabel: '',
    ctaUrl: '',
  },
  {
    id: 'new_tour_promo',
    label: 'Giới thiệu Tour mới / Ưu đãi nổi bật',
    sourceTypes: ['newsletter_subscribers', 'manual', 'departure_filter'],
    themeColor: '#ea580c',
    subject: 'Khám phá tour mới nổi bật & lịch khởi hành mới nhất từ TourGo',
    bodySource:
      'Xin chào **{{fullName|Bạn}}**,\n\nTourGo vừa mở bán các hành trình mới hấp dẫn với lịch khởi hành linh hoạt và nhiều ưu đãi dành riêng cho khách đăng ký nhận tin:\n\n- **Tên tour nổi bật:** [Nhập tên tour mới]\n- **Thời lượng & lịch khởi hành:** [VD: 3N2Đ — Khởi hành thứ 6 hằng tuần]\n- **Giá ưu đãi mở bán:** [VD: Chỉ từ 3.990.000 đ/khách]\n\nSố lượng chỗ ưu đãi có hạn. Hãy khám phá chi tiết lịch trình và giữ chỗ sớm cùng TourGo!',
    ctaLabel: 'Khám phá tour mới',
    ctaUrl: '',
  },
  {
    id: 'coupon_promo',
    label: 'Gửi Mã giảm giá / Khuyến mãi',
    sourceTypes: ['newsletter_subscribers', 'manual', 'departure_filter'],
    themeColor: '#ea580c',
    subject: '[Ưu đãi TourGo] Tặng bạn mã giảm giá cho chuyến du lịch sắp tới',
    bodySource:
      'Xin chào **{{fullName|Bạn}}**,\n\nCảm ơn bạn đã quan tâm và đăng ký nhận tin từ TourGo. Chúng tôi gửi tặng bạn ưu đãi đặc biệt cho đợt đặt tour sắp tới:\n\n- **Mã giảm giá:** **[NHẬP_MÃ_GIẢM_GIÁ]**\n- **Mức ưu đãi:** [VD: Giảm 10% tối đa 500.000 đ]\n- **Điều kiện áp dụng:** [VD: Áp dụng cho đơn từ 3.000.000 đ]\n- **Thời hạn sử dụng:** [VD: Đến hết ngày 31/12/2026]\n\nChỉ cần nhập mã ở bước thanh toán để nhận ưu đãi ngay. Chúc bạn sớm có một hành trình thật trọn vẹn!',
    ctaLabel: 'Xem ưu đãi & đặt tour',
    ctaUrl: '',
  },
  {
    id: 'departure_notice',
    label: 'Thông báo vận hành đoàn',
    sourceTypes: ['departure_filter'],
    themeColor: '#0284c7',
    subject: 'Thông tin tập trung chuyến đi {{tourName}} ({{departureDate}})',
    bodySource:
      'Xin chào **{{fullName|Bạn}}**,\n\nTourGo gửi đến bạn thông tin cập nhật mới nhất cho chuyến đi **{{tourName}}** khởi hành ngày **{{departureDate}}**:\n\n- Điểm tập trung: **{{meetingPoint|Sẽ cập nhật trước giờ khởi hành}}**\n- Mã đơn hàng: **{{orderCode|Xem trong tài khoản TourGo}}**\n- Lưu ý: Vui lòng có mặt trước giờ khởi hành ít nhất 30 phút và mang theo giấy tờ tùy thân bản gốc.\n\nNếu cần hỗ trợ thêm, bạn có thể phản hồi trực tiếp email này hoặc gọi hotline bên dưới.',
    ctaLabel: 'Xem đơn hàng của tôi',
    ctaUrl: '',
  },
  {
    id: 'incident_reschedule',
    label: 'Thông báo sự cố / Dời lịch',
    sourceTypes: ['departure_filter'],
    themeColor: '#d97706',
    subject: '[Quan trọng] Cập nhật lịch khởi hành tour {{tourName}}',
    bodySource:
      'Xin chào **{{fullName|Bạn}}**,\n\nDo yếu tố khách quan ảnh hưởng đến an toàn hành trình, TourGo xin thông báo điều chỉnh kế hoạch cho chuyến đi **{{tourName}}** (khởi hành dự kiến {{departureDate}}).\n\n1. Thời gian/điểm tập trung cập nhật: **{{meetingPoint|Đang điều phối}}**\n2. Đội ngũ điều hành sẽ liên hệ trực tiếp nếu bạn cần đổi ngày hoặc hỗ trợ phương án khác.\n\nTourGo chân thành xin lỗi vì sự bất tiện này và cảm ơn sự thông cảm của bạn.',
    ctaLabel: '',
    ctaUrl: '',
  },
];

export const CAMPAIGN_STATUS_MAP = {
  QUEUED: { label: 'Chờ gửi', tone: 'info' },
  PROCESSING: { label: 'Đang gửi', tone: 'primary' },
  PAUSED_QUOTA: { label: 'Tạm dừng (Hạn mức)', tone: 'warning' },
  COMPLETED: { label: 'Hoàn tất', tone: 'success' },
  PARTIAL_FAILED: { label: 'Hoàn tất một phần', tone: 'warning' },
  FAILED: { label: 'Thất bại', tone: 'danger' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
};

export const DELIVERY_LOG_STATUS_MAP = {
  PENDING: { label: 'Đang chờ', tone: 'info' },
  SENDING: { label: 'Đang gửi', tone: 'primary' },
  SENT: { label: 'Đã gửi', tone: 'success' },
  FAILED: { label: 'Thất bại', tone: 'danger' },
  SKIPPED: { label: 'Bỏ qua', tone: 'neutral' },
};

export const DELIVERY_LOG_MODE_MAP = {
  auto: { label: 'Tự động', tone: 'info' },
  manual_bulk: { label: 'Chiến dịch', tone: 'purple' },
  test: { label: 'Gửi thử', tone: 'neutral' },
};

export const RECIPIENT_ROLE_MAP = {
  booker: { label: 'Người đặt', tone: 'primary' },
  passenger: { label: 'Hành khách', tone: 'info' },
  manual: { label: 'Nhập tay', tone: 'neutral' },
  subscriber: { label: 'Nhận bản tin', tone: 'success' },
};

export const NEWSLETTER_STATUS_MAP = {
  ACTIVE: { label: 'Đang nhận tin', tone: 'success' },
  UNSUBSCRIBED: { label: 'Đã hủy nhận tin', tone: 'neutral' },
};
