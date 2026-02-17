import { memo } from 'react';
import PropTypes from 'prop-types';

/**
 * Error Message Component
 */
function ErrorMessage({ error, onRetry }) {
  if (!error) return null;

  return (
    <div className="alert alert-danger alert-dismissible fade show" role="alert">
      <h4 className="alert-heading">Error loading data</h4>
      <p>{error}</p>
      {onRetry && (
        <button className="btn btn-danger btn-sm" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

ErrorMessage.propTypes = {
  error: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  onRetry: PropTypes.func,
};

export default memo(ErrorMessage);
export { ErrorMessage };
