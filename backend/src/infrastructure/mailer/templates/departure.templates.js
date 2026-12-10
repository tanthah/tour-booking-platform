const { escapeHtml, renderEmailLayout } = require('./email-layout.template');
const { getMailPolicyConfig } = require('../../../config/mail.config');

/**
 * Template email thông báo thay đổi địa điểm tập trung chuyến đi (Nhóm 2: layout khối compare, thương hiệu TourGo, xưng hô "bạn")
 */
const buildMeetingPointChangeEmail = (customerName, data = {}, footerContact) => {
  const {
    tourTitle = 'Chuyến đi của bạn',
    departureDate = '',
    oldMeetingPoint = '(Chưa xác định)',
    newMeetingPoint = '',
    reason = '',
    meetingTime = '',
    contactInfo = '',
    orderId = '',
  } = data;

  const { useLegacyDepartureTemplate } = getMailPolicyConfig();
  if (useLegacyDepartureTemplate) {
    const html = `<p>Xin chào ${escapeHtml(customerName || 'bạn')}, điểm tập trung tour <strong>${escapeHtml(tourTitle)}</strong> đã đổi từ ${escapeHtml(oldMeetingPoint)} sang <strong>${escapeHtml(newMeetingPoint)}</strong>. Lý do: ${escapeHtml(reason)}.</p>`;
    return {
      html,
      text: `Điểm tập trung tour ${tourTitle} đã đổi từ ${oldMeetingPoint} sang ${newMeetingPoint}. Lý do: ${reason}.`,
    };
  }

  const blocks = [
    {
      type: 'paragraph',
      text: 'TourGo thông báo cập nhật địa điểm tập trung cho chuyến đi của bạn. Vui lòng kiểm tra kỹ thông tin mới bên dưới để sắp xếp thời gian di chuyển thuận tiện nhất:',
    },
    {
      type: 'details',
      rows: [
        ['Tour', tourTitle],
        ['Ngày khởi hành', departureDate],
        ['Giờ tập trung', meetingTime],
      ],
    },
    {
      type: 'compare',
      oldLabel: 'Địa điểm tập trung cũ',
      oldValue: oldMeetingPoint,
      newLabel: 'Địa điểm tập trung mới (Chính thức)',
      newValue: newMeetingPoint,
      reasonLabel: 'Lý do điều chỉnh',
      reason,
    },
  ];

  if (orderId) {
    blocks.push({
      type: 'cta',
      label: 'Xem chi tiết đơn hàng',
      path: `/don-hang/${encodeURIComponent(orderId)}`,
    });
  }

  return renderEmailLayout({
    title: 'Thông báo thay đổi địa điểm tập trung',
    preheader: `Điểm tập trung tour ${tourTitle} đã được cập nhật sang ${newMeetingPoint}.`,
    greetingName: customerName || 'bạn',
    themeColor: '#d97706',
    footerContact,
    blocks,
    note: contactInfo
      ? `Mọi thắc mắc hoặc cần hỗ trợ thêm, bạn vui lòng liên hệ: ${contactInfo}. Rất mong nhận được sự thông cảm từ bạn vì sự thay đổi này.`
      : 'Rất mong nhận được sự thông cảm từ bạn vì sự thay đổi này. Chúc bạn có một chuyến đi an toàn và trọn vẹn!',
  });
};

const buildMeetingPointChangeTemplate = (customerName, data = {}, footerContact) =>
  buildMeetingPointChangeEmail(customerName, data, footerContact).html;

module.exports = {
  buildMeetingPointChangeEmail,
  buildMeetingPointChangeTemplate,
};
