import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import AdminModal from './AdminModal';

function PromptDialogForm({
  description,
  label,
  placeholder,
  inputType,
  defaultValue,
  required,
  minLength,
  maxLength,
  rows,
  confirmText,
  cancelText,
  variant,
  loading,
  onClose,
  onConfirm,
}) {
  const [value, setValue] = useState(defaultValue || '');
  const [error, setError] = useState('');

  const trimmedLength = value.trim().length;
  const btnClass = variant === 'danger' ? 'btn-danger' : 'btn-primary';

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = value.trim();

    if (required && !trimmed) {
      setError(`Vui lòng nhập ${label ? label.toLowerCase() : 'thông tin'}.`);
      return;
    }

    if (trimmed && minLength > 0 && trimmed.length < minLength) {
      setError(`Vui lòng nhập tối thiểu ${minLength} ký tự (hiện tại ${trimmed.length} ký tự).`);
      return;
    }

    if (maxLength && trimmed.length > maxLength) {
      setError(`Không được vượt quá ${maxLength} ký tự.`);
      return;
    }

    setError('');
    onConfirm?.(inputType === 'date' ? value : trimmed);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {description && <p className="admin-prompt-desc">{description}</p>}

      <div className="form-group">
        {label && (
          <label className="form-label" htmlFor="admin-prompt-input">
            {label}
            {required && <span className="admin-required-mark"> *</span>}
          </label>
        )}

        {inputType === 'textarea' ? (
          <textarea
            id="admin-prompt-input"
            className={`form-control ${error ? 'is-invalid' : ''}`.trim()}
            rows={rows}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError('');
            }}
            placeholder={placeholder}
            maxLength={maxLength || undefined}
            disabled={loading}
            autoFocus
          />
        ) : (
          <input
            id="admin-prompt-input"
            type={inputType}
            className={`form-control ${error ? 'is-invalid' : ''}`.trim()}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError('');
            }}
            placeholder={placeholder}
            maxLength={maxLength || undefined}
            disabled={loading}
            autoFocus
          />
        )}

        <div className="admin-prompt-meta">
          {error ? (
            <span className="admin-field-error" role="alert">
              {error}
            </span>
          ) : (
            <span className="admin-field-hint">
              {minLength > 1 ? `Tối thiểu ${minLength} ký tự` : ''}
            </span>
          )}
          {inputType === 'textarea' && (minLength > 1 || maxLength) && (
            <span
              className={`admin-char-count ${minLength > 1 && trimmedLength < minLength ? 'is-short' : ''}`.trim()}
            >
              {trimmedLength}
              {maxLength ? ` / ${maxLength}` : minLength > 1 ? ` / ${minLength}+` : ''}
            </span>
          )}
        </div>
      </div>

      <div className="admin-prompt-footer">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onClose}
          disabled={loading}
        >
          {cancelText}
        </button>
        <button type="submit" className={`btn ${btnClass}`} disabled={loading}>
          {loading && <Loader2 size={15} className="spinning" aria-hidden="true" />}
          <span>{confirmText}</span>
        </button>
      </div>
    </form>
  );
}

/**
 * PromptDialog — Hộp thoại 1 ô nhập tổng quát (textarea / text / date) thay cho `window.prompt`.
 */
function PromptDialog({
  show = false,
  onClose,
  onConfirm,
  title = 'Nhập thông tin',
  description = '',
  label = 'Nội dung',
  placeholder = '',
  inputType = 'text',
  defaultValue = '',
  required = true,
  minLength = 0,
  maxLength = 500,
  rows = 3,
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  variant = 'primary',
  loading = false,
}) {
  return (
    <AdminModal show={show} onClose={onClose} title={title} loading={loading}>
      {show && (
        <PromptDialogForm
          description={description}
          label={label}
          placeholder={placeholder}
          inputType={inputType}
          defaultValue={defaultValue}
          required={required}
          minLength={minLength}
          maxLength={maxLength}
          rows={rows}
          confirmText={confirmText}
          cancelText={cancelText}
          variant={variant}
          loading={loading}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      )}
    </AdminModal>
  );
}

export default PromptDialog;
