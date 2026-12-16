const SitePage = require('../models/sitePage.model');
const Faq = require('../models/faq.model');
const ContactMessage = require('../models/contact.model');
const { DEFAULT_PAGES, DEFAULT_FAQS } = require('./support.defaults');
const mailerService = require('../../../infrastructure/mailer/mailer.service');
const notificationService = require('../../notifications/services/notification.service');
const EVENTS = require('../../notifications/events/notification.events');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

let seededOnce = false;

/**
 * Tự động khởi tạo dữ liệu mặc định nếu chưa có trang hoặc FAQ nào trong DB
 */
const ensureDefaults = async () => {
  if (seededOnce) return;
  const pageCount = await SitePage.countDocuments();
  if (pageCount === 0) {
    await SitePage.insertMany(DEFAULT_PAGES);
  } else {
    const existing = await SitePage.find({}, 'slug').lean();
    const existingSlugs = new Set(existing.map((p) => p.slug));
    const missing = DEFAULT_PAGES.filter((p) => !existingSlugs.has(p.slug));
    if (missing.length > 0) {
      await SitePage.insertMany(missing);
    }
  }

  const faqCount = await Faq.countDocuments();
  if (faqCount === 0) {
    await Faq.insertMany(DEFAULT_FAQS);
  }
  seededOnce = true;
};

const getPublicPageBySlug = async (slug) => {
  await ensureDefaults();
  return SitePage.findOne({ slug, is_active: true }).lean();
};

const getPublicFaqs = async ({ category, search } = {}) => {
  await ensureDefaults();
  const filter = { is_active: true };
  if (category && category !== 'all') {
    filter.category = category;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ question: regex }, { answer: regex }];
  }
  return Faq.find(filter).sort({ order: 1, created_at: 1 }).lean();
};

const createContact = async (payload) => {
  const contact = await ContactMessage.create({
    full_name: payload.full_name,
    email: payload.email,
    phone: payload.phone || '',
    subject: payload.subject,
    message: payload.message,
  });

  // Gửi email xác nhận tự động (Reply-To từ Setting.email) + chuông ADMIN_NEW_CONTACT (fire-and-forget)
  mailerService
    .sendContactConfirmationEmail({
      to: contact.email,
      fullName: contact.full_name,
      subject: contact.subject,
      message: contact.message,
    })
    .catch((err) => {
      console.error('[SupportService] Lỗi gửi email xác nhận liên hệ:', err.message);
    });

  notificationService
    .notifyAdminsByPermission(PERMISSIONS.SUPPORT_MANAGE, {
      eventType: EVENTS.ADMIN_NEW_CONTACT,
      link: '/admin/support',
      metadata: {
        contactId: contact._id.toString(),
        fullName: contact.full_name,
        email: contact.email,
        subject: contact.subject,
      },
    })
    .catch(() => {});

  return contact;
};

const getAdminPages = async () => {
  await ensureDefaults();
  return SitePage.find().sort({ slug: 1 }).populate('updated_by', 'full_name email').lean();
};

const updateAdminPage = async (slug, payload, userId) => {
  await ensureDefaults();
  const page = await SitePage.findOneAndUpdate(
    { slug },
    {
      title: payload.title,
      subtitle: payload.subtitle ?? '',
      content: payload.content ?? '',
      ...(Array.isArray(payload.sections) ? { sections: payload.sections } : {}),
      ...(payload.is_active !== undefined ? { is_active: payload.is_active } : {}),
      updated_by: userId || null,
    },
    { new: true, runValidators: true }
  )
    .populate('updated_by', 'full_name email')
    .lean();
  return page;
};

const getAdminFaqs = async () => {
  await ensureDefaults();
  return Faq.find().sort({ order: 1, created_at: 1 }).lean();
};

const createAdminFaq = async (payload) => {
  return Faq.create({
    question: payload.question,
    answer: payload.answer,
    category: payload.category || 'other',
    order: payload.order ?? 0,
    is_active: payload.is_active !== undefined ? payload.is_active : true,
  });
};

const updateAdminFaq = async (id, payload) => {
  return Faq.findByIdAndUpdate(
    id,
    {
      question: payload.question,
      answer: payload.answer,
      category: payload.category || 'other',
      order: payload.order ?? 0,
      ...(payload.is_active !== undefined ? { is_active: payload.is_active } : {}),
    },
    { new: true, runValidators: true }
  );
};

const deleteAdminFaq = async (id) => {
  return Faq.findByIdAndDelete(id);
};

const getAdminContacts = async ({ status } = {}) => {
  const filter = {};
  if (status && status !== 'all') {
    filter.status = status;
  }
  return ContactMessage.find(filter)
    .sort({ created_at: -1 })
    .populate('updated_by', 'full_name email')
    .lean();
};

const updateAdminContact = async (id, payload, userId) => {
  const update = { updated_by: userId || null };
  if (payload.status !== undefined) update.status = payload.status;
  if (payload.admin_note !== undefined) update.admin_note = payload.admin_note;
  return ContactMessage.findByIdAndUpdate(id, update, { new: true, runValidators: true })
    .populate('updated_by', 'full_name email')
    .lean();
};

module.exports = {
  getPublicPageBySlug,
  getPublicFaqs,
  createContact,
  getAdminPages,
  updateAdminPage,
  getAdminFaqs,
  createAdminFaq,
  updateAdminFaq,
  deleteAdminFaq,
  getAdminContacts,
  updateAdminContact,
};
