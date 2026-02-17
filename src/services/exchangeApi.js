/**
 * Exchange API Service
 * Uses Strategy pattern with exchange-specific adapters
 */

import { API, DEFAULT_SYMBOL, DEFAULT_EXCHANGE, EXCHANGES } from '../utils/constants';
import { BybitAdapter } from './exchanges/BybitAdapter';
import { BinanceAdapter } from './exchanges/BinanceAdapter';

export class ExchangeAPI {
  constructor(exchange = DEFAULT_EXCHANGE, symbol = DEFAULT_SYMBOL) {
    this.exchange = exchange;
    this.symbol = symbol;
    this.adapter = this._createAdapter(exchange, symbol);
  }

  /**
   * Create appropriate adapter based on exchange
   * @param {string} exchange - Exchange name
   * @param {string} symbol - Trading symbol
   * @returns {ExchangeAdapter} Exchange adapter instance
   * @private
   */
  _createAdapter(exchange, symbol) {
    switch (exchange) {
      case EXCHANGES.BYBIT:
        return new BybitAdapter(symbol);
      case EXCHANGES.BINANCE:
        return new BinanceAdapter(symbol);
      default:
        throw new Error(`Unsupported exchange: ${exchange}`);
    }
  }

  /**
   * Fetch order book from exchange
   * @param {number} limit - Number of order book levels (default: 1000)
   * @returns {Promise<{bids: Array, asks: Array}>}
   */
  async fetchOrderBook(limit = API.ORDERBOOK_LIMIT) {
    return this.adapter.fetchOrderBook(limit);
  }

  /**
   * Fetch ticker data
   * @returns {Promise<Object>}
   */
  async fetchTicker() {
    return this.adapter.fetchTicker();
  }

  /**
   * Fetch OHLCV (candlestick) data
   * @param {string} interval - Time interval (1h, 4h, 1d, etc.)
   * @param {number} limit - Number of candles
   * @returns {Promise<Array>}
   */
  async fetchOHLCV(interval = API.KLINE_INTERVAL, limit = API.KLINE_LIMIT) {
    const endTime = Date.now();
    const startTime = endTime - (API.DAYS_BACK * 24 * 60 * 60 * 1000);
    return this.adapter.fetchOHLCV(interval, limit, startTime, endTime);
  }

  /**
   * Get milliseconds timestamp (for compatibility)
   */
  milliseconds() {
    return Date.now();
  }

  /**
   * Get adapter instance (for advanced usage)
   * @returns {ExchangeAdapter} Adapter instance
   */
  getAdapter() {
    return this.adapter;
  }
}
