const mongoose = require('mongoose');
const Order = require('../../bookings/models/order.model');
const TourDeparture = require('../../departures/models/tourDeparture.model');
const { NewsletterSubscriber } = require('../models/newsletterSubscriber.model');
const { buildSafeRegex } = require('../../../common/utils/regex.util');
const {
  isValidEmailAddress,
  getSuppressedEmailSet,
} = require('../../../infrastructure/mailer/mail-core.service');

const VALID_ORDER_STATUSES = [
  'PENDING_PAYMENT',
  'DEPOSIT_CONFIRMED',
  'CONFIRMED',
  'AWAITING_STAFF',
  'CANCELLED',
  'COMPLETED',
];

const DEFAULT_ORDER_STATUSES = ['DEPOSIT_CONFIRMED', 'CONFIRMED'];

const formatDepartureDateVn = (dateValue) => {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  });
};

/**
 * Phân tách và lọc danh sách email nhập tay (ngăn cách bằng dấu phẩy, chấm phẩy hoặc xuống dòng).
 */
function parseManualEmails(manualInput) {
  const rawTokens = Array.isArray(manualInput)
    ? manualInput.map((item) => String(item || ''))
    : String(manualInput || '').split(/[\n,;]+/);

  const seen = new Set();
  const validRecipients = [];
  const invalidEntries = [];

  for (const token of rawTokens) {
    const trimmed = token.trim();
    if (!trimmed) continue;
    const normalized = trimmed.toLowerCase();

    if (!isValidEmailAddress(normalized)) {
      if (!invalidEntries.includes(trimmed)) {
        invalidEntries.push(trimmed);
      }
      continue;
    }

    if (seen.has(normalized)) continue;
    seen.add(normalized);

    validRecipients.push({
      ref: normalized,
      email: normalized,
      fullName: '',
      orderCode: '',
      tourName: '',
      departureDate: '',
      meetingPoint: '',
      role: 'manual',
    });
  }

  return { validRecipients, invalidEntries };
}

/**
 * Khử trùng lặp email từ danh sách đơn hàng theo quy tắc X8-A:
 * - 1 địa chỉ email = 1 email duy nhất trong chiến dịch.
 * - Nếu 1 email vừa là người đặt vừa là hành khách -> ưu tiên tên người đặt, gộp các mã đơn bằng ", ".
 * - Nếu 1 email chỉ là hành khách đi cùng -> dùng tên hành khách, để trống `orderCode`.
 * - Không trả về SĐT hay CCCD (PII).
 */
function deduplicateOrderRecipients(orders = [], departureMap = new Map()) {
  const recipientMap = new Map();
  const invalidEntries = [];

  for (const order of orders) {
    const firstItem = Array.isArray(order.items) && order.items.length > 0 ? order.items[0] : null;
    const depId = firstItem?.departure_id ? String(firstItem.departure_id) : '';
    const depDoc = depId ? departureMap.get(depId) : null;

    const tourName = firstItem?.tour_name || '';
    const departureDate = formatDepartureDateVn(
      depDoc?.start_datetime || depDoc?.departure_date || depDoc?.start_date || firstItem?.departure_date || null
    );
    const meetingPoint = depDoc?.meeting_point || firstItem?.meeting_point || '';
    const orderCode = String(order.order_code || '').trim();

    // 1. Người đặt (booker)
    const rawBookerEmail = String(order.customer_info?.email || '').trim();
    if (rawBookerEmail) {
      const bookerEmail = rawBookerEmail.toLowerCase();
      if (!isValidEmailAddress(bookerEmail)) {
        if (!invalidEntries.includes(rawBookerEmail)) invalidEntries.push(rawBookerEmail);
      } else {
        const existing = recipientMap.get(bookerEmail);
        if (!existing) {
          recipientMap.set(bookerEmail, {
            ref: bookerEmail,
            email: bookerEmail,
            fullName: String(order.customer_info?.full_name || '').trim(),
            orderCodes: orderCode ? [orderCode] : [],
            tourName,
            departureDate,
            meetingPoint,
            role: 'booker',
          });
        } else {
          // Ưu tiên tên & vai trò người đặt nếu trước đó mới gặp với tư cách hành khách
          if (existing.role !== 'booker') {
            existing.role = 'booker';
            if (order.customer_info?.full_name) {
              existing.fullName = String(order.customer_info.full_name).trim();
            }
          }
          if (orderCode && !existing.orderCodes.includes(orderCode)) {
            existing.orderCodes.push(orderCode);
          }
          if (!existing.tourName && tourName) existing.tourName = tourName;
          if (!existing.departureDate && departureDate) existing.departureDate = departureDate;
          if (!existing.meetingPoint && meetingPoint) existing.meetingPoint = meetingPoint;
        }
      }
    }

    // 2. Hành khách đi cùng (booking_customers)
    const passengers = Array.isArray(order.booking_customers) ? order.booking_customers : [];
    for (const pax of passengers) {
      const rawPaxEmail = String(pax?.email || '').trim();
      if (!rawPaxEmail) continue;
      const paxEmail = rawPaxEmail.toLowerCase();

      if (!isValidEmailAddress(paxEmail)) {
        if (!invalidEntries.includes(rawPaxEmail)) invalidEntries.push(rawPaxEmail);
        continue;
      }

      if (!recipientMap.has(paxEmail)) {
        recipientMap.set(paxEmail, {
          ref: paxEmail,
          email: paxEmail,
          fullName: String(pax?.full_name || '').trim(),
          orderCodes: [],
          tourName,
          departureDate,
          meetingPoint,
          role: 'passenger',
        });
      }
    }
  }

  const validRecipients = Array.from(recipientMap.values()).map((entry) => ({
    ref: entry.ref,
    email: entry.email,
    fullName: entry.fullName,
    orderCode: entry.role === 'booker' ? entry.orderCodes.join(', ') : '',
    tourName: entry.tourName,
    departureDate: entry.departureDate,
    meetingPoint: entry.meetingPoint,
    role: entry.role,
  }));

  return { validRecipients, invalidEntries };
}

