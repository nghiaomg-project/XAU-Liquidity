import { useState, useEffect, useRef, useCallback } from 'react';
import { UI } from '../utils/constants';

/**
 * Custom hook for countdown timer
 * @param {number} initialSeconds - Initial countdown seconds (default: 60)
 * @param {Function} onComplete - Callback when countdown reaches 0
 * @returns {Object} { seconds, reset }
 */
export function useCountdown(initialSeconds = UI.COUNTDOWN_INTERVAL, onComplete = null) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (seconds <= 0) {
      if (onComplete) {
        onComplete();
      }
      setSeconds(initialSeconds);
      return;
    }

    intervalRef.current = setInterval(() => {
      setSeconds(prev => {
        if (prev <= 1) {
          if (onComplete) {
            onComplete();
          }
          return initialSeconds;
        }
        return prev - 1;
      });
    }, UI.COUNTDOWN_UPDATE_INTERVAL);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [seconds, initialSeconds, onComplete]);

  const reset = useCallback(() => {
    setSeconds(initialSeconds);
  }, [initialSeconds]);

  return { seconds, reset };
}
