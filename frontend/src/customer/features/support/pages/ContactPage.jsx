import { useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import { Phone, Mail, MapPin, Send } from 'lucide-react';
import supportService from '../api/support.api';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';
import { getCustomerContactLinks } from '../../../shared/lib/contactLinks';

const INITIAL_FORM = { full_name: '', email: '', phone: '', subject: '', message: '', website: '' };

const ContactPage = ({ settings }) => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const { phoneDisplay, email: contactEmail, address: contactAddress } = getCustomerContactLinks(settings);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await supportService.submitContact(form);
      setFeedback({ type: 'success', text: res.message || 'Gửi liên hệ thành công!' });
      setForm(INITIAL_FORM);
    } catch (err) {
      setFeedback({ type: 'danger', text: err.message || 'Không thể gửi liên hệ. Vui lòng thử lại.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ backgroundColor: 'var(--cust-bg-page)', minHeight: '75vh', paddingTop: '16px' }}>
      <CustomerBreadcrumb items={[{ label: 'Liên hệ' }]} />
      <Container className="pt-2 pb-5" style={{ maxWidth: '1040px' }}>
        <div className="mb-4">
          <h1 className="fw-bold mb-2" style={{ fontSize: '1.85rem', color: 'var(--cust-text)' }}>
            Liên hệ với TourGo
          </h1>
          <p className="text-muted mb-0">Đội ngũ hỗ trợ luôn sẵn sàng giải đáp mọi thắc mắc về tour và đơn đặt chỗ.</p>
        </div>

        <Row className="g-4">
          <Col md={5}>
            <Card className="cust-card h-100">
              <Card.Body className="p-4">
                <h2 className="fw-bold mb-3" style={{ fontSize: '1.15rem', color: 'var(--cust-text)' }}>
                  Thông tin liên hệ
                </h2>
                <div className="d-flex align-items-start gap-3 mb-3">
                  <Phone size={18} color="var(--cust-primary)" className="mt-1 flex-shrink-0" aria-hidden="true" />
                  <div>
                    <div className="small text-muted">Hotline</div>
                    <div className="fw-semibold tabular-nums">{phoneDisplay}</div>
                  </div>
                </div>
                <div className="d-flex align-items-start gap-3 mb-3">
                  <Mail size={18} color="var(--cust-primary)" className="mt-1 flex-shrink-0" aria-hidden="true" />
                  <div>
                    <div className="small text-muted">Email</div>
                    <div className="fw-semibold">{contactEmail}</div>
                  </div>
                </div>
                <div className="d-flex align-items-start gap-3">
                  <MapPin size={18} color="var(--cust-primary)" className="mt-1 flex-shrink-0" aria-hidden="true" />
                  <div>
                    <div className="small text-muted">Văn phòng</div>
                    <div className="fw-semibold">{contactAddress}</div>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>

          <Col md={7}>
            <Card className="cust-card">
              <Card.Body className="p-4">
                <h2 className="fw-bold mb-3" style={{ fontSize: '1.15rem', color: 'var(--cust-text)' }}>
                  Gửi yêu cầu hỗ trợ
                </h2>
                {feedback.text && (
                  <Alert variant={feedback.type} dismissible onClose={() => setFeedback({ type: '', text: '' })}>
                    {feedback.text}
                  </Alert>
                )}
                <Form onSubmit={handleSubmit}>
                  {/* Honeypot ẩn chống bot spam tự động */}
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: '-9999px',
                      width: '1px',
                      height: '1px',
                      overflow: 'hidden',
                    }}
                  >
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
                      <Form.Group>
                        <Form.Label>Họ và tên *</Form.Label>
                        <Form.Control name="full_name" value={form.full_name} onChange={handleChange} required />
                      </Form.Group>
                    </Col>
                    <Col sm={6}>
                      <Form.Group>
                        <Form.Label>Email *</Form.Label>
                        <Form.Control type="email" name="email" value={form.email} onChange={handleChange} required />
                      </Form.Group>
                    </Col>
                    <Col sm={6}>
                      <Form.Group>
                        <Form.Label>Số điện thoại</Form.Label>
                        <Form.Control name="phone" value={form.phone} onChange={handleChange} />
                      </Form.Group>
                    </Col>
                    <Col sm={6}>
                      <Form.Group>
                        <Form.Label>Chủ đề *</Form.Label>
                        <Form.Control name="subject" value={form.subject} onChange={handleChange} required />
                      </Form.Group>
                    </Col>
                    <Col xs={12}>
                      <Form.Group>
                        <Form.Label>Nội dung *</Form.Label>
                        <Form.Control as="textarea" rows={4} name="message" value={form.message} onChange={handleChange} required />
                      </Form.Group>
                    </Col>
                  </Row>
                  <div className="mt-3 text-end">
                    <Button type="submit" variant="primary" disabled={submitting} className="d-inline-flex align-items-center gap-2">
                      <Send size={16} aria-hidden="true" />
                      <span>{submitting ? 'Đang gửi...' : 'Gửi liên hệ'}</span>
                    </Button>
                  </div>
                </Form>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default ContactPage;
