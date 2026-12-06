import { Component } from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';

/**
 * AdminErrorBoundary — Bọc vùng nội dung (<Outlet />) để lỗi render của một trang
 * không làm trắng Sidebar/Header. Không nuốt lỗi xác thực/phân quyền 401/403.
 */
class AdminErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, prevResetKey: props.resetKey };
  }

  static getDerivedStateFromError(error) {
    if (error?.status === 401 || error?.status === 403) {
      throw error;
    }
    return { hasError: true, error };
  }

  static getDerivedStateFromProps(props, state) {
    if (props.resetKey !== state.prevResetKey) {
      return {
        hasError: false,
        error: null,
        prevResetKey: props.resetKey,
      };
    }
    return null;
  }

  componentDidCatch(error, errorInfo) {
    if (typeof this.props.onError === 'function') {
      this.props.onError(error, errorInfo);
    } else if (import.meta.env.DEV) {
      console.error('[AdminErrorBoundary]', error, errorInfo);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="card admin-error-boundary" role="alert">
          <div className="admin-error-boundary-icon" aria-hidden="true">
            <AlertTriangle size={28} />
          </div>
          <h2 className="admin-error-boundary-title">Trang gặp sự cố hiển thị</h2>
          <p className="admin-error-boundary-desc">
            Một lỗi không mong muốn đã xảy ra khi hiển thị trang này. Bạn có thể thử lại hoặc tải lại trang; thanh điều hướng bên trái vẫn hoạt động bình thường.
          </p>
          <div className="admin-error-boundary-actions">
            <button type="button" className="btn btn-secondary" onClick={this.handleReset}>
              <RotateCcw size={16} aria-hidden="true" />
              <span>Thử lại</span>
            </button>
            <button type="button" className="btn btn-primary" onClick={this.handleReload}>
              <RefreshCw size={16} aria-hidden="true" />
              <span>Tải lại trang</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default AdminErrorBoundary;
