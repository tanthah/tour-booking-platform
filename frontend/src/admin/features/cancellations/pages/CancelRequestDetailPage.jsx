import { useState, useEffect, useCallback } from 'react';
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
import { CANCEL_REQUEST_STATUS_MAP } from './CancelRequestListPage';
import FeeCalculation from '../components/FeeCalculation';
import ReviewForm from '../components/ReviewForm';
import ApproveForm from '../components/ApproveForm';
import RefundProcessPanel from '../components/RefundProcessPanel';
import { AdminPageHeader } from '../../../shared/components';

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

  const fetchDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await adminCancellationsApi.getCancellationDetail(id);
      setDetail(res?.data || null);
    } catch (err) {
      setError(err?.message || 'Không thể tải chi tiết yêu cầu hủy tour');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const cancellation = detail?.cancellationRequest || null;
  const refunds = detail?.refunds || [];
  const liveEstimate = detail?.liveEstimate || null;
  const order = cancellation?.order_id;
  const customer = cancellation?.user_id;

  const statusMeta = CANCEL_REQUEST_STATUS_MAP[cancellation?.status] || {
    label: cancellation?.status || '-',
    bg: '#f1f5f9',
    color: '#475569',
  };

  return (
    <div>
      <AdminPageHeader
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <RotateCcw size={22} color="var(--primary-color)" />
            Chi tiết Yêu cầu Hủy tour
          </span>
        }
        subtitle={
          order?.order_code
            ? `Đơn hàng #${order.order_code}`
            : 'Quy trình kiểm tra & phê duyệt hủy tour 2 bước'
        }
        actions={
          <div style={{ display: 'inline-flex', gap: '8px' }}>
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
              onClick={fetchDetail}
              disabled={loading}
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
            </button>
          </div>
        }
      />

      {loading && !cancellation && (
        <div
          style={{
            background: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '40px',
            textAlign: 'center',
            color: '#64748b',
          }}
        >
          Đang tải chi tiết yêu cầu hủy...
        </div>
      )}

      {error && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '8px',
            background: '#fef2f2',
            color: '#dc2626',
            marginBottom: '16px',
          }}
        >
          {error}
        </div>
      )}

      {cancellation && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Thông tin tổng quan yêu cầu */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              padding: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                paddingBottom: '12px',
                marginBottom: '14px',
                borderBottom: '1px solid #f1f5f9',
              }}
            >
              <div style={{ fontSize: '15.5px', fontWeight: 700, color: '#0f172a' }}>
                Hồ sơ yêu cầu hủy tour
              </div>
              <span
                style={{
                  padding: '4px 12px',
                  borderRadius: '999px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  background: statusMeta.bg,
                  color: statusMeta.color,
                }}
              >
                {statusMeta.label}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', fontSize: '13.5px' }}>
              <div>
                <div style={{ color: '#64748b', marginBottom: '4px' }}>Lý do khách gửi hủy:</div>
                <div style={{ fontWeight: 600, color: '#0f172a', background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  {cancellation.reason}
                </div>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>
                  Ngày gửi yêu cầu: {formatDateTime(cancellation.created_at)}
                </div>
              </div>

              <div>
                <div style={{ marginBottom: '8px' }}>
                  <strong>Bước 1 (Kiểm tra):</strong>{' '}
                  {cancellation.reviewed_by
                    ? `${cancellation.reviewed_by.full_name} (${formatDateTime(cancellation.reviewed_at)})`
                    : 'Chưa tiếp nhận kiểm tra'}
                  {cancellation.review_note && (
                    <div style={{ fontSize: '12.5px', color: '#475569', marginTop: '2px' }}>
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
                    <div style={{ fontSize: '12.5px', color: '#166534', marginTop: '2px' }}>
                      Ghi chú duyệt: {cancellation.approval_note}
                    </div>
                  )}
                  {cancellation.rejected_reason && (
                    <div style={{ fontSize: '12.5px', color: '#dc2626', marginTop: '2px' }}>
                      Lý do từ chối: {cancellation.rejected_reason}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Grid: Tính phí + Thông tin đơn/khách */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
            <FeeCalculation cancellation={cancellation} liveEstimate={liveEstimate} />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div
                style={{
                  background: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  padding: '20px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '10px',
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <ShoppingBag size={16} color="#2563eb" /> Đơn hàng liên kết
                  </h3>
                  {order?._id && (
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/orders/${order._id}`)}
                      style={{
                        border: '1px solid #bfdbfe',
                        background: '#eff6ff',
                        color: '#1d4ed8',
                        borderRadius: '6px',
                        padding: '4px 10px',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      Xem đơn <ExternalLink size={12} />
                    </button>
                  )}
                </div>
                {order ? (
                  <div style={{ fontSize: '13.5px', display: 'grid', rowGap: '6px' }}>
                    <div>Mã đơn: <strong>{order.order_code}</strong></div>
                    <div>Trạng thái đơn: <strong>{order.order_status}</strong> · Thanh toán: <strong>{order.payment_status}</strong></div>
                    <div>Phương thức: <strong>{order.payment_method}</strong></div>
                    {order.items?.[0]?.tour_name && (
                      <div>Tour: <strong>{order.items[0].tour_name}</strong></div>
                    )}
                  </div>
                ) : (
                  <div style={{ color: '#94a3b8' }}>Không tìm thấy đơn hàng.</div>
                )}
              </div>

              <div
                style={{
                  background: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  padding: '20px',
                }}
              >
                <h3 style={{ margin: '0 0 10px 0', fontSize: '15px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <UserIcon size={16} color="#0f766e" /> Khách hàng
                </h3>
                <div style={{ fontSize: '13.5px', display: 'grid', rowGap: '5px' }}>
                  <div>Họ tên: <strong>{customer?.full_name || order?.customer_info?.full_name || '-'}</strong></div>
                  <div>Email: <strong>{customer?.email || order?.customer_info?.email || '-'}</strong></div>
                  <div>SĐT: <strong>{customer?.phone || order?.customer_info?.phone || '-'}</strong></div>
                </div>
              </div>
            </div>
          </div>

          {/* Form Bước 1 (chỉ hiển thị với user có booking.cancel_review khi PENDING_REVIEW) */}
          <ReviewForm cancellation={cancellation} onReviewed={fetchDetail} />

          {/* Form Bước 2 (chỉ hiển thị với user có refund.approve khi PENDING_REVIEW / REVIEWED) */}
          <ApproveForm cancellation={cancellation} onResolved={fetchDetail} />

          {/* Panel Bước 3: Hoàn tiền */}
          <RefundProcessPanel refunds={refunds} onUpdated={fetchDetail} />
        </div>
      )}
    </div>
  );
}
