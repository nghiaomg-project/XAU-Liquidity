/**
 * Application Configuration
 * Centralized configuration for the entire application
 */

import { DEFAULT_SYMBOL, DEFAULT_EXCHANGE, API, EXCHANGES } from '../utils/constants';

/**
 * Application-wide configuration
 */
export const appConfig = {
  // Default settings
  defaultSymbol: DEFAULT_SYMBOL,
  defaultExchange: DEFAULT_EXCHANGE,
  
  // API Configuration
  api: {
    orderbookLimit: API.ORDERBOOK_LIMIT,
    klineInterval: API.KLINE_INTERVAL,
    klineLimit: API.KLINE_LIMIT,
    refreshInterval: API.REFRESH_INTERVAL,
    orderbookFetchInterval: API.ORDERBOOK_FETCH_INTERVAL,
    daysBack: API.DAYS_BACK,
  },

  // Exchange settings
  exchanges: {
    [EXCHANGES.BYBIT]: {
      name: 'Bybit',
      baseUrl: 'https://api.bybit.com',
      wsUrl: 'wss://stream.bybit.com/v5/public/linear',
      supported: true,
    },
    [EXCHANGES.BINANCE]: {
      name: 'Binance',
      baseUrl: 'https://fapi.binance.com',
      wsUrl: 'wss://fstream.binance.com',
      supported: true,
    },
  },

  // Feature flags
  features: {
    websocket: true,
    polling: true,
    errorBoundary: true,
    realTimeUpdates: true,
  },

  // Environment
  env: {
    isDevelopment: import.meta.env.DEV,
    isProduction: import.meta.env.PROD,
    mode: import.meta.env.MODE || 'development',
  },
};

/**
 * Get exchange configuration
 * @param {string} exchange - Exchange name
 * @returns {Object|null} Exchange configuration or null if not found
 */
export function getExchangeConfig(exchange) {
  return appConfig.exchanges[exchange] || null;
}

/**
 * Check if feature is enabled
 * @param {string} feature - Feature name
 * @returns {boolean} True if feature is enabled
 */
export function isFeatureEnabled(feature) {
  return appConfig.features[feature] === true;
}
