import { useRef, useEffect } from 'react';
import { Camera, X } from 'lucide-react';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const FilePreviewThumb = ({ file, disabled, onRemove }) => {
  const imgRef = useRef(null);

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    if (imgRef.current) {
      imgRef.current.src = objectUrl;
    }
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  return (
    <div
      className="position-relative border rounded-3 overflow-hidden bg-white"
      style={{ width: '74px', height: '74px', flexShrink: 0 }}
    >
      <img
        ref={imgRef}
        alt={file.name || 'Ảnh đánh giá'}
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
      {!disabled && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Xóa ảnh đã chọn"
          className="btn btn-dark btn-sm p-0 d-inline-flex align-items-center justify-content-center position-absolute"
          style={{
            top: '3px',
            right: '3px',
            width: '20px',
            height: '20px',
            borderRadius: '50%',
            opacity: 0.85,
          }}
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
};

/**
 * Bộ chọn ảnh cho form gửi đánh giá của khách hàng (tối đa 5 ảnh, mỗi ảnh <= 5MB)
 * Chỉ tạo preview cục bộ, ảnh được tải lên tour-booking/reviews khi bấm Gửi đánh giá.
 */
const ReviewImagePicker = ({
  files = [],
  onChange,
  disabled = false,
  maxFiles = 5,
  onError,
}) => {
  const inputRef = useRef(null);

  const handleSelectFiles = (e) => {
    const selected = Array.from(e.target.files || []);
    if (inputRef.current) inputRef.current.value = '';
    if (selected.length === 0) return;

    for (const file of selected) {
      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        onError?.('Chỉ hỗ trợ ảnh định dạng JPEG, PNG hoặc WebP.');
        return;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        onError?.(`Ảnh "${file.name}" vượt quá dung lượng tối đa 5MB.`);
        return;
      }
    }

    if (files.length + selected.length > maxFiles) {
      onError?.(`Bạn chỉ có thể đính kèm tối đa ${maxFiles} ảnh cho mỗi đánh giá.`);
      return;
    }

    onError?.('');
    onChange?.([...files, ...selected]);
  };

  const handleRemoveAt = (removeIdx) => {
    onChange?.(files.filter((_, idx) => idx !== removeIdx));
  };

  const canAddMore = files.length < maxFiles;

  return (
    <div className="mb-3">
      <div className="d-flex justify-content-between align-items-center mb-1">
        <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#334155' }}>
          Hình ảnh thực tế (không bắt buộc)
        </span>
        <span className="text-muted" style={{ fontSize: '12px' }}>
          {files.length}/{maxFiles} ảnh (tối đa 5MB/ảnh)
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={handleSelectFiles}
        disabled={disabled || !canAddMore}
        style={{ display: 'none' }}
      />

      <div className="d-flex flex-wrap align-items-center gap-2">
        {files.map((file, idx) => (
          <FilePreviewThumb
            key={`${file.name}-${file.size}-${file.lastModified}-${idx}`}
            file={file}
            disabled={disabled}
            onRemove={() => handleRemoveAt(idx)}
          />
        ))}

        {canAddMore && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="btn btn-outline-secondary d-flex flex-column align-items-center justify-content-center gap-1"
            style={{
              width: '74px',
              height: '74px',
              borderRadius: '8px',
              borderStyle: 'dashed',
              fontSize: '11.5px',
            }}
          >
            <Camera size={18} />
            <span>Thêm ảnh</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default ReviewImagePicker;
