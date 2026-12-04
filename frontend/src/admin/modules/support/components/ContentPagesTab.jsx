import { useState, useEffect } from 'react';
import { Row, Col, ListGroup, Form, Button, Card, Alert, Spinner } from 'react-bootstrap';
import { Save } from 'lucide-react';
import supportAdminService from '../supportAdminService';

const SLUG_LABELS = {
  about: 'Giới thiệu (Về TourGo)',
  terms: 'Điều khoản sử dụng',
  privacy: 'Chính sách bảo mật',
  'guide-booking': 'Hướng dẫn đặt tour',
  'guide-payment': 'Hướng dẫn thanh toán',
  'guide-refund': 'Chính sách Hoàn / Hủy tour',
};

const extractDocumentText = (page) => {
  if (!page) return '';
  if (page.content && page.content.trim()) return page.content;
  if (Array.isArray(page.sections) && page.sections.length > 0) {
    return page.sections.map((s) => `${s.heading}\n${s.body}`).join('\n\n');
  }
  return '';
};

const ContentPagesTab = () => {
  const [pages, setPages] = useState([]);
  const [selectedSlug, setSelectedSlug] = useState('about');
  const [formState, setFormState] = useState({ title: '', subtitle: '', content: '', is_active: true });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadPages = async () => {
    setLoading(true);
    try {
      const res = await supportAdminService.getPages();
      const list = res.data || [];
      setPages(list);
      const current = list.find((p) => p.slug === selectedSlug) || list[0];
      if (current) {
        setSelectedSlug(current.slug);
        setFormState({
          title: current.title || '',
          subtitle: current.subtitle || '',
          content: extractDocumentText(current),
          is_active: current.is_active !== false,
        });
      }
    } catch (err) {
      setFeedback({ type: 'danger', text: err.message || 'Không thể tải danh sách trang.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPages();
  }, []);

  const handleSelectPage = (page) => {
    setSelectedSlug(page.slug);
    setFeedback({ type: '', text: '' });
    setFormState({
      title: page.title || '',
      subtitle: page.subtitle || '',
      content: extractDocumentText(page),
      is_active: page.is_active !== false,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await supportAdminService.updatePage(selectedSlug, {
        title: formState.title,
        subtitle: formState.subtitle,
        content: formState.content,
        is_active: formState.is_active,
      });
      const updated = res.data;
      setPages((prev) => prev.map((p) => (p.slug === selectedSlug ? updated : p)));
      setFeedback({ type: 'success', text: 'Đã lưu cập nhật nội dung văn bản thành công!' });
    } catch (err) {
      setFeedback({ type: 'danger', text: err.message || 'Cập nhật thất bại.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  return (
    <Row className="g-4">
      <Col md={4} lg={3}>
        <Card className="border-0 shadow-sm">
          <Card.Header className="bg-white fw-semibold">Chọn trang cần sửa</Card.Header>
          <ListGroup variant="flush">
            {pages.map((page) => (
              <ListGroup.Item
                key={page.slug}
                action
                active={page.slug === selectedSlug}
                onClick={() => handleSelectPage(page)}
              >
                {SLUG_LABELS[page.slug] || page.title}
              </ListGroup.Item>
            ))}
          </ListGroup>
        </Card>
      </Col>

      <Col md={8} lg={9}>
        <Card className="border-0 shadow-sm">
          <Card.Body>
            {feedback.text && (
              <Alert variant={feedback.type} dismissible onClose={() => setFeedback({ type: '', text: '' })}>
                {feedback.text}
              </Alert>
            )}
            <Form onSubmit={handleSubmit}>
              <Row className="g-3 mb-3">
                <Col md={8}>
                  <Form.Group>
                    <Form.Label className="fw-semibold">Tiêu đề trang</Form.Label>
                    <Form.Control
                      value={formState.title}
                      onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                      required
                    />
                  </Form.Group>
                </Col>
                <Col md={4} className="d-flex align-items-end">
                  <Form.Check
                    type="switch"
                    id="page-active-switch"
                    label="Hiển thị công khai"
                    checked={formState.is_active}
                    onChange={(e) => setFormState({ ...formState, is_active: e.target.checked })}
                  />
                </Col>
              </Row>

              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold">Mô tả ngắn</Form.Label>
                <Form.Control
                  value={formState.subtitle}
                  onChange={(e) => setFormState({ ...formState, subtitle: e.target.value })}
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold">Nội dung văn bản</Form.Label>
                <Form.Text className="d-block text-muted mb-2">
                  Bạn có thể dán trực tiếp toàn bộ văn bản vào đây. Các dòng bắt đầu bằng I), II), 1., 2. sẽ tự động in đậm thành đề mục, dòng bắt đầu bằng • hoặc - sẽ hiển thị dạng gạch đầu dòng.
                </Form.Text>
                <Form.Control
                  as="textarea"
                  rows={18}
                  value={formState.content}
                  onChange={(e) => setFormState({ ...formState, content: e.target.value })}
                  placeholder="Nhập hoặc dán nội dung văn bản tại đây..."
                  style={{ lineHeight: 1.65 }}
                  required
                />
              </Form.Group>

              <div className="text-end">
                <Button type="submit" variant="primary" disabled={saving}>
                  <Save size={16} className="me-1" />
                  {saving ? 'Đang lưu...' : 'Lưu văn bản'}
                </Button>
              </div>
            </Form>
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
};

export default ContentPagesTab;
