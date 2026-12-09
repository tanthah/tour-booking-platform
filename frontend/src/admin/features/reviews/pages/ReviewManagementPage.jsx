import { useState, useEffect, useCallback } from 'react';
import { Star, MessageSquare, CheckCircle, EyeOff, RefreshCw, Clock } from 'lucide-react';
import {
  ActionButtons,
  AdminDataTable,
  AdminFilterBar,
  AdminPageHeader,
  AdminSummaryCards,
  StatusBadge,
} from '../../../shared/components';
import { parseAdminError, getErrorMessage } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import adminReviewsApi from '../api/reviews.api';
import ReviewImageGallery from '../components/ReviewImageGallery';
import ReviewReplyModal from '../components/ReviewReplyModal';

const STATUS_META = {
  approved: { label: 'Đang hiển thị', tone: 'success' },
  pending: { label: 'Chờ duyệt', tone: 'warning' },
  rejected: { label: 'Đã ẩn', tone: 'neutral' },
};

function ReviewManagementPage() {
  const { showSuccess, showError } = useAdminFeedback();

  const [reviews, setReviews] = useState([]);
  const [tours, setTours] = useState([]);
  const [summary, setSummary] = useState({ total: 0, approved: 0, pending: 0, rejected: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Bộ lọc
  const [filterTourId, setFilterTourId] = useState('');
  const [filterRating, setFilterRating] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  // Modal phản hồi đánh giá
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyContent, setReplyContent] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState('');

  useEffect(() => {
    const fetchTours = async () => {
      try {
        const res = await adminReviewsApi.getFilterTours();
        const list = res?.data?.tours || res?.data || [];
        setTours(Array.isArray(list) ? list : []);
      } catch {
        // Lỗi tải danh sách tour lọc phụ chạy nền im lặng
      }
    };
    fetchTours();
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const params = { page, limit: 15 };
        if (filterTourId) params.tourId = filterTourId;
        if (filterRating) params.rating = filterRating;
        if (filterStatus) params.status = filterStatus;
        if (searchText.trim()) params.search = searchText.trim();

        const res = await adminReviewsApi.getAdminReviews(params);
        if (active && res?.success && res.data) {
          setReviews(res.data.reviews || []);
          setSummary(res.data.summary || { total: 0, approved: 0, pending: 0, rejected: 0 });
          setPagination(res.data.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 });
        }
      } catch (err) {
        if (active) setError(parseAdminError(err, 'Không thể tải danh sách đánh giá.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [page, filterTourId, filterRating, filterStatus, searchText, reloadKey]);

  const refreshReviews = useCallback(() => setReloadKey((k) => k + 1), []);

  const handleClearFilters = () => {
    setSearchText('');
    setFilterTourId('');
    setFilterRating('');
    setFilterStatus('');
    setPage(1);
  };

  const handleChangeStatus = async (reviewId, nextStatus) => {
    try {
      await adminReviewsApi.updateReviewStatus(reviewId, nextStatus);
      showSuccess(
        nextStatus === 'approved' ? 'Đã duyệt hiển thị đánh giá.' : 'Đã ẩn đánh giá.'
      );
      refreshReviews();
    } catch (err) {
      showError(getErrorMessage(err, 'Không thể cập nhật trạng thái đánh giá.'));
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
      await adminReviewsApi.replyToReview(replyTarget._id, replyContent.trim());
      showSuccess('Đã gửi phản hồi đánh giá thành công.');
      setReplyTarget(null);
      refreshReviews();
    } catch (err) {
      const msg = getErrorMessage(err, 'Không thể gửi phản hồi.');
      setReplyError(msg);
      showError(msg);
    } finally {
      setSubmittingReply(false);
    }
  };

  const columns = [
    {
      key: 'customer',
      title: 'Khách hàng',
      render: (rev) => (
        <div>
          <div className="admin-cell-strong">{rev.user_id?.full_name || 'Khách hàng'}</div>
          <div className="admin-cell-sub">{rev.user_id?.email || ''}</div>
          <div className="admin-cell-sub">
            {rev.created_at ? new Date(rev.created_at).toLocaleString('vi-VN') : '-'}
          </div>
        </div>
      ),
    },
    {
      key: 'tour',
      title: 'Tour & Đơn hàng',
      render: (rev) => (
        <div>
          <div className="admin-cell-strong" style={{ maxWidth: '220px' }}>
            {rev.tour_id?.title || 'Tour đã xóa'}
          </div>
          {rev.order_id?.order_code && (
            <div className="mt-1">
              <StatusBadge label={`Đơn: ${rev.order_id.order_code}`} tone="success" />
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'content',
      title: 'Đánh giá & Phản hồi',
      render: (rev) => (
        <div style={{ minWidth: '260px' }}>
          <div className="d-flex align-items-center gap-1 mb-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                size={14}
                style={{
                  fill: star <= rev.rating ? 'var(--admin-warning)' : 'none',
                  color: star <= rev.rating ? 'var(--admin-warning)' : 'var(--admin-border-strong)',
                }}
                aria-hidden="true"
              />
            ))}
            <span className="ms-1 admin-cell-sub fw-semibold">({rev.rating}/5)</span>
          </div>
          <p className="mb-1 small">
            {rev.comment || <em className="admin-text-muted">(Không có nhận xét)</em>}
          </p>
          <ReviewImageGallery images={rev.images} thumbSize={52} />

          {rev.reply?.content && (
            <div className="admin-changelog-reason mt-2">
              <div className="fw-semibold">
                Phản hồi từ TourGo
                {rev.reply.replied_by?.full_name ? ` (${rev.reply.replied_by.full_name})` : ''}:
              </div>
              <div>{rev.reply.content}</div>
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      title: 'Trạng thái',
      width: '130px',
      render: (rev) => <StatusBadge status={rev.status || 'approved'} statusMap={STATUS_META} />,
    },
    {
      key: 'actions',
      title: 'Thao tác',
      width: '130px',
      align: 'center',
      render: (rev) => (
        <ActionButtons
          actions={[
            {
              key: 'reply',
              icon: MessageSquare,
              title: rev.reply?.content ? 'Sửa phản hồi' : 'Trả lời đánh giá',
              onClick: () => openReplyModal(rev),
              variant: 'view',
            },
            rev.status !== 'approved' && {
              key: 'approve',
              icon: CheckCircle,
              title: 'Duyệt hiển thị',
              onClick: () => handleChangeStatus(rev._id, 'approved'),
              variant: 'refresh',
            },
            rev.status !== 'rejected' && {
              key: 'hide',
              icon: EyeOff,
              title: 'Ẩn đánh giá',
              onClick: () => handleChangeStatus(rev._id, 'rejected'),
              variant: 'delete',
            },
          ].filter(Boolean)}
        />
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Quản lý Đánh giá Tour"
        subtitle="Kiểm duyệt nhận xét của khách hàng và gửi phản hồi chính thức từ TourGo"
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={refreshReviews}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? 'spinning' : ''} aria-hidden="true" />
            <span>Làm mới</span>
          </button>
        }
      />

      <AdminSummaryCards
        loading={loading && reviews.length === 0}
        items={[
          {
            key: 'total',
            label: 'Tổng đánh giá',
            value: summary.total,
            icon: MessageSquare,
            tone: 'primary',
            active: filterStatus === '',
            onClick: () => {
              setFilterStatus('');
              setPage(1);
            },
          },
          {
            key: 'approved',
            label: 'Đang hiển thị',
            value: summary.approved,
            icon: CheckCircle,
            tone: 'success',
            active: filterStatus === 'approved',
            onClick: () => {
              setFilterStatus(filterStatus === 'approved' ? '' : 'approved');
              setPage(1);
            },
          },
          {
            key: 'pending',
            label: 'Chờ duyệt',
            value: summary.pending,
            icon: Clock,
            tone: 'warning',
            active: filterStatus === 'pending',
            onClick: () => {
              setFilterStatus(filterStatus === 'pending' ? '' : 'pending');
              setPage(1);
            },
          },
          {
            key: 'rejected',
            label: 'Đã ẩn',
            value: summary.rejected,
            icon: EyeOff,
            tone: 'neutral',
            active: filterStatus === 'rejected',
            onClick: () => {
              setFilterStatus(filterStatus === 'rejected' ? '' : 'rejected');
              setPage(1);
            },
          },
        ]}
      />

      <AdminFilterBar
        searchValue={searchText}
        onSearchChange={(val) => {
          setSearchText(val);
          setPage(1);
        }}
        searchPlaceholder="Nội dung, khách hàng, tên/mã tour..."
        filters={[
          {
            key: 'tour',
            label: 'Lọc theo Tour',
            placeholder: 'Tất cả Tour',
            value: filterTourId,
            onChange: (val) => {
              setFilterTourId(val);
              setPage(1);
            },
            width: '240px',
            options: tours.map((t) => ({
              value: t._id,
              label: `${t.code ? `[${t.code}] ` : ''}${t.title}`,
            })),
          },
          {
            key: 'rating',
            label: 'Số sao',
            placeholder: 'Tất cả sao',
            value: filterRating,
            onChange: (val) => {
              setFilterRating(val);
              setPage(1);
            },
            width: '140px',
            options: [5, 4, 3, 2, 1].map((s) => ({ value: String(s), label: `${s} sao` })),
          },
          {
            key: 'status',
            label: 'Trạng thái',
            placeholder: 'Tất cả trạng thái',
            value: filterStatus,
            onChange: (val) => {
              setFilterStatus(val);
              setPage(1);
            },
            width: '160px',
            options: [
              { value: 'approved', label: 'Đang hiển thị' },
              { value: 'pending', label: 'Chờ duyệt' },
              { value: 'rejected', label: 'Đã ẩn' },
            ],
          },
        ]}
        onClearFilters={handleClearFilters}
      />

      <AdminDataTable
        columns={columns}
        data={reviews}
        loading={loading}
        error={error}
        onRetry={refreshReviews}
        pagination={pagination}
        onPageChange={setPage}
        emptyText="Không có đánh giá nào phù hợp với bộ lọc."
      />

      <ReviewReplyModal
        review={replyTarget}
        replyContent={replyContent}
        onReplyContentChange={setReplyContent}
        submitting={submittingReply}
        replyError={replyError}
        onSubmit={handleSubmitReply}
        onClose={() => setReplyTarget(null)}
      />
    </div>
  );
}

export default ReviewManagementPage;
