import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Badge, Alert, Spinner } from 'react-bootstrap';
import { Eye } from 'lucide-react';
import supportAdminService from '../supportAdminService';

const STATUS_MAP = {
  new: { label: 'Mới', bg: 'danger' },
  processing: { label: 'Đang xử lý', bg: 'warning' },
  resolved: { label: 'Đã xử lý', bg: 'success' },
};

const ContactManagementTab = () => {
  const [contacts, setContacts] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState('new');
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadContacts = async (status = statusFilter) => {
    setLoading(true);
    try {
      const res = await supportAdminService.getContacts(status);
      setContacts(res.data || []);
    } catch (err) {
      setFeedback({ type: 'danger', text: err.message || 'Không thể tải danh sách liên hệ.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContacts(statusFilter);
  }, [statusFilter]);

  const openDetail = (item) => {
    setSelected(item);
    setEditStatus(item.status || 'new');
    setAdminNote(item.admin_note || '');
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await supportAdminService.updateContact(selected._id, { status: editStatus, admin_note: adminNote });
      setFeedback({ type: 'success', text: 'Cập nhật trạng thái liên hệ thành công!' });
      setSelected(null);
      await loadContacts(statusFilter);
    } catch (err) {
      setFeedback({ type: 'danger', text: err.message || 'Cập nhật thất bại.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {feedback.text && (
        <Alert variant={feedback.type} dismissible onClose={() => setFeedback({ type: '', text: '' })}>
          {feedback.text}
        </Alert>
      )}
      <div className="d-flex justify-content-end mb-3">
        <Form.Select style={{ width: '220px' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">Tất cả trạng thái</option>
          <option value="new">Mới</option>
          <option value="processing">Đang xử lý</option>
          <option value="resolved">Đã xử lý</option>
        </Form.Select>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
        </div>
      ) : (
        <Table responsive hover className="bg-white shadow-sm rounded align-middle">
          <thead className="table-light">
            <tr>
              <th>Khách hàng</th>
              <th>Chủ đề</th>
              <th>Thời gian</th>
              <th>Trạng thái</th>
              <th className="text-end">Chi tiết</th>
            </tr>
          </thead>
          <tbody>
            {contacts.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center text-muted py-4">Chưa có yêu cầu liên hệ nào.</td>
              </tr>
            ) : (
              contacts.map((item) => {
                const st = STATUS_MAP[item.status] || STATUS_MAP.new;
                return (
                  <tr key={item._id}>
                    <td>
                      <div className="fw-semibold">{item.full_name}</div>
                      <div className="small text-muted">{item.email} {item.phone ? `• ${item.phone}` : ''}</div>
                    </td>
                    <td>{item.subject}</td>
                    <td className="small text-muted">{new Date(item.created_at).toLocaleString('vi-VN')}</td>
                    <td><Badge bg={st.bg}>{st.label}</Badge></td>
                    <td className="text-end">
                      <Button variant="outline-primary" size="sm" onClick={() => openDetail(item)}>
                        <Eye size={14} className="me-1" /> Xem
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </Table>
      )}

      <Modal show={Boolean(selected)} onHide={() => setSelected(null)} centered>
        <Form onSubmit={handleUpdate}>
          <Modal.Header closeButton>
            <Modal.Title>Chi tiết liên hệ</Modal.Title>
          </Modal.Header>
          {selected && (
            <Modal.Body>
              <p className="mb-1"><strong>Họ tên:</strong> {selected.full_name}</p>
              <p className="mb-1"><strong>Email:</strong> {selected.email}</p>
              {selected.phone && <p className="mb-1"><strong>SĐT:</strong> {selected.phone}</p>}
              <p className="mb-2"><strong>Chủ đề:</strong> {selected.subject}</p>
              <div className="p-3 bg-light rounded mb-3" style={{ whiteSpace: 'pre-wrap' }}>{selected.message}</div>

              <Form.Group className="mb-3">
                <Form.Label>Trạng thái xử lý</Form.Label>
                <Form.Select value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                  <option value="new">Mới</option>
                  <option value="processing">Đang xử lý</option>
                  <option value="resolved">Đã xử lý</option>
                </Form.Select>
              </Form.Group>

              <Form.Group>
                <Form.Label>Ghi chú nội bộ</Form.Label>
                <Form.Control as="textarea" rows={3} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} />
              </Form.Group>
            </Modal.Body>
          )}
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setSelected(null)}>Đóng</Button>
            <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Đang lưu...' : 'Cập nhật'}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default ContactManagementTab;
