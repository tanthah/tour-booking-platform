import { useState } from 'react';
import { Upload } from 'lucide-react';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { uploadAlbumPhotos } from '../api/albums.api';

function PhotoUploader({ albumId, onUploaded }) {
  const [uploadFiles, setUploadFiles] = useState([]);
  const [uploadCategory, setUploadCategory] = useState('GROUP');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (uploadFiles.length === 0) {
      window.alert('Vui lòng chọn ít nhất 1 ảnh');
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
        window.alert(`Tải lên thành công ${res.data.total_uploaded} ảnh!`);
        setUploadFiles([]);
        setUploadCaption('');
        if (onUploaded) onUploaded();
      }
    } catch (err) {
      window.alert(err?.response?.data?.message || err?.message || 'Lỗi khi tải ảnh lên');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Can perform={PERMISSIONS.SOUVENIR_PHOTO_UPLOAD}>
      <div
        style={{
          backgroundColor: '#fff',
          borderRadius: '12px',
          padding: '18px 20px',
          border: '1px solid #e2e8f0',
          marginBottom: '20px',
        }}
      >
        <h4 style={{ margin: '0 0 12px', fontSize: '0.938rem', fontWeight: 600, color: '#1e293b' }}>
          📤 Tải ảnh lên Album (Tối đa 20 ảnh/lần, 10MB/ảnh)
        </h4>
        <form
          onSubmit={handleUploadSubmit}
          style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'flex-end' }}
        >
          <div style={{ flex: '1 1 250px' }}>
            <label style={{ display: 'block', fontSize: '0.813rem', fontWeight: 500, color: '#475569', marginBottom: '6px' }}>
              Chọn tệp ảnh (JPEG, PNG, WebP)
            </label>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setUploadFiles(Array.from(e.target.files || []))}
              style={{ width: '100%', fontSize: '0.875rem' }}
            />
          </div>

          <div style={{ width: '180px' }}>
            <label style={{ display: 'block', fontSize: '0.813rem', fontWeight: 500, color: '#475569', marginBottom: '6px' }}>
              Phân loại ảnh
            </label>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
            >
              <option value="GROUP">Ảnh chung cả đoàn</option>
              <option value="LOCATION">Địa điểm tham quan</option>
              <option value="ACTIVITY">Hoạt động trải nghiệm</option>
              <option value="PERSONAL">Ảnh riêng hành khách</option>
            </select>
          </div>

          <div style={{ flex: '1 1 200px' }}>
            <label style={{ display: 'block', fontSize: '0.813rem', fontWeight: 500, color: '#475569', marginBottom: '6px' }}>
              Chú thích chung (Tùy chọn)
            </label>
            <input
              type="text"
              placeholder="Ví dụ: Cả đoàn chụp tại Đỉnh Fansipan"
              value={uploadCaption}
              onChange={(e) => setUploadCaption(e.target.value)}
              style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
            />
          </div>

          <button
            type="submit"
            disabled={uploading || uploadFiles.length === 0}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 18px',
              borderRadius: '6px',
              backgroundColor: '#2563eb',
              color: '#fff',
              border: 'none',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
            }}
          >
            <Upload size={16} />
            {uploading ? 'Đang tải lên...' : `Tải lên (${uploadFiles.length})`}
          </button>
        </form>
      </div>
    </Can>
  );
}

export default PhotoUploader;
