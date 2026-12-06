import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import adminPaymentsApi from '../api/payments.api';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

/**
 * Nút đồng bộ trạng thái giao dịch trực tiếp từ ZaloPay Query API (II.5 #2)
 */
export default function SyncStatusButton({
  paymentId,
  onSynced,
  size = 'sm',
  label = 'Đồng bộ ZaloPay',
}) {
  const { showSuccess, showInfo, showError } = useAdminFeedback();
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
        showSuccess(
          `Đã đồng bộ trạng thái: ${result.previous_status} → ${result.current_status}`,
        );
      } else {
        const zpMsg = result?.zalopay_query?.return_message || 'Không có thay đổi';
        showInfo(`Trạng thái hiện tại: ${result?.current_status || '-'} (${zpMsg})`);
      }
    } catch (err) {
      showError(parseAdminError(err, 'Không thể đồng bộ trạng thái với ZaloPay').message);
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
      className={`btn btn-outline-primary ${isSmall ? 'btn-sm' : ''}`.trim()}
    >
      <RefreshCw size={isSmall ? 13 : 15} className={syncing ? 'spinning' : ''} />
      <span>{syncing ? 'Đang đồng bộ...' : label}</span>
    </button>
  );
}
