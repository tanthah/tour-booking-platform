import { useState, useEffect } from 'react';
import { Check, UserCheck } from 'lucide-react';
import {
  getAlbumPhotos,
  assignPhotoToCustomers,
  removePhotoAssignment,
} from '../api/albums.api';
import {
  AdminModal,
  LoadingState,
  ErrorState,
  EmptyState,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

function AssignPhotoModal({ show = true, customer, albumId, onClose, onUpdated }) {
  const { showError } = useAdminFeedback();

  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    if (!show || !albumId) return;
    let active = true;
    async function loadPhotos() {
      try {
        setLoading(true);
        setError('');
        const res = await getAlbumPhotos(albumId, { limit: 100 });
        if (active && res?.success) {
          setPhotos(res.data.photos || []);
        }
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải ảnh album').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPhotos();
    return () => {
      active = false;
    };
  }, [show, albumId, reloadKey]);

  const isAssigned = (photo) =>
    (photo.assigned_customers || []).some(
      (c) => c.booking_customer_id?.toString() === customer.booking_customer_id?.toString(),
    );

  const handleToggleAssign = async (photo) => {
    const assigned = isAssigned(photo);
    setProcessingId(photo._id);

    try {
      if (assigned) {
        await removePhotoAssignment(photo._id, customer.booking_customer_id);
      } else {
        await assignPhotoToCustomers(photo._id, [
          {
            order_id: customer.order_id,
            order_item_id: customer.order_item_id,
            booking_customer_id: customer.booking_customer_id,
          },
        ]);
      }
      setReloadKey((k) => k + 1);
      if (onUpdated) onUpdated();
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi thao tác gắn ảnh').message);
    } finally {
      setProcessingId(null);
    }
  };

  if (!customer) return null;

  return (
    <AdminModal
      show={show}
      onClose={onClose}
      size="lg"
      title={
        <span className="admin-row-gap-sm">
          <UserCheck size={18} className="admin-text-primary" />
          <span>Gắn Ảnh Riêng Cho: {customer.full_name}</span>
        </span>
      }
      subtitle="Nhấn vào từng ảnh để Gắn hoặc Bỏ gắn cho khách hàng này (Ảnh riêng chỉ khách này xem được)"
      footer={
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Hoàn tất
        </button>
      }
    >
      {loading && photos.length === 0 ? (
        <LoadingState compact message="Đang tải danh sách ảnh..." />
      ) : error ? (
        <ErrorState
          compact
          title="Không thể tải ảnh album"
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      ) : photos.length === 0 ? (
        <EmptyState compact title="Album chưa có ảnh nào. Vui lòng tải ảnh lên trước." />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
            gap: '12px',
          }}
        >
          {photos.map((p) => {
            const assigned = isAssigned(p);
            const isBusy = processingId === p._id;

            return (
              <div
                key={p._id}
                role="button"
                tabIndex={0}
                onClick={() => !isBusy && handleToggleAssign(p)}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !isBusy) {
                    e.preventDefault();
                    handleToggleAssign(p);
                  }
                }}
                className={`admin-photo-tile ${assigned ? 'is-selected' : ''}`}
                style={{ cursor: isBusy ? 'wait' : 'pointer' }}
              >
                <img
                  src={p.thumbnail_url || p.url}
                  alt={p.caption || 'Photo'}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    opacity: assigned ? 1 : 0.72,
                  }}
                />

                {assigned && (
                  <div className="admin-photo-tile-check">
                    <Check size={14} strokeWidth={3} />
                  </div>
                )}

                <div className="admin-photo-tile-caption">{p.caption || p.category}</div>
              </div>
            );
          })}
        </div>
      )}
    </AdminModal>
  );
}

export default AssignPhotoModal;
