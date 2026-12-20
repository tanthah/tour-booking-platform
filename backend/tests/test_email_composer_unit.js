const assert = require('assert');
const {
  validateMergeTags,
  interpolatePlainText,
  renderSafeEmailMarkdown,
} = require('../src/modules/emails/services/email-markdown.service');
const {
  parseManualEmails,
  deduplicateOrderRecipients,
  applyRecipientSelection,
} = require('../src/modules/emails/services/email-recipient.service');
const {
  buildCampaignRenderedEmail,
} = require('../src/modules/emails/services/email-campaign.service');
const { PERMISSIONS, PERMISSION_META } = require('../src/common/constants/permission-keys');
const { isValidNewsletterEmail } = require('../src/modules/emails/services/newsletter.service');
const { EMAIL_SOURCE_TYPES } = require('../src/modules/emails/models/emailCampaign.model');

async function run() {
  // 1. RBAC Email permissions metadata
  assert.strictEqual(PERMISSIONS.EMAIL_VIEW, 'email.view');
  assert.strictEqual(PERMISSIONS.EMAIL_SEND_MANUAL, 'email.send_manual');
  assert.strictEqual(PERMISSIONS.EMAIL_SEND_BULK, 'email.send_bulk');
  assert.strictEqual(PERMISSION_META[PERMISSIONS.EMAIL_SEND_BULK].level, 'HEAD_ONLY');
  assert.strictEqual(PERMISSION_META[PERMISSIONS.EMAIL_SEND_BULK].optIn, true);
  console.log('PASS [1]: Email RBAC permission definitions verified');

  // 2. Merge tags validation per sourceType
  const manualOk = validateMergeTags('Chào {{fullName|Bạn}}, chúc một ngày tốt lành!', 'manual');
  assert.strictEqual(manualOk.valid, true);
  assert.deepStrictEqual(manualOk.usedTags, ['fullName']);

  const manualRejectOrder = validateMergeTags('Đơn {{orderCode}} của {{fullName}}', 'manual');
  assert.strictEqual(manualRejectOrder.valid, false);
  assert.ok(manualRejectOrder.unknownTags.includes('orderCode'));

  const depOk = validateMergeTags(
    'Chào {{fullName|Bạn}}, tour {{tourName}} khởi hành {{departureDate}} tại {{meetingPoint}} (Mã đơn {{orderCode}})',
    'departure_filter'
  );
  assert.strictEqual(depOk.valid, true);

  const depRejectUnknown = validateMergeTags('Xin chào {{unknownField}}', 'departure_filter');
  assert.strictEqual(depRejectUnknown.valid, false);
  assert.ok(depRejectUnknown.unknownTags.includes('unknownField'));

  assert.ok(EMAIL_SOURCE_TYPES.includes('newsletter_subscribers'));
  assert.strictEqual(validateMergeTags('Chào {{fullName|Bạn}}!', 'newsletter_subscribers').valid, true);
  assert.strictEqual(validateMergeTags('Đơn {{orderCode}}', 'newsletter_subscribers').valid, false);
  assert.strictEqual(isValidNewsletterEmail('khach@tourgo.vn'), true);
  assert.strictEqual(isValidNewsletterEmail('a@b.c'), false);
  assert.strictEqual(isValidNewsletterEmail('bad..email@tourgo.vn'), false);
  console.log('PASS [2]: Merge tag validation per sourceType & newsletter email check verified');

  // 3. Markdown XSS escape + safe links + customer variable injection safety
  const rendered = renderSafeEmailMarkdown(
    'Xin chào **{{fullName|Bạn}}**!\n\n- <script>alert(1)</script>\n- [Bấm độc hại](javascript:alert(1))\n- [Xem lịch trình](https://tourgo.vn/tours)\n\n1. Điểm tập trung: {{meetingPoint|Cổng chính}}',
    {
      fullName: '<img src=x onerror=alert(1)> **FakeBold**',
      meetingPoint: '',
    }
  );
  assert.ok(!rendered.html.includes('<script>'), 'Must escape script tags');
  assert.ok(!rendered.html.includes('<img'), 'Must escape HTML in merge tag variable values');
  assert.ok(!rendered.html.includes('javascript:'), 'Must strip javascript: hrefs');
  assert.ok(
    rendered.html.includes('href="https://tourgo.vn/tours"'),
    'Must allow https:// links'
  );
  assert.ok(rendered.html.includes('Cổng chính'), 'Must use fallback value when variable empty');
  assert.ok(rendered.html.includes('<ul'), 'Must render bullet lists');
  assert.ok(rendered.html.includes('<ol'), 'Must render numbered lists');
  assert.ok(rendered.text.includes('Cổng chính'), 'Plain text must also resolve fallbacks');
  console.log('PASS [3]: Markdown XSS safety, href sanitization & variable escaping verified');

  // 4. Plain text interpolation
  const subj = interpolatePlainText('Nhắc lịch tour {{tourName}} cho {{fullName|Quý khách}}', {
    tourName: 'Đà Lạt 3N2Đ',
    fullName: '',
  });
  assert.strictEqual(subj, 'Nhắc lịch tour Đà Lạt 3N2Đ cho Quý khách');

  // 5. Campaign full layout render
  const full = buildCampaignRenderedEmail({
    subject: 'Cập nhật lịch {{tourName}}',
    bodySource: 'Chào {{fullName|Bạn}},\n\nĐiểm hẹn mới: **{{meetingPoint}}**',
    themeColor: '#0284c7',
    ctaLabel: 'Xem chi tiết',
    ctaUrl: 'https://tourgo.vn/my-orders',
    variables: {
      fullName: 'Lan',
      tourName: 'Phú Quốc',
      meetingPoint: 'Cổng số 2',
    },
  });
  assert.strictEqual(full.subject, 'Cập nhật lịch Phú Quốc');
  assert.ok(full.html.includes('Cổng số 2'));
  assert.ok(full.html.includes('https://tourgo.vn/my-orders'));
  assert.ok(!full.html.includes('0867.208.239'), 'Must not render hardcoded phone when DB contact is empty');
  assert.ok(!full.html.includes('Hotline:'), 'Must omit Hotline label when phone is empty');

  const fullWithBrand = buildCampaignRenderedEmail({
    subject: 'Thông báo từ DB',
    bodySource: 'Nội dung thử nghiệm',
    brand: {
      brandName: 'TourGo',
      phone: '0912.345.678',
      email: 'cskh@tourgo.vn',
      address: 'Quận 1, TP.HCM',
    },
  });
  assert.ok(fullWithBrand.html.includes('0912.345.678'));
  assert.ok(fullWithBrand.html.includes('cskh@tourgo.vn'));
  assert.ok(fullWithBrand.html.includes('Quận 1, TP.HCM'));
  assert.ok(
    !fullWithBrand.html.includes('Xin chào bạn,'),
    'Campaign email layout must not inject a duplicate generic greeting'
  );
  console.log('PASS [4]: Full campaign layout render verified');

  // 6. Manual email parsing
  const manual = parseManualEmails('  A@Example.com, b@example.com;\nA@example.com\ninvalid-email\nfoo@bar ');
  assert.strictEqual(manual.validRecipients.length, 2);
  assert.strictEqual(manual.validRecipients[0].email, 'a@example.com');
  assert.strictEqual(manual.validRecipients[1].email, 'b@example.com');
  assert.strictEqual(manual.invalidEntries.length, 2);
  console.log('PASS [5]: Manual email parsing & dedupe verified');

  // 7. X8-A: Order recipients dedupe (booker priority, multi-order join, companion empty orderCode, no PII)
  const depMap = new Map([
    [
      'dep1',
      {
        start_datetime: new Date('2026-06-15T01:00:00Z'),
        meeting_point: 'Bến xe Mỹ Đình',
      },
    ],
  ]);
  const orders = [
    {
      order_code: 'TG-001',
      customer_info: { full_name: 'Nguyễn Văn A', email: 'a@tourgo.vn', phone: '0901234567' },
      items: [{ tour_name: 'Sapa 2N1Đ', departure_id: 'dep1' }],
      booking_customers: [
        { full_name: 'Nguyễn Văn A (HK)', email: 'A@tourgo.vn', phone: '0901234567', id_number: '012345678901' },
        { full_name: 'Trần Thị B', email: 'b@tourgo.vn', phone: '0909999999', id_number: '098765432109' },
      ],
    },
    {
      order_code: 'TG-002',
      customer_info: { full_name: 'Nguyễn Văn A', email: 'a@tourgo.vn', phone: '0901234567' },
      items: [{ tour_name: 'Sapa 2N1Đ', departure_id: 'dep1' }],
      booking_customers: [],
    },
  ];
  const deduped = deduplicateOrderRecipients(orders, depMap);
  assert.strictEqual(deduped.validRecipients.length, 2);
  const booker = deduped.validRecipients.find((r) => r.email === 'a@tourgo.vn');
  const passenger = deduped.validRecipients.find((r) => r.email === 'b@tourgo.vn');
  assert.strictEqual(booker.role, 'booker');
  assert.strictEqual(booker.fullName, 'Nguyễn Văn A');
  assert.strictEqual(booker.orderCode, 'TG-001, TG-002');
  assert.strictEqual(booker.departureDate, '15/06/2026');
  assert.strictEqual(booker.meetingPoint, 'Bến xe Mỹ Đình');
  assert.strictEqual(booker.phone, undefined, 'Must never expose phone');
  assert.strictEqual(booker.id_number, undefined, 'Must never expose CCCD');

  assert.strictEqual(passenger.role, 'passenger');
  assert.strictEqual(passenger.fullName, 'Trần Thị B');
  assert.strictEqual(passenger.orderCode, '', 'Companion must have empty orderCode');
  assert.strictEqual(passenger.phone, undefined);
  console.log('PASS [6]: X8-A recipient dedupe & PII stripping verified');

  // 8. Recipient selection modes (`all` vs `selected`) & suppression filtering
  const sampleSubscribers = [
    { ref: 'a@tourgo.vn', email: 'a@tourgo.vn', fullName: 'An', role: 'subscriber' },
    { ref: 'b@tourgo.vn', email: 'b@tourgo.vn', fullName: 'Bình', role: 'subscriber' },
    { ref: 'c@tourgo.vn', email: 'c@tourgo.vn', fullName: 'Chi', role: 'subscriber' },
    { ref: 'blocked@tourgo.vn', email: 'blocked@tourgo.vn', fullName: 'Chặn', role: 'subscriber' },
  ];
  const suppressedSet = new Set(['blocked@tourgo.vn']);

  const selAll = applyRecipientSelection(sampleSubscribers, {
    suppressedSet,
    excludedSet: new Set(['b@tourgo.vn']),
    selectionMode: 'all',
    includeExcluded: true,
  });
  assert.strictEqual(selAll.total, 2);
  assert.strictEqual(selAll.totalMatched, 3);
  assert.strictEqual(selAll.excludedCount, 1);
  assert.strictEqual(selAll.suppressedCount, 1);

  const selPicked = applyRecipientSelection(sampleSubscribers, {
    suppressedSet,
    selectedSet: new Set(['c@tourgo.vn', 'blocked@tourgo.vn']),
    selectionMode: 'selected',
    includeExcluded: false,
  });
  assert.strictEqual(selPicked.total, 1);
  assert.strictEqual(selPicked.activeItems.length, 1);
  assert.strictEqual(selPicked.activeItems[0].email, 'c@tourgo.vn');
  assert.strictEqual(selPicked.suppressedCount, 1);
  console.log('PASS [7]: Recipient selectionMode (all & selected) verified');

  // 9. Newsletter campaign unsubscribe link rendering & protocol safety
  const withUnsub = buildCampaignRenderedEmail({
    subject: 'Ưu đãi tour mới',
    bodySource: 'Xin chào **{{fullName|Bạn}}**',
    variables: { fullName: 'Minh' },
    unsubscribeUrl: 'https://api.tourgo.vn/api/v1/customer/newsletter/unsubscribe?token=abc123',
  });
  assert.ok(withUnsub.html.includes('hủy đăng ký tại đây'));
  assert.ok(withUnsub.html.includes('token=abc123'));
  assert.ok(withUnsub.text.includes('token=abc123'));

  const badUnsub = buildCampaignRenderedEmail({
    subject: 'Ưu đãi tour mới',
    bodySource: 'Nội dung',
    unsubscribeUrl: 'javascript:alert(1)',
  });
  assert.ok(!badUnsub.html.includes('javascript:'), 'Must strip unsafe unsubscribeUrl');
  console.log('PASS [8]: Newsletter unsubscribe footer rendering & sanitization verified');

  console.log('✅ All Email Composer unit tests passed!');
}

run().catch((err) => {
  console.error('❌ test_email_composer_unit failed:', err);
  process.exit(1);
});
