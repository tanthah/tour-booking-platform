export const PHOTO_CATEGORY_META = {
  GROUP: { label: 'Ảnh tập thể đoàn', tone: 'primary' },
  LOCATION: { label: 'Địa điểm tham quan', tone: 'success' },
  ACTIVITY: { label: 'Hoạt động trải nghiệm', tone: 'warning' },
  PERSONAL: { label: 'Ảnh riêng hành khách', tone: 'purple' },
};

export const CARD_STATUS_META = {
  DRAFT: { label: 'Bản nháp', tone: 'neutral' },
  PENDING_REVIEW: { label: 'Chờ duyệt', tone: 'warning' },
  REVISION_REQUESTED: { label: 'Yêu cầu sửa', tone: 'danger' },
  APPROVED: { label: 'Đã duyệt', tone: 'info' },
  PUBLISHED: { label: 'Đã phát hành', tone: 'success' },
  REVOKED: { label: 'Đã thu hồi', tone: 'neutral' },
};

export const EMAIL_STATUS_META = {
  NOT_SENT: { label: 'Chưa gửi', tone: 'neutral' },
  SENDING: { label: 'Đang gửi...', tone: 'warning' },
  SENT: { label: 'Đã gửi', tone: 'success' },
  FAILED: { label: 'Gửi lỗi', tone: 'danger' },
  NO_EMAIL: { label: 'Không có email', tone: 'neutral' },
};
