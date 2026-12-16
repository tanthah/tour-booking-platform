import { useState } from 'react';
import { Form, Button, Row, Col, Alert, Spinner } from 'react-bootstrap';
import { KeyRound, Eye, EyeOff } from 'lucide-react';
import authApi from '../api/auth.api';

/**
 * Form Đổi mật khẩu chủ động dành cho Khách hàng đang đăng nhập (HIGH-08 / Q4c).
 */
export default function ChangePasswordSection({ standalone = false } = {}) {
  const [form, setForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (status.message) setStatus({ type: '', message: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });

    if (form.new_password !== form.confirm_password) {
      setStatus({ type: 'danger', message: 'Mật khẩu xác nhận không khớp.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.changePassword(form);
      setStatus({
        type: 'success',
        message: res?.message || 'Đổi mật khẩu thành công!',
      });
      setForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      const detail =
        Array.isArray(err?.errors) && err.errors.length > 0
          ? err.errors.map((item) => item.message).join('. ')
          : err?.message || 'Đổi mật khẩu thất bại. Vui lòng thử lại.';
      setStatus({ type: 'danger', message: detail });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={standalone ? '' : 'mt-5 pt-4 border-top'}>
      <div className="d-flex align-items-center gap-2 mb-1">
        <KeyRound size={20} style={{ color: 'var(--cust-primary)' }} />
        <h5 className="mb-0" style={{ color: 'var(--cust-text)', fontWeight: 700 }}>
          Đổi mật khẩu tài khoản
        </h5>
      </div>
      <p className="text-muted mb-3" style={{ fontSize: '13.5px' }}>
        Để bảo vệ tài khoản, hãy sử dụng mật khẩu mạnh từ 8 ký tự trở lên gồm chữ hoa, chữ thường, số và ký tự đặc biệt.
      </p>

      {status.message && (
        <Alert
          variant={status.type}
          dismissible
          onClose={() => setStatus({ type: '', message: '' })}
          className="py-2 px-3"
          style={{ fontSize: '13.5px' }}
        >
          {status.message}
        </Alert>
      )}

      <Form onSubmit={handleSubmit}>
        <Row>
          <Col md={12}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold" style={{ fontSize: '13.5px' }}>
                Mật khẩu hiện tại
              </Form.Label>
              <div className="position-relative">
                <Form.Control
                  type={showCurrent ? 'text' : 'password'}
                  name="current_password"
                  value={form.current_password}
                  onChange={handleChange}
                  placeholder="Nhập mật khẩu hiện tại"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'none',
                    color: 'var(--cust-muted)',
                    cursor: 'pointer',
                  }}
                  tabIndex={-1}
                >
                  {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold" style={{ fontSize: '13.5px' }}>
                Mật khẩu mới
              </Form.Label>
              <div className="position-relative">
                <Form.Control
                  type={showNew ? 'text' : 'password'}
                  name="new_password"
                  value={form.new_password}
                  onChange={handleChange}
                  placeholder="Nhập mật khẩu mới"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'none',
                    color: 'var(--cust-muted)',
                    cursor: 'pointer',
                  }}
                  tabIndex={-1}
                >
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold" style={{ fontSize: '13.5px' }}>
                Xác nhận mật khẩu mới
              </Form.Label>
              <Form.Control
                type={showNew ? 'text' : 'password'}
                name="confirm_password"
                value={form.confirm_password}
                onChange={handleChange}
                placeholder="Nhập lại mật khẩu mới"
                required
              />
            </Form.Group>
          </Col>
        </Row>

        <div className="text-end mt-2">
          <Button
            type="submit"
            variant="primary"
            disabled={submitting}
            style={{
              fontWeight: 600,
              padding: '9px 22px',
              borderRadius: 'var(--cust-radius-md)',
            }}
          >
            {submitting ? <Spinner size="sm" animation="border" /> : 'Cập nhật mật khẩu'}
          </Button>
        </div>
      </Form>
    </div>
  );
}
