/**
 * Reconnection Manager
 * Handles WebSocket reconnection logic with exponential backoff and jitter
 */

import { WEBSOCKET } from './constants';

/**
 * Calculate delay with exponential backoff and jitter
 * @param {number} attempt - Current attempt number (1-based)
 * @param {number} baseDelay - Base delay in milliseconds
 * @returns {number} Calculated delay in milliseconds
 */
function calculateDelay(attempt, baseDelay = WEBSOCKET.RECONNECT_DELAY) {
  // Exponential backoff: baseDelay * 2^(attempt-1)
  const exponentialDelay = baseDelay * Math.pow(2, attempt - 1);
  
  // Add jitter (random 0-30% of delay) to prevent thundering herd
  const jitter = exponentialDelay * 0.3 * Math.random();
  
  return Math.min(exponentialDelay + jitter, 30000); // Cap at 30 seconds
}

/**
 * Reconnection Manager Class
 * Manages WebSocket reconnection attempts with exponential backoff
 */
export class ReconnectionManager {
  constructor(options = {}) {
    this.maxAttempts = options.maxAttempts || WEBSOCKET.MAX_RECONNECT_ATTEMPTS;
    this.baseDelay = options.baseDelay || WEBSOCKET.RECONNECT_DELAY;
    this.onReconnect = options.onReconnect || null;
    this.onMaxAttemptsReached = options.onMaxAttemptsReached || null;
    this.onAttempt = options.onAttempt || null;
    
    this.attempts = 0;
    this.timeoutId = null;
    this.isReconnecting = false;
  }

  /**
   * Start reconnection process
   * @param {Function} reconnectFn - Function to call for reconnection
   */
  start(reconnectFn) {
    if (this.isReconnecting) {
      return; // Already reconnecting
    }

    if (this.attempts >= this.maxAttempts) {
      if (this.onMaxAttemptsReached) {
        this.onMaxAttemptsReached(this.attempts);
      }
      return;
    }

    this.isReconnecting = true;
    this.attempts++;

    const delay = calculateDelay(this.attempts, this.baseDelay);

    if (this.onAttempt) {
      this.onAttempt(this.attempts, delay);
    }

    this.timeoutId = setTimeout(() => {
      try {
        if (reconnectFn) {
          reconnectFn();
        }
        
        if (this.onReconnect) {
          this.onReconnect(this.attempts);
        }
      } catch (error) {
        console.error('Reconnection attempt failed:', error);
        // Continue with next attempt
        this.isReconnecting = false;
        this.start(reconnectFn);
      }
    }, delay);
  }

  /**
   * Reset reconnection state (call when connection is successful)
   */
  reset() {
    this.attempts = 0;
    this.isReconnecting = false;
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  /**
   * Stop reconnection attempts
   */
  stop() {
    this.isReconnecting = false;
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  /**
   * Get current attempt number
   * @returns {number} Current attempt number
   */
  getAttempts() {
    return this.attempts;
  }

  /**
   * Check if max attempts reached
   * @returns {boolean} True if max attempts reached
   */
  isMaxAttemptsReached() {
    return this.attempts >= this.maxAttempts;
  }
}

/**
 * Create a reconnection manager instance
 * @param {Object} options - Configuration options
 * @returns {ReconnectionManager} Reconnection manager instance
 */
export function createReconnectionManager(options = {}) {
  return new ReconnectionManager(options);
}
