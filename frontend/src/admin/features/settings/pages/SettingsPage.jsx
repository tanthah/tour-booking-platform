import { useState, useEffect, useRef } from 'react';
import { Save, Volume2, Upload, RotateCcw } from 'lucide-react';
import { Form, Row, Col, Card } from 'react-bootstrap';
import settingsApi from '../api/settings.api';
import { parseAdminError, getErrorMessage } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import {
  AdminPageHeader,
  ErrorState,
  GlobalAlert,
  ImageUploader,
  LoadingState,
  StatusBadge,
} from '../../../shared/components';
import {
  DEFAULT_NOTIFICATION_SOUND_URL,
  playNotificationSound,
  setCustomNotificationSoundUrl,
} from '../../../../shared/components/toast';

/**
 * SettingsPage — Quản lý cài đặt chung (Header, Footer, Logo, Contact).
 */
function SettingsPage() {
  const { showSuccess, showError } = useAdminFeedback();

  const [formData, setFormData] = useState({
    logo_url: '',
    logo_public_id: '',
    phone: '',
    email: '',
    address: '',
    facebook_url: '',
    instagram_url: '',
    youtube_url: '',
    notification_sound_url: '',
    notification_sound_public_id: '',
  });
  const [saving, setSaving] = useState(false);
  const [uploadingSound, setUploadingSound] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [saveError, setSaveError] = useState('');
  const soundInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    const fetchSettings = async () => {
      try {
        setFetching(true);
        setLoadError(null);
        const res = await settingsApi.getPublicSettings();
        if (active && res?.data) {
          setFormData({
            logo_url: res.data.logo_url || '',
            logo_public_id: res.data.logo_public_id || '',
            phone: res.data.phone || '',
            email: res.data.email || '',
            address: res.data.address || '',
            facebook_url: res.data.facebook_url || '',
            instagram_url: res.data.instagram_url || '',
            youtube_url: res.data.youtube_url || '',
            notification_sound_url: res.data.notification_sound_url || '',
            notification_sound_public_id: res.data.notification_sound_public_id || '',
          });
          setCustomNotificationSoundUrl(res.data.notification_sound_url || '');
        }
      } catch (err) {
        if (active) setLoadError(parseAdminError(err, 'Không thể tải dữ liệu cài đặt'));
      } finally {
        if (active) setFetching(false);
      }
    };
    fetchSettings();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const handleRetryLoad = () => setReloadKey((k) => k + 1);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageUpload = (url, publicId) => {
    setFormData((prev) => ({ ...prev, logo_url: url, logo_public_id: publicId || '' }));
  };

  const handleSoundFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showError('File âm thanh tối đa 2MB (hỗ trợ MP3, WAV, OGG).');
      e.target.value = '';
      return;
    }
    try {
      setUploadingSound(true);
      const res = await settingsApi.uploadNotificationSound(file);
      const uploadedUrl = res?.data?.url || '';
      const uploadedPublicId = res?.data?.public_id || '';
      if (!uploadedUrl) {
        throw new Error('Không nhận được đường dẫn âm thanh sau khi tải lên.');
      }
      setFormData((prev) => ({
        ...prev,
        notification_sound_url: uploadedUrl,
        notification_sound_public_id: uploadedPublicId,
      }));
      showSuccess('Đã tải file âm thanh mới. Hãy nhấn "Lưu thay đổi" để áp dụng.');
    } catch (err) {
      showError(getErrorMessage(err, 'Không thể tải file âm thanh lên.'));
    } finally {
      setUploadingSound(false);
      e.target.value = '';
    }
  };

  const handleResetDefaultSound = () => {
    setFormData((prev) => ({
      ...prev,
      notification_sound_url: '',
      notification_sound_public_id: '',
    }));
  };

  const handlePreviewSound = () => {
    const targetUrl = formData.notification_sound_url || DEFAULT_NOTIFICATION_SOUND_URL;
    playNotificationSound('admin', { force: true, customUrl: targetUrl });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaveError('');
    try {
      setSaving(true);
      await settingsApi.updateSettings(formData);
      setCustomNotificationSoundUrl(formData.notification_sound_url || '');
      showSuccess('Cập nhật cài đặt thành công.');
    } catch (err) {
      const msg = getErrorMessage(err, 'Cập nhật cài đặt thất bại. Vui lòng kiểm tra lại.');
      setSaveError(msg);
      showError(msg);
    } finally {
      setSaving(false);
    }
  };

  if (fetching) {
    return (
      <div className="card">
        <LoadingState message="Đang tải dữ liệu cài đặt..." />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="card">
        <ErrorState error={loadError} onRetry={handleRetryLoad} />
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        title="Cài đặt chung"
        subtitle="Cấu hình logo, thông tin liên hệ và liên kết mạng xã hội hiển thị trên website"
      />

      {saveError && (
        <GlobalAlert
          variant="danger"
          message={saveError}
          onClose={() => setSaveError('')}
        />
      )}

      <Form onSubmit={handleSubmit}>
        <Row>
          <Col md={4}>
            <Card className="mb-4">
              <Card.Header className="fw-semibold">Logo Website</Card.Header>
              <Card.Body>
                <Form.Group className="mb-3">
                  <Form.Label>Logo</Form.Label>
                  <ImageUploader
                    folder="settings"
                    value={formData.logo_url}
                    onChange={handleImageUpload}
                  />
                  <Form.Text className="text-muted">
                    Sử dụng ảnh hình vuông hoặc tỷ lệ ngang ngắn.
                  </Form.Text>
                </Form.Group>
              </Card.Body>
            </Card>

            <Card className="mb-4">
              <Card.Header className="fw-semibold d-flex align-items-center justify-content-between">
                <span>Âm thanh thông báo</span>
                <StatusBadge tone={formData.notification_sound_url ? 'primary' : 'neutral'}>
                  {formData.notification_sound_url ? 'Tùy chỉnh' : 'Mặc định'}
                </StatusBadge>
              </Card.Header>
              <Card.Body className="admin-stack-sm">
                <p className="admin-field-hint mb-0">
                  Dùng cho thông báo realtime trên website khách hàng và trang quản trị (MP3, WAV, OGG ≤ 2MB).
                </p>
                <input
                  ref={soundInputRef}
                  type="file"
                  accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/webm"
                  className="admin-visually-hidden-input"
                  onChange={handleSoundFileChange}
                />
                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handlePreviewSound}
                  >
                    <Volume2 size={14} aria-hidden="true" />
                    <span>Nghe thử</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    disabled={uploadingSound}
                    onClick={() => soundInputRef.current?.click()}
                  >
                    <Upload size={14} aria-hidden="true" />
                    <span>{uploadingSound ? 'Đang tải...' : 'Tải âm thanh mới'}</span>
                  </button>
                  {formData.notification_sound_url && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleResetDefaultSound}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>Mặc định</span>
                    </button>
                  )}
                </div>
              </Card.Body>
            </Card>
          </Col>

          <Col md={8}>
            <Card className="mb-4">
              <Card.Header className="fw-semibold">Thông tin liên hệ (Header &amp; Footer)</Card.Header>
              <Card.Body>
                <Form.Group className="mb-3">
                  <Form.Label>Số điện thoại</Form.Label>
                  <Form.Control
                    type="text"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="VD: 0987654321"
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="VD: contact@tourgo.vn"
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Địa chỉ</Form.Label>
                  <Form.Control
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Địa chỉ văn phòng"
                  />
                </Form.Group>
              </Card.Body>
            </Card>

            <Card className="mb-4">
              <Card.Header className="fw-semibold">Mạng xã hội (Footer)</Card.Header>
              <Card.Body>
                <Form.Group className="mb-3">
                  <Form.Label>Link Facebook</Form.Label>
                  <Form.Control
                    type="text"
                    name="facebook_url"
                    value={formData.facebook_url}
                    onChange={handleChange}
                    placeholder="https://facebook.com/..."
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Link Instagram</Form.Label>
                  <Form.Control
                    type="text"
                    name="instagram_url"
                    value={formData.instagram_url}
                    onChange={handleChange}
                    placeholder="https://instagram.com/..."
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Link YouTube</Form.Label>
                  <Form.Control
                    type="text"
                    name="youtube_url"
                    value={formData.youtube_url}
                    onChange={handleChange}
                    placeholder="https://youtube.com/..."
                  />
                </Form.Group>
              </Card.Body>
            </Card>

            <div className="d-flex justify-content-end mb-4">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={16} aria-hidden="true" />
                <span>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
              </button>
            </div>
          </Col>
        </Row>
      </Form>
    </div>
  );
}

export default SettingsPage;
