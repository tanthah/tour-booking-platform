import { useState } from 'react';
import { Upload } from 'lucide-react';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { uploadAlbumPhotos } from '../api/albums.api';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

function PhotoUploader({ albumId, onUploaded }) {
  const { showSuccess, showError, showWarning } = useAdminFeedback();

  const [uploadFiles, setUploadFiles] = useState([]);
  const [uploadCategory, setUploadCategory] = useState('GROUP');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (uploadFiles.length === 0) {
      showWarning('Vui lòng chọn ít nhất 1 ảnh');
      return;
    }

    const formData = new FormData();
    for (const file of uploadFiles) {
      formData.append('photos', file);
    }
    formData.append('category', uploadCategory);
    formData.append('caption', uploadCaption);

    try {
      setUploading(true);
      const res = await uploadAlbumPhotos(albumId, formData);
      if (res?.success) {
        showSuccess(`Tải lên thành công ${res.data.total_uploaded} ảnh!`);
        setUploadFiles([]);
        setUploadCaption('');
        if (onUploaded) onUploaded();
      }
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi khi tải ảnh lên').message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Can perform={PERMISSIONS.SOUVENIR_PHOTO_UPLOAD}>
      <div className="card" style={{ marginBottom: '20px' }}>
        <h4 className="admin-card-title" style={{ marginBottom: '12px' }}>
          <Upload size={16} className="admin-text-primary" />
          <span>Tải ảnh lên Album (Tối đa 20 ảnh/lần, 10MB/ảnh)</span>
        </h4>
        <form
          onSubmit={handleUploadSubmit}
          style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'flex-end' }}
        >
          <div style={{ flex: '1 1 250px' }}>
            <label className="form-label">Chọn tệp ảnh (JPEG, PNG, WebP)</label>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="form-control"
              onChange={(e) => setUploadFiles(Array.from(e.target.files || []))}
            />
          </div>

          <div style={{ width: '190px' }}>
            <label className="form-label">Phân loại ảnh</label>
            <select
              className="form-control"
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
            >
              <option value="GROUP">Ảnh chung cả đoàn</option>
              <option value="LOCATION">Địa điểm tham quan</option>
              <option value="ACTIVITY">Hoạt động trải nghiệm</option>
              <option value="PERSONAL">Ảnh riêng hành khách</option>
            </select>
          </div>

          <div style={{ flex: '1 1 200px' }}>
            <label className="form-label">Chú thích chung (Tùy chọn)</label>
            <input
              type="text"
              className="form-control"
              placeholder="Ví dụ: Cả đoàn chụp tại Đỉnh Fansipan"
              value={uploadCaption}
              onChange={(e) => setUploadCaption(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={uploading || uploadFiles.length === 0}
          >
            <Upload size={16} />
            <span>{uploading ? 'Đang tải lên...' : `Tải lên (${uploadFiles.length})`}</span>
          </button>
        </form>
      </div>
    </Can>
  );
}

export default PhotoUploader;
