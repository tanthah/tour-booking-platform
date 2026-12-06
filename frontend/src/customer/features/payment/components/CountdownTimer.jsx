const formatSeconds = (sec) => {
  const safeSec = Math.max(0, Number(sec) || 0);
  const m = Math.floor(safeSec / 60);
  const s = safeSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const CountdownTimer = ({ remainingSeconds, label = 'Mã QR sẽ hết hạn sau:', warningThreshold = 180 }) => {
  const isWarning = remainingSeconds < warningThreshold;

  return (
    <div className="mb-3">
      {label && <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{label}</div>}
      <div
        style={{
          fontSize: '1.5rem',
          fontWeight: 700,
          color: isWarning ? '#dc2626' : '#2563eb',
          fontFamily: 'monospace',
        }}
      >
        {formatSeconds(remainingSeconds)}
      </div>
    </div>
  );
};

export default CountdownTimer;
