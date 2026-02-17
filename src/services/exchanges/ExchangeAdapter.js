/**
 * Base Exchange Adapter Interface
 * Defines the contract for exchange-specific implementations
 */

/**
 * Abstract base class for exchange adapters
 * All exchange adapters must implement these methods
 */
export class ExchangeAdapter {
  constructor(symbol) {
    if (this.constructor === ExchangeAdapter) {
      throw new Error('ExchangeAdapter is an abstract class and cannot be instantiated directly');
    }
    this.symbol = symbol;
  }

  /**
   * Fetch order book from exchange
   * @param {number} limit - Number of order book levels
   * @returns {Promise<{bids: Array, asks: Array}>}
   * @abstract
   */
  async fetchOrderBook(limit) {
    throw new Error('fetchOrderBook must be implemented by subclass');
  }

  /**
   * Fetch ticker data
   * @returns {Promise<Object>}
   * @abstract
   */
  async fetchTicker() {
    throw new Error('fetchTicker must be implemented by subclass');
  }

  /**
   * Fetch OHLCV (candlestick) data
   * @param {string} interval - Time interval
   * @param {number} limit - Number of candles
   * @param {number} startTime - Start timestamp
   * @param {number} endTime - End timestamp
   * @returns {Promise<Array>}
   * @abstract
   */
  async fetchOHLCV(interval, limit, startTime, endTime) {
    throw new Error('fetchOHLCV must be implemented by subclass');
  }

  /**
   * Get base URL for REST API
   * @returns {string}
   * @abstract
   */
  getBaseUrl() {
    throw new Error('getBaseUrl must be implemented by subclass');
  }

  /**
   * Get WebSocket URL
   * @returns {string}
   * @abstract
   */
  getWebSocketUrl() {
    throw new Error('getWebSocketUrl must be implemented by subclass');
  }

  /**
   * Map interval to exchange-specific format
   * @param {string} interval - Standard interval format
   * @returns {string} Exchange-specific interval format
   * @abstract
   */
  mapInterval(interval) {
    throw new Error('mapInterval must be implemented by subclass');
  }
}
