/**
 * Data Formatter
 * Format data từ exchange APIs thành format cho components
 */

import { format } from 'date-fns';

/**
 * Format OHLCV data for candlestick chart
 * @param {Array} ohlcv - OHLCV data from exchange
 * @returns {Object} Formatted price timeline data
 */
export function formatPriceTimeline(ohlcv) {
  if (!ohlcv || ohlcv.length === 0) {
    return {
      timestamp: [],
      open: [],
      high: [],
      low: [],
      close: [],
      volume: []
    };
  }

  return {
    timestamp: ohlcv.map(c => format(new Date(c.timestamp), 'yyyy-MM-dd HH:mm:ss')),
    open: ohlcv.map(c => c.open),
    high: ohlcv.map(c => c.high),
    low: ohlcv.map(c => c.low),
    close: ohlcv.map(c => c.close),
    volume: ohlcv.map(c => c.volume)
  };
}

/**
 * Format symbol for display
 * @param {string} symbol - Exchange symbol
 * @returns {string} Display symbol
 */
export function formatSymbol(symbol) {
  return symbol.replace('/USDT:USDT', '/USDT').replace(':USDT', '');
}

/**
 * Format number with commas
 * @param {number} num - Number to format
 * @param {number} decimals - Number of decimal places
 * @returns {string} Formatted number
 */
export function formatNumber(num, decimals = 2) {
  if (num === null || num === undefined) return '—';
  return num.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

/**
 * Format large numbers (K, M, B)
 * @param {number} num - Number to format
 * @returns {string} Formatted number
 */
export function formatLargeNumber(num) {
  if (num === null || num === undefined) return '—';
  
  if (num >= 1e9) {
    return (num / 1e9).toFixed(2) + 'B';
  } else if (num >= 1e6) {
    return (num / 1e6).toFixed(2) + 'M';
  } else if (num >= 1e3) {
    return (num / 1e3).toFixed(2) + 'K';
  }
  
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}
