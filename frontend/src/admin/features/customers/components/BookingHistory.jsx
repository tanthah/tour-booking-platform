import { useState } from 'react';
import { Package, CreditCard } from 'lucide-react';

const ORDER_STATUS_META = {
  pending: { label: 'Chờ xác nhận', bg: 'var(--admin-warning-soft)', color: 'var(--admin-warning-text)' },
  confirmed: { label: 'Đã xác nhận', bg: 'var(--admin-primary-soft)', color: 'var(--admin-primary-text)' },
  completed: { label: 'Hoàn thành', bg: 'var(--admin-success-soft)', color: 'var(--admin-success-text)' },
  cancelled: { label: 'Đã hủy', bg: 'var(--admin-danger-soft)', color: 'var(--admin-danger-text)' },
};

const PAYMENT_STATUS_META = {
  unpaid: { label: 'Chưa thanh toán', bg: 'var(--admin-surface-subtle)', color: 'var(--admin-text-secondary)' },
  partially_paid: { label: 'Đã cọc', bg: 'var(--admin-warning-soft)', color: 'var(--admin-warning-text)' },
  paid: { label: 'Đã thanh toán', bg: 'var(--admin-success-soft)', color: 'var(--admin-success-text)' },
  refunded: { label: 'Đã hoàn tiền', bg: 'var(--admin-purple-soft)', color: 'var(--admin-purple)' },
  pending: { label: 'Đang xử lý', bg: 'var(--admin-warning-soft)', color: 'var(--admin-warning-text)' },
  success: { label: 'Thành công', bg: 'var(--admin-success-soft)', color: 'var(--admin-success-text)' },
  failed: { label: 'Thất bại', bg: 'var(--admin-danger-soft)', color: 'var(--admin-danger-text)' },
  expired: { label: 'Hết hạn', bg: 'var(--admin-surface-subtle)', color: 'var(--admin-muted)' },
  cancelled: { label: 'Đã hủy', bg: 'var(--admin-danger-soft)', color: 'var(--admin-danger-text)' },
};

const PAYMENT_TYPE_LABEL = {
  deposit: 'Đặt cọc',
  remaining: 'Thanh toán còn lại',
  full: 'Thanh toán toàn bộ',
};

function StatusBadge({ meta, fallback }) {
  const style = meta || { label: fallback || '-', bg: 'var(--admin-surface-subtle)', color: 'var(--admin-text-secondary)' };
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '3px 9px',
        borderRadius: '999px',
        fontSize: '11.5px',
        fontWeight: 600,
        background: style.bg,
        color: style.color,
        whiteSpace: 'nowrap',
      }}
    >
      {style.label}
    </span>
  );
}

/**
 * Hiển thị lịch sử đặt tour và lịch sử thanh toán của khách hàng (II.4 #5)
 */
