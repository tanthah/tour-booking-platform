import { useState, useRef, useContext } from 'react';
import { X, Plus, Info } from 'lucide-react';
import axiosAdmin from '../lib/api-client';
import { getErrorMessage } from '../lib/error-handler';
import { AdminFeedbackContext } from '../context/feedbackContext';

/**
 * ImageUploader — Upload ảnh lên Cloudinary qua Backend API.
 * Đã thay toàn bộ hộp thoại trình duyệt sang hệ thống feedback chung / thông báo lỗi inline.
 */
const ImageUploader = ({
  value,
  onChange,
  multiple = false,
  images = [],
  publicIds = [],
  onImagesChange,
  maxBatch = 5,
  folder = '',
  onError,
}) => {
  const [uploading, setUploading] = useState(false);
  const [uploadCount, setUploadCount] = useState(0);
  const [localError, setLocalError] = useState('');
  const fileInputRef = useRef(null);
  const feedback = useContext(AdminFeedbackContext);

  const reportError = (msg) => {
    setLocalError(msg);
    if (typeof onError === 'function') {
      onError(msg);
    } else if (feedback?.showError) {
      feedback.showError(msg);
    }
  };

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setLocalError('');

    if (multiple && files.length > maxBatch) {
      reportError(
        `Bạn chỉ có thể chọn tải lên tối đa ${maxBatch} ảnh trong 1 lần. Vui lòng chọn lại.`
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    try {
      setUploading(true);
      setUploadCount(files.length);

      const uploadParams = folder ? { folder } : undefined;

      if (multiple) {
        const formData = new FormData();
        files.forEach((file) => formData.append('images', file));
        const res = await axiosAdmin.post('/upload/images', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          params: uploadParams,
        });
        if (res?.success && res.data) {
          const newUrls = res.data.map((item) => item.url);
          const newPublicIds = res.data.map((item) => item.public_id || '');
          const paddedOldIds = images.map((_, i) => publicIds[i] || '');
          onImagesChange?.([...images, ...newUrls], [...paddedOldIds, ...newPublicIds]);
        }
      } else {
        const formData = new FormData();
        formData.append('image', files[0]);
        const res = await axiosAdmin.post('/upload/image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          params: uploadParams,
        });
        if (res?.success && res.data) {
          onChange?.(res.data.url, res.data.public_id || '');
        }
      }
    } catch (err) {
      reportError(getErrorMessage(err, 'Lỗi khi tải ảnh lên. Vui lòng thử lại.'));
    } finally {
      setUploading(false);
      setUploadCount(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveSingle = () => {
    onChange?.('', '');
  };

  const handleRemoveFromList = (index) => {
    const updatedUrls = images.filter((_, i) => i !== index);
    const updatedIds = images
      .map((_, i) => publicIds[i] || '')
      .filter((_, i) => i !== index);
    onImagesChange?.(updatedUrls, updatedIds);
  };

  return (
    <div className="admin-image-uploader">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={multiple}
        onChange={handleUpload}
        className="admin-visually-hidden-input"
      />

      {!multiple && (
        <div className="img-upload-area">
          {value ? (
            <div className="img-preview-wrapper">
              <img src={value} alt="Ảnh xem trước" className="img-preview" />
              <button
                type="button"
                className="img-remove-btn"
                onClick={handleRemoveSingle}
                aria-label="Xóa ảnh"
                title="Xóa ảnh"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="img-add-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              aria-label="Tải ảnh lên"
              title="Tải ảnh lên"
            >
              {uploading ? (
                <span className="img-uploading-text">Đang tải...</span>
              ) : (
                <Plus size={28} aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      )}

      {multiple && (
        <div>
          <div className="img-upload-hint">
            <Info size={14} aria-hidden="true" />
            <span>
              Giữ phím <strong>Ctrl</strong> (hoặc <strong>Shift</strong>) để chọn cùng lúc tối đa{' '}
              {maxBatch} ảnh từ máy tính.
            </span>
          </div>
          <div className="img-gallery-grid">
            {images.map((url, idx) => (
              <div key={idx} className="img-preview-wrapper">
                <img src={url} alt={`Ảnh thư viện ${idx + 1}`} className="img-preview" />
                <button
                  type="button"
                  className="img-remove-btn"
                  onClick={() => handleRemoveFromList(idx)}
                  aria-label={`Xóa ảnh ${idx + 1}`}
                  title="Xóa ảnh"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="img-add-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              title={`Chọn cùng lúc tối đa ${maxBatch} ảnh`}
              aria-label={`Chọn cùng lúc tối đa ${maxBatch} ảnh`}
            >
              {uploading ? (
                <span className="img-uploading-text">Đang tải {uploadCount} ảnh...</span>
              ) : (
                <div className="img-add-multi">
                  <Plus size={24} aria-hidden="true" />
                  <span className="img-add-multi-label">+ {maxBatch} ảnh</span>
                </div>
              )}
            </button>
          </div>
        </div>
      )}

      {localError && (
        <div className="img-upload-error" role="alert">
          {localError}
        </div>
      )}
    </div>
  );
};

export default ImageUploader;
