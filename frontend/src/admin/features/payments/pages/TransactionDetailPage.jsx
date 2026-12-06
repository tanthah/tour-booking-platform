import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CreditCard,
  RefreshCw,
  ExternalLink,
  ShoppingBag,
  User as UserIcon,
  FileCode2,
} from 'lucide-react';
import adminPaymentsApi from '../api/payments.api';
import SyncStatusButton from '../components/SyncStatusButton';
import {
  PAYMENT_TX_STATUS_MAP,
  PAYMENT_TYPE_LABEL_MAP,
} from '../constants/paymentsConstants';
import { ORDER_STATUS_MAP, PAYMENT_STATUS_MAP } from '../../orders/constants/ordersConstants';
import {
  AdminPageHeader,
  StatusBadge,
  LoadingState,
  ErrorState,
  EmptyState,
} from '../../../shared/components';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

const formatCurrency = (val) => `${Number(val || 0).toLocaleString('vi-VN')} đ`;
const formatDateTime = (val) => (val ? new Date(val).toLocaleString('vi-VN') : '-');

/**
 * Trang chi tiết 1 giao dịch thanh toán ZaloPay cho Admin (II.5 #1, #2)
 */
export default function TransactionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchDetail() {
      try {
        setLoading(true);
        setError('');
        const res = await adminPaymentsApi.getPaymentDetail(id);
        if (!active) return;
        setPayment(res?.data || null);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải chi tiết giao dịch thanh toán').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchDetail();
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const order = payment?.order_id;
  const customer = payment?.customer_id;

  return (
    <div>
      <AdminPageHeader
        title={
          <span className="admin-row-gap-sm">
            <CreditCard size={22} className="admin-text-primary" />
            <span>Chi tiết Giao dịch Thanh toán</span>
          </span>
        }
        subtitle={
          payment ? `Mã giao dịch: ${payment.app_trans_id}` : 'Thông tin đối soát ZaloPay'
        }
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/admin/payments')}
            >
              <ArrowLeft size={16} /> Quay lại danh sách
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReloadKey((k) => k + 1)}
              disabled={loading}
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
            </button>
            {payment && (
              <SyncStatusButton
                paymentId={payment._id}
                onSynced={() => setReloadKey((k) => k + 1)}
                size="md"
                label="Đồng bộ ZaloPay"
              />
            )}
          </>
        }
      />

      {loading && !payment && <LoadingState message="Đang tải chi tiết giao dịch..." />}

      {error && !payment && (
        <ErrorState
          title="Không thể tải chi tiết giao dịch"
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      )}

      {payment && (
        <div className="admin-grid-2" style={{ gap: '18px' }}>
          {/* Thông tin giao dịch */}
          <div className="card">
            <div className="admin-card-header-row">
              <h3 className="admin-card-title">Thông tin giao dịch ZaloPay</h3>
              <StatusBadge status={payment.status} statusMap={PAYMENT_TX_STATUS_MAP} />
            </div>

            <dl className="admin-dl-grid">
              <dt className="admin-text-muted">Mã hệ thống (app_trans_id)</dt>
              <dd style={{ margin: 0 }} className="admin-cell-strong admin-mono">
                {payment.app_trans_id}
              </dd>

              <dt className="admin-text-muted">Mã ZaloPay (zp_trans_id)</dt>
              <dd style={{ margin: 0 }} className="admin-mono">
                {payment.zp_trans_id || '-'}
              </dd>

              <dt className="admin-text-muted">Cổng thanh toán</dt>
              <dd
                style={{ margin: 0, textTransform: 'uppercase' }}
                className="admin-cell-strong"
              >
                {payment.gateway || 'zalopay'}
              </dd>

              <dt className="admin-text-muted">Loại thanh toán</dt>
              <dd style={{ margin: 0 }}>
                {PAYMENT_TYPE_LABEL_MAP[payment.payment_type] || payment.payment_type}
              </dd>

              <dt className="admin-text-muted">Số tiền giao dịch</dt>
              <dd style={{ margin: 0, fontSize: '0.95rem' }} className="admin-cell-strong">
                {formatCurrency(payment.amount)}
              </dd>

              <dt className="admin-text-muted">Thời gian tạo</dt>
              <dd style={{ margin: 0 }}>{formatDateTime(payment.createdAt)}</dd>

              <dt className="admin-text-muted">Hạn thanh toán QR</dt>
              <dd style={{ margin: 0 }}>{formatDateTime(payment.expires_at)}</dd>

              <dt className="admin-text-muted">Thời điểm thanh toán</dt>
              <dd
                style={{ margin: 0 }}
                className={payment.paid_at ? 'admin-cell-strong admin-text-success' : 'admin-text-muted'}
              >
                {formatDateTime(payment.paid_at)}
              </dd>

              {payment.order_url && (
                <>
                  <dt className="admin-text-muted">Liên kết cổng TT</dt>
                  <dd style={{ margin: 0 }}>
                    <a
                      href={payment.order_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="admin-link-btn"
                    >
                      <span>Mở link ZaloPay</span>
                      <ExternalLink size={13} />
                    </a>
                  </dd>
                </>
              )}
            </dl>
          </div>

          {/* Đơn hàng & Khách hàng liên kết */}
          <div className="admin-stack-md">
            <div className="card">
              <div className="admin-card-header-row">
                <h3 className="admin-card-title">
                  <ShoppingBag size={17} className="admin-text-primary" /> Đơn hàng liên kết
                </h3>
                {order?._id && (
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => navigate(`/admin/orders/${order._id}`)}
                  >
                    Xem đơn hàng <ExternalLink size={12} />
                  </button>
                )}
              </div>

              {order ? (
                <dl className="admin-dl-grid">
                  <dt className="admin-text-muted">Mã đơn hàng</dt>
                  <dd style={{ margin: 0 }} className="admin-cell-strong">
                    {order.order_code || order._id}
                  </dd>

                  <dt className="admin-text-muted">Trạng thái đơn</dt>
                  <dd style={{ margin: 0 }}>
                    <StatusBadge status={order.order_status} statusMap={ORDER_STATUS_MAP} />
                  </dd>

                  <dt className="admin-text-muted">Trạng thái TT đơn</dt>
                  <dd style={{ margin: 0 }}>
                    <StatusBadge status={order.payment_status} statusMap={PAYMENT_STATUS_MAP} />
                  </dd>

                  <dt className="admin-text-muted">Tổng giá trị đơn</dt>
                  <dd style={{ margin: 0 }} className="admin-cell-strong">
                    {formatCurrency(order.total_amount)}
                  </dd>

                  <dt className="admin-text-muted">Đã thanh toán</dt>
                  <dd style={{ margin: 0 }} className="admin-cell-strong admin-text-success">
                    {formatCurrency(order.paid_amount)}
                  </dd>

                  <dt className="admin-text-muted">Còn lại</dt>
                  <dd style={{ margin: 0 }} className="admin-cell-strong admin-text-accent">
                    {formatCurrency(order.remaining_amount)}
                  </dd>
                </dl>
              ) : (
                <EmptyState compact title="Không tìm thấy thông tin đơn hàng." />
              )}
            </div>

            <div className="card">
              <h3 className="admin-card-title" style={{ marginBottom: '12px' }}>
                <UserIcon size={17} className="admin-text-primary" /> Khách hàng
              </h3>
              <dl className="admin-dl-grid">
                <dt className="admin-text-muted">Họ tên</dt>
                <dd style={{ margin: 0 }} className="admin-cell-strong">
                  {customer?.full_name || order?.customer_info?.full_name || '-'}
                </dd>

                <dt className="admin-text-muted">Email</dt>
                <dd style={{ margin: 0 }}>
                  {customer?.email || order?.customer_info?.email || '-'}
                </dd>

                <dt className="admin-text-muted">Điện thoại</dt>
                <dd style={{ margin: 0 }}>
                  {customer?.phone || order?.customer_info?.phone || '-'}
                </dd>
              </dl>
            </div>
          </div>

          {/* Raw gateway payload */}
          <div className="card" style={{ gridColumn: '1 / -1' }}>
            <h3 className="admin-card-title" style={{ marginBottom: '12px' }}>
              <FileCode2 size={17} className="admin-text-muted" /> Dữ liệu phản hồi từ cổng ZaloPay
              (raw_response)
            </h3>
            <pre className="admin-code-pre">
              {payment.raw_response
                ? JSON.stringify(payment.raw_response, null, 2)
                : '// Chưa có dữ liệu phản hồi từ ZaloPay'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
