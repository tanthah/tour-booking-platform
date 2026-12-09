import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Camera, ArrowLeft, Users, CreditCard, RefreshCw, Image, MapPin, User } from 'lucide-react';
import {
  AdminPageHeader,
  AdminSummaryCards,
  LoadingState,
  ErrorState,
  ConfirmDialog,
  ReasonDialog,
} from '../../../shared/components';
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
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

function AlbumManage() {
  const { albumId } = useParams();
  const navigate = useNavigate();
  const { showSuccess, showError } = useAdminFeedback();

  const [activeTab, setActiveTab] = useState('photos');
  const [loading, setLoading] = useState(true);
  const [albumData, setAlbumData] = useState(null);
  const [error, setError] = useState(null);

  const [albumReloadKey, setAlbumReloadKey] = useState(0);
  const [photosReloadKey, setPhotosReloadKey] = useState(0);
  const [customersReloadKey, setCustomersReloadKey] = useState(0);
  const [cardsReloadKey, setCardsReloadKey] = useState(0);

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

  // Dialog states
  const [confirmState, setConfirmState] = useState(null);
  const [revokeCardId, setRevokeCardId] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadAlbumDetail() {
      try {
        setLoading(true);
        setError(null);
        const res = await getAlbumDetail(albumId);
        if (active && res?.success) setAlbumData(res.data);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải thông tin Album').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAlbumDetail();
    return () => {
      active = false;
    };
  }, [albumId, albumReloadKey]);

  useEffect(() => {
    if (activeTab !== 'photos') return;
    let active = true;
    async function loadPhotos() {
      try {
        setPhotosLoading(true);
        const params = { limit: 100 };
        if (categoryFilter !== 'ALL') params.category = categoryFilter;
        const res = await getAlbumPhotos(albumId, params);
        if (active && res?.success) setPhotos(res.data.photos || []);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        showError(parseAdminError(err, 'Không thể tải danh sách ảnh').message);
      } finally {
        if (active) setPhotosLoading(false);
      }
    }
    loadPhotos();
    return () => {
      active = false;
    };
  }, [albumId, activeTab, categoryFilter, photosReloadKey, showError]);

  useEffect(() => {
    if (activeTab !== 'customers') return;
    let active = true;
    async function loadCustomers() {
      try {
        setCustomersLoading(true);
        const res = await getDepartureCustomers(albumId);
        if (active && res?.success) setCustomers(res.data || []);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        showError(parseAdminError(err, 'Không thể tải danh sách hành khách').message);
      } finally {
        if (active) setCustomersLoading(false);
      }
    }
    loadCustomers();
    return () => {
      active = false;
    };
  }, [albumId, activeTab, customersReloadKey, showError]);

  useEffect(() => {
    if (activeTab !== 'cards') return;
    let active = true;
    async function loadCards() {
      try {
        setCardsLoading(true);
        const res = await getAlbumCards(albumId, { limit: 100 });
        if (active && res?.success) setCards(res.data.cards || []);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        showError(parseAdminError(err, 'Không thể tải danh sách thiệp').message);
      } finally {
        if (active) setCardsLoading(false);
      }
    }
    loadCards();
    return () => {
      active = false;
    };
  }, [albumId, activeTab, cardsReloadKey, showError]);

  const handleDeletePhoto = (photo) => {
    setConfirmState({
      title: 'Xóa ảnh khỏi Album',
      message: 'Bạn có chắc muốn xóa ảnh này khỏi Album?',
      confirmText: 'Xóa ảnh',
      variant: 'danger',
      onConfirm: async () => {
        try {
          setBatchActionLoading(true);
          const res = await deletePhoto(photo._id, false);
          if (res?.data?.warning) {
            setConfirmState({
              title: 'Xác nhận xóa ảnh đang sử dụng',
              message: res.data.message,
              confirmText: 'Vẫn xóa ảnh',
              variant: 'danger',
              onConfirm: async () => {
                try {
                  setBatchActionLoading(true);
                  await deletePhoto(photo._id, true);
                  showSuccess('Đã xóa ảnh khỏi Album');
                  setConfirmState(null);
                  setPhotosReloadKey((k) => k + 1);
                  setAlbumReloadKey((k) => k + 1);
                } catch (err) {
                  showError(parseAdminError(err, 'Lỗi khi xóa ảnh').message);
                } finally {
                  setBatchActionLoading(false);
                }
              },
            });
            return;
          }
          showSuccess('Đã xóa ảnh khỏi Album');
          setConfirmState(null);
          setPhotosReloadKey((k) => k + 1);
          setAlbumReloadKey((k) => k + 1);
        } catch (err) {
          showError(parseAdminError(err, 'Lỗi khi xóa ảnh').message);
        } finally {
          setBatchActionLoading(false);
        }
      },
    });
  };

  const handleBatchCreateCards = () => {
    setConfirmState({
      title: 'Tạo thiệp hàng loạt',
      message: 'Tạo thiệp bản nháp cho toàn bộ khách hàng chưa có thiệp trong đoàn?',
      confirmText: 'Tạo thiệp',
      variant: 'primary',
      onConfirm: async () => {
        try {
          setBatchActionLoading(true);
          const res = await batchCreateCards(albumId);
          if (res?.success) {
            showSuccess(`Đã tạo thành công ${res.data.created_count} thiệp!`);
            setConfirmState(null);
            setCardsReloadKey((k) => k + 1);
          }
        } catch (err) {
          showError(parseAdminError(err, 'Lỗi khi tạo thiệp hàng loạt').message);
        } finally {
          setBatchActionLoading(false);
        }
      },
    });
  };

  const handleBatchSubmitCards = () => {
    setConfirmState({
      title: 'Gửi duyệt toàn bộ bản nháp',
      message: 'Gửi toàn bộ thiệp nháp sang Admin chờ duyệt?',
      confirmText: 'Gửi duyệt',
      variant: 'primary',
      onConfirm: async () => {
        try {
          setBatchActionLoading(true);
          const res = await batchSubmitCardReview(albumId);
          if (res?.success) {
            showSuccess(`Đã gửi duyệt ${res.data.submitted} thiệp thành công!`);
            setConfirmState(null);
            setCardsReloadKey((k) => k + 1);
          }
        } catch (err) {
          showError(parseAdminError(err, 'Lỗi gửi duyệt').message);
        } finally {
          setBatchActionLoading(false);
        }
      },
    });
  };

  const handleBatchPublishCards = () => {
    setConfirmState({
      title: 'Phát hành toàn bộ thiệp đã duyệt',
      message: 'Phát hành toàn bộ thiệp đã duyệt trong album này và gửi email thông báo?',
      confirmText: 'Phát hành ngay',
      variant: 'primary',
      onConfirm: async () => {
        try {
          setBatchActionLoading(true);
          const res = await batchPublish(albumId);
          if (res?.success) {
            showSuccess(`Đã phát hành ${res.data.published_count} thiệp thành công!`);
            setConfirmState(null);
            setCardsReloadKey((k) => k + 1);
          }
        } catch (err) {
          showError(parseAdminError(err, 'Lỗi phát hành hàng loạt').message);
        } finally {
          setBatchActionLoading(false);
        }
      },
    });
  };

  const handleSubmitSingleCard = async (cardId) => {
    try {
      const res = await submitCardReview(cardId);
      if (res?.success) {
        showSuccess('Đã gửi duyệt thiệp');
        setCardsReloadKey((k) => k + 1);
      }
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi khi gửi duyệt thiệp').message);
    }
  };

  const handlePublishSingleCard = (cardId) => {
    setConfirmState({
      title: 'Phát hành thiệp',
      message: 'Phát hành thiệp này ngay cho khách hàng và kích hoạt gửi email?',
      confirmText: 'Phát hành',
      variant: 'primary',
      onConfirm: async () => {
        try {
          setBatchActionLoading(true);
          const res = await publishCard(cardId);
          if (res?.success) {
            showSuccess('Đã phát hành thiệp thành công!');
            setConfirmState(null);
            setCardsReloadKey((k) => k + 1);
          }
        } catch (err) {
          showError(parseAdminError(err, 'Lỗi khi phát hành thiệp').message);
        } finally {
          setBatchActionLoading(false);
        }
      },
    });
  };

  const handleConfirmRevokeCard = async (reason) => {
    if (!revokeCardId) return;
    try {
      setBatchActionLoading(true);
      const res = await revokeCard(revokeCardId, reason.trim());
      if (res?.success) {
        showSuccess('Đã thu hồi thiệp thành công!');
        setRevokeCardId(null);
        setCardsReloadKey((k) => k + 1);
      }
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi khi thu hồi thiệp').message);
    } finally {
      setBatchActionLoading(false);
    }
  };

  const handleResendEmail = (cardId) => {
    setConfirmState({
      title: 'Gửi lại email thông báo',
      message: 'Gửi lại email thông báo thiệp cho khách này?',
      confirmText: 'Gửi lại email',
      variant: 'primary',
      onConfirm: async () => {
        try {
          setBatchActionLoading(true);
          const res = await resendCardEmail(cardId);
          if (res?.success) {
            showSuccess('Đã kích hoạt gửi lại email thành công!');
            setConfirmState(null);
            setCardsReloadKey((k) => k + 1);
          }
        } catch (err) {
          showError(parseAdminError(err, 'Lỗi gửi lại email').message);
        } finally {
          setBatchActionLoading(false);
        }
      },
    });
  };

  if (loading && !albumData) {
    return <LoadingState message="Đang tải Album..." />;
  }

  if (error || !albumData) {
    return (
      <div>
        <div style={{ marginBottom: '14px' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/admin/souvenirs')}
          >
            <ArrowLeft size={16} /> Quay lại danh sách
          </button>
        </div>
        <ErrorState
          title="Không thể tải thông tin Album"
          message={error || 'Không tìm thấy Album'}
          onRetry={() => setAlbumReloadKey((k) => k + 1)}
        />
      </div>
    );
  }

  const { album, photo_stats, customer_count } = albumData;
  const tour = album.tour_id || {};
  const departure = album.departure_id || {};

  return (
    <div>
      <AdminPageHeader
        title={album.title}
        subtitle={`Tour: ${tour.title || tour.name} (${tour.code}) · Khởi hành: ${
          departure.start_datetime ? new Date(departure.start_datetime).toLocaleDateString('vi-VN') : ''
        } · ${customer_count} khách`}
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/admin/souvenirs')}
            >
              <ArrowLeft size={15} /> Danh sách đợt
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setAlbumReloadKey((k) => k + 1);
                if (activeTab === 'photos') setPhotosReloadKey((k) => k + 1);
                if (activeTab === 'customers') setCustomersReloadKey((k) => k + 1);
                if (activeTab === 'cards') setCardsReloadKey((k) => k + 1);
              }}
            >
              <RefreshCw size={14} /> Làm mới
            </button>
          </>
        }
      />

      {/* Stats Cards */}
      <AdminSummaryCards
        ariaLabel="Thống kê kho ảnh Album"
        items={[
          { key: 'total', label: 'Tổng số ảnh', value: photo_stats.TOTAL, icon: Image, tone: 'neutral' },
          { key: 'group', label: 'Ảnh tập thể đoàn', value: photo_stats.GROUP, icon: Users, tone: 'primary' },
          {
            key: 'location',
            label: 'Địa điểm & Hoạt động',
            value: photo_stats.LOCATION + photo_stats.ACTIVITY,
            icon: MapPin,
            tone: 'success',
          },
          { key: 'personal', label: 'Ảnh riêng khách hàng', value: photo_stats.PERSONAL, icon: User, tone: 'info' },
        ]}
      />

      {/* Tabs Menu */}
      <div className="admin-tabs" style={{ marginBottom: '20px' }}>
        {[
          { key: 'photos', label: 'Kho Ảnh Album', Icon: Camera },
          { key: 'customers', label: 'Gắn Ảnh Hành Khách', Icon: Users },
          { key: 'cards', label: 'Quản Lý Thiệp Điện Tử', Icon: CreditCard },
        ].map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            className={`admin-tab-btn admin-row-gap-sm ${activeTab === key ? 'is-active' : ''}`}
            onClick={() => setActiveTab(key)}
          >
            <Icon size={16} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {activeTab === 'photos' && (
        <div>
          <PhotoUploader
            albumId={albumId}
            onUploaded={() => {
              setAlbumReloadKey((k) => k + 1);
              setPhotosReloadKey((k) => k + 1);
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
          onRevokeCard={(id) => setRevokeCardId(id)}
          onResendEmail={handleResendEmail}
        />
      )}

      {previewCardId && (
        <CardPreviewModal show cardId={previewCardId} onClose={() => setPreviewCardId(null)} />
      )}

      {editingCard && (
        <CardEditModal
          show
          card={editingCard}
          albumId={albumId}
          onClose={() => setEditingCard(null)}
          onSuccess={() => {
            setEditingCard(null);
            setCardsReloadKey((k) => k + 1);
          }}
        />
      )}

      {assigningCustomer && (
        <AssignPhotoModal
          show
          customer={assigningCustomer}
          albumId={albumId}
          onClose={() => setAssigningCustomer(null)}
          onUpdated={() => {
            setCustomersReloadKey((k) => k + 1);
            setAlbumReloadKey((k) => k + 1);
          }}
        />
      )}

      <ConfirmDialog
        show={Boolean(confirmState)}
        title={confirmState?.title || 'Xác nhận'}
        message={confirmState?.message || ''}
        confirmText={confirmState?.confirmText || 'Xác nhận'}
        variant={confirmState?.variant || 'primary'}
        loading={batchActionLoading}
        onConfirm={() => confirmState?.onConfirm?.()}
        onCancel={() => !batchActionLoading && setConfirmState(null)}
      />

      <ReasonDialog
        show={Boolean(revokeCardId)}
        title="Thu hồi thiệp điện tử"
        description="Nhập lý do thu hồi thiệp này (bắt buộc). Thiệp đã thu hồi sẽ ngừng hiển thị với khách hàng."
        label="Lý do thu hồi"
        minLength={1}
        required
        confirmText="Thu hồi thiệp"
        variant="danger"
        loading={batchActionLoading}
        onConfirm={handleConfirmRevokeCard}
        onClose={() => !batchActionLoading && setRevokeCardId(null)}
      />
    </div>
  );
}

export default AlbumManage;
