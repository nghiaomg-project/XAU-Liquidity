import { memo } from 'react';

/**
 * Loading Spinner Component
 */
function LoadingSpinner() {
  return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '500px' }}>
      <div className="spinner-border text-primary" role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
    </div>
  );
}

export default memo(LoadingSpinner);
export { LoadingSpinner };
