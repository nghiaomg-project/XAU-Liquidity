import { useState, useEffect, useCallback } from 'react';
import { ExchangeAPI } from '../services/exchangeApi';
import { calculateLiquidationLevels, getLargeOrders } from '../services/liquidationCalc';
import { formatPriceTimeline, formatSymbol } from '../utils/formatting/dataFormatter';
import { API, LIQUIDATION, DEFAULT_SYMBOL, DEFAULT_EXCHANGE } from '../utils/constants';

const REFRESH_INTERVAL = API.REFRESH_INTERVAL;

/**
 * Custom hook to fetch and process liquidation data
 * @param {string} symbol - Trading symbol (e.g., 'XAUTUSDT')
 * @param {string} exchange - Exchange name ('bybit' or 'binance')
 * @param {number} refreshInterval - Refresh interval in milliseconds (default: 60000)
 * @returns {Object} { data, loading, error, refresh }
 */
export function useLiquidationData(symbol = DEFAULT_SYMBOL, exchange = DEFAULT_EXCHANGE, refreshInterval = REFRESH_INTERVAL) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const api = new ExchangeAPI(exchange, symbol);
      
      // Fetch all data in parallel
      const [orderbook, ticker, ohlcv] = await Promise.all([
        api.fetchOrderBook(API.ORDERBOOK_LIMIT),
        api.fetchTicker(),
        api.fetchOHLCV(API.KLINE_INTERVAL, API.KLINE_LIMIT)
      ]);

      const currentPrice = ticker.last;
      
      // Calculate liquidation levels
      const buyLiquidation = calculateLiquidationLevels(
        orderbook.bids,
        currentPrice,
        'buy'
      );
      
      const sellLiquidation = calculateLiquidationLevels(
        orderbook.asks,
        currentPrice,
        'sell'
      );

      // Get large orders
      const largeBuys = getLargeOrders(orderbook.bids, currentPrice, LIQUIDATION.LARGE_ORDER_THRESHOLD);
      const largeSells = getLargeOrders(orderbook.asks, currentPrice, LIQUIDATION.LARGE_ORDER_THRESHOLD);

      // Format price timeline
      const priceTimeline = formatPriceTimeline(ohlcv);

      // Prepare data
      const formattedData = {
        symbol: formatSymbol(symbol),
        start_datetime: ohlcv.length > 0 
          ? new Date(ohlcv[0].timestamp).toISOString().slice(0, 19).replace('T', ' ')
          : new Date().toISOString().slice(0, 19).replace('T', ' '),
        end_datetime: ohlcv.length > 0
          ? new Date(ohlcv[ohlcv.length - 1].timestamp).toISOString().slice(0, 19).replace('T', ' ')
          : new Date().toISOString().slice(0, 19).replace('T', ' '),
        current_price: currentPrice,
        price_timeline: priceTimeline,
        large_buys: largeBuys,
        large_sells: largeSells,
        buy_liquidation: buyLiquidation,
        sell_liquidation: sellLiquidation,
        open_interest: ticker.openInterest,
        volume_24h: ticker.quoteVolume,
        mode: 'orderbook'
      };

      setData(formattedData);
    } catch (err) {
      console.error('Error fetching liquidation data:', err);
      setError(err.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, [symbol, exchange]);

  // Initial fetch and auto-refresh (only if refreshInterval > 0)
  useEffect(() => {
    fetchData();
    
    if (refreshInterval > 0) {
      const interval = setInterval(fetchData, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [fetchData, refreshInterval]);

  return {
    data,
    loading,
    error,
    refresh: fetchData
  };
}
