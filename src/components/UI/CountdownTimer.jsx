import { useCountdown } from '../../hooks/useCountdown';
import { UI } from '../../utils/constants';

/**
 * Countdown Timer Component
 * Hiển thị countdown đến next refresh với progress bar
 */
export function CountdownTimer({ onRefresh, interval = UI.COUNTDOWN_INTERVAL }) {
  // Don't show countdown if interval is 0 (WebSocket mode)
  if (interval === 0) {
    return null;
  }

  const { seconds } = useCountdown(interval, onRefresh);
  const progress = ((interval - seconds) / interval) * 100;

  return (
    <div className="d-flex align-items-center gap-2">
      <span className="text-muted small">Next refresh:</span>
      <div className="countdown-timer">
        <span className="fw-bold text-danger">{seconds}s</span>
      </div>
      <div className="progress" style={{ width: '100px', height: '8px' }}>
        <div
          className="progress-bar bg-danger"
          role="progressbar"
          style={{ width: `${progress}%` }}
          aria-valuenow={progress}
          aria-valuemin="0"
          aria-valuemax="100"
        />
      </div>
    </div>
  );
}
