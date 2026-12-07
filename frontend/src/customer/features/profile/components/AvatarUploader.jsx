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
            alt={`Ảnh đại diện ${user?.full_name || 'tài khoản'}`}
            className="rounded-circle object-fit-cover shadow-sm"
            style={{
              width: '88px',
              height: '88px',
              border: hasPendingFile ? '3px solid var(--cust-primary)' : '3px solid var(--cust-border-subtle)',
            }}
          />
        ) : (
          <div
            className="rounded-circle d-flex align-items-center justify-content-center shadow-sm"
            style={{
              width: '88px',
              height: '88px',
              backgroundColor: 'var(--cust-primary)',
              color: 'var(--cust-on-primary)',
              fontWeight: 700,
              fontSize: '1.75rem',
            }}
            aria-hidden="true"
          >
            {user?.full_name?.charAt(0)?.toUpperCase() || <UserIcon size={36} />}
          </div>
        )}

        <button
          type="button"
          className="position-absolute bottom-0 end-0 btn btn-sm btn-secondary rounded-circle shadow-sm d-flex align-items-center justify-content-center"
          style={{ width: '32px', height: '32px', minHeight: '32px', padding: 0 }}
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          title="Chọn ảnh đại diện mới"
          aria-label="Chọn ảnh đại diện mới"
        >
          {uploading ? <Spinner size="sm" animation="border" /> : <Camera size={15} style={{ color: 'var(--cust-primary-text)' }} aria-hidden="true" />}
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
          >
            Hủy
          </Button>
        </div>
      )}

      <h5 className="mb-1" style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--cust-text)' }}>
        {user?.full_name}
      </h5>
      <p className="text-muted mb-0" style={{ fontSize: '0.8125rem' }}>
        {user?.email}
      </p>
    </div>
  );
}
