import { useState, useEffect } from 'react';
import { Spinner, Alert, Form, InputGroup } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import ordersApi from '../api/orders.api';
import OrderCard from './OrderCard';
import OrderReviewModal from './OrderReviewModal';

const FILTER_TABS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { id: 'PAID', label: 'Đã thanh toán' },
  { id: 'COMPLETED', label: 'Hoàn thành' },
  { id: 'CANCELLED', label: 'Đã hủy' },
];

const matchesFilter = (order, filterId) => {
  if (filterId === 'ALL') return true;
  if (filterId === 'PENDING_PAYMENT') {
    return order.order_status === 'PENDING_PAYMENT' || order.payment_status === 'PENDING';
  }
  if (filterId === 'PAID') {
    return (
      order.payment_status === 'PAID' ||
      order.payment_status === 'DEPOSIT_PAID' ||
      ['CONFIRMED', 'DEPOSIT_CONFIRMED'].includes(order.order_status)
    );
  }
  if (filterId === 'COMPLETED') {
    return order.order_status === 'COMPLETED';
  }
  if (filterId === 'CANCELLED') {
    return order.order_status === 'CANCELLED';
  }
  return true;
};

/**
 * UserOrdersList - Danh sách lịch sử & bộ lọc đơn hàng của khách hàng
 */
const UserOrdersList = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [reviewedKeys, setReviewedKeys] = useState([]);
  const [reviewTarget, setReviewTarget] = useState(null);

  useEffect(() => {
    const fetchMyOrders = async () => {
      try {
        setLoading(true);
        const [ordersRes, keysRes] = await Promise.all([
          ordersApi.getMyOrders({ limit: 50 }),
          ordersApi.getMyReviewedKeys().catch(() => ({ data: [] })),
        ]);
        setOrders(ordersRes?.data?.orders || []);
        setReviewedKeys(Array.isArray(keysRes?.data) ? keysRes.data : []);
      } catch (err) {
        setErrorMsg(err.message || 'Không thể tải lịch sử đơn hàng.');
      } finally {
        setLoading(false);
      }
    };
    fetchMyOrders();
  }, []);

  const openReviewModal = (order, item) => {
    setReviewTarget({
      orderId: order._id,
      orderCode: order.order_code,
      tourId: item.tour_id,
      tourName: item.tour_name,
    });
  };

  const getTabCount = (filterId) => orders.filter((o) => matchesFilter(o, filterId)).length;

  const filteredOrders = orders.filter((order) => {
    if (!matchesFilter(order, activeFilter)) return false;
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    const matchCode = order.order_code?.toLowerCase().includes(term);
    const matchTour = order.items?.some((it) => it.tour_name?.toLowerCase().includes(term));
    return matchCode || matchTour;
  });

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" style={{ color: '#ea580c' }} />
      </div>
    );
  }

  if (errorMsg) return <Alert variant="danger">{errorMsg}</Alert>;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h4 className="mb-0" style={{ color: '#ea580c', fontWeight: 700 }}>
          Đơn Hàng Của Tôi ({orders.length})
        </h4>
        <div style={{ width: '260px' }}>
          <InputGroup size="sm">
            <Form.Control
              placeholder="Tìm theo mã đơn, tên tour..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setSearchTerm('')}
              >
                ✕
              </button>
            )}
          </InputGroup>
        </div>
      </div>

      {/* Tabs lọc trạng thái đơn hàng */}
      <div className="d-flex gap-2 mb-4 overflow-auto pb-1" style={{ borderBottom: '1px solid #e2e8f0' }}>
        {FILTER_TABS.map((tab) => {
          const count = getTabCount(tab.id);
          const isActive = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className="btn btn-sm d-flex align-items-center gap-2 text-nowrap"
              style={{
                borderRadius: '8px',
                border: 'none',
                background: isActive ? '#fff7ed' : 'transparent',
                color: isActive ? '#ea580c' : '#64748b',
                fontWeight: isActive ? 700 : 500,
                borderBottom: isActive ? '2px solid #ea580c' : '2px solid transparent',
                padding: '8px 14px',
              }}
              onClick={() => setActiveFilter(tab.id)}
            >
              <span>{tab.label}</span>
              <span
                style={{
                  fontSize: '11px',
                  padding: '2px 6px',
                  borderRadius: '10px',
                  background: isActive ? '#ea580c' : '#f1f5f9',
                  color: isActive ? '#ffffff' : '#64748b',
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Danh sách đơn hàng */}
      {filteredOrders.length === 0 ? (
        <div className="text-center py-5 text-muted bg-light rounded-3">
          <p className="mb-0" style={{ fontSize: '14px' }}>
            {searchTerm
              ? `Không tìm thấy đơn hàng nào khớp với từ khóa "${searchTerm}".`
              : `Không có đơn hàng nào ở trạng thái "${FILTER_TABS.find((t) => t.id === activeFilter)?.label}".`}
          </p>
        </div>
      ) : (
        filteredOrders.map((order) => (
          <OrderCard
            key={order._id}
            order={order}
            reviewedKeys={reviewedKeys}
            onOpenReview={openReviewModal}
            onNavigateDetail={(orderId) => navigate(`/don-hang/${orderId}`)}
          />
        ))
      )}

      <OrderReviewModal
        reviewTarget={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onSubmitted={(key) => setReviewedKeys((prev) => (prev.includes(key) ? prev : [...prev, key]))}
      />
    </div>
  );
};

export default UserOrdersList;
