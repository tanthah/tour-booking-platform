import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Badge, Alert, Spinner } from 'react-bootstrap';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import supportAdminService from '../supportAdminService';

const CATEGORY_LABELS = {
  booking: 'Đặt tour',
  payment: 'Thanh toán',
  refund: 'Hoàn / Hủy',
  account: 'Tài khoản',
  other: 'Khác',
};

const EMPTY_FORM = { question: '', answer: '', category: 'booking', order: 0, is_active: true };

const FaqManagementTab = () => {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadFaqs = async () => {
    setLoading(true);
    try {
      const res = await supportAdminService.getFaqs();
      setFaqs(res.data || []);
    } catch (err) {
      setFeedback({ type: 'danger', text: err.message || 'Không thể tải danh sách FAQ.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFaqs();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (faq) => {
    setEditingId(faq._id);
    setForm({
      question: faq.question || '',
      answer: faq.answer || '',
      category: faq.category || 'other',
      order: faq.order ?? 0,
      is_active: faq.is_active !== false,
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await supportAdminService.updateFaq(editingId, form);
        setFeedback({ type: 'success', text: 'Cập nhật câu hỏi thành công!' });
      } else {
        await supportAdminService.createFaq(form);
        setFeedback({ type: 'success', text: 'Thêm câu hỏi mới thành công!' });
      }
      setShowModal(false);
      await loadFaqs();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.message || 'Không thể lưu câu hỏi.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa câu hỏi này?')) return;
    try {
      await supportAdminService.deleteFaq(id);
      setFeedback({ type: 'success', text: 'Đã xóa câu hỏi.' });
      setFaqs((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setFeedback({ type: 'danger', text: err.message || 'Xóa thất bại.' });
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
    <div>
      {feedback.text && (
        <Alert variant={feedback.type} dismissible onClose={() => setFeedback({ type: '', text: '' })}>
          {feedback.text}
        </Alert>
      )}
      <div className="d-flex justify-content-end mb-3">
        <Button variant="primary" onClick={openCreate}>
          <Plus size={16} className="me-1" /> Thêm câu hỏi
        </Button>
      </div>

      <Table responsive hover className="bg-white shadow-sm rounded align-middle">
        <thead className="table-light">
          <tr>
            <th style={{ width: '70px' }}>Thứ tự</th>
            <th>Câu hỏi</th>
            <th style={{ width: '130px' }}>Nhóm</th>
            <th style={{ width: '120px' }}>Trạng thái</th>
            <th style={{ width: '120px' }} className="text-end">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {faqs.map((faq) => (
            <tr key={faq._id}>
              <td>{faq.order}</td>
              <td>
                <div className="fw-semibold">{faq.question}</div>
                <div className="small text-muted text-truncate" style={{ maxWidth: '480px' }}>{faq.answer}</div>
              </td>
              <td><Badge bg="info" text="dark">{CATEGORY_LABELS[faq.category] || faq.category}</Badge></td>
              <td>
                <Badge bg={faq.is_active ? 'success' : 'secondary'}>
                  {faq.is_active ? 'Đang hiện' : 'Đang ẩn'}
                </Badge>
              </td>
              <td className="text-end">
                <Button variant="outline-primary" size="sm" className="me-2" onClick={() => openEdit(faq)}>
                  <Pencil size={14} />
                </Button>
                <Button variant="outline-danger" size="sm" onClick={() => handleDelete(faq._id)}>
                  <Trash2 size={14} />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" centered>
        <Form onSubmit={handleSave}>
          <Modal.Header closeButton>
            <Modal.Title>{editingId ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi thường gặp'}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Câu hỏi</Form.Label>
              <Form.Control value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} required />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Câu trả lời</Form.Label>
              <Form.Control as="textarea" rows={4} value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} required />
            </Form.Group>
            <div className="row g-3">
              <div className="col-md-5">
                <Form.Label>Nhóm</Form.Label>
                <Form.Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>{label}</option>
                  ))}
                </Form.Select>
              </div>
              <div className="col-md-3">
                <Form.Label>Thứ tự</Form.Label>
                <Form.Control type="number" min={0} value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} />
              </div>
              <div className="col-md-4 d-flex align-items-end">
                <Form.Check
                  type="switch"
                  id="faq-active-switch"
                  label="Hiển thị"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
              </div>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>Đóng</Button>
            <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu'}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default FaqManagementTab;
