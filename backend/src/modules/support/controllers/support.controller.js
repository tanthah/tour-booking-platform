const asyncHandler = require('../../../common/utils/async-handler');
const ApiResponse = require('../../../common/utils/api-response');
const supportService = require('../services/support.service');
const { VALID_SLUGS } = require('../validations/support.validation');

const getPublicPage = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  if (!VALID_SLUGS.includes(slug)) {
    return ApiResponse.error(res, 404, 'Không tìm thấy trang yêu cầu');
  }
  const page = await supportService.getPublicPageBySlug(slug);
  if (!page) {
    return ApiResponse.error(res, 404, 'Trang hiện không khả dụng');
  }
  return ApiResponse.success(res, 200, 'Lấy nội dung trang thành công', page);
});

const getPublicFaqs = asyncHandler(async (req, res) => {
  const { category, search } = req.query;
  const faqs = await supportService.getPublicFaqs({ category, search });
  return ApiResponse.success(res, 200, 'Lấy danh sách câu hỏi thành công', faqs);
});

const createContact = asyncHandler(async (req, res) => {
  // Honeypot chống bot đơn giản: nếu trường ẩn `website` bị điền -> bỏ qua im lặng (không lưu DB, không gửi mail)
  if (req.body?.website && String(req.body.website).trim().length > 0) {
    return ApiResponse.success(
      res,
      201,
      'Gửi liên hệ thành công! Chúng tôi sẽ phản hồi sớm nhất.',
      { accepted: true }
    );
  }
  const contact = await supportService.createContact(req.body);
  return ApiResponse.success(res, 201, 'Gửi liên hệ thành công! Chúng tôi sẽ phản hồi sớm nhất.', contact);
});

const getAdminPages = asyncHandler(async (req, res) => {
  const pages = await supportService.getAdminPages();
  return ApiResponse.success(res, 200, 'Lấy danh sách trang nội dung thành công', pages);
});

const updateAdminPage = asyncHandler(async (req, res) => {
  const page = await supportService.updateAdminPage(req.params.slug, req.body, req.user?._id);
  if (!page) {
    return ApiResponse.error(res, 404, 'Không tìm thấy trang');
  }
  return ApiResponse.success(res, 200, 'Cập nhật nội dung trang thành công', page);
});

const getAdminFaqs = asyncHandler(async (req, res) => {
  const faqs = await supportService.getAdminFaqs();
  return ApiResponse.success(res, 200, 'Lấy danh sách FAQ thành công', faqs);
});

const createAdminFaq = asyncHandler(async (req, res) => {
  const faq = await supportService.createAdminFaq(req.body);
  return ApiResponse.success(res, 201, 'Thêm câu hỏi thành công', faq);
});

const updateAdminFaq = asyncHandler(async (req, res) => {
  const faq = await supportService.updateAdminFaq(req.params.id, req.body);
  if (!faq) {
    return ApiResponse.error(res, 404, 'Không tìm thấy câu hỏi');
  }
  return ApiResponse.success(res, 200, 'Cập nhật câu hỏi thành công', faq);
});

const deleteAdminFaq = asyncHandler(async (req, res) => {
  const deleted = await supportService.deleteAdminFaq(req.params.id);
  if (!deleted) {
    return ApiResponse.error(res, 404, 'Không tìm thấy câu hỏi');
  }
  return ApiResponse.success(res, 200, 'Xóa câu hỏi thành công', deleted);
});

const getAdminContacts = asyncHandler(async (req, res) => {
  const contacts = await supportService.getAdminContacts({ status: req.query.status });
  return ApiResponse.success(res, 200, 'Lấy danh sách liên hệ thành công', contacts);
});

const updateAdminContact = asyncHandler(async (req, res) => {
  const contact = await supportService.updateAdminContact(req.params.id, req.body, req.user?._id);
  if (!contact) {
    return ApiResponse.error(res, 404, 'Không tìm thấy liên hệ');
  }
  return ApiResponse.success(res, 200, 'Cập nhật trạng thái liên hệ thành công', contact);
});

module.exports = {
  getPublicPage,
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
