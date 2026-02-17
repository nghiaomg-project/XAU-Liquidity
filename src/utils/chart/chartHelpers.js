/**
 * Chart Helper Functions
 * Utility functions for chart operations
 */

import { CHART, API } from '../constants';

/**
 * Convert timestamp to Unix timestamp (seconds)
 * @param {string|number} timestamp - Timestamp in various formats
 * @returns {number} Unix timestamp in seconds
 */
export function toUnixTimestamp(timestamp) {
  if (typeof timestamp === 'string') {
    return new Date(timestamp).getTime() / API.TIMESTAMP_DIVISOR;
  }
  return timestamp / API.TIMESTAMP_DIVISOR;
}

/**
 * Sort candlestick data by time (ascending)
 * @param {Array} candlestickData - Array of candlestick objects
 * @returns {Array} Sorted candlestick data
 */
export function sortCandlestickData(candlestickData) {
  return [...candlestickData].sort((a, b) => a.time - b.time);
}

/**
 * Limit candlestick data to max candles
 * @param {Array} candlestickData - Array of candlestick objects
 * @param {number} maxCandles - Maximum number of candles
 * @returns {Array} Limited candlestick data
 */
export function limitCandlestickData(candlestickData, maxCandles = CHART.MAX_CANDLES) {
  if (candlestickData.length <= maxCandles) {
    return candlestickData;
  }
  return candlestickData.slice(-maxCandles);
}
