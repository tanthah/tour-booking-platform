import { Button } from 'react-bootstrap';
import { Download } from 'lucide-react';

function DownloadButton({ onClick, downloading = false, disabled = false }) {
  return (
    <Button
      variant="outline-primary"
      size="sm"
      onClick={onClick}
      disabled={downloading || disabled}
      className="d-inline-flex align-items-center gap-2 fw-semibold"
    >
      <Download size={15} aria-hidden="true" />
      <span>{downloading ? 'Đang nén ZIP...' : 'Tải trọn bộ ảnh cá nhân (.ZIP)'}</span>
    </Button>
  );
}

export default DownloadButton;
