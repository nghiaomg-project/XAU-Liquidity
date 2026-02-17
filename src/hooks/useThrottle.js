import { useRef, useCallback, useState, useEffect } from 'react';

/**
 * Custom hook for throttling callback functions
 * @param {Function} callback - Callback function to throttle
 * @param {number} delay - Delay in milliseconds (default: 300)
 * @returns {Function} Throttled callback function
 */
export function useThrottle(callback, delay = 300) {
  const lastRunRef = useRef(Date.now());
  const timeoutRef = useRef(null);
  const callbackRef = useRef(callback);

  // Update callback ref when callback changes
  const updateCallback = useCallback((newCallback) => {
    callbackRef.current = newCallback;
  }, []);

  // Update callback ref
  if (callback !== callbackRef.current) {
    callbackRef.current = callback;
  }

  const throttledCallback = useCallback((...args) => {
    const now = Date.now();
    const timeSinceLastRun = now - lastRunRef.current;

    if (timeSinceLastRun >= delay) {
      // Enough time has passed, execute immediately
      lastRunRef.current = now;
      callbackRef.current(...args);
    } else {
      // Schedule execution for remaining time
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        lastRunRef.current = Date.now();
        callbackRef.current(...args);
      }, delay - timeSinceLastRun);
    }
  }, [delay]);

  // Cleanup on unmount
  const cleanup = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  // Return throttled callback and cleanup function
  return [throttledCallback, cleanup];
}

/**
 * Custom hook for throttling values
 * @param {*} value - Value to throttle
 * @param {number} delay - Delay in milliseconds (default: 300)
 * @returns {*} Throttled value
 */
export function useThrottledValue(value, delay = 300) {
  const [throttledValue, setThrottledValue] = useState(value);
  const lastUpdateRef = useRef(Date.now());
  const timeoutRef = useRef(null);

  useEffect(() => {
    const now = Date.now();
    const timeSinceLastUpdate = now - lastUpdateRef.current;

    if (timeSinceLastUpdate >= delay) {
      // Enough time has passed, update immediately
      lastUpdateRef.current = now;
      setThrottledValue(value);
    } else {
      // Schedule update for remaining time
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        lastUpdateRef.current = Date.now();
        setThrottledValue(value);
      }, delay - timeSinceLastUpdate);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [value, delay]);

  return throttledValue;
}
