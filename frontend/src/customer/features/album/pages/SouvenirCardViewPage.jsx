import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Container, Spinner, Alert, Button } from 'react-bootstrap';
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

function SouvenirCardViewPage() {
  const { identifier } = useParams();
  const navigate = useNavigate();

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
      window.alert(err?.message || 'Lỗi khi tải ảnh');
    }
  };

  const handleDownloadZip = async () => {
    try {
      setDownloadingZip(true);
      await downloadPersonalAlbumZip(identifier);
    } catch (err) {
      window.alert(err?.message || 'Lỗi khi nén tải bộ ảnh ZIP');
    } finally {
      setDownloadingZip(false);
    }
  };

  if (loading) {
    return (
      <div
        className="d-flex flex-column justify-content-center align-items-center py-5"
        style={{ minHeight: '60vh' }}
      >
        <Spinner animation="border" style={{ color: '#ea580c' }} />
        <div className="mt-3 text-muted fw-semibold">Đang chuẩn bị thiệp kỷ niệm của bạn...</div>
      </div>
    );
  }

  if (error || !cardData) {
    return (
      <Container className="py-5 text-center">
        <Alert variant="danger" className="mx-auto" style={{ maxWidth: '540px' }}>
          <h5>Không thể truy cập thiệp kỷ niệm</h5>
          <p className="mb-3">{error || 'Thiệp không tồn tại hoặc bạn không có quyền xem.'}</p>
          <Button as={Link} to="/ho-so-ca-nhan?tab=souvenirs" variant="outline-danger" size="sm">
            Quay lại danh sách thiệp của tôi
          </Button>
        </Alert>
      </Container>
    );
  }

  const { card } = cardData;

  return (
    <div style={{ backgroundColor: '#f8fafc', minHeight: '100vh', paddingBottom: '80px' }}>
      <div
        style={{
          backgroundColor: '#fff',
          borderBottom: '1px solid #e2e8f0',
          padding: '12px 0',
          position: 'sticky',
          top: '72px',
          zIndex: 100,
        }}
      >
        <Container className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <button
            onClick={() => navigate('/ho-so-ca-nhan?tab=souvenirs')}
            style={{
              background: 'none',
              border: 'none',
              color: '#ea580c',
              fontWeight: 600,
              fontSize: '14px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            <ArrowLeft size={18} /> Danh sách thiệp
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
