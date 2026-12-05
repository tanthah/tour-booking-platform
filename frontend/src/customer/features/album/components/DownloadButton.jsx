import { Button } from 'react-bootstrap';
import { Download } from 'lucide-react';

function DownloadButton({ onClick, downloading = false, disabled = false }) {
  return (
    <Button
      variant="outline-warning"
      size="sm"
      onClick={onClick}
      disabled={downloading || disabled}
      style={{
        color: '#ea580c',
        borderColor: '#ea580c',
        fontWeight: 600,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        borderRadius: '8px',
      }}
    >
      <Download size={15} />
      {downloading ? 'Đang nén ZIP...' : 'Tải trọn bộ ảnh cá nhân (.ZIP)'}
    </Button>
  );
}

export default DownloadButton;
