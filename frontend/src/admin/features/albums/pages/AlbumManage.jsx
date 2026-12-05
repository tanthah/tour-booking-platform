import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Camera, ArrowLeft, Users, CreditCard, RefreshCw } from 'lucide-react';
import { AdminPageHeader } from '../../../shared/components';
import {
  getAlbumDetail,
  getAlbumPhotos,
  deletePhoto,
  getDepartureCustomers,
  getAlbumCards,
  batchCreateCards,
  batchSubmitCardReview,
  submitCardReview,
  publishCard,
  batchPublish,
  revokeCard,
  resendCardEmail,
} from '../api/albums.api';
import PhotoUploader from '../components/PhotoUploader';
import PhotoGridManager from '../components/PhotoGridManager';
import CustomerAssignmentTab from '../components/CustomerAssignmentTab';
import CardListManager from '../components/CardListManager';
import CardPreviewModal from '../components/CardPreviewModal';
import CardEditModal from '../components/CardEditModal';
import AssignPhotoModal from '../components/AssignPhotoModal';

function AlbumManage() {
  const { albumId } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('photos');
  const [loading, setLoading] = useState(true);
  const [albumData, setAlbumData] = useState(null);
  const [error, setError] = useState(null);

  const [photos, setPhotos] = useState([]);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const [customers, setCustomers] = useState([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [assigningCustomer, setAssigningCustomer] = useState(null);

  const [cards, setCards] = useState([]);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [previewCardId, setPreviewCardId] = useState(null);
  const [editingCard, setEditingCard] = useState(null);
  const [batchActionLoading, setBatchActionLoading] = useState(false);

  const fetchAlbumDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getAlbumDetail(albumId);
      if (res?.success) setAlbumData(res.data);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không thể tải thông tin Album');
    } finally {
      setLoading(false);
    }
  }, [albumId]);

  const fetchPhotos = useCallback(async () => {
    try {
      setPhotosLoading(true);
      const params = { limit: 100 };
      if (categoryFilter !== 'ALL') params.category = categoryFilter;
      const res = await getAlbumPhotos(albumId, params);
      if (res?.success) setPhotos(res.data.photos || []);
    } catch (err) {
      console.error('Lỗi tải ảnh:', err);
    } finally {
      setPhotosLoading(false);
    }
  }, [albumId, categoryFilter]);

  const fetchCustomers = useCallback(async () => {
    try {
      setCustomersLoading(true);
      const res = await getDepartureCustomers(albumId);
      if (res?.success) setCustomers(res.data || []);
    } catch (err) {
      console.error('Lỗi tải danh sách khách:', err);
    } finally {
      setCustomersLoading(false);
    }
  }, [albumId]);

  const fetchCards = useCallback(async () => {
    try {
      setCardsLoading(true);
      const res = await getAlbumCards(albumId, { limit: 100 });
      if (res?.success) setCards(res.data.cards || []);
    } catch (err) {
      console.error('Lỗi tải danh sách thiệp:', err);
    } finally {
      setCardsLoading(false);
    }
  }, [albumId]);

  useEffect(() => {
    fetchAlbumDetail();
  }, [fetchAlbumDetail]);

  useEffect(() => {
    if (activeTab === 'photos') fetchPhotos();
    if (activeTab === 'customers') fetchCustomers();
    if (activeTab === 'cards') fetchCards();
  }, [activeTab, fetchPhotos, fetchCustomers, fetchCards]);

  const handleDeletePhoto = async (photo) => {
    if (!window.confirm('Bạn có chắc muốn xóa ảnh này khỏi Album?')) return;
    try {
      const res = await deletePhoto(photo._id, false);
      if (res?.data?.warning) {
        if (window.confirm(res.data.message)) {
          await deletePhoto(photo._id, true);
          fetchPhotos();
          fetchAlbumDetail();
        }
      } else {
        fetchPhotos();
        fetchAlbumDetail();
      }
    } catch (err) {
      window.alert(err?.response?.data?.message || err?.message || 'Lỗi khi xóa ảnh');
    }
  };

  const handleBatchCreateCards = async () => {
    if (!window.confirm('Tạo thiệp bản nháp cho toàn bộ khách hàng chưa có thiệp trong đoàn?')) return;
    try {
      setBatchActionLoading(true);
      const res = await batchCreateCards(albumId);
      if (res?.success) {
        window.alert(`Đã tạo thành công ${res.data.created_count} thiệp!`);
        fetchCards();
      }
    } catch (err) {
      window.alert(err?.response?.data?.message || err?.message || 'Lỗi khi tạo thiệp hàng loạt');
    } finally {
      setBatchActionLoading(false);
    }
  };

  const handleBatchSubmitCards = async () => {
    if (!window.confirm('Gửi toàn bộ thiệp nháp sang Admin chờ duyệt?')) return;
    try {
      setBatchActionLoading(true);
      const res = await batchSubmitCardReview(albumId);
      if (res?.success) {
        window.alert(`Đã gửi duyệt ${res.data.submitted} thiệp thành công!`);
        fetchCards();
      }
    } catch (err) {
      window.alert(err?.response?.data?.message || err?.message || 'Lỗi gửi duyệt');
    } finally {
      setBatchActionLoading(false);
    }
  };

  const handleBatchPublishCards = async () => {
    if (!window.confirm('Phát hành toàn bộ thiệp đã duyệt trong album này và gửi email thông báo?')) return;
    try {
      setBatchActionLoading(true);
      const res = await batchPublish(albumId);
      if (res?.success) {
        window.alert(`Đã phát hành ${res.data.published_count} thiệp thành công!`);
        fetchCards();
      }
    } catch (err) {
      window.alert(err?.response?.data?.message || err?.message || 'Lỗi phát hành hàng loạt');
    } finally {
      setBatchActionLoading(false);
    }
  };

  const handleSubmitSingleCard = async (cardId) => {
    try {
      const res = await submitCardReview(cardId);
      if (res?.success) fetchCards();
    } catch (err) {
      window.alert(err?.response?.data?.message || err?.message || 'Lỗi khi gửi duyệt thiệp');
    }
  };

  const handlePublishSingleCard = async (cardId) => {
    if (!window.confirm('Phát hành thiệp này ngay cho khách hàng và kích hoạt gửi email?')) return;
    try {
      const res = await publishCard(cardId);
      if (res?.success) {
        window.alert('Đã phát hành thiệp thành công!');
        fetchCards();
      }
    } catch (err) {
      window.alert(err?.response?.data?.message || err?.message || 'Lỗi khi phát hành thiệp');
    }
  };

  const handleRevokeCard = async (cardId) => {
    const reason = window.prompt('Nhập lý do thu hồi thiệp này (bắt buộc):');
    if (!reason || !reason.trim()) return;
    try {
      const res = await revokeCard(cardId, reason.trim());
      if (res?.success) {
        window.alert('Đã thu hồi thiệp thành công!');
        fetchCards();
      }
    } catch (err) {
      window.alert(err?.response?.data?.message || err?.message || 'Lỗi khi thu hồi thiệp');
    }
  };

  const handleResendEmail = async (cardId) => {
    if (!window.confirm('Gửi lại email thông báo thiệp cho khách này?')) return;
    try {
      const res = await resendCardEmail(cardId);
      if (res?.success) {
        window.alert('Đã kích hoạt gửi lại email thành công!');
        fetchCards();
      }
    } catch (err) {
      window.alert(err?.response?.data?.message || err?.message || 'Lỗi gửi lại email');
    }
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Đang tải Album...</div>;
  }

  if (error || !albumData) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#ef4444' }}>
        {error || 'Không tìm thấy Album'}
        <div style={{ marginTop: '16px' }}>
          <button className="btn btn-outline" onClick={() => navigate('/admin/souvenirs')}>
            Quay lại danh sách
          </button>
        </div>
      </div>
    );
  }

  const { album, photo_stats, customer_count } = albumData;
  const tour = album.tour_id || {};
  const departure = album.departure_id || {};

  return (
    <div className="admin-page-container">
      <div style={{ marginBottom: '16px' }}>
        <button
          onClick={() => navigate('/admin/souvenirs')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'none',
            border: 'none',
            color: '#2563eb',
            cursor: 'pointer',
            fontSize: '0.875rem',
            padding: 0,
            marginBottom: '10px',
          }}
        >
          <ArrowLeft size={16} /> Quay lại danh sách đợt khởi hành
        </button>

        <AdminPageHeader
          title={album.title}
          subtitle={`Tour: ${tour.title || tour.name} (${tour.code}) · Khởi hành: ${
            departure.start_datetime ? new Date(departure.start_datetime).toLocaleDateString('vi-VN') : ''
          } · ${customer_count} khách`}
          actions={
            <button
              className="btn btn-outline btn-sm"
              onClick={() => {
                fetchAlbumDetail();
                if (activeTab === 'photos') fetchPhotos();
                if (activeTab === 'customers') fetchCustomers();
                if (activeTab === 'cards') fetchCards();
              }}
            >
              <RefreshCw size={14} /> Làm mới
            </button>
          }
        />
      </div>

      {/* Stats Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        {[
          { label: 'Tổng số ảnh', value: photo_stats.TOTAL, color: '#1e293b' },
          { label: 'Ảnh tập thể đoàn', value: photo_stats.GROUP, color: '#2563eb' },
          { label: 'Địa điểm & Hoạt động', value: photo_stats.LOCATION + photo_stats.ACTIVITY, color: '#059669' },
          { label: 'Ảnh riêng khách hàng', value: photo_stats.PERSONAL, color: '#7c3aed' },
        ].map((stat) => (
          <div
            key={stat.label}
            style={{ padding: '14px 18px', backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}
          >
            <div style={{ fontSize: '0.813rem', color: stat.color === '#1e293b' ? '#64748b' : stat.color }}>
              {stat.label}
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: stat.color, marginTop: '4px' }}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs Menu */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '2px solid #e2e8f0', marginBottom: '20px' }}>
        {[
          { key: 'photos', label: 'Kho Ảnh Album', icon: <Camera size={16} /> },
          { key: 'customers', label: 'Gắn Ảnh Hành Khách', icon: <Users size={16} /> },
          { key: 'cards', label: 'Quản Lý Thiệp Điện Tử', icon: <CreditCard size={16} /> },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 18px',
                background: 'none',
                border: 'none',
                borderBottom: isActive ? '3px solid #2563eb' : '3px solid transparent',
                marginBottom: '-2px',
                color: isActive ? '#2563eb' : '#64748b',
                fontWeight: isActive ? 600 : 500,
                fontSize: '0.938rem',
                cursor: 'pointer',
              }}
            >
              {tab.icon} {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'photos' && (
        <div>
          <PhotoUploader
            albumId={albumId}
            onUploaded={() => {
              fetchAlbumDetail();
              fetchPhotos();
            }}
          />
          <PhotoGridManager
            photos={photos}
            photoStats={photo_stats}
            loading={photosLoading}
            categoryFilter={categoryFilter}
            onCategoryChange={setCategoryFilter}
            onDeletePhoto={handleDeletePhoto}
          />
        </div>
      )}

      {activeTab === 'customers' && (
        <CustomerAssignmentTab
          customers={customers}
          loading={customersLoading}
          onOpenAssign={setAssigningCustomer}
        />
      )}

      {activeTab === 'cards' && (
        <CardListManager
          cards={cards}
          loading={cardsLoading}
          batchActionLoading={batchActionLoading}
          onBatchCreateCards={handleBatchCreateCards}
          onBatchSubmitCards={handleBatchSubmitCards}
          onBatchPublishCards={handleBatchPublishCards}
          onPreviewCard={setPreviewCardId}
          onEditCard={setEditingCard}
          onSubmitSingleCard={handleSubmitSingleCard}
          onPublishSingleCard={handlePublishSingleCard}
          onRevokeCard={handleRevokeCard}
          onResendEmail={handleResendEmail}
        />
      )}

      {previewCardId && (
        <CardPreviewModal cardId={previewCardId} onClose={() => setPreviewCardId(null)} />
      )}

      {editingCard && (
        <CardEditModal
          card={editingCard}
          albumId={albumId}
          onClose={() => setEditingCard(null)}
          onSuccess={() => {
            setEditingCard(null);
            fetchCards();
          }}
        />
      )}

      {assigningCustomer && (
        <AssignPhotoModal
          customer={assigningCustomer}
          albumId={albumId}
          onClose={() => setAssigningCustomer(null)}
          onUpdated={() => {
            fetchCustomers();
            fetchAlbumDetail();
          }}
        />
      )}
    </div>
  );
}

export default AlbumManage;
