import { useState } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, ArrowUp, ArrowDown, Save, X } from 'lucide-react';
import { reorderStops } from '../api/journeys.api';
import { STOP_STATUS_META } from '../constants/journeyConstants';
import { StatusBadge, GlobalAlert } from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

function SortableStopItem({ stop, index, total, onMove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: stop._id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.7 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="admin-sortable-stop">
      <div className="admin-row-gap-sm">
        <span
          {...attributes}
          {...listeners}
          className="admin-text-muted"
          style={{ cursor: 'grab', display: 'inline-flex' }}
          title="Kéo để sắp xếp"
        >
          <GripVertical size={18} />
        </span>
        <span className="admin-cell-strong admin-text-muted" style={{ minWidth: '24px' }}>
          #{index + 1}
        </span>
        <div>
          <div className="admin-cell-strong" style={{ fontSize: '0.875rem' }}>
            {stop.name}
          </div>
          <StatusBadge status={stop.status} statusMap={STOP_STATUS_META} />
        </div>
      </div>

      <div className="admin-row-gap-sm" style={{ gap: '4px' }}>
        <button
          type="button"
          className="btn btn-sm btn-secondary"
          disabled={index === 0}
          onClick={() => onMove(index, index - 1)}
          title="Đưa lên"
          aria-label="Đưa lên"
        >
          <ArrowUp size={14} />
        </button>
        <button
          type="button"
          className="btn btn-sm btn-secondary"
          disabled={index === total - 1}
          onClick={() => onMove(index, index + 1)}
          title="Đưa xuống"
          aria-label="Đưa xuống"
        >
          <ArrowDown size={14} />
        </button>
      </div>
    </div>
  );
}

function ReorderStops({ journeyId, journeyVersion, stops = [], onCancel, onSuccess }) {
  const { showSuccess } = useAdminFeedback();

  const [items, setItems] = useState(stops);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor),
  );

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setItems((prev) => {
      const oldIdx = prev.findIndex((i) => i._id === active.id);
      const newIdx = prev.findIndex((i) => i._id === over.id);
      return arrayMove(prev, oldIdx, newIdx);
    });
  };

  const handleMove = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= items.length) return;
    setItems((prev) => arrayMove(prev, fromIdx, toIdx));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Bắt buộc phải nhập lý do thay đổi thứ tự lịch trình.');
      return;
    }
    try {
      setSaving(true);
      setError('');
      await reorderStops(journeyId, {
        ordered_stop_ids: items.map((s) => s._id),
        reason: reason.trim(),
        version: journeyVersion,
      });
      showSuccess('Đã lưu thứ tự lịch trình mới');
      onSuccess();
    } catch (err) {
      setError(parseAdminError(err, 'Không thể lưu thứ tự mới.').message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="admin-subcard admin-subcard--muted" style={{ marginBottom: '16px' }}>
      <div className="admin-kv-row" style={{ marginBottom: '6px' }}>
        <h6 className="admin-card-title">Sắp xếp lại thứ tự các điểm dừng</h6>
        <button
          type="button"
          className="icon-btn"
          onClick={onCancel}
          aria-label="Đóng sắp xếp"
        >
          <X size={18} />
        </button>
      </div>
      <p className="admin-cell-sub" style={{ marginBottom: '12px' }}>
        Kéo thả hoặc dùng nút mũi tên để đổi thứ tự. Mọi thay đổi sẽ được ghi log và đồng bộ trực
        tiếp tới khách hàng.
      </p>

      {error && <GlobalAlert variant="error" message={error} onDismiss={() => setError('')} />}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={items.map((i) => i._id)} strategy={verticalListSortingStrategy}>
          {items.map((stop, idx) => (
            <SortableStopItem
              key={stop._id}
              stop={stop}
              index={idx}
              total={items.length}
              onMove={handleMove}
            />
          ))}
        </SortableContext>
      </DndContext>

      <div style={{ marginTop: '12px' }}>
        <label className="form-label admin-text-danger">
          Lý do đổi thứ tự lịch trình (Bắt buộc) *
        </label>
        <input
          type="text"
          className="form-control"
          style={{ marginBottom: '12px' }}
          placeholder="VD: Đảo điểm tham quan buổi chiều lên sáng để tránh kẹt xe..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
        />
        <div className="admin-row-gap-sm" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-sm btn-secondary" onClick={onCancel}>
            Hủy
          </button>
          <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>
            <Save size={14} /> {saving ? 'Đang lưu...' : 'Lưu thứ tự mới'}
          </button>
        </div>
      </div>
    </form>
  );
}

export default ReorderStops;