/**
 * Lọc danh sách người nhận theo danh sách chặn (Suppression) và chế độ chọn (`all` | `selected`).
 */
function applyRecipientSelection(
  validRecipients = [],
  {
    suppressedSet = new Set(),
    excludedSet = new Set(),
    selectedSet = new Set(),
    selectionMode = 'all',
    includeExcluded = false,
  } = {}
) {
  const mode = selectionMode === 'selected' ? 'selected' : 'all';
  let suppressedCount = 0;
  let excludedCount = 0;
  const activeItems = [];
  const allItems = [];

  for (const recipient of validRecipients) {
    if (suppressedSet.has(recipient.email)) {
      suppressedCount += 1;
      continue;
    }

    const isSelected =
      mode === 'selected' ? selectedSet.has(recipient.ref) : !excludedSet.has(recipient.ref);

    if (!isSelected) {
      excludedCount += 1;
      if (includeExcluded) {
        allItems.push({ ...recipient, excluded: true, selected: false });
      }
      continue;
    }

    const entry = includeExcluded
      ? { ...recipient, excluded: false, selected: true }
      : recipient;
    activeItems.push(entry);
    allItems.push(entry);
  }

  return {
    total: activeItems.length,
    totalMatched: allItems.length,
    excludedCount,
    suppressedCount,
    activeItems,
    allItems,
  };
}

/**
 * Truy vấn & chuẩn hóa danh sách người nhận từ nguồn `manual`, `departure_filter` hoặc `newsletter_subscribers`.
 * Hỗ trợ 2 chế độ chọn:
 * - `all` (mặc định): chọn toàn bộ danh sách khớp trừ `excludedRefs`.
 * - `selected`: chỉ gửi cho các địa chỉ nằm trong `selectedRefs`.
 * Đã loại bỏ các địa chỉ trong `EmailSuppression`.
 */
