import { useState, useEffect, useCallback } from 'react';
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
} from './TransactionListPage';
import { AdminPageHeader } from '../../../shared/components';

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

  const fetchDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await adminPaymentsApi.getPaymentDetail(id);
      setPayment(res?.data || null);
    } catch (err) {
      setError(err?.message || 'Không thể tải chi tiết giao dịch thanh toán');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const statusMeta = PAYMENT_TX_STATUS_MAP[payment?.status] || {
    label: payment?.status || '-',
    bg: '#f1f5f9',
    color: '#475569',
  };

  const order = payment?.order_id;
  const customer = payment?.customer_id;

  return (
    <div>
      <AdminPageHeader
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <CreditCard size={22} color="var(--primary-color)" />
            Chi tiết Giao dịch Thanh toán
          </span>
        }
        subtitle={payment ? `Mã giao dịch: ${payment.app_trans_id}` : 'Thông tin đối soát ZaloPay'}
        actions={
          <div style={{ display: 'inline-flex', gap: '8px', flexWrap: 'wrap' }}>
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
              onClick={fetchDetail}
              disabled={loading}
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
            </button>
            {payment && (
              <SyncStatusButton
                paymentId={payment._id}
                onSynced={fetchDetail}
                size="md"
                label="Đồng bộ ZaloPay"
              />
            )}
          </div>
        }
      />

      {loading && !payment && (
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
          Đang tải chi tiết giao dịch...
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

      {payment && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
          {/* Thông tin giao dịch */}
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
                marginBottom: '16px',
                paddingBottom: '12px',
                borderBottom: '1px solid #f1f5f9',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#0f172a' }}>
                Thông tin giao dịch ZaloPay
              </h3>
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

            <dl style={{ display: 'grid', gridTemplateColumns: '150px 1fr', rowGap: '10px', margin: 0, fontSize: '13.5px' }}>
              <dt style={{ color: '#64748b' }}>Mã hệ thống (app_trans_id)</dt>
              <dd style={{ margin: 0, fontWeight: 600, fontFamily: 'monospace' }}>{payment.app_trans_id}</dd>

              <dt style={{ color: '#64748b' }}>Mã ZaloPay (zp_trans_id)</dt>
              <dd style={{ margin: 0, fontFamily: 'monospace' }}>{payment.zp_trans_id || '-'}</dd>

              <dt style={{ color: '#64748b' }}>Cổng thanh toán</dt>
              <dd style={{ margin: 0, textTransform: 'uppercase', fontWeight: 600 }}>{payment.gateway || 'zalopay'}</dd>

              <dt style={{ color: '#64748b' }}>Loại thanh toán</dt>
              <dd style={{ margin: 0 }}>{PAYMENT_TYPE_LABEL_MAP[payment.payment_type] || payment.payment_type}</dd>

              <dt style={{ color: '#64748b' }}>Số tiền giao dịch</dt>
              <dd style={{ margin: 0, fontWeight: 700, color: '#0f172a', fontSize: '15px' }}>
                {formatCurrency(payment.amount)}
              </dd>

              <dt style={{ color: '#64748b' }}>Thời gian tạo</dt>
              <dd style={{ margin: 0 }}>{formatDateTime(payment.createdAt)}</dd>

              <dt style={{ color: '#64748b' }}>Hạn thanh toán QR</dt>
              <dd style={{ margin: 0 }}>{formatDateTime(payment.expires_at)}</dd>

              <dt style={{ color: '#64748b' }}>Thời điểm thanh toán</dt>
              <dd style={{ margin: 0, color: payment.paid_at ? '#15803d' : '#64748b', fontWeight: payment.paid_at ? 600 : 400 }}>
                {formatDateTime(payment.paid_at)}
              </dd>

              {payment.order_url && (
                <>
                  <dt style={{ color: '#64748b' }}>Liên kết cổng TT</dt>
                  <dd style={{ margin: 0 }}>
                    <a
                      href={payment.order_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      Mở link ZaloPay <ExternalLink size={13} />
                    </a>
                  </dd>
                </>
              )}
            </dl>
          </div>

          {/* Đơn hàng & Khách hàng liên kết */}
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
                  marginBottom: '12px',
                  paddingBottom: '10px',
                  borderBottom: '1px solid #f1f5f9',
                }}
              >
                <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <ShoppingBag size={17} color="#2563eb" /> Đơn hàng liên kết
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
                    Xem đơn hàng <ExternalLink size={12} />
                  </button>
                )}
              </div>

              {order ? (
                <dl style={{ display: 'grid', gridTemplateColumns: '140px 1fr', rowGap: '8px', margin: 0, fontSize: '13.5px' }}>
                  <dt style={{ color: '#64748b' }}>Mã đơn hàng</dt>
                  <dd style={{ margin: 0, fontWeight: 700 }}>{order.order_code || order._id}</dd>

                  <dt style={{ color: '#64748b' }}>Trạng thái đơn</dt>
                  <dd style={{ margin: 0 }}>{order.order_status}</dd>

                  <dt style={{ color: '#64748b' }}>Trạng thái TT đơn</dt>
                  <dd style={{ margin: 0 }}>{order.payment_status}</dd>

                  <dt style={{ color: '#64748b' }}>Tổng giá trị đơn</dt>
                  <dd style={{ margin: 0, fontWeight: 600 }}>{formatCurrency(order.total_amount)}</dd>

                  <dt style={{ color: '#64748b' }}>Đã thanh toán</dt>
                  <dd style={{ margin: 0, color: '#15803d', fontWeight: 600 }}>{formatCurrency(order.paid_amount)}</dd>

                  <dt style={{ color: '#64748b' }}>Còn lại</dt>
                  <dd style={{ margin: 0, color: '#b45309', fontWeight: 600 }}>{formatCurrency(order.remaining_amount)}</dd>
                </dl>
              ) : (
                <div style={{ color: '#94a3b8', fontSize: '13px' }}>Không tìm thấy thông tin đơn hàng.</div>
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
              <h3 style={{ margin: '0 0 12px 0', fontSize: '15.5px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <UserIcon size={17} color="#0f766e" /> Khách hàng
              </h3>
              <dl style={{ display: 'grid', gridTemplateColumns: '120px 1fr', rowGap: '8px', margin: 0, fontSize: '13.5px' }}>
                <dt style={{ color: '#64748b' }}>Họ tên</dt>
                <dd style={{ margin: 0, fontWeight: 600 }}>
                  {customer?.full_name || order?.customer_info?.full_name || '-'}
                </dd>

                <dt style={{ color: '#64748b' }}>Email</dt>
                <dd style={{ margin: 0 }}>
                  {customer?.email || order?.customer_info?.email || '-'}
                </dd>

                <dt style={{ color: '#64748b' }}>Điện thoại</dt>
                <dd style={{ margin: 0 }}>
                  {customer?.phone || order?.customer_info?.phone || '-'}
                </dd>
              </dl>
            </div>
          </div>

          {/* Raw gateway payload */}
          <div
            style={{
              gridColumn: '1 / -1',
              background: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              padding: '20px',
            }}
          >
            <h3 style={{ margin: '0 0 12px 0', fontSize: '15px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <FileCode2 size={17} color="#475569" /> Dữ liệu phản hồi từ cổng ZaloPay (raw_response)
            </h3>
            <pre
              style={{
                margin: 0,
                padding: '14px',
                borderRadius: '8px',
                background: '#0f172a',
                color: '#e2e8f0',
                fontSize: '12.5px',
                overflowX: 'auto',
                maxHeight: '320px',
              }}
            >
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
