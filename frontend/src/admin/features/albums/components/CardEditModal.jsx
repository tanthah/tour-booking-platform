import { useState, useEffect } from 'react';
import { Save, Edit3 } from 'lucide-react';
import { updateCard, getAlbumPhotos } from '../api/albums.api';
import { AdminModal, GlobalAlert } from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

function CardEditModal({ show = true, card, albumId, onClose, onSuccess }) {
  const { showSuccess } = useAdminFeedback();

  const [personalMessage, setPersonalMessage] = useState(card?.personal_message || '');
  const [greetingMessage, setGreetingMessage] = useState(card?.greeting_message || '');
  const [recipientEmail, setRecipientEmail] = useState(card?.recipient_email || '');
  const [selectedCover, setSelectedCover] = useState(card?.cover_photo || null);
  const [albumPhotos, setAlbumPhotos] = useState([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!show || !albumId) return;
    let active = true;
    async function loadPhotos() {
      try {
        setLoadingPhotos(true);
        const res = await getAlbumPhotos(albumId, { limit: 50 });
        if (active && res?.success) {
          setAlbumPhotos(res.data.photos || []);
        }
      } catch {
        // ignore cover picker error
      } finally {
        if (active) setLoadingPhotos(false);
      }
    }
    loadPhotos();
    return () => {
      active = false;
    };
  }, [show, albumId]);

  if (!card) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      const payload = {
        personal_message: personalMessage,
        greeting_message: greetingMessage,
        recipient_email: recipientEmail,
      };
      if (selectedCover) {
        payload.cover_photo = {
          url: selectedCover.url,
          public_id: selectedCover.public_id,
          thumbnail_url: selectedCover.thumbnail_url || selectedCover.url,
        };
      }
      const res = await updateCard(card._id, payload);
      if (res?.success) {
        showSuccess('Đã cập nhật nội dung thiệp thành công');
        onSuccess(res.data);
      }
    } catch (err) {
      setError(parseAdminError(err, 'Lỗi khi cập nhật thiệp').message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminModal
      show={show}
      onClose={onClose}
      size="lg"
      loading={saving}
      title={
        <span className="admin-row-gap-sm">
          <Edit3 size={18} className="admin-text-primary" />
          <span>Biên Tập Thiệp: {card.recipient_name}</span>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="admin-stack-sm">
        {error && <GlobalAlert variant="error" message={error} onDismiss={() => setError(null)} />}

        <div>
          <label className="form-label">Ảnh bìa thiệp</label>
          {loadingPhotos ? (
            <div className="admin-cell-sub">Đang tải danh sách ảnh...</div>
          ) : albumPhotos.length === 0 ? (
            <div className="admin-cell-sub">Chưa có ảnh trong album để chọn bìa</div>
          ) : (
            <div
              className="admin-subcard"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))',
                gap: '8px',
                maxHeight: '150px',
                overflowY: 'auto',
                padding: '8px',
              }}
            >
              {albumPhotos.map((p) => {
                const isSelected = selectedCover?.public_id === p.public_id;
                return (
                  <div
                    key={p._id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedCover(p)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedCover(p);
                      }
                    }}
                    className={`admin-photo-tile ${isSelected ? 'is-selected' : ''}`}
                    style={{ height: '70px' }}
                  >
                    <img
                      src={p.thumbnail_url || p.url}
                      alt="pic"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        opacity: isSelected ? 1 : 0.75,
                      }}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <label className="form-label">Email nhận thông báo thiệp</label>
          <input
            type="email"
            className="form-control"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="khachhang@example.com"
          />
        </div>

        <div>
          <label className="form-label">Lời cảm ơn (Lời chúc chung)</label>
          <textarea
            rows={4}
            className="form-control"
            value={greetingMessage}
            onChange={(e) => setGreetingMessage(e.target.value)}
            style={{ lineHeight: 1.6 }}
          />
        </div>

        <div>
          <label className="form-label">Lời nhắn riêng của đoàn (Tùy chọn)</label>
          <textarea
            rows={3}
            className="form-control"
            value={personalMessage}
            onChange={(e) => setPersonalMessage(e.target.value)}
            placeholder="Thêm lời chúc ấm áp riêng cho khách hàng này..."
            style={{ lineHeight: 1.6 }}
          />
        </div>

        <div
          className="admin-row-gap-sm"
          style={{
            justifyContent: 'flex-end',
            paddingTop: '10px',
            borderTop: '1px solid var(--admin-border)',
          }}
        >
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Hủy
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} />
            <span>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

export default CardEditModal;
