import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  RotateCcw,
  RefreshCw,
  ShoppingBag,
  User as UserIcon,
  ExternalLink,
} from 'lucide-react';
import adminCancellationsApi from '../api/cancellations.api';
import { CANCEL_REQUEST_STATUS_MAP } from '../constants/cancellationsConstants';
import { ORDER_STATUS_MAP, PAYMENT_STATUS_MAP } from '../../orders/constants/ordersConstants';
import FeeCalculation from '../components/FeeCalculation';
import ReviewForm from '../components/ReviewForm';
import ApproveForm from '../components/ApproveForm';
import RefundProcessPanel from '../components/RefundProcessPanel';
import {
  AdminPageHeader,
  StatusBadge,
  LoadingState,
  ErrorState,
  EmptyState,
} from '../../../shared/components';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

const formatDateTime = (val) => (val ? new Date(val).toLocaleString('vi-VN') : '-');

/**
 * Trang chi tiết & xử lý Yêu cầu hủy tour theo quy trình 2 bước + Hoàn tiền (II.5 #3–7)
 */
export default function CancelRequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchDetail() {
      try {
        setLoading(true);
        setError('');
        const res = await adminCancellationsApi.getCancellationDetail(id);
        if (!active) return;
        setDetail(res?.data || null);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải chi tiết yêu cầu hủy tour').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchDetail();
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const handleReload = () => setReloadKey((k) => k + 1);

  const cancellation = detail?.cancellationRequest || null;
  const refunds = detail?.refunds || [];
  const liveEstimate = detail?.liveEstimate || null;
  const order = cancellation?.order_id;
  const customer = cancellation?.user_id;

  return (
    <div>
      <AdminPageHeader
        title={
          <span className="admin-row-gap-sm">
            <RotateCcw size={22} className="admin-text-primary" />
            <span>Chi tiết Yêu cầu Hủy tour</span>
          </span>
        }
        subtitle={
          order?.order_code
            ? `Đơn hàng #${order.order_code}`
            : 'Quy trình kiểm tra & phê duyệt hủy tour 2 bước'
        }
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/admin/cancellations')}
            >
              <ArrowLeft size={16} /> Quay lại danh sách
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleReload}
              disabled={loading}
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
            </button>
          </>
        }
      />

      {loading && !cancellation && <LoadingState message="Đang tải chi tiết yêu cầu hủy..." />}

      {error && !cancellation && (
        <ErrorState
          title="Không thể tải chi tiết yêu cầu hủy"
          message={error}
          onRetry={handleReload}
        />
      )}

      {cancellation && (
        <div className="admin-stack-md">
          {/* Thông tin tổng quan yêu cầu */}
          <div className="card">
            <div className="admin-card-header-row">
              <h3 className="admin-card-title">Hồ sơ yêu cầu hủy tour</h3>
              <StatusBadge status={cancellation.status} statusMap={CANCEL_REQUEST_STATUS_MAP} />
            </div>

            <div className="admin-grid-2" style={{ gap: '16px', fontSize: '0.875rem' }}>
              <div>
                <div className="admin-text-muted" style={{ marginBottom: '4px' }}>
                  Lý do khách gửi hủy:
                </div>
                <div className="admin-subcard admin-subcard--muted admin-cell-strong">
                  {cancellation.reason}
                </div>
                <div className="admin-cell-sub" style={{ marginTop: '6px' }}>
                  Ngày gửi yêu cầu: {formatDateTime(cancellation.created_at)}
                </div>
              </div>

              <div className="admin-stack-sm">
                <div>
                  <strong>Bước 1 (Kiểm tra):</strong>{' '}
                  {cancellation.reviewed_by
                    ? `${cancellation.reviewed_by.full_name} (${formatDateTime(cancellation.reviewed_at)})`
                    : 'Chưa tiếp nhận kiểm tra'}
                  {cancellation.review_note && (
                    <div className="admin-cell-sub" style={{ marginTop: '2px' }}>
                      Ghi chú: {cancellation.review_note}
                    </div>
                  )}
                </div>

                <div>
                  <strong>Bước 2 (Phê duyệt):</strong>{' '}
                  {cancellation.approved_by
                    ? `${cancellation.approved_by.full_name} (${formatDateTime(cancellation.approved_at)})`
                    : 'Chưa phê duyệt'}
                  {cancellation.approval_note && (
                    <div
                      className="admin-cell-sub admin-text-success"
                      style={{ marginTop: '2px' }}
                    >
                      Ghi chú duyệt: {cancellation.approval_note}
                    </div>
                  )}
                  {cancellation.rejected_reason && (
                    <div
                      className="admin-cell-sub admin-text-danger"
                      style={{ marginTop: '2px' }}
                    >
                      Lý do từ chối: {cancellation.rejected_reason}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Grid: Tính phí + Thông tin đơn/khách */}
          <div className="admin-grid-2" style={{ gap: '18px' }}>
            <FeeCalculation cancellation={cancellation} liveEstimate={liveEstimate} />

            <div className="admin-stack-md">
              <div className="card">
                <div className="admin-card-header-row">
                  <h3 className="admin-card-title">
                    <ShoppingBag size={16} className="admin-text-primary" /> Đơn hàng liên kết
                  </h3>
                  {order?._id && (
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => navigate(`/admin/orders/${order._id}`)}
                    >
                      Xem đơn <ExternalLink size={12} />
                    </button>
                  )}
                </div>
                {order ? (
                  <div className="admin-stack-sm" style={{ fontSize: '0.875rem', gap: '6px' }}>
                    <div>
                      Mã đơn: <strong>{order.order_code}</strong>
                    </div>
                    <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
                      <span>Trạng thái:</span>
                      <StatusBadge status={order.order_status} statusMap={ORDER_STATUS_MAP} />
                      <StatusBadge status={order.payment_status} statusMap={PAYMENT_STATUS_MAP} />
                    </div>
                    <div>
                      Phương thức: <strong>{order.payment_method}</strong>
                    </div>
                    {order.items?.[0]?.tour_name && (
                      <div>
                        Tour: <strong>{order.items[0].tour_name}</strong>
                      </div>
                    )}
                  </div>
                ) : (
                  <EmptyState compact title="Không tìm thấy đơn hàng." />
                )}
              </div>

              <div className="card">
                <h3 className="admin-card-title" style={{ marginBottom: '10px' }}>
                  <UserIcon size={16} className="admin-text-primary" /> Khách hàng
                </h3>
                <div className="admin-stack-sm" style={{ fontSize: '0.875rem', gap: '6px' }}>
                  <div>
                    Họ tên:{' '}
                    <strong>{customer?.full_name || order?.customer_info?.full_name || '-'}</strong>
                  </div>
                  <div>
                    Email: <strong>{customer?.email || order?.customer_info?.email || '-'}</strong>
                  </div>
                  <div>
                    SĐT: <strong>{customer?.phone || order?.customer_info?.phone || '-'}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <ReviewForm cancellation={cancellation} onReviewed={handleReload} />

          <ApproveForm cancellation={cancellation} onResolved={handleReload} />

          <RefundProcessPanel refunds={refunds} onUpdated={handleReload} />
        </div>
      )}
    </div>
  );
}
