import { useState } from 'react';
import { Row, Col, Form, Button, Alert } from 'react-bootstrap';
import { Phone, Mail, MapPin, Send } from 'lucide-react';
import supportService from '../api/support.api';
import SupportCenterLayout from '../components/SupportCenterLayout';
import { getCustomerContactLinks } from '../../../shared/lib/contactLinks';
import { useCustomerFeedback } from '../../../shared/hooks/useCustomerFeedback';

const INITIAL_FORM = {
  full_name: '',
  email: '',
  phone: '',
  subject: '',
  message: '',
  website: '',
};

const ContactPage = ({ settings }) => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const { showSuccess, showError } = useCustomerFeedback();
  const {
    phoneDisplay,
    telHref,
    email: contactEmail,
    address: contactAddress,
  } = getCustomerContactLinks(settings);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await supportService.submitContact(form);
      const msg = res.message || 'Gửi liên hệ thành công! TourGo sẽ sớm phản hồi bạn.';
      setFeedback({ type: 'success', text: msg });
      showSuccess(msg);
      setForm(INITIAL_FORM);
    } catch (err) {
      const msg = err.message || 'Không thể gửi liên hệ. Bạn vui lòng thử lại.';
      setFeedback({ type: 'danger', text: msg });
      showError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const hasContactInfo = Boolean(phoneDisplay || contactEmail || contactAddress);

  return (
    <SupportCenterLayout activeKey="contact" settings={settings}>
      <section className="cust-cms-card">
        <header className="cust-cms-header">
          <h2 className="cust-cms-title">Liên hệ với TourGo</h2>
          <p className="cust-cms-subtitle">
            Đội ngũ hỗ trợ luôn sẵn sàng giải đáp mọi thắc mắc về tour và đơn đặt chỗ của bạn.
          </p>
        </header>

        {hasContactInfo && (
          <div className="cust-contact-info-grid">
            {phoneDisplay && (
              <div className="cust-contact-info-box">
                <div className="cust-contact-info-label">
                  <Phone size={14} color="var(--cust-primary)" aria-hidden="true" />
                  <span>Hotline</span>
                </div>
                <div className="cust-contact-info-value tabular-nums">
                  {telHref ? <a href={telHref}>{phoneDisplay}</a> : phoneDisplay}
                </div>
              </div>
            )}

            {contactEmail && (
              <div className="cust-contact-info-box">
                <div className="cust-contact-info-label">
                  <Mail size={14} color="var(--cust-primary)" aria-hidden="true" />
                  <span>Email</span>
                </div>
                <div className="cust-contact-info-value">
                  <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
                </div>
              </div>
            )}

            {contactAddress && (
              <div className="cust-contact-info-box">
                <div className="cust-contact-info-label">
                  <MapPin size={14} color="var(--cust-primary)" aria-hidden="true" />
                  <span>Văn phòng</span>
                </div>
                <div className="cust-contact-info-value">{contactAddress}</div>
              </div>
            )}
          </div>
        )}

        {feedback.text && (
          <Alert
            variant={feedback.type}
            dismissible
            onClose={() => setFeedback({ type: '', text: '' })}
            className="mb-4"
            role="alert"
          >
            {feedback.text}
          </Alert>
        )}

        <Form onSubmit={handleSubmit}>
          {/* Honeypot ẩn chống bot spam tự động */}
          <div aria-hidden="true" className="cust-honeypot-field">
            <label htmlFor="contact-website-hp">Website</label>
            <input
              id="contact-website-hp"
              type="text"
              name="website"
              value={form.website}
              onChange={handleChange}
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          <Row className="g-3">
            <Col sm={6}>
              <Form.Group controlId="contact-full-name">
                <Form.Label className="fw-semibold small">
                  Họ và tên <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  name="full_name"
                  placeholder="Nhập họ và tên của bạn"
                  value={form.full_name}
                  onChange={handleChange}
                  autoComplete="name"
                  required
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group controlId="contact-email">
                <Form.Label className="fw-semibold small">
                  Email <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="email"
                  name="email"
                  placeholder="email@domain.com"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group controlId="contact-phone">
                <Form.Label className="fw-semibold small">
                  Số điện thoại <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="tel"
                  name="phone"
                  placeholder="09xx xxx xxx"
                  value={form.phone}
                  onChange={handleChange}
                  autoComplete="tel"
                  required
                />
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group controlId="contact-subject">
                <Form.Label className="fw-semibold small">
                  Chủ đề <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  name="subject"
                  placeholder="Ví dụ: Tư vấn đặt tour / Hỗ trợ thanh toán"
                  value={form.subject}
                  onChange={handleChange}
                  required
                />
              </Form.Group>
            </Col>

            <Col xs={12}>
              <Form.Group controlId="contact-message">
                <Form.Label className="fw-semibold small">
                  Nội dung <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={4}
                  name="message"
                  placeholder="Nhập nội dung cần hỗ trợ (kèm mã đơn hàng nếu có)..."
                  value={form.message}
                  onChange={handleChange}
                  required
                />
              </Form.Group>
            </Col>
          </Row>

          <div className="mt-4">
            <Button
              type="submit"
              variant="primary"
              disabled={submitting}
              className="d-inline-flex align-items-center gap-2 px-4"
            >
              <Send size={16} aria-hidden="true" />
              <span>{submitting ? 'Đang gửi...' : 'Gửi yêu cầu hỗ trợ'}</span>
            </Button>
          </div>
        </Form>
      </section>
    </SupportCenterLayout>
  );
};

export default ContactPage;
