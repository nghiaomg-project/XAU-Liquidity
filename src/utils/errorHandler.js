/**
 * Centralized Error Handler
 * Provides consistent error handling, logging, and recovery strategies
 */

/**
 * Error types for categorization
 */
export const ErrorType = {
  NETWORK: 'NETWORK',
  API: 'API',
  WEBSOCKET: 'WEBSOCKET',
  VALIDATION: 'VALIDATION',
  UNKNOWN: 'UNKNOWN',
};

/**
 * Error severity levels
 */
export const ErrorSeverity = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
};

/**
 * Classify error type from error object
 * @param {Error|Object} error - Error object
 * @returns {string} Error type
 */
export function classifyError(error) {
  if (!error) return ErrorType.UNKNOWN;

  const message = error.message?.toLowerCase() || '';
  const stack = error.stack?.toLowerCase() || '';

  if (message.includes('network') || message.includes('fetch') || message.includes('connection')) {
    return ErrorType.NETWORK;
  }
  if (message.includes('websocket') || message.includes('ws')) {
    return ErrorType.WEBSOCKET;
  }
  if (message.includes('api') || message.includes('http') || message.includes('status')) {
    return ErrorType.API;
  }
  if (message.includes('validation') || message.includes('invalid')) {
    return ErrorType.VALIDATION;
  }

  return ErrorType.UNKNOWN;
}

/**
 * Determine error severity
 * @param {Error|Object} error - Error object
 * @param {string} errorType - Classified error type
 * @returns {string} Error severity
 */
export function getErrorSeverity(error, errorType) {
  if (errorType === ErrorType.NETWORK || errorType === ErrorType.WEBSOCKET) {
    // Network errors are usually medium severity (recoverable)
    return ErrorSeverity.MEDIUM;
  }
  if (errorType === ErrorType.API) {
    const status = error.status || error.statusCode;
    if (status >= 500) return ErrorSeverity.HIGH;
    if (status >= 400) return ErrorSeverity.MEDIUM;
    return ErrorSeverity.LOW;
  }
  return ErrorSeverity.LOW;
}

/**
 * Format error message for user display
 * @param {Error|Object} error - Error object
 * @param {string} context - Context where error occurred
 * @returns {string} User-friendly error message
 */
export function formatErrorMessage(error, context = '') {
  if (!error) return 'An unknown error occurred';

  const errorType = classifyError(error);
  const message = error.message || String(error);

  // User-friendly messages
  const userMessages = {
    [ErrorType.NETWORK]: 'Network connection error. Please check your internet connection.',
    [ErrorType.WEBSOCKET]: 'Real-time connection error. Attempting to reconnect...',
    [ErrorType.API]: `API error: ${message}`,
    [ErrorType.VALIDATION]: `Invalid data: ${message}`,
    [ErrorType.UNKNOWN]: `Error: ${message}`,
  };

  let userMessage = userMessages[errorType] || userMessages[ErrorType.UNKNOWN];

  if (context) {
    userMessage = `${context}: ${userMessage}`;
  }

  return userMessage;
}

/**
 * Log error with context
 * @param {Error|Object} error - Error object
 * @param {string} context - Context where error occurred
 * @param {Object} metadata - Additional metadata
 */
export function logError(error, context = '', metadata = {}) {
  const errorType = classifyError(error);
  const severity = getErrorSeverity(error, errorType);
  const message = formatErrorMessage(error, context);

  const logData = {
    timestamp: new Date().toISOString(),
    type: errorType,
    severity,
    context,
    message: error.message || String(error),
    stack: error.stack,
    ...metadata,
  };

  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.error('[Error Handler]', logData);
  } else {
    // In production, you might want to send to error tracking service
    console.error(`[${severity}] ${context}:`, error);
  }

  return logData;
}

/**
 * Check if error is retryable
 * @param {Error|Object} error - Error object
 * @returns {boolean} Whether error can be retried
 */
export function isRetryable(error) {
  const errorType = classifyError(error);
  
  // Network and WebSocket errors are usually retryable
  if (errorType === ErrorType.NETWORK || errorType === ErrorType.WEBSOCKET) {
    return true;
  }

  // API errors with 5xx status codes are retryable
  if (errorType === ErrorType.API) {
    const status = error.status || error.statusCode;
    return status >= 500;
  }

  return false;
}

/**
 * Create error object with standardized format
 * @param {Error|Object|string} error - Error input
 * @param {string} context - Context where error occurred
 * @returns {Object} Standardized error object
 */
export function createError(error, context = '') {
  if (typeof error === 'string') {
    error = new Error(error);
  }

  const errorType = classifyError(error);
  const severity = getErrorSeverity(error, errorType);
  const userMessage = formatErrorMessage(error, context);

  return {
    type: errorType,
    severity,
    message: error.message || String(error),
    userMessage,
    originalError: error,
    context,
    timestamp: new Date().toISOString(),
    retryable: isRetryable(error),
  };
}
