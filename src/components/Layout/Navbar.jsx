import { memo } from 'react';
import PropTypes from 'prop-types';
import { CountdownTimer } from '../UI/CountdownTimer';

/**
 * Navbar Component
 */
function Navbar({ onRefresh, refreshInterval = 60, useWebSocket = false, connected = false }) {
  return (
    <nav className="navbar navbar-dark bg-dark">
      <div className="container-fluid">
        <span className="navbar-brand mb-0 h1">
          <strong>XAUT/USDT</strong> Liquidation Heatmap
        </span>
        <div className="d-flex align-items-center gap-3">
          {useWebSocket ? (
            <div className="d-flex align-items-center gap-2">
              <span className="text-light small">Real-time updates via WebSocket</span>
              <span className={`badge ${connected ? 'bg-success' : 'bg-warning'}`}>
                {connected ? '● Connected' : '○ Connecting...'}
              </span>
            </div>
          ) : (
            <CountdownTimer onRefresh={onRefresh} interval={refreshInterval} />
          )}
        </div>
      </div>
    </nav>
  );
}

Navbar.propTypes = {
  onRefresh: PropTypes.func,
  refreshInterval: PropTypes.number,
  useWebSocket: PropTypes.bool,
  connected: PropTypes.bool,
};

export default memo(Navbar);
export { Navbar };