async function resolveRecipients({
  sourceType = 'manual',
  manualEmails = '',
  filterCriteria = {},
  excludedRefs = [],
  selectionMode = 'all',
  selectedRefs = [],
  includeExcluded = false,
  respectSearchForSelected = false,
} = {}) {
  const normalizedSelectionMode = selectionMode === 'selected' ? 'selected' : 'all';
  const excludedSet = new Set(
    (Array.isArray(excludedRefs) ? excludedRefs : [])
      .map((r) => String(r || '').trim().toLowerCase())
      .filter(Boolean)
  );
  const selectedSet = new Set(
    (Array.isArray(selectedRefs) ? selectedRefs : [])
      .map((r) => String(r || '').trim().toLowerCase())
      .filter(Boolean)
  );

  let validRecipients = [];
  let invalidEntries = [];
  let newsletterSearchUsed = false;

  if (sourceType === 'manual') {
    const parsed = parseManualEmails(manualEmails);
    validRecipients = parsed.validRecipients;
    invalidEntries = parsed.invalidEntries;
  } else if (sourceType === 'departure_filter') {
    const { tourId, departureId, orderStatuses } = filterCriteria || {};

    const statuses =
      Array.isArray(orderStatuses) && orderStatuses.length > 0
        ? orderStatuses.filter((s) => VALID_ORDER_STATUSES.includes(s))
        : DEFAULT_ORDER_STATUSES;

    const query = {
      order_status: { $in: statuses.length > 0 ? statuses : DEFAULT_ORDER_STATUSES },
    };

    if (departureId && mongoose.Types.ObjectId.isValid(departureId)) {
      query['items.departure_id'] = new mongoose.Types.ObjectId(departureId);
    } else if (tourId && mongoose.Types.ObjectId.isValid(tourId)) {
      query['items.tour_id'] = new mongoose.Types.ObjectId(tourId);
    } else {
      return {
        total: 0,
        totalMatched: 0,
        excludedCount: 0,
        suppressedCount: 0,
        invalidCount: 0,
        invalidEntries: [],
        items: [],
      };
    }

    const orders = await Order.find(query)
      .select(
        'order_code order_status customer_info.full_name customer_info.email items booking_customers.full_name booking_customers.email'
      )
      .sort({ created_at: 1 })
      .lean();

    // Tải thông tin đợt khởi hành để lấy đúng `start_datetime` và `meeting_point` mới nhất
    const depIdSet = new Set();
    for (const order of orders) {
      const depId = order.items?.[0]?.departure_id;
      if (depId) depIdSet.add(String(depId));
    }

    const departureMap = new Map();
    if (depIdSet.size > 0) {
      const deps = await TourDeparture.find({
        _id: { $in: Array.from(depIdSet).map((id) => new mongoose.Types.ObjectId(id)) },
      })
        .select('start_datetime meeting_point')
        .lean();
      for (const dep of deps) {
        departureMap.set(String(dep._id), dep);
      }
    }

    const deduped = deduplicateOrderRecipients(orders, departureMap);
    validRecipients = deduped.validRecipients;
    invalidEntries = deduped.invalidEntries;
  } else if (sourceType === 'newsletter_subscribers') {
    const query = { status: 'ACTIVE' };
    const safeRegex = buildSafeRegex(filterCriteria?.search, 'i');

    if (normalizedSelectionMode === 'selected' && !includeExcluded) {
      if (selectedSet.size === 0) {
        return {
          total: 0,
          totalMatched: 0,
          excludedCount: 0,
          suppressedCount: 0,
          invalidCount: 0,
          invalidEntries: [],
          items: [],
        };
      }
      query.email = { $in: Array.from(selectedSet) };
      if (respectSearchForSelected && safeRegex) {
        query.$or = [{ email: safeRegex }, { fullName: safeRegex }];
        newsletterSearchUsed = true;
      }
    } else if (safeRegex) {
      query.$or = [{ email: safeRegex }, { fullName: safeRegex }];
      newsletterSearchUsed = true;
    }

    const subscribers = await NewsletterSubscriber.find(query)
      .select('email fullName source subscribedAt')
      .sort({ subscribedAt: -1 })
      .lean();

    const seen = new Set();
    for (const sub of subscribers) {
      const normalized = String(sub.email || '').trim().toLowerCase();
      if (!normalized || !isValidEmailAddress(normalized)) {
        if (sub.email) invalidEntries.push(String(sub.email));
        continue;
      }
      if (seen.has(normalized)) continue;
      seen.add(normalized);
      validRecipients.push({
        ref: normalized,
        email: normalized,
        fullName: String(sub.fullName || '').trim(),
        source: String(sub.source || 'footer').trim(),
        subscribedAt: sub.subscribedAt || null,
        orderCode: '',
        tourName: '',
        departureDate: '',
        meetingPoint: '',
        role: 'subscriber',
      });
    }
  } else {
    const err = new Error('Nguồn người nhận không hợp lệ.');
    err.statusCode = 400;
    throw err;
  }

  const suppressedSet = await getSuppressedEmailSet(validRecipients.map((r) => r.email));
  const selectionResult = applyRecipientSelection(validRecipients, {
    suppressedSet,
    excludedSet,
    selectedSet,
    selectionMode: normalizedSelectionMode,
    includeExcluded,
  });

  // Khi đang lọc tìm kiếm ở chế độ chọn thủ công (newsletter_subscribers), giữ số tổng `total`
  // phản ánh đúng toàn bộ email hợp lệ đã được chọn (không bị thu nhỏ theo từ khóa tìm kiếm tạm).
  let effectiveTotal = selectionResult.total;
  if (
    sourceType === 'newsletter_subscribers' &&
    normalizedSelectionMode === 'selected' &&
    newsletterSearchUsed
  ) {
    if (selectedSet.size === 0) {
      effectiveTotal = 0;
    } else {
      const selectedSubs = await NewsletterSubscriber.find({
        status: 'ACTIVE',
        email: { $in: Array.from(selectedSet) },
      })
        .select('email')
        .lean();
      const selectedEmails = selectedSubs
        .map((s) => String(s.email || '').trim().toLowerCase())
        .filter((e) => e && isValidEmailAddress(e));
      const selectedSuppressed = await getSuppressedEmailSet(selectedEmails);
      effectiveTotal = selectedEmails.filter((e) => !selectedSuppressed.has(e)).length;
    }
  }

  return {
    total: effectiveTotal,
    totalMatched: selectionResult.totalMatched,
    excludedCount: selectionResult.excludedCount,
    suppressedCount: selectionResult.suppressedCount,
    invalidCount: invalidEntries.length,
    invalidEntries: invalidEntries.slice(0, 50),
    items: includeExcluded ? selectionResult.allItems : selectionResult.activeItems,
  };
}

module.exports = {
  VALID_ORDER_STATUSES,
  DEFAULT_ORDER_STATUSES,
  parseManualEmails,
  deduplicateOrderRecipients,
  applyRecipientSelection,
  resolveRecipients,
};
