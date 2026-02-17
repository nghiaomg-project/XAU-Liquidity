/**
 * WebSocket API Service
 * Real-time data từ Bybit/Binance WebSocket
 */

import { WEBSOCKET, API, DEFAULT_SYMBOL, DEFAULT_EXCHANGE } from '../utils/constants';
import { ReconnectionManager } from '../utils/reconnectionManager';

export class WebSocketAPI {
  constructor(exchange = DEFAULT_EXCHANGE, symbol = DEFAULT_SYMBOL) {
    this.exchange = exchange;
    this.symbol = symbol;
    this.ws = null;
    this.reconnectionManager = new ReconnectionManager({
      maxAttempts: WEBSOCKET.MAX_RECONNECT_ATTEMPTS,
      baseDelay: WEBSOCKET.RECONNECT_DELAY,
      onAttempt: (attempt, delay) => {
        console.log(`Reconnecting in ${Math.round(delay)}ms (attempt ${attempt}/${WEBSOCKET.MAX_RECONNECT_ATTEMPTS})...`);
      },
      onMaxAttemptsReached: (attempts) => {
        console.error(`Max reconnection attempts (${attempts}) reached`);
      },
    });
    this.listeners = new Map();
    this.isConnected = false;
    this.onMessageCallback = null;
    this.onErrorCallback = null;
  }

