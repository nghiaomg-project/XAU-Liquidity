/**
 * Bybit Exchange Adapter
 * Implements Bybit-specific API calls
 */

import { ExchangeAdapter } from './ExchangeAdapter';
import { createError, logError } from '../../utils/errorHandler';

const BYBIT_BASE = 'https://api.bybit.com';

export class BybitAdapter extends ExchangeAdapter {
  getBaseUrl() {
    return BYBIT_BASE;
  }

  getWebSocketUrl() {
    return 'wss://stream.bybit.com/v5/public/linear';
  }

  mapInterval(interval) {
    const intervalMap = {
      '1h': '60',
      '4h': '240',
      '1d': 'D',
    };
    return intervalMap[interval] || interval;
  }

  async fetchOrderBook(limit = 1000) {
    try {
      const response = await fetch(
        `${BYBIT_BASE}/v5/market/orderbook?category=linear&symbol=${this.symbol}&limit=${limit}`
      );
      
      if (!response.ok) {
        throw new Error(`Bybit API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.retCode !== 0) {
        throw new Error(`Bybit API error: ${data.retMsg}`);
      }
      
      return {
        bids: data.result.b.map(b => [parseFloat(b[0]), parseFloat(b[1])]),
        asks: data.result.a.map(a => [parseFloat(a[0]), parseFloat(a[1])])
      };
    } catch (error) {
      const errorObj = createError(error, `BybitAdapter.fetchOrderBook(${this.symbol})`);
      logError(error, `BybitAdapter.fetchOrderBook(${this.symbol})`);
      throw errorObj;
    }
  }

  async fetchTicker() {
    try {
      const response = await fetch(
        `${BYBIT_BASE}/v5/market/tickers?category=linear&symbol=${this.symbol}`
      );
      
      if (!response.ok) {
        throw new Error(`Bybit API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.retCode !== 0) {
        throw new Error(`Bybit API error: ${data.retMsg}`);
      }
      
      const ticker = data.result.list[0];
      return {
        last: parseFloat(ticker.lastPrice),
        openInterest: parseFloat(ticker.openInterest || 0),
        quoteVolume: parseFloat(ticker.turnover24h || 0),
        volume: parseFloat(ticker.volume24h || 0)
      };
    } catch (error) {
      const errorObj = createError(error, `BybitAdapter.fetchTicker(${this.symbol})`);
      logError(error, `BybitAdapter.fetchTicker(${this.symbol})`);
      throw errorObj;
    }
  }

  async fetchOHLCV(interval = '60', limit = 360, startTime, endTime) {
    try {
      const bybitInterval = this.mapInterval(interval);
      
      const response = await fetch(
        `${BYBIT_BASE}/v5/market/kline?category=linear&symbol=${this.symbol}&interval=${bybitInterval}&start=${startTime}&end=${endTime}&limit=${limit}`
      );
      
      if (!response.ok) {
        throw new Error(`Bybit API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.retCode !== 0) {
        throw new Error(`Bybit API error: ${data.retMsg}`);
      }
      
      return data.result.list.map(k => ({
        timestamp: parseInt(k[0]),
        open: parseFloat(k[1]),
        high: parseFloat(k[2]),
        low: parseFloat(k[3]),
        close: parseFloat(k[4]),
        volume: parseFloat(k[5])
      }));
    } catch (error) {
      const errorObj = createError(error, `BybitAdapter.fetchOHLCV(${this.symbol})`);
      logError(error, `BybitAdapter.fetchOHLCV(${this.symbol})`);
      throw errorObj;
    }
  }
}
