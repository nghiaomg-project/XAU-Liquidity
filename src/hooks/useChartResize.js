import { useEffect, useRef } from 'react';

/**
 * Custom hook for handling chart resize events
 * Automatically resizes chart when container size changes
 * 
 * @param {Object} chart - Chart instance (from Lightweight Charts)
 * @param {React.RefObject} containerRef - Ref to chart container element
 * @returns {void}
 */
export function useChartResize(chart, containerRef) {
  const resizeObserverRef = useRef(null);

  useEffect(() => {
    if (!chart || !containerRef.current) return;

    const handleResize = () => {
      if (chart && containerRef.current) {
        try {
          chart.applyOptions({
            width: containerRef.current.clientWidth,
          });
        } catch (error) {
          console.error('Error resizing chart:', error);
        }
      }
    };

    // Use ResizeObserver if available (better performance)
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserverRef.current = new ResizeObserver((entries) => {
        for (const entry of entries) {
          handleResize();
        }
      });

      resizeObserverRef.current.observe(containerRef.current);
    } else {
      // Fallback to window resize event
      window.addEventListener('resize', handleResize);
    }

    // Initial resize
    handleResize();

    return () => {
      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect();
        resizeObserverRef.current = null;
      } else {
        window.removeEventListener('resize', handleResize);
      }
    };
  }, [chart, containerRef]);
}
