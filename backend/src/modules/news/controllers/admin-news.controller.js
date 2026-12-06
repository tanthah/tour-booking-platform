const newsService = require('../services/news.service');
const newsWorkflowService = require('../services/news-workflow.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

const createArticle = asyncHandler(async (req, res) => {
  const article = await newsService.createArticle(req.body, req.user._id);
  ApiResponse.success(res, 201, 'Tạo bài viết thành công', article);
});

const updateArticle = asyncHandler(async (req, res) => {
  const article = await newsService.updateArticle(req.params.id, req.body, req.user._id);
  const msg =
    article.status === 'PUBLISHED' && article.draft_version
      ? 'Đã lưu bản chỉnh sửa (bài công khai giữ nguyên cho đến khi bản mới được duyệt và xuất bản)'
      : 'Cập nhật bài viết thành công';
  ApiResponse.success(res, 200, msg, article);
});

const getAdminArticles = asyncHandler(async (req, res) => {
  const result = await newsService.getAdminArticles(req.query);
  ApiResponse.success(res, 200, 'Lấy danh sách bài viết thành công', result);
});

const getAdminArticleById = asyncHandler(async (req, res) => {
  const article = await newsService.getAdminArticleById(req.params.id);
  ApiResponse.success(res, 200, 'Lấy chi tiết bài viết thành công', article);
});

const deleteArticle = asyncHandler(async (req, res) => {
  await newsService.deleteArticle(req.params.id);
  ApiResponse.success(res, 200, 'Xóa bài viết thành công');
});

const getReviewQueue = asyncHandler(async (req, res) => {
  const result = await newsWorkflowService.getReviewQueue(req.query);
  ApiResponse.success(res, 200, 'Lấy hàng đợi duyệt bài thành công', result);
});

const submitForReview = asyncHandler(async (req, res) => {
  const article = await newsWorkflowService.submitForReview(req.params.id, req.user._id);
  ApiResponse.success(res, 200, 'Gửi duyệt bài viết thành công', article);
});

const approveArticle = asyncHandler(async (req, res) => {
  const article = await newsWorkflowService.approveArticle(
    req.params.id,
    req.user,
    req.body.comment
  );
  ApiResponse.success(res, 200, 'Phê duyệt bài viết thành công', article);
});

const requestChanges = asyncHandler(async (req, res) => {
  const article = await newsWorkflowService.requestChanges(
    req.params.id,
    req.user._id,
    req.body.comment
  );
  ApiResponse.success(res, 200, 'Đã gửi yêu cầu chỉnh sửa bài viết', article);
});

const publishArticle = asyncHandler(async (req, res) => {
  const article = await newsWorkflowService.publishArticle(req.params.id, req.user);
  ApiResponse.success(res, 200, 'Xuất bản bài viết thành công', article);
});

const togglePublishStatus = asyncHandler(async (req, res) => {
  const article = await newsWorkflowService.togglePublishStatus(
    req.params.id,
    req.body.publish,
    req.user
  );
  const msg =
    article.status === 'PUBLISHED'
      ? 'Xuất bản bài viết thành công'
      : 'Chuyển bài viết về bản nháp';
  ApiResponse.success(res, 200, msg, article);
});

const discardDraftVersion = asyncHandler(async (req, res) => {
  const article = await newsWorkflowService.discardDraftVersion(req.params.id);
  ApiResponse.success(res, 200, 'Đã hủy bản chỉnh sửa nháp', article);
});

const archiveArticle = asyncHandler(async (req, res) => {
  const article = await newsWorkflowService.archiveArticle(req.params.id, req.user._id);
  ApiResponse.success(res, 200, 'Lưu trữ bài viết thành công', article);
});

const assignArticle = asyncHandler(async (req, res) => {
  const article = await newsWorkflowService.assignArticle(
    req.params.id,
    req.body.assigned_to,
    req.user._id,
    req.body.note
  );
  ApiResponse.success(res, 200, 'Phân công nhân viên phụ trách thành công', article);
});

const unassignArticle = asyncHandler(async (req, res) => {
  const article = await newsWorkflowService.unassignArticle(req.params.id, req.user._id);
  ApiResponse.success(res, 200, 'Hủy phân công nhân viên thành công', article);
});

const getReviewHistory = asyncHandler(async (req, res) => {
  const history = await newsWorkflowService.getReviewHistory(req.params.id);
  ApiResponse.success(res, 200, 'Lấy lịch sử duyệt bài thành công', history);
});

module.exports = {
  createArticle,
  updateArticle,
  getAdminArticles,
  getAdminArticleById,
  deleteArticle,
  getReviewQueue,
  submitForReview,
  approveArticle,
  requestChanges,
  publishArticle,
  togglePublishStatus,
  discardDraftVersion,
  archiveArticle,
  assignArticle,
  unassignArticle,
  getReviewHistory,
};