  /**
   * Connect to WebSocket
   * @param {Function} onMessage - Callback khi nhận message
   * @param {Function} onError - Callback khi có lỗi
   */
  connect(onMessage, onError) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return;
    }

    // Store callbacks for reconnection
    this.onMessageCallback = onMessage;
    this.onErrorCallback = onError;

    try {
      if (this.exchange === 'bybit') {
        this._connectBybit(onMessage, onError);
      } else if (this.exchange === 'binance') {
        this._connectBinance(onMessage, onError);
      }
    } catch (error) {
      console.error('WebSocket connection error:', error);
      if (onError) onError(error);
    }
  }

  /**
   * Connect to Bybit WebSocket
   */
  _connectBybit(onMessage, onError) {
    // Bybit public WebSocket URL
    const wsUrl = 'wss://stream.bybit.com/v5/public/linear';
    
    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('Bybit WebSocket connected');
        this.isConnected = true;
        this.reconnectionManager.reset();

        // Subscribe to order book, ticker, and kline
        // Bybit v5 format: orderbook.{depth}.{symbol}
        const subscribeMessage = {
          op: 'subscribe',
          args: [
            `orderbook.${API.ORDERBOOK_WEBSOCKET_DEPTH}.${this.symbol}`,
            `tickers.${this.symbol}`,
            `kline.${API.KLINE_INTERVAL}.${this.symbol}`,
          ],
        };

        console.log('Subscribing to:', subscribeMessage);
        this.ws.send(JSON.stringify(subscribeMessage));
      };
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      if (onError) onError(new Error(`WebSocket creation failed: ${error.message}`));
      return;
    }

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        if (data.topic) {
          this._handleBybitMessage(data, onMessage);
        } else if (data.success !== undefined) {
          if (data.success) {
            console.log('Bybit subscription successful:', data.ret_msg || 'OK');
          } else {
            console.error('Bybit subscription failed:', data.ret_msg || 'Unknown error');
            if (onError) onError(new Error(`Subscription failed: ${data.ret_msg || 'Unknown error'}`));
          }
        } else if (data.ret_msg) {
          console.log('Bybit message:', data.ret_msg);
        }
      } catch (error) {
        console.error('Error parsing Bybit message:', error);
      }
    };

    this.ws.onerror = (error) => {
      console.error('Bybit WebSocket error:', error);
      const errorMsg = error.message || 'WebSocket connection error';
      if (onError) onError(new Error(errorMsg));
    };

    this.ws.onclose = () => {
      console.log('Bybit WebSocket closed');
      this.isConnected = false;
      this._attemptReconnect();
    };
  }

  /**
   * Connect to Binance WebSocket
   */
  _connectBinance(onMessage, onError) {
    // Binance futures WebSocket URL
    const wsUrl = `wss://fstream.binance.com/ws/${this.symbol.toLowerCase()}@depth20@100ms@ticker@kline_1m`;
    
    this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('Binance WebSocket connected');
        this.isConnected = true;
        this.reconnectionManager.reset();
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this._handleBinanceMessage(data, onMessage);
      } catch (error) {
        console.error('Error parsing Binance message:', error);
      }
    };

    this.ws.onerror = (error) => {
      console.error('Binance WebSocket error:', error);
      if (onError) onError(error);
    };

    this.ws.onclose = () => {
      console.log('Binance WebSocket closed');
      this.isConnected = false;
      this._attemptReconnect();
    };
  }

  /**
   * Handle Bybit WebSocket messages
   */
  _handleBybitMessage(data, onMessage) {
    try {
      const topic = data.topic;
      const type = data.type;

      if (topic && topic.includes('orderbook')) {
        // Order book update
        if (data.data && data.data.b && data.data.a) {
          const orderbook = {
            bids: data.data.b.map(b => [parseFloat(b[0]), parseFloat(b[1])]),
            asks: data.data.a.map(a => [parseFloat(a[0]), parseFloat(a[1])]),
            timestamp: data.ts || Date.now(),
          };
          onMessage({ type: 'orderbook', data: orderbook });
        }
      } else if (topic && topic.includes('tickers')) {
        // Ticker update
        if (data.data && data.data.lastPrice) {
          const ticker = {
            last: parseFloat(data.data.lastPrice),
            openInterest: parseFloat(data.data.openInterest || 0),
            quoteVolume: parseFloat(data.data.turnover24h || 0),
            volume: parseFloat(data.data.volume24h || 0),
            timestamp: data.ts || Date.now(),
          };
          onMessage({ type: 'ticker', data: ticker });
        }
      } else if (topic && topic.includes('kline')) {
        // Kline (candlestick) update
        if (data.data && Array.isArray(data.data) && data.data.length > 0) {
          const kline = data.data[0];
          if (kline && kline.start) {
            const candle = {
              timestamp: parseInt(kline.start),
              open: parseFloat(kline.open),
              high: parseFloat(kline.high),
              low: parseFloat(kline.low),
              close: parseFloat(kline.close),
              volume: parseFloat(kline.volume),
            };
            onMessage({ type: 'kline', data: candle });
          }
        }
      }
    } catch (error) {
      console.error('Error handling Bybit message:', error, data);
    }
  }

  /**
   * Handle Binance WebSocket messages
   */
  _handleBinanceMessage(data, onMessage) {
    if (data.e === 'depthUpdate') {
      // Order book update
      const orderbook = {
        bids: data.b.map(b => [parseFloat(b[0]), parseFloat(b[1])]),
        asks: data.a.map(a => [parseFloat(a[0]), parseFloat(a[1])]),
        timestamp: data.E,
      };
      onMessage({ type: 'orderbook', data: orderbook });
    } else if (data.e === '24hrTicker') {
      // Ticker update
      const ticker = {
        last: parseFloat(data.c),
        openInterest: parseFloat(data.openInterest || 0),
        quoteVolume: parseFloat(data.q || 0),
        volume: parseFloat(data.v || 0),
        timestamp: data.E,
      };
      onMessage({ type: 'ticker', data: ticker });
    } else if (data.e === 'kline') {
      // Kline update
      const k = data.k;
      const candle = {
        timestamp: k.t,
        open: parseFloat(k.o),
        high: parseFloat(k.h),
        low: parseFloat(k.l),
        close: parseFloat(k.c),
        volume: parseFloat(k.v),
      };
      onMessage({ type: 'kline', data: candle });
    }
  }

  /**
   * Attempt to reconnect using reconnection manager
   */
  _attemptReconnect() {
    if (!this.onMessageCallback || !this.onErrorCallback) {
      return; // No callbacks stored, can't reconnect
    }

    this.reconnectionManager.start(() => {
      this.connect(this.onMessageCallback, this.onErrorCallback);
    });
  }

  /**
   * Disconnect WebSocket
   */
  disconnect() {
    this.reconnectionManager.stop();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.isConnected = false;
    }
    this.onMessageCallback = null;
    this.onErrorCallback = null;
  }

  /**
   * Check if connected
   */
  get connected() {
    return this.isConnected && this.ws && this.ws.readyState === WebSocket.OPEN;
  }
}
