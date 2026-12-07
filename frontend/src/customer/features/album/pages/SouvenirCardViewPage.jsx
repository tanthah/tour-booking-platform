import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container } from 'react-bootstrap';
import { ArrowLeft } from 'lucide-react';
import {
  getMyCardDetail,
  getPhotoDownload,
  downloadPersonalAlbumZip,
} from '../api/album.api';
import EcardViewer from '../components/EcardViewer';
import PersonalPhotoGrid from '../components/PersonalPhotoGrid';
import PhotoLightbox from '../components/PhotoLightbox';
import DownloadButton from '../components/DownloadButton';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';
import LoadingState from '../../../shared/components/LoadingState';
import ErrorState from '../../../shared/components/ErrorState';
import { useCustomerFeedback } from '../../../shared/hooks/useCustomerFeedback';

function SouvenirCardViewPage() {
  const { identifier } = useParams();
  const navigate = useNavigate();
  const { showError } = useCustomerFeedback();

  const [loading, setLoading] = useState(true);
  const [cardData, setCardData] = useState(null);
  const [error, setError] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const [downloadingZip, setDownloadingZip] = useState(false);

  useEffect(() => {
    if (!identifier) return;
    let active = true;

    const fetchDetail = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getMyCardDetail(identifier);
        if (active && res?.success) {
          setCardData(res.data);
        }
      } catch (err) {
        if (active) setError(err?.message || 'Không thể mở thiệp kỷ niệm này.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchDetail();
    return () => {
      active = false;
    };
  }, [identifier]);

  const personalPhotos = cardData?.personal_photos || [];
  const lightboxPhoto = lightboxIndex >= 0 ? personalPhotos[lightboxIndex] || null : null;

  const closeLightbox = useCallback(() => setLightboxIndex(-1), []);
  const prevPhoto = useCallback(() => {
    if (personalPhotos.length <= 1) return;
    setLightboxIndex((prev) => (prev - 1 + personalPhotos.length) % personalPhotos.length);
  }, [personalPhotos.length]);
  const nextPhoto = useCallback(() => {
    if (personalPhotos.length <= 1) return;
    setLightboxIndex((prev) => (prev + 1) % personalPhotos.length);
  }, [personalPhotos.length]);

  const handleDownloadSingle = async (e, photo) => {
    e.stopPropagation();
    try {
      const res = await getPhotoDownload(photo._id);
      if (res?.success && res.data?.download_url) {
        const a = document.createElement('a');
        a.href = res.data.download_url;
        a.download = res.data.filename || `photo_${photo._id}.jpg`;
        a.target = '_blank';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } catch (err) {
      showError(err?.message || 'Lỗi khi tải ảnh. Vui lòng thử lại.');
    }
  };

  const handleDownloadZip = async () => {
    try {
      setDownloadingZip(true);
      await downloadPersonalAlbumZip(identifier);
    } catch (err) {
      showError(err?.message || 'Lỗi khi nén tải bộ ảnh ZIP. Vui lòng thử lại.');
    } finally {
      setDownloadingZip(false);
    }
  };

  if (loading) {
    return <LoadingState message="Đang chuẩn bị thiệp kỷ niệm của bạn..." minHeight="60vh" />;
  }

  if (error || !cardData) {
    return (
      <Container className="py-5">
        <ErrorState
          title="Không thể truy cập thiệp kỷ niệm"
          message={error || 'Thiệp không tồn tại hoặc bạn không có quyền xem.'}
          actionTo="/ho-so-ca-nhan?tab=souvenirs"
          actionLabel="Quay lại danh sách thiệp của tôi"
        />
      </Container>
    );
  }

  const { card } = cardData;

  return (
    <div style={{ backgroundColor: 'var(--cust-bg-page)', minHeight: '100vh', paddingTop: '16px', paddingBottom: '80px' }}>
      <CustomerBreadcrumb
        items={[
          { label: 'Hồ sơ cá nhân', to: '/ho-so-ca-nhan' },
          { label: 'Thiệp kỷ niệm', to: '/ho-so-ca-nhan?tab=souvenirs' },
          { label: card?.tour_info?.tour_name || 'Chi tiết thiệp' },
        ]}
      />

      <div
        style={{
          backgroundColor: 'var(--cust-surface)',
          borderBottom: '1px solid var(--cust-border)',
          padding: '12px 0',
          position: 'sticky',
          top: 'var(--cust-sticky-offset)',
          zIndex: 'var(--cust-z-sticky)',
        }}
      >
        <Container className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate('/ho-so-ca-nhan?tab=souvenirs')}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--cust-primary-text)',
              fontWeight: 600,
              fontSize: '0.875rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            <ArrowLeft size={18} aria-hidden="true" /> Danh sách thiệp
          </button>

          {card.allow_download && personalPhotos.length > 0 && (
            <DownloadButton onClick={handleDownloadZip} downloading={downloadingZip} />
          )}
        </Container>
      </div>

      <Container className="py-4">
        <EcardViewer card={card} />

        <PersonalPhotoGrid
          photos={personalPhotos}
          allowDownload={card.allow_download}
          onOpenLightbox={(_photo, idx) => setLightboxIndex(idx)}
          onDownloadPhoto={handleDownloadSingle}
        />
      </Container>

      <PhotoLightbox
        photo={lightboxPhoto}
        index={lightboxIndex}
        total={personalPhotos.length}
        allowDownload={card.allow_download}
        onClose={closeLightbox}
        onPrev={prevPhoto}
        onNext={nextPhoto}
        onDownload={handleDownloadSingle}
      />
    </div>
  );
}

export default SouvenirCardViewPage;
