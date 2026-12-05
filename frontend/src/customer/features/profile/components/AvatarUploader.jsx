import { useRef } from 'react';
import { Button, Spinner } from 'react-bootstrap';
import { User as UserIcon, Camera } from 'lucide-react';

/**
 * Component hiển thị và tải lên ảnh đại diện khách hàng (tách từ UserProfilePage - MED-03)
 */
export default function AvatarUploader({
  user,
  avatarPreview,
  hasPendingFile,
  uploading,
  onSelectFile,
  onConfirmUpload,
  onCancelUpload,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onSelectFile(file);
    e.target.value = '';
  };

  const displayUrl = avatarPreview || user?.avatar_url;

  return (
    <div className="text-center pb-3 border-bottom mb-3">
      <div className="position-relative d-inline-block mb-3">
        {displayUrl ? (
          <img
            src={displayUrl}
            alt="Avatar"
            className="rounded-circle object-fit-cover shadow-sm"
            style={{
              width: '90px',
              height: '90px',
              border: hasPendingFile ? '3px solid #ea580c' : '3px solid #f1f5f9',
            }}
          />
        ) : (
          <div
            className="rounded-circle d-flex align-items-center justify-content-center shadow-sm"
            style={{
              width: '90px',
              height: '90px',
              backgroundColor: '#eff6ff',
              color: '#0066cc',
              border: '3px solid #f1f5f9',
            }}
          >
            <UserIcon size={40} />
          </div>
        )}

        <button
          type="button"
          className="position-absolute bottom-0 end-0 btn btn-sm btn-light rounded-circle shadow-sm d-flex align-items-center justify-content-center"
          style={{ width: '32px', height: '32px', padding: 0 }}
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          title="Chọn ảnh đại diện mới"
        >
          {uploading ? <Spinner size="sm" animation="border" /> : <Camera size={16} color="#0066cc" />}
        </button>

        <input
          type="file"
          ref={fileInputRef}
          className="d-none"
          accept="image/*"
          onChange={handleFileChange}
        />
      </div>

      {hasPendingFile && (
        <div className="d-flex justify-content-center gap-2 mb-3">
          <Button
            size="sm"
            variant="primary"
            onClick={onConfirmUpload}
            disabled={uploading}
            style={{
              backgroundColor: '#ea580c',
              borderColor: '#ea580c',
              fontSize: '12px',
              padding: '4px 12px',
              borderRadius: '6px',
            }}
          >
            {uploading ? (
              <>
                <Spinner size="sm" animation="border" className="me-1" /> Đang tải...
              </>
            ) : (
              'Xác nhận ảnh'
            )}
          </Button>
          <Button
            size="sm"
            variant="outline-secondary"
            onClick={onCancelUpload}
            disabled={uploading}
            style={{ fontSize: '12px', padding: '4px 10px', borderRadius: '6px' }}
          >
            Hủy
          </Button>
        </div>
      )}

      <h5 className="mb-1" style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b' }}>
        {user?.full_name}
      </h5>
      <p className="text-muted mb-0" style={{ fontSize: '13px' }}>
        {user?.email}
      </p>
    </div>
  );
}
