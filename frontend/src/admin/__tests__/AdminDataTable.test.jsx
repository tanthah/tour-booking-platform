import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminDataTable, AdminBreadcrumb } from '../shared/components';

const columns = [
  { key: 'name', title: 'Tên' },
];

describe('AdminDataTable & AdminBreadcrumb', () => {
  it('renders pagination when given object prop `pagination` with snake_case `total_pages`', () => {
    const onPageChange = vi.fn();
    render(
      <AdminDataTable
        columns={columns}
        data={[{ _id: '1', name: 'Nguyễn Văn A' }]}
        pagination={{ page: 2, limit: 15, total: 45, total_pages: 3 }}
        onPageChange={onPageChange}
      />
    );

    // STT tính đúng theo page=2, limit=15 => 16
    expect(screen.getByText('16')).toBeInTheDocument();
    expect(screen.getByText('Nguyễn Văn A')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '3' }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('supports legacy `emptyMessage` prop as well as `emptyText`', () => {
    render(
      <AdminDataTable
        columns={columns}
        data={[]}
        emptyMessage="Không tìm thấy nhân viên nào"
      />
    );
    expect(screen.getByText('Không tìm thấy nhân viên nào')).toBeInTheDocument();
  });

  it('shows ErrorState with retry when initial load fails and GlobalAlert when reload fails with existing rows', () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <AdminDataTable
        columns={columns}
        data={[]}
        error={{ isNetworkError: true }}
        onRetry={onRetry}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(
      <AdminDataTable
        columns={columns}
        data={[{ _id: '1', name: 'Dữ liệu cũ' }]}
        error="Không thể làm mới"
        onRetry={onRetry}
      />
    );

    expect(screen.getByText('Dữ liệu cũ')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Không thể làm mới');
  });

  it('renders AdminBreadcrumb with non-clickable group label (Q15) and linked parent', () => {
    render(
      <MemoryRouter>
        <AdminBreadcrumb
          items={[
            { label: 'Nhân sự & Phân quyền', isGroup: true },
            { label: 'Phòng ban', to: '/admin/departments' },
            { label: 'Chi tiết' },
          ]}
        />
      </MemoryRouter>
    );

    const group = screen.getByText('Nhân sự & Phân quyền');
    expect(group.tagName).toBe('SPAN');
    expect(screen.getByRole('link', { name: 'Phòng ban' })).toHaveAttribute(
      'href',
      '/admin/departments'
    );
    expect(screen.getByText('Chi tiết')).toHaveAttribute('aria-current', 'page');
  });
});
