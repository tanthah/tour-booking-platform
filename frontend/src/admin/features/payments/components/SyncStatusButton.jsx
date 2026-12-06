import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import adminPaymentsApi from '../api/payments.api';

/**
 * Nút đồng bộ trạng thái giao dịch trực tiếp từ ZaloPay Query API (II.5 #2)
 */
export default function SyncStatusButton({
  paymentId,
  onSynced,
  size = 'sm',
  label = 'Đồng bộ ZaloPay',
}) {
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    if (!paymentId || syncing) return;
    try {
      setSyncing(true);
      const res = await adminPaymentsApi.syncPaymentStatus(paymentId);
      const result = res?.data;
      if (onSynced) {
        await onSynced(result);
      }
      if (result?.status_changed) {
        window.alert(
          `Đã đồng bộ trạng thái: ${result.previous_status} → ${result.current_status}`
        );
      } else {
        const zpMsg = result?.zalopay_query?.return_message || 'Không có thay đổi';
        window.alert(`Trạng thái hiện tại: ${result?.current_status || '-'} (${zpMsg})`);
      }
    } catch (err) {
      window.alert(err?.message || 'Không thể đồng bộ trạng thái với ZaloPay');
    } finally {
      setSyncing(false);
    }
  };

  const isSmall = size === 'sm';

  return (
    <button
      type="button"
      onClick={handleSync}
      disabled={syncing}
      title="Truy vấn trạng thái giao dịch mới nhất từ ZaloPay"
      style={{
        padding: isSmall ? '5px 10px' : '8px 14px',
        borderRadius: isSmall ? '6px' : '8px',
        border: '1px solid #bfdbfe',
        background: '#eff6ff',
        color: '#1d4ed8',
        fontSize: isSmall ? '12px' : '13.5px',
        fontWeight: 600,
        cursor: syncing ? 'not-allowed' : 'pointer',
        opacity: syncing ? 0.7 : 1,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
      }}
    >
      <RefreshCw size={isSmall ? 13 : 15} className={syncing ? 'spinning' : ''} />
      <span>{syncing ? 'Đang đồng bộ...' : label}</span>
    </button>
  );
}
