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
      {label && <div style={{ fontSize: '0.8125rem', color: 'var(--cust-muted)' }}>{label}</div>}
      <div
        className="tabular-nums"
        style={{
          fontSize: '1.5rem',
          fontWeight: 700,
          color: isWarning ? 'var(--cust-danger)' : 'var(--cust-secondary)',
          fontFamily: 'var(--cust-font-mono)',
        }}
      >
        {formatSeconds(remainingSeconds)}
      </div>
    </div>
  );
};

export default CountdownTimer;
