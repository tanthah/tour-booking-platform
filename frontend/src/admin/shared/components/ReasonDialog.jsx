import PromptDialog from './PromptDialog';

/**
 * ReasonDialog — Hộp thoại nhập lý do chuyên dụng bọc trên `PromptDialog`.
 * Mặc định `minLength = 1` để tương thích các nghiệp vụ thông thường;
 * truyền `minLength={10}` cho các thao tác RBAC / Staff theo quy tắc BR-12.
 */
function ReasonDialog({
  show = false,
  onClose,
  onConfirm,
  title = 'Nhập lý do thực hiện',
  description = '',
  label = 'Lý do',
  placeholder = 'Nhập lý do cụ thể...',
  defaultValue = '',
  required = true,
  minLength = 1,
  maxLength = 500,
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  variant = 'danger',
  loading = false,
}) {
  return (
    <PromptDialog
      show={show}
      onClose={onClose}
      onConfirm={onConfirm}
      title={title}
      description={description}
      label={label}
      placeholder={placeholder}
      inputType="textarea"
      defaultValue={defaultValue}
      required={required}
      minLength={required ? minLength : 0}
      maxLength={maxLength}
      confirmText={confirmText}
      cancelText={cancelText}
      variant={variant}
      loading={loading}
    />
  );
}

export default ReasonDialog;
