import { useState, useEffect, useRef, useCallback } from 'react';
import { WebSocketAPI } from '../services/websocketApi';
import { ExchangeAPI } from '../services/exchangeApi';
import { calculateLiquidationLevels, getLargeOrders } from '../services/liquidationCalc';
import { formatPriceTimeline, formatSymbol } from '../utils/formatting/dataFormatter';
import { API, LIQUIDATION, CHART, WEBSOCKET } from '../utils/constants';

/**
 * Custom hook for real-time WebSocket data
 * @param {string} symbol - Trading symbol
 * @param {string} exchange - Exchange name
 * @param {Object} initialData - Initial data from REST API
 * @returns {Object} { data, loading, error, connected }
 */
export function useWebSocketData(symbol = 'XAUTUSDT', exchange = 'bybit', initialData = null) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState(null);
  const [connected, setConnected] = useState(false);
  
  const wsRef = useRef(null);
  const candlesRef = useRef([]);
  const currentPriceRef = useRef(null);
  const orderbookRef = useRef(null);
  const apiRef = useRef(null);
  const orderbookFetchIntervalRef = useRef(null);

  // Initialize candles from initial data
  useEffect(() => {
    if (initialData && initialData.price_timeline) {
      const candles = initialData.price_timeline.timestamp.map((ts, idx) => ({
        timestamp: new Date(ts).getTime() / API.TIMESTAMP_DIVISOR,
        open: initialData.price_timeline.open[idx],
        high: initialData.price_timeline.high[idx],
        low: initialData.price_timeline.low[idx],
        close: initialData.price_timeline.close[idx],
        volume: initialData.price_timeline.volume[idx],
      }));
      candlesRef.current = candles;
      currentPriceRef.current = initialData.current_price;
      
      // Initialize orderbook from initial data if available
      if (initialData.buy_liquidation && initialData.sell_liquidation) {
        // Store initial liquidation data as fallback
        orderbookRef.current = {
          bids: [],
          asks: [],
          lastUpdate: Date.now(),
          initialized: true
        };
      }
    }
  }, [initialData]);

  // Update data state
  const updateData = useCallback(() => {
    if (!currentPriceRef.current) return;

    const currentPrice = currentPriceRef.current;
    let buyLiquidation = {};
    let sellLiquidation = {};
    let largeBuys = [];
    let largeSells = [];

    // Calculate liquidation levels from order book
    if (orderbookRef.current && orderbookRef.current.bids && orderbookRef.current.asks) {
      try {
        buyLiquidation = calculateLiquidationLevels(
          orderbookRef.current.bids,
          currentPrice,
          'buy'
        );
        sellLiquidation = calculateLiquidationLevels(
          orderbookRef.current.asks,
          currentPrice,
          'sell'
        );
        largeBuys = getLargeOrders(orderbookRef.current.bids, currentPrice, LIQUIDATION.LARGE_ORDER_THRESHOLD);
        largeSells = getLargeOrders(orderbookRef.current.asks, currentPrice, LIQUIDATION.LARGE_ORDER_THRESHOLD);
      } catch (error) {
        console.error('Error calculating liquidation levels:', error);
        // Fallback to existing data
        setData(prevData => {
          if (prevData) {
            return {
              ...prevData,
              buy_liquidation: prevData.buy_liquidation || {},
              sell_liquidation: prevData.sell_liquidation || {},
              large_buys: prevData.large_buys || [],
              large_sells: prevData.large_sells || [],
            };
          }
          return prevData;
        });
        return;
      }
    } else {
      // Use existing liquidation data if orderbook not available yet
      setData(prevData => {
        if (prevData) {
          return {
            ...prevData,
            buy_liquidation: prevData.buy_liquidation || {},
            sell_liquidation: prevData.sell_liquidation || {},
            large_buys: prevData.large_buys || [],
            large_sells: prevData.large_sells || [],
          };
        }
        return prevData;
      });
      return;
    }

    // Format price timeline
    const priceTimeline = {
      timestamp: candlesRef.current.map(c => 
        new Date(c.timestamp * API.TIMESTAMP_DIVISOR).toISOString().slice(0, 19).replace('T', ' ')
      ),
      open: candlesRef.current.map(c => c.open),
      high: candlesRef.current.map(c => c.high),
      low: candlesRef.current.map(c => c.low),
      close: candlesRef.current.map(c => c.close),
      volume: candlesRef.current.map(c => c.volume),
    };

    setData(prevData => ({
      symbol: formatSymbol(symbol),
      start_datetime: candlesRef.current.length > 0
        ? new Date(candlesRef.current[0].timestamp * API.TIMESTAMP_DIVISOR).toISOString().slice(0, 19).replace('T', ' ')
        : new Date().toISOString().slice(0, 19).replace('T', ' '),
      end_datetime: candlesRef.current.length > 0
        ? new Date(candlesRef.current[candlesRef.current.length - 1].timestamp * API.TIMESTAMP_DIVISOR).toISOString().slice(0, 19).replace('T', ' ')
        : new Date().toISOString().slice(0, 19).replace('T', ' '),
      current_price: currentPrice,
      price_timeline: priceTimeline,
      large_buys: largeBuys,
      large_sells: largeSells,
      buy_liquidation: buyLiquidation,
      sell_liquidation: sellLiquidation,
      open_interest: prevData?.open_interest || null,
      volume_24h: prevData?.volume_24h || null,
      mode: 'websocket',
    }));
    setLoading(false);
  }, [symbol]);

  // Fetch orderbook from REST API periodically (every 1 minute)
  const fetchOrderbookFromAPI = useCallback(async () => {
    if (!apiRef.current || !currentPriceRef.current) return;
    
    try {
      const orderbook = await apiRef.current.fetchOrderBook(API.ORDERBOOK_LIMIT);
      const now = Date.now();
      
      // Update orderbook (no throttle needed since we fetch every minute)
      orderbookRef.current = {
        bids: orderbook.bids,
        asks: orderbook.asks,
        lastUpdate: now
      };
      updateData();
    } catch (error) {
      console.error('Error fetching orderbook from REST API:', error);
    }
  }, [updateData]);

  // Handle WebSocket messages
  const handleMessage = useCallback((message) => {
    if (message.type === 'kline') {
      // Update candlestick
      const candle = message.data;
      const candleTime = Math.floor(candle.timestamp / API.TIMESTAMP_DIVISOR);

      // Find existing candle or create new one
      const existingIndex = candlesRef.current.findIndex(
        c => Math.floor(c.timestamp) === candleTime
      );

      if (existingIndex >= 0) {
        // Update existing candle
        candlesRef.current[existingIndex] = {
          timestamp: candleTime,
          open: candle.open,
          high: candle.high,
          low: candle.low,
          close: candle.close,
          volume: candle.volume,
        };
      } else {
        // Add new candle (sorted by time)
        candlesRef.current.push({
          timestamp: candleTime,
          open: candle.open,
          high: candle.high,
          low: candle.low,
          close: candle.close,
          volume: candle.volume,
        });
        candlesRef.current.sort((a, b) => a.timestamp - b.timestamp);
      }

      // Keep only last N candles
      if (candlesRef.current.length > CHART.MAX_CANDLES) {
        candlesRef.current = candlesRef.current.slice(-CHART.MAX_CANDLES);
      }

      // Update data
      updateData();
    } else if (message.type === 'ticker') {
      // Update current price
      currentPriceRef.current = message.data.last;
      updateData();
    } else if (message.type === 'orderbook') {
      // Update order book and recalculate liquidation levels
      // Throttle orderbook updates to reduce flickering
      const now = Date.now();
      if (!orderbookRef.current || !orderbookRef.current.lastUpdate || (now - (orderbookRef.current.lastUpdate || 0)) > WEBSOCKET.ORDERBOOK_THROTTLE_MS) {
        orderbookRef.current = {
          ...message.data,
          lastUpdate: now
        };
        updateData();
      }
    }
  }, [updateData]);

  // Connect WebSocket and setup REST API fallback
  useEffect(() => {
    if (!symbol || !exchange) return;

    // Initialize REST API for orderbook fallback
    apiRef.current = new ExchangeAPI(exchange, symbol);

    // Fetch orderbook immediately from REST API
    fetchOrderbookFromAPI();

    // Setup periodic orderbook fetch from REST API
    orderbookFetchIntervalRef.current = setInterval(fetchOrderbookFromAPI, API.ORDERBOOK_FETCH_INTERVAL);

    // Small delay to ensure initial data is loaded first
    const connectTimeout = setTimeout(() => {
      try {
        const ws = new WebSocketAPI(exchange, symbol);
        wsRef.current = ws;

        ws.connect(
          handleMessage,
          (err) => {
            console.error('WebSocket error:', err);
            setError(err?.message || 'WebSocket connection error');
            setConnected(false);
          }
        );

        // Set connected after a short delay to allow connection to establish
        setTimeout(() => {
          setConnected(ws.connected);
        }, WEBSOCKET.CONNECTION_CHECK_DELAY);
      } catch (error) {
        console.error('Failed to initialize WebSocket:', error);
        setError(error.message || 'Failed to initialize WebSocket');
        setConnected(false);
      }
    }, WEBSOCKET.INITIAL_CONNECT_DELAY);

    return () => {
      clearTimeout(connectTimeout);
      if (orderbookFetchIntervalRef.current) {
        clearInterval(orderbookFetchIntervalRef.current);
        orderbookFetchIntervalRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.disconnect();
        wsRef.current = null;
      }
    };
  }, [symbol, exchange, handleMessage, fetchOrderbookFromAPI]);

  return {
    data,
    loading,
    error,
    connected,
  };
}