export default function BookingHistory({ orders = [], payments = [] }) {
  const [activeTab, setActiveTab] = useState('orders');

  return (
    <div
      style={{
        background: 'var(--admin-surface)',
        border: '1px solid var(--admin-border)',
        borderRadius: 'var(--admin-radius-lg)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          gap: '8px',
          padding: '12px 16px',
          borderBottom: '1px solid var(--admin-border)',
          background: 'var(--admin-bg)',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          style={{
            padding: '8px 14px',
            borderRadius: 'var(--admin-radius-md)',
            border: 'none',
            fontSize: '13.5px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: activeTab === 'orders' ? 'var(--admin-primary-soft)' : 'transparent',
            color: activeTab === 'orders' ? 'var(--admin-primary-text)' : 'var(--admin-text-secondary)',
          }}
        >
          <Package size={16} /> Lịch sử đặt tour ({orders.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          style={{
            padding: '8px 14px',
            borderRadius: 'var(--admin-radius-md)',
            border: 'none',
            fontSize: '13.5px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: activeTab === 'payments' ? 'var(--admin-primary-soft)' : 'transparent',
            color: activeTab === 'payments' ? 'var(--admin-primary-text)' : 'var(--admin-text-secondary)',
          }}
        >
          <CreditCard size={16} /> Lịch sử thanh toán ({payments.length})
        </button>
      </div>

      <div style={{ padding: '16px', overflowX: 'auto' }}>
        {activeTab === 'orders' ? (
          orders.length === 0 ? (
            <p style={{ color: 'var(--admin-muted)', fontSize: '13.5px', margin: 0 }}>
              Khách hàng chưa có đơn đặt tour nào.
            </p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--admin-border)', color: 'var(--admin-text-secondary)', textAlign: 'left' }}>
                  <th style={{ padding: '10px 8px' }}>Mã đơn</th>
                  <th style={{ padding: '10px 8px' }}>Ngày đặt</th>
                  <th style={{ padding: '10px 8px' }}>Tour / Số mục</th>
                  <th style={{ padding: '10px 8px', textAlign: 'right' }}>Tổng tiền</th>
                  <th style={{ padding: '10px 8px', textAlign: 'center' }}>Trạng thái đơn</th>
                  <th style={{ padding: '10px 8px', textAlign: 'center' }}>Thanh toán</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const firstTitle = order.items?.[0]?.product_name || order.items?.[0]?.title || '';
                  const itemCount = order.items?.length || 0;
                  return (
                    <tr key={order._id} style={{ borderBottom: '1px solid var(--admin-border-subtle)' }}>
                      <td style={{ padding: '10px 8px', fontWeight: 700, color: 'var(--admin-text)' }}>
                        #{order.order_code}
                      </td>
                      <td style={{ padding: '10px 8px', color: 'var(--admin-text-secondary)' }}>
                        {order.created_at ? new Date(order.created_at).toLocaleString('vi-VN') : '-'}
                      </td>
                      <td style={{ padding: '10px 8px', color: 'var(--admin-text-secondary)' }}>
                        {firstTitle ? (
                          <span>
                            {firstTitle}
                            {itemCount > 1 ? ` (+${itemCount - 1} tour)` : ''}
                          </span>
                        ) : (
                          <span>{itemCount} tour</span>
                        )}
                      </td>
                      <td
                        className="admin-tabular-nums"
                        style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 700, color: 'var(--admin-accent)' }}
                      >
                        {(order.final_amount ?? order.total_amount ?? 0).toLocaleString('vi-VN')} đ
                      </td>
                      <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                        <StatusBadge meta={ORDER_STATUS_META[order.order_status]} fallback={order.order_status} />
                      </td>
                      <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                        <StatusBadge
                          meta={PAYMENT_STATUS_META[order.payment_status]}
                          fallback={order.payment_status}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )
        ) : payments.length === 0 ? (
          <p style={{ color: 'var(--admin-muted)', fontSize: '13.5px', margin: 0 }}>
            Khách hàng chưa có giao dịch thanh toán nào.
          </p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--admin-border)', color: 'var(--admin-text-secondary)', textAlign: 'left' }}>
                <th style={{ padding: '10px 8px' }}>Mã giao dịch</th>
                <th style={{ padding: '10px 8px' }}>Đơn hàng</th>
                <th style={{ padding: '10px 8px' }}>Loại / Cổng</th>
                <th style={{ padding: '10px 8px', textAlign: 'right' }}>Số tiền</th>
                <th style={{ padding: '10px 8px', textAlign: 'center' }}>Trạng thái</th>
                <th style={{ padding: '10px 8px' }}>Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment._id} style={{ borderBottom: '1px solid var(--admin-border-subtle)' }}>
                  <td style={{ padding: '10px 8px', fontWeight: 600, color: 'var(--admin-text)' }}>
                    {payment.app_trans_id || payment._id}
                  </td>
                  <td style={{ padding: '10px 8px', color: 'var(--admin-text-secondary)' }}>
                    {payment.order_id?.order_code ? `#${payment.order_id.order_code}` : '-'}
                  </td>
                  <td style={{ padding: '10px 8px', color: 'var(--admin-text-secondary)' }}>
                    {PAYMENT_TYPE_LABEL[payment.payment_type] || payment.payment_type} ({payment.provider || 'zalopay'})
                  </td>
                  <td
                    className="admin-tabular-nums"
                    style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 700, color: 'var(--admin-text)' }}
                  >
                    {(payment.amount || 0).toLocaleString('vi-VN')} đ
                  </td>
                  <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                    <StatusBadge meta={PAYMENT_STATUS_META[payment.status]} fallback={payment.status} />
                  </td>
                  <td style={{ padding: '10px 8px', color: 'var(--admin-text-secondary)' }}>
                    {payment.paid_at || payment.createdAt
                      ? new Date(payment.paid_at || payment.createdAt).toLocaleString('vi-VN')
                      : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
