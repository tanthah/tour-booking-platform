import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Eye, RefreshCw, Clock, Sparkles, AlertTriangle } from 'lucide-react';
import {
  AdminPageHeader,
  AdminDataTable,
  AdminSummaryCards,
  ConfirmDialog,
  ReasonDialog,
} from '../../../shared/components';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { getPendingReviews, approveCard, requestRevision } from '../api/albums.api';
import CardPreviewModal from '../components/CardPreviewModal';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';
import { normalizePagination } from '../../../shared/lib/pagination';

function SouvenirReviewQueue() {
  const { showSuccess, showError } = useAdminFeedback();

  const [loading, setLoading] = useState(true);
  const [cards, setCards] = useState([]);
  const [summary, setSummary] = useState({
    pending_review: 0,
    approved: 0,
    revision_requested: 0,
    published: 0,
  });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [previewCardId, setPreviewCardId] = useState(null);
  const [approveTargetCard, setApproveTargetCard] = useState(null);
  const [revisionModalCard, setRevisionModalCard] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadPendingCards() {
      try {
        setLoading(true);
        setError(null);
        const res = await getPendingReviews({ page, limit: 10 });
        if (!active) return;
        if (res?.success) {
          const list = res.data.cards || [];
          setCards(list);
          if (res.data.summary) {
            setSummary(res.data.summary);
          } else {
            setSummary({
              pending_review: res.data.pagination?.total ?? list.length,
              approved: 0,
              revision_requested: 0,
              published: 0,
            });
          }
          setPagination(normalizePagination(res.data.pagination, { page, limit: 10 }));
        }
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải danh sách thiệp chờ duyệt').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPendingCards();
    return () => {
      active = false;
    };
  }, [page, reloadKey]);

  const handleConfirmApprove = async () => {
    if (!approveTargetCard) return;
    try {
      setActionLoading(true);
      const res = await approveCard(approveTargetCard._id, 'Admin duyệt đạt yêu cầu');
      if (res?.success) {
        showSuccess('Đã duyệt thiệp thành công! Bạn có thể phát hành thiệp ngay bây giờ.');
        setApproveTargetCard(null);
        setReloadKey((k) => k + 1);
      }
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi khi duyệt thiệp').message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmRevision = async (reason) => {
    if (!revisionModalCard) return;
    try {
      setActionLoading(true);
      const res = await requestRevision(revisionModalCard._id, reason.trim());
      if (res?.success) {
        showSuccess('Đã gửi yêu cầu chỉnh sửa về cho nhân viên phụ trách!');
        setRevisionModalCard(null);
        setReloadKey((k) => k + 1);
      }
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi yêu cầu chỉnh sửa').message);
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'tour_album',
      title: 'Đợt khởi hành / Album',
      render: (row) => (
        <div>
          <div className="admin-cell-strong">{row.album_id?.title || 'Album chuyến đi'}</div>
          <div className="admin-cell-sub" style={{ marginTop: '2px' }}>
            Người gửi: <strong>{row.submitted_by?.full_name || 'Nhân viên'}</strong> (
            {row.submitted_at ? new Date(row.submitted_at).toLocaleDateString('vi-VN') : ''})
          </div>
        </div>
      ),
    },
    {
      key: 'recipient',
      title: 'Khách hàng nhận thiệp',
      render: (row) => (
        <div>
          <div className="admin-cell-strong">{row.recipient_name}</div>
          <div className="admin-cell-sub">Email: {row.recipient_email || 'Không có'}</div>
        </div>
      ),
    },
    {
      key: 'preview_content',
      title: 'Nội dung & Lời nhắn',
      render: (row) => (
        <div style={{ maxWidth: '300px' }}>
          <div className="admin-truncate-cell" style={{ fontStyle: 'italic', fontSize: '0.8125rem' }}>
            &ldquo;{row.personal_message || row.greeting_message || 'Lời chúc mặc định'}&rdquo;
          </div>
          <div className="admin-cell-sub" style={{ marginTop: '2px' }}>
            Ảnh riêng đã gắn: {row.personal_photo_ids?.length || 0} ảnh
          </div>
        </div>
      ),
    },
    {
      key: 'actions',
      title: 'Thao tác',
      width: '320px',
      align: 'right',
      render: (row) => (
        <div className="admin-row-gap-sm" style={{ justifyContent: 'flex-end', gap: '6px' }}>
          <Can perform={[PERMISSIONS.SOUVENIR_CARD_PREVIEW, PERMISSIONS.SOUVENIR_CARD_VIEW]}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setPreviewCardId(row._id)}
            >
              <Eye size={14} /> Xem
            </button>
          </Can>

          <Can perform={PERMISSIONS.SOUVENIR_CARD_REVIEW}>
            <button
              type="button"
              className="btn btn-outline-danger btn-sm"
              onClick={() => setRevisionModalCard(row)}
              disabled={actionLoading}
            >
              <XCircle size={14} /> Yêu cầu sửa
            </button>

            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              onClick={() => setApproveTargetCard(row)}
              disabled={actionLoading}
            >
              <CheckCircle size={14} /> Duyệt
            </button>
          </Can>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Hộp Duyệt Thiệp Điện Tử (Admin)"
        subtitle="Kiểm tra nội dung, ảnh cá nhân và quyền sử dụng hình ảnh trước khi phát hành cho khách hàng"
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            <RefreshCw size={15} className={loading ? 'spinning' : ''} />
            <span>Làm mới</span>
          </button>
        }
      />

      <AdminSummaryCards
        loading={loading && cards.length === 0}
        items={[
          {
            key: 'pending',
            label: 'Đang chờ duyệt',
            value: summary.pending_review,
            icon: Clock,
            tone: 'warning',
          },
          {
            key: 'approved',
            label: 'Đã duyệt (chờ phát hành)',
            value: summary.approved,
            icon: CheckCircle,
            tone: 'info',
          },
          {
            key: 'revision',
            label: 'Yêu cầu chỉnh sửa',
            value: summary.revision_requested,
            icon: AlertTriangle,
            tone: 'danger',
          },
          {
            key: 'published',
            label: 'Đã phát hành',
            value: summary.published,
            icon: Sparkles,
            tone: 'success',
          },
        ]}
      />

      <AdminDataTable
        columns={columns}
        data={cards}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        emptyText="Hiện tại không có thiệp nào đang chờ duyệt."
        currentPage={pagination.page}
        pageSize={pagination.limit}
        totalItems={pagination.total}
        totalPages={pagination.totalPages}
        onPageChange={(p) => setPage(p)}
        rowKey="_id"
      />

      {previewCardId && (
        <CardPreviewModal show cardId={previewCardId} onClose={() => setPreviewCardId(null)} />
      )}

      <ConfirmDialog
        show={Boolean(approveTargetCard)}
        title="Phê duyệt thiệp điện tử"
        message={
          approveTargetCard
            ? `Xác nhận duyệt thiệp cho khách hàng "${approveTargetCard.recipient_name}"?`
            : ''
        }
        confirmText="Duyệt thiệp"
        variant="primary"
        loading={actionLoading}
        onConfirm={handleConfirmApprove}
        onCancel={() => !actionLoading && setApproveTargetCard(null)}
      />

      <ReasonDialog
        show={Boolean(revisionModalCard)}
        title="Yêu cầu chỉnh sửa thiệp"
        description={
          revisionModalCard
            ? `Khách nhận: ${revisionModalCard.recipient_name}. Vui lòng ghi rõ lý do để nhân viên phụ trách cập nhật lại.`
            : ''
        }
        label="Lý do yêu cầu chỉnh sửa"
        placeholder="Ví dụ: Ảnh bìa chưa rõ nét, vui lòng đổi sang ảnh chụp tập thể tại điểm A..."
        minLength={1}
        required
        confirmText="Xác nhận yêu cầu sửa"
        variant="danger"
        loading={actionLoading}
        onConfirm={handleConfirmRevision}
        onClose={() => !actionLoading && setRevisionModalCard(null)}
      />
    </div>
  );
}

export default SouvenirReviewQueue;
