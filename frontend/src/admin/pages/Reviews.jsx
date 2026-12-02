import { useState, useEffect, useCallback } from 'react';
import { Modal, Button, Form, Badge, Spinner, Alert } from 'react-bootstrap';
import { Star, MessageSquare, CheckCircle, EyeOff, RefreshCw, Send } from 'lucide-react';
import axiosAdmin from '../config/axiosAdmin';
import { AdminPageHeader } from '../components/common';
import ReviewImageGallery from '../../user/modules/review/components/ReviewImageGallery';

const STATUS_META = {
  approved: { label: 'Đang hiển thị', bg: 'success' },
  pending: { label: 'Chờ duyệt', bg: 'warning' },
  rejected: { label: 'Đã ẩn', bg: 'secondary' },
};

function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [tours, setTours] = useState([]);
  const [summary, setSummary] = useState({ total: 0, approved: 0, pending: 0, rejected: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Bộ lọc
  const [filterTourId, setFilterTourId] = useState('');
  const [filterRating, setFilterRating] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(1);

  // Modal phản hồi đánh giá
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyContent, setReplyContent] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState('');

  const fetchTours = useCallback(async () => {
    try {
      const res = await axiosAdmin.get('/tours/public', { params: { limit: 100 } });
      const list = res?.data?.tours || res?.data || [];
      setTours(Array.isArray(list) ? list : []);
    } catch {
      // Bỏ qua nếu không tải được danh sách tour lọc
    }
  }, []);

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = { page, limit: 15 };
      if (filterTourId) params.tourId = filterTourId;
      if (filterRating) params.rating = filterRating;
      if (filterStatus) params.status = filterStatus;
      if (searchText.trim()) params.search = searchText.trim();

      const res = await axiosAdmin.get('/reviews/admin', { params });
      if (res?.success && res.data) {
        setReviews(res.data.reviews || []);
        setSummary(res.data.summary || { total: 0, approved: 0, pending: 0, rejected: 0 });
        setPagination(res.data.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 });
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Không thể tải danh sách đánh giá.');
    } finally {
      setLoading(false);
    }
  }, [page, filterTourId, filterRating, filterStatus, searchText]);

  useEffect(() => {
    fetchTours();
  }, [fetchTours]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleChangeStatus = async (reviewId, nextStatus) => {
    try {
      await axiosAdmin.patch(`/reviews/admin/${reviewId}/status`, { status: nextStatus });
      fetchReviews();
    } catch (err) {
      alert(err?.message || 'Không thể cập nhật trạng thái đánh giá.');
    }
  };

  const openReplyModal = (rev) => {
    setReplyTarget(rev);
    setReplyContent(rev.reply?.content || '');
    setReplyError('');
  };

  const handleSubmitReply = async (e) => {
    e.preventDefault();
    if (!replyTarget) return;
    if (!replyContent.trim()) {
      setReplyError('Vui lòng nhập nội dung phản hồi.');
      return;
    }

    try {
      setSubmittingReply(true);
      setReplyError('');
      await axiosAdmin.patch(`/reviews/admin/${replyTarget._id}/reply`, {
        content: replyContent.trim(),
      });
      setReplyTarget(null);
      fetchReviews();
    } catch (err) {
      setReplyError(err?.message || 'Không thể gửi phản hồi.');
    } finally {
      setSubmittingReply(false);
    }
  };

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Quản lý Đánh giá Tour"
        subtitle="Kiểm duyệt nhận xét của khách hàng và gửi phản hồi chính thức từ TourGo"
        actions={
          <button type="button" className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1" onClick={fetchReviews}>
            <RefreshCw size={15} /> Làm mới
          </button>
        }
      />

      {/* Thống kê nhanh */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="card p-3 border-0 shadow-sm">
            <div className="text-muted small">Tổng đánh giá</div>
            <div className="fs-4 fw-bold text-dark">{summary.total}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card p-3 border-0 shadow-sm">
            <div className="text-muted small">Đang hiển thị</div>
            <div className="fs-4 fw-bold text-success">{summary.approved}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card p-3 border-0 shadow-sm">
            <div className="text-muted small">Chờ duyệt</div>
            <div className="fs-4 fw-bold text-warning">{summary.pending}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card p-3 border-0 shadow-sm">
            <div className="text-muted small">Đã ẩn</div>
            <div className="fs-4 fw-bold text-secondary">{summary.rejected}</div>
          </div>
        </div>
      </div>

      {/* Bộ lọc */}
      <div className="card p-3 mb-4 border-0 shadow-sm">
        <div className="row g-2 align-items-end">
          <div className="col-md-3">
            <label className="form-label small fw-semibold mb-1">Tìm kiếm</label>
            <input
              type="text"
              className="form-control form-control-sm"
              maxLength={100}
              placeholder="Nội dung, khách hàng, tên/mã tour..."
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold mb-1">Lọc theo Tour</label>
            <select
              className="form-select form-select-sm"
              value={filterTourId}
              onChange={(e) => {
                setFilterTourId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">-- Tất cả Tour --</option>
              {tours.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.code ? `[${t.code}] ` : ''}{t.title}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small fw-semibold mb-1">Số sao</label>
            <select
              className="form-select form-select-sm"
              value={filterRating}
              onChange={(e) => {
                setFilterRating(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả sao</option>
              {[5, 4, 3, 2, 1].map((s) => (
                <option key={s} value={s}>{s} sao</option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold mb-1">Trạng thái</label>
            <select
              className="form-select form-select-sm"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="approved">Đang hiển thị</option>
              <option value="pending">Chờ duyệt</option>
              <option value="rejected">Đã ẩn</option>
            </select>
          </div>
        </div>
      </div>

      {errorMsg && <Alert variant="danger">{errorMsg}</Alert>}

      {/* Bảng danh sách đánh giá */}
      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Khách hàng</th>
                <th>Tour &amp; Đơn hàng</th>
                <th style={{ minWidth: '280px' }}>Đánh giá &amp; Phản hồi</th>
                <th>Trạng thái</th>
                <th className="text-end">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-5">
                    <Spinner animation="border" size="sm" className="me-2" />
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : reviews.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-5 text-muted">
                    Không có đánh giá nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                reviews.map((rev) => {
                  const statusInfo = STATUS_META[rev.status] || STATUS_META.approved;
                  return (
                    <tr key={rev._id}>
                      <td>
                        <div className="fw-semibold text-dark">{rev.user_id?.full_name || 'Khách hàng'}</div>
                        <div className="text-muted small">{rev.user_id?.email || ''}</div>
                        <div className="text-muted" style={{ fontSize: '11.5px' }}>
                          {new Date(rev.created_at).toLocaleString('vi-VN')}
                        </div>
                      </td>

                      <td>
                        <div className="fw-semibold text-dark" style={{ maxWidth: '220px' }}>
                          {rev.tour_id?.title || 'Tour đã xóa'}
                        </div>
                        {rev.order_id?.order_code && (
                          <span className="badge bg-success-subtle text-success border border-success-subtle mt-1">
                            Đơn: {rev.order_id.order_code}
                          </span>
                        )}
                      </td>

                      <td>
                        <div className="d-flex align-items-center gap-1 mb-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              size={14}
                              style={{
                                fill: star <= rev.rating ? '#f59e0b' : 'none',
                                color: star <= rev.rating ? '#f59e0b' : '#cbd5e1',
                              }}
                            />
                          ))}
                          <span className="ms-1 small fw-semibold">({rev.rating}/5)</span>
                        </div>
                        <p className="mb-1 small text-dark">{rev.comment || <em className="text-muted">(Không có nhận xét)</em>}</p>
                        <ReviewImageGallery images={rev.images} thumbSize={52} />

                        {rev.reply?.content && (
                          <div className="mt-2 p-2 rounded bg-light border-start border-3 border-warning small">
                            <div className="fw-semibold text-warning-emphasis">
                              Phản hồi từ TourGo {rev.reply.replied_by?.full_name ? `(${rev.reply.replied_by.full_name})` : ''}:
                            </div>
                            <div className="text-secondary">{rev.reply.content}</div>
                          </div>
                        )}
                      </td>

                      <td>
                        <Badge bg={statusInfo.bg}>{statusInfo.label}</Badge>
                      </td>

                      <td className="text-end">
                        <div className="d-inline-flex gap-1 flex-wrap justify-content-end">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                            onClick={() => openReplyModal(rev)}
                            title="Trả lời đánh giá"
                          >
                            <MessageSquare size={14} />
                            {rev.reply?.content ? 'Sửa trả lời' : 'Trả lời'}
                          </button>

                          {rev.status !== 'approved' && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-success d-inline-flex align-items-center gap-1"
                              onClick={() => handleChangeStatus(rev._id, 'approved')}
                              title="Duyệt hiển thị"
                            >
                              <CheckCircle size={14} /> Duyệt
                            </button>
                          )}

                          {rev.status !== 'rejected' && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                              onClick={() => handleChangeStatus(rev._id, 'rejected')}
                              title="Ẩn đánh giá"
                            >
                              <EyeOff size={14} /> Ẩn
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Phân trang */}
        {pagination.totalPages > 1 && (
          <div className="d-flex justify-content-between align-items-center p-3 border-top">
            <span className="text-muted small">
              Trang {pagination.page} / {pagination.totalPages} (Tổng {pagination.total} đánh giá)
            </span>
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Trước
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal phản hồi đánh giá */}
      <Modal show={Boolean(replyTarget)} onHide={() => !submittingReply && setReplyTarget(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '17px', fontWeight: 700 }}>
            Phản hồi đánh giá khách hàng
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmitReply}>
          <Modal.Body>
            {replyTarget && (
              <div className="p-3 rounded bg-light border mb-3 small">
                <div className="fw-bold text-dark mb-1">
                  {replyTarget.user_id?.full_name || 'Khách hàng'} — {replyTarget.rating}★
                </div>
                <div className="text-secondary">{replyTarget.comment}</div>
              </div>
            )}

            <Form.Group>
              <Form.Label className="small fw-semibold">Nội dung phản hồi từ TourGo</Form.Label>
              <Form.Control
                as="textarea"
                rows={4}
                maxLength={2000}
                placeholder="Nhập lời cảm ơn hoặc giải đáp góp ý cho khách hàng..."
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                disabled={submittingReply}
              />
            </Form.Group>

            {replyError && (
              <Alert variant="danger" className="py-2 mt-2 mb-0 small">
                {replyError}
              </Alert>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" size="sm" onClick={() => setReplyTarget(null)} disabled={submittingReply}>
              Hủy
            </Button>
            <Button
              type="submit"
              variant="warning"
              size="sm"
              className="text-white fw-semibold d-inline-flex align-items-center gap-1"
              disabled={submittingReply}
            >
              <Send size={14} />
              {submittingReply ? 'Đang gửi...' : 'Gửi phản hồi'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
}

export default Reviews;
