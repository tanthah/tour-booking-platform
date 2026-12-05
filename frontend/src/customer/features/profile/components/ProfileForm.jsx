import { useState } from 'react';
import { Form, Row, Col, Button, Spinner } from 'react-bootstrap';

const VN_PHONE_REGEX = /^(0[35789])[0-9]{8}$/;

/**
 * Form cập nhật thông tin hồ sơ cá nhân khách hàng (tách từ UserProfilePage - MED-03, đồng bộ MED-04)
 */
export default function ProfileForm({ email, formData, loading, onChange, onSubmit }) {
  const [validationError, setValidationError] = useState('');

  const handleFieldChange = (e) => {
    if (validationError) setValidationError('');
    onChange(e);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const trimmedName = (formData.full_name || '').trim();
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setValidationError('Họ và tên phải từ 2 đến 100 ký tự.');
      return;
    }
    const trimmedPhone = (formData.phone || '').trim();
    if (trimmedPhone && !VN_PHONE_REGEX.test(trimmedPhone)) {
      setValidationError('Số điện thoại không hợp lệ (phải gồm 10 số, VD: 0912345678).');
      return;
    }
    setValidationError('');
    onSubmit();
  };

  return (
    <div>
      <h4 className="mb-1" style={{ color: '#1e293b', fontWeight: 700 }}>
        Hồ sơ cá nhân
      </h4>
      <p className="text-muted mb-4" style={{ fontSize: '14px' }}>
        Quản lý thông tin hồ sơ để bảo mật tài khoản và đặt tour nhanh chóng hơn.
      </p>

      {validationError && (
        <div className="alert alert-danger py-2 px-3 mb-3" style={{ fontSize: '13.5px' }}>
          {validationError}
        </div>
      )}

      <Form onSubmit={handleFormSubmit}>
        <Row>
          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold" style={{ fontSize: '14px' }}>
                Họ và tên
              </Form.Label>
              <Form.Control
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleFieldChange}
                required
              />
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold" style={{ fontSize: '14px' }}>
                Email
              </Form.Label>
              <Form.Control type="email" value={email || ''} disabled className="bg-light" />
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold" style={{ fontSize: '14px' }}>
                Số điện thoại
              </Form.Label>
              <Form.Control
                type="text"
                name="phone"
                value={formData.phone}
                onChange={handleFieldChange}
                placeholder="VD: 0912345678"
              />
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold" style={{ fontSize: '14px' }}>
                Ngày sinh
              </Form.Label>
              <Form.Control
                type="date"
                name="date_of_birth"
                value={formData.date_of_birth}
                onChange={handleFieldChange}
              />
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold" style={{ fontSize: '14px' }}>
                Giới tính
              </Form.Label>
              <Form.Select name="gender" value={formData.gender} onChange={handleFieldChange}>
                <option value="">-- Chọn giới tính --</option>
                <option value="MALE">Nam</option>
                <option value="FEMALE">Nữ</option>
                <option value="OTHER">Khác</option>
              </Form.Select>
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold" style={{ fontSize: '14px' }}>
                Số CCCD / Hộ chiếu
              </Form.Label>
              <Form.Control
                type="text"
                name="id_number"
                value={formData.id_number}
                onChange={handleFieldChange}
                placeholder="Nhập số giấy tờ tùy thân"
              />
            </Form.Group>
          </Col>

          <Col md={12}>
            <Form.Group className="mb-4">
              <Form.Label className="fw-semibold" style={{ fontSize: '14px' }}>
                Địa chỉ liên hệ
              </Form.Label>
              <Form.Control
                type="text"
                name="address"
                value={formData.address}
                onChange={handleFieldChange}
                placeholder="Nhập địa chỉ chi tiết của bạn"
              />
            </Form.Group>
          </Col>
        </Row>

        <div className="text-end">
          <Button
            type="submit"
            disabled={loading}
            style={{
              backgroundColor: '#ea580c',
              borderColor: '#ea580c',
              fontWeight: 600,
              padding: '10px 24px',
              borderRadius: '8px',
            }}
          >
            {loading ? <Spinner size="sm" animation="border" /> : 'Lưu thay đổi'}
          </Button>
        </div>
      </Form>
    </div>
  );
}
