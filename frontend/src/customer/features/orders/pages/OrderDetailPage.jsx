import { useState, useEffect, useCallback } from 'react';
import { Container, Row, Col, Spinner, Alert } from 'react-bootstrap';
import { useParams, useLocation, Link, useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import ordersApi from '../api/orders.api';
import cancellationApi from '../../cancellation/api/cancellation.api';
import { createZaloPayPayment, getPaymentsByOrder } from '../../payment/api/payment.api';
import ZaloPayQRModal from '../../payment/components/ZaloPayQRModal';
import CancelRequestDialog from '../../cancellation/components/CancelRequestDialog';
import RefundTracker from '../../cancellation/components/RefundTracker';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';
import LoadingState from '../../../shared/components/LoadingState';
import ErrorState from '../../../shared/components/ErrorState';
import StatusBadge from '../../../shared/components/StatusBadge';
import { formatCurrency, formatDate, formatDateTime } from '../../../shared/utils/formatters';
import OrderPaymentHistory from '../components/OrderPaymentHistory';
import OrderItemsList from '../components/OrderItemsList';

const ORDER_STATUS_META = {
  PENDING_PAYMENT: { label: 'Chờ thanh toán', tone: 'warning' },
  DEPOSIT_CONFIRMED: { label: 'Đã cọc 30%', tone: 'info' },
  CONFIRMED: { label: 'Đã xác nhận', tone: 'primary' },
  AWAITING_STAFF: { label: 'Chờ nhân viên xử lý', tone: 'danger' },
  COMPLETED: { label: 'Hoàn thành', tone: 'success' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
};

const PAYMENT_STATUS_META = {
  PENDING: { label: 'Chưa thanh toán', tone: 'neutral' },
  DEPOSIT_PAID: { label: 'Đã nhận cọc', tone: 'info' },
  PAID: { label: 'Đã thanh toán đủ', tone: 'success' },
  REFUNDED: { label: 'Đã hoàn tiền', tone: 'neutral' },
};

const OrderDetailPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [refunds, setRefunds] = useState([]);
  const [cancellationRequests, setCancellationRequests] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReasonInput, setCancelReasonInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showZaloPayModal, setShowZaloPayModal] = useState(false);
  const [zaloPayModalData, setZaloPayModalData] = useState(null);

  const fetchOrder = useCallback(async () => {
    try {
      setLoading(true);
      const [orderRes, cancelRes, paymentRes] = await Promise.all([
        ordersApi.getOrderDetail(id),
        cancellationApi.getOrderCancellations(id).catch(() => ({ data: { cancellationRequests: [], refunds: [] } })),
        getPaymentsByOrder(id).catch(() => []),
      ]);
      setOrder(orderRes?.data || null);
      setCancellationRequests(cancelRes?.data?.cancellationRequests || []);
      setRefunds(cancelRes?.data?.refunds || []);
      setPayments(Array.isArray(paymentRes) ? paymentRes : paymentRes?.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Không thể tải thông tin đơn hàng.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      const timer = setTimeout(() => { fetchOrder(); }, 0);
      return () => clearTimeout(timer);
    }
  }, [id, fetchOrder]);

  const handlePayZaloPay = async () => {
    try {
      setPaying(true);
      setErrorMsg('');
      const pType = order.order_status === 'DEPOSIT_CONFIRMED' ? 'remaining' : (order.deposit_amount ? 'deposit' : 'full');
      const zpData = await createZaloPayPayment({ orderId: id, paymentType: pType });
      setZaloPayModalData({ ...zpData, order });
      setShowZaloPayModal(true);
    } catch (err) {
      setErrorMsg(err.message || 'Không thể khởi tạo giao dịch ZaloPay.');
    } finally {
      setPaying(false);
    }
  };

  const getCancelEstimate = () => {
    if (!order) return { feePercent: 100, feeAmount: 0, refundAmount: 0, diffDays: 0 };
    const earliestDate = order.items?.reduce((earliest, it) => {
      if (!it.departure_date) return earliest;
      const d = new Date(it.departure_date);
      return !earliest || d < earliest ? d : earliest;
    }, null);
    if (!earliestDate) return { feePercent: 100, feeAmount: order.total_amount, refundAmount: 0, diffDays: 0 };
    const diffDays = Math.round((new Date(earliestDate).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
    const fee = diffDays > 20 ? 3 : diffDays >= 16 ? 25 : diffDays >= 11 ? 50 : diffDays >= 6 ? 75 : 100;
    const feeAmount = Math.round((order.total_amount * fee) / 100);
    const refundAmount = Math.max(0, (order.paid_amount || 0) - feeAmount);
    return { feePercent: fee, feeAmount, refundAmount, diffDays, paidAmount: order.paid_amount || 0 };
  };

  const handleConfirmCancel = async () => {
    try {
      setCancelling(true);
      await cancellationApi.requestCancellation(id, {
        cancel_reason: cancelReasonInput.trim() || 'Khách hàng yêu cầu hủy tour trên hệ thống',
      });
      setSuccessMsg('Đã gửi yêu cầu hủy tour thành công. Nhân viên sẽ tiếp nhận kiểm tra và phản hồi sớm nhất.');
      setShowCancelModal(false);
      setCancelReasonInput('');
      fetchOrder();
    } catch (err) {
      setErrorMsg(err.message || 'Không thể gửi yêu cầu hủy tour.');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="cust-section-wrapper">
        <LoadingState message="Đang tải chi tiết đơn hàng..." minHeight="55vh" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="cust-section-wrapper">
        <Container className="py-5">
          <ErrorState
            title="Không tìm thấy đơn hàng"
            message={errorMsg || 'Đơn hàng không tồn tại hoặc bạn không có quyền xem.'}
            actionTo="/"
            actionLabel="Về trang chủ"
          />
        </Container>
      </div>
    );
  }

  const cancelEst = getCancelEstimate();
  const hasActiveCancelRequest = cancellationRequests.some((r) =>
    ['PENDING_REVIEW', 'REVIEWED'].includes(r.status)
  );
  const canCancel =
    ['PENDING_PAYMENT', 'DEPOSIT_CONFIRMED', 'CONFIRMED'].includes(order.order_status) &&
    !hasActiveCancelRequest;
  const canPay = (order.order_status === 'PENDING_PAYMENT' || order.order_status === 'DEPOSIT_CONFIRMED') && (order.remaining_amount > 0 || order.paid_amount === 0);
  const orderMeta = ORDER_STATUS_META[order.order_status];
  const paymentMeta = PAYMENT_STATUS_META[order.payment_status];

  return (
    <div style={{ backgroundColor: 'var(--cust-bg-page)', minHeight: '100vh', padding: '16px 0 64px' }}>
      <CustomerBreadcrumb
        items={[
          { label: 'Hồ sơ cá nhân', to: '/ho-so-ca-nhan' },
          { label: 'Đơn hàng của tôi', to: '/ho-so-ca-nhan?tab=orders' },
          { label: order.order_code || 'Chi tiết đơn hàng' },
        ]}
      />
      <Container>
        {(location.state?.justCreated || location.state?.justPaid) && (
          <Alert variant="success" className="mb-4 d-flex align-items-center justify-content-center gap-2 py-2">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>
              <strong>{location.state?.justPaid ? 'Thanh toán thành công!' : 'Đặt tour thành công!'}</strong> Mã đơn: <strong style={{ fontFamily: 'var(--cust-font-mono)' }}>{order.order_code}</strong>.
            </span>
          </Alert>
        )}
        {successMsg && <Alert variant="success">{successMsg}</Alert>}
        {errorMsg && <Alert variant="danger">{errorMsg}</Alert>}

        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--cust-text)', margin: 0 }}>
              Đơn hàng: <span style={{ color: 'var(--cust-primary-text)', fontFamily: 'var(--cust-font-mono)' }}>{order.order_code}</span>
            </h1>
            <div className="tabular-nums" style={{ fontSize: '0.8125rem', color: 'var(--cust-muted)' }}>
              Ngày tạo: {formatDateTime(order.created_at)}
            </div>
          </div>
          <div className="d-flex gap-2 align-items-center flex-wrap">
            {orderMeta && <StatusBadge tone={orderMeta.tone}>{orderMeta.label}</StatusBadge>}
            {paymentMeta && <StatusBadge tone={paymentMeta.tone}>{paymentMeta.label}</StatusBadge>}
          </div>
        </div>

        <Row className="gy-4">
          <Col lg={8}>
            <OrderItemsList items={order.items} />

            <div style={{ background: '#ffffff', borderRadius: '16px', padding: '24px', marginBottom: '20px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#1e293b', marginBottom: '16px' }}>
                Danh Sách Khách Đi Tour ({order.booking_customers?.length || 0} khách)
              </h3>
              <div className="table-responsive">
                <table className="table table-sm" style={{ fontSize: '13px' }}>
                  <thead className="table-light"><tr><th>#</th><th>Họ tên</th><th>SĐT</th><th>Giới tính</th><th>Ngày sinh</th></tr></thead>
                  <tbody>
                    {order.booking_customers?.map((cust, idx) => (
                      <tr key={cust._id || idx}>
                        <td>{idx + 1}</td>
                        <td style={{ fontWeight: 600 }}>{cust.full_name}</td>
                        <td>{cust.phone}</td>
                        <td>{cust.gender === 'MALE' ? 'Nam' : cust.gender === 'FEMALE' ? 'Nữ' : 'Khác'}</td>
                        <td>{cust.date_of_birth ? new Date(cust.date_of_birth).toLocaleDateString('vi-VN') : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <RefundTracker cancellationRequests={cancellationRequests} refunds={refunds} />

            <OrderPaymentHistory payments={payments} refunds={refunds} />
          </Col>

          <Col lg={4}>
            <div style={{ background: '#ffffff', borderRadius: '16px', padding: '24px', marginBottom: '20px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#1e293b', marginBottom: '14px' }}>Thông Tin Người Đặt</h3>
              <div style={{ fontSize: '13.5px', marginBottom: '6px' }}>Họ tên: <strong>{order.customer_info?.full_name}</strong></div>
              <div style={{ fontSize: '13.5px', marginBottom: '6px' }}>SĐT: <strong>{order.customer_info?.phone}</strong></div>
              {order.customer_info?.email && <div style={{ fontSize: '13.5px' }}>Email: <strong>{order.customer_info.email}</strong></div>}
            </div>

            <div className="cust-card p-4">
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--cust-text)', marginBottom: '14px' }}>Chi tiết tài chính</h3>
              <div className="d-flex justify-content-between mb-2" style={{ fontSize: '0.875rem' }}>
                <span>Phương thức:</span><strong>{order.payment_method}</strong>
              </div>
              <div className="d-flex justify-content-between mb-2 tabular-nums" style={{ fontSize: '0.875rem' }}>
                <span>Tổng đơn:</span><strong style={{ fontSize: '1rem' }}>{formatCurrency(order.total_amount || 0)}</strong>
              </div>
              <div className="d-flex justify-content-between mb-2 tabular-nums" style={{ fontSize: '0.875rem', color: 'var(--cust-success-text)' }}>
                <span>Đã thanh toán:</span><strong>{formatCurrency(order.paid_amount || 0)}</strong>
              </div>
              <div className="d-flex justify-content-between mb-2 tabular-nums" style={{ fontSize: '0.875rem', color: 'var(--cust-danger)' }}>
                <span>Số dư còn lại:</span><strong>{formatCurrency(order.remaining_amount || 0)}</strong>
              </div>
              {order.order_status === 'PENDING_PAYMENT' && order.payment_expires_at && (
                <div className="p-2 mb-3 rounded tabular-nums" style={{ backgroundColor: 'var(--cust-warning-soft)', border: '1px solid var(--cust-warning-border)', fontSize: '0.8125rem', color: 'var(--cust-warning-text)' }}>
                  Giữ chỗ đến: <strong>{formatDateTime(order.payment_expires_at)}</strong>. Quá hạn chưa thanh toán (và không còn QR hiệu lực), đơn sẽ tự động hủy.
                </div>
              )}
              {order.payment_deadline && (
                <div className="p-2 mb-3 rounded tabular-nums" style={{ backgroundColor: 'var(--cust-info-soft)', border: '1px solid var(--cust-info-border)', fontSize: '0.8125rem', color: 'var(--cust-info-text)' }}>
                  Hạn thanh toán 70% đợt 2: <strong>{formatDate(order.payment_deadline)}</strong> (ngày D-16 trước khởi hành). Nếu quá hạn D-16 bị hủy đơn, phí hủy từ 50% tổng đơn (cao hơn cọc 30%) nên tiền hoàn lại là 0 đ.
                </div>
              )}

              {canPay && (
                <button
                  type="button"
                  className="btn btn-primary w-100 mb-2"
                  onClick={handlePayZaloPay}
                  disabled={paying}
                >
                  {paying ? <Spinner size="sm" animation="border" /> : (
                    order.order_status === 'DEPOSIT_CONFIRMED'
                      ? `Thanh toán số dư ${formatCurrency(order.remaining_amount || 0)} qua ZaloPay`
                      : `Thanh toán ${formatCurrency(order.deposit_amount || order.total_amount)} qua ZaloPay`
                  )}
                </button>
              )}

              {['DEPOSIT_CONFIRMED', 'CONFIRMED', 'COMPLETED'].includes(order.order_status) && (
                <Link
                  to="/ho-so-ca-nhan?tab=journeys"
                  className="btn btn-primary w-100 mb-2"
                >
                  Theo dõi hành trình tour
                </Link>
              )}

              {hasActiveCancelRequest && (
                <div
                  className="p-2 mb-2 rounded text-center"
                  style={{
                    backgroundColor: 'var(--cust-warning-soft)',
                    border: '1px solid var(--cust-warning-border)',
                    color: 'var(--cust-warning-text)',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                  }}
                >
                  Đơn hàng đang có yêu cầu hủy chờ duyệt
                </div>
              )}

              {canCancel && (
                <button
                  type="button"
                  className="btn btn-outline-danger w-100 mb-2"
                  onClick={() => setShowCancelModal(true)}
                  disabled={cancelling}
                >
                  Gửi yêu cầu hủy tour
                </button>
              )}

              <button
                type="button"
                className="btn btn-secondary w-100"
                onClick={() => navigate('/ho-so-ca-nhan')}
              >
                Đơn hàng của tôi
              </button>
            </div>
          </Col>
        </Row>
      </Container>

      <ZaloPayQRModal
        show={showZaloPayModal}
        onHide={() => setShowZaloPayModal(false)}
        paymentData={zaloPayModalData}
        onPaymentSuccess={() => {
          setShowZaloPayModal(false);
          fetchOrder();
        }}
      />

      <CancelRequestDialog
        show={showCancelModal}
        onHide={() => setShowCancelModal(false)}
        cancelEst={cancelEst}
        cancelReasonInput={cancelReasonInput}
        setCancelReasonInput={setCancelReasonInput}
        handleConfirmCancel={handleConfirmCancel}
        cancelling={cancelling}
      />
    </div>
  );
};

export default OrderDetailPage;
