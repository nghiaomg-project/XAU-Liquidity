import { memo } from 'react';
import PropTypes from 'prop-types';
import { formatNumber, formatLargeNumber } from '../../utils/formatting/dataFormatter';

/**
 * Info Card Component
 * Hiển thị thông tin symbol, price, volume, etc.
 */
function InfoCard({ data, lastUpdate }) {
  if (!data) return null;

  return (
    <div className="card mb-3">
      <div className="card-body">
        <div className="row">
          <div className="col-md-3">
            <strong>Symbol:</strong> <span>{data.symbol}</span>
          </div>
          <div className="col-md-3">
            <strong>Current Price:</strong> <span>{formatNumber(data.current_price)} USDT</span>
          </div>
          <div className="col-md-3">
            <strong>Open Interest:</strong> <span>{formatLargeNumber(data.open_interest)}</span>
          </div>
          <div className="col-md-3">
            <strong>24h Volume:</strong> <span>{formatLargeNumber(data.volume_24h)}</span>
          </div>
        </div>
        <div className="row mt-2">
          <div className="col-md-6">
            <strong>Data Period:</strong> {data.start_datetime} to {data.end_datetime}
          </div>
          <div className="col-md-6 text-end">
            <strong>Last Update:</strong> <span>{lastUpdate || '—'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

InfoCard.propTypes = {
  data: PropTypes.shape({
    symbol: PropTypes.string,
    current_price: PropTypes.number,
    open_interest: PropTypes.number,
    volume_24h: PropTypes.number,
    start_datetime: PropTypes.string,
    end_datetime: PropTypes.string,
  }),
  lastUpdate: PropTypes.string,
};

export default memo(InfoCard);
export { InfoCard };
