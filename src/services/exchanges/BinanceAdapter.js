/**
 * Binance Exchange Adapter
 * Implements Binance-specific API calls
 */

import { ExchangeAdapter } from './ExchangeAdapter';
import { createError, logError } from '../../utils/errorHandler';

const BINANCE_BASE = 'https://fapi.binance.com';

export class BinanceAdapter extends ExchangeAdapter {
  getBaseUrl() {
    return BINANCE_BASE;
  }

  getWebSocketUrl() {
    return 'wss://fstream.binance.com';
  }

  mapInterval(interval) {
    const intervalMap = {
      '1h': '1h',
      '4h': '4h',
      '1d': '1d',
    };
    return intervalMap[interval] || interval;
  }

  async fetchOrderBook(limit = 1000) {
    try {
      const response = await fetch(
        `${BINANCE_BASE}/fapi/v1/depth?symbol=${this.symbol}&limit=${limit}`
      );
      
      if (!response.ok) {
        throw new Error(`Binance API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      return {
        bids: data.bids.map(b => [parseFloat(b[0]), parseFloat(b[1])]),
        asks: data.asks.map(a => [parseFloat(a[0]), parseFloat(a[1])])
      };
    } catch (error) {
      const errorObj = createError(error, `BinanceAdapter.fetchOrderBook(${this.symbol})`);
      logError(error, `BinanceAdapter.fetchOrderBook(${this.symbol})`);
      throw errorObj;
    }
  }

  async fetchTicker() {
    try {
      const response = await fetch(
        `${BINANCE_BASE}/fapi/v1/ticker/24hr?symbol=${this.symbol}`
      );
      
      if (!response.ok) {
        throw new Error(`Binance API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      return {
        last: parseFloat(data.lastPrice),
        openInterest: parseFloat(data.openInterest || 0),
        quoteVolume: parseFloat(data.quoteVolume || 0),
        volume: parseFloat(data.volume || 0)
      };
    } catch (error) {
      const errorObj = createError(error, `BinanceAdapter.fetchTicker(${this.symbol})`);
      logError(error, `BinanceAdapter.fetchTicker(${this.symbol})`);
      throw errorObj;
    }
  }

  async fetchOHLCV(interval = '60', limit = 360, startTime, endTime) {
    try {
      const binanceInterval = this.mapInterval(interval);
      
      const response = await fetch(
        `${BINANCE_BASE}/fapi/v1/klines?symbol=${this.symbol}&interval=${binanceInterval}&startTime=${startTime}&endTime=${endTime}&limit=${limit}`
      );
      
      if (!response.ok) {
        throw new Error(`Binance API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      return data.map(k => ({
        timestamp: parseInt(k[0]),
        open: parseFloat(k[1]),
        high: parseFloat(k[2]),
        low: parseFloat(k[3]),
        close: parseFloat(k[4]),
        volume: parseFloat(k[5])
      }));
    } catch (error) {
      const errorObj = createError(error, `BinanceAdapter.fetchOHLCV(${this.symbol})`);
      logError(error, `BinanceAdapter.fetchOHLCV(${this.symbol})`);
      throw errorObj;
    }
  }
}
