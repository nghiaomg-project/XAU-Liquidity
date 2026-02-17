import { useEffect, useRef, useMemo } from 'react';
import PropTypes from 'prop-types';
import { createChart, ColorType } from 'lightweight-charts';
import { CHART, LIQUIDATION, LEVERAGE_LEVELS, COLORS, API, LIQUIDATION_LINE } from '../../utils/constants';
import { 
  processLiquidationLevels, 
  aggregateLiquidationByPrice, 
  calculateLineStyle,
  hasSignificantLiquidationChange 
} from '../../utils/data/liquidationProcessor';

/**
 * Candlestick Chart Component với Liquidation Overlay
 */
export function CandlestickChart({ data }) {
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const candlestickSeriesRef = useRef(null);
  const liquidationSeriesRef = useRef([]);
  const markersRef = useRef([]);
  const prevLiquidationDataRef = useRef(null);

  useEffect(() => {
    if (!data || !chartContainerRef.current) return;

    const priceData = data.price_timeline;
    const largeBuys = data.large_buys || [];
    const largeSells = data.large_sells || [];
    const buyLiq = data.buy_liquidation || {};
    const sellLiq = data.sell_liquidation || {};
    const currentPrice = data.current_price;

    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
      candlestickSeriesRef.current = null;
      liquidationSeriesRef.current = [];
      markersRef.current = [];
    }

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'white' },
        textColor: '#333',
      },
      width: chartContainerRef.current.clientWidth,
      height: CHART.HEIGHT,
      grid: {
        vertLines: { 
          color: '#e0e0e0',
          style: 0,
        },
        horzLines: { 
          color: '#e0e0e0',
          style: 0,
        },
      },
      rightPriceScale: {
        borderColor: '#cccccc',
        scaleMargins: {
          top: CHART.SCALE_MARGINS.TOP,
          bottom: CHART.SCALE_MARGINS.BOTTOM,
        },
      },
      timeScale: {
        borderColor: '#cccccc',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 12,
        barSpacing: CHART.BAR_SPACING,
        fixLeftEdge: false,
        fixRightEdge: false,
      },
      crosshair: {
        mode: 1,
        vertLine: {
          width: 1,
          color: '#758696',
          style: 2, // Dashed
          labelBackgroundColor: '#758696',
        },
        horzLine: {
          width: 1,
          color: '#758696',
          style: 2, // Dashed
          labelBackgroundColor: '#758696',
        },
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: true,
      },
      handleScale: {
        axisPressedMouseMove: true,
        axisDoubleClickReset: true,
        axisTouchDrag: true,
        mouseWheel: true,
        pinch: true,
      },
    });

    chartRef.current = chart;

    // Prepare candlestick data and sort by time (ascending)
    const candlestickData = priceData.timestamp
      .map((ts, idx) => ({
        time: new Date(ts).getTime() / API.TIMESTAMP_DIVISOR,
        open: priceData.open[idx],
        high: priceData.high[idx],
        low: priceData.low[idx],
        close: priceData.close[idx],
      }))
      .sort((a, b) => a.time - b.time); // Sort by time ascending

    // Add candlestick series
    const candlestickSeries = chart.addCandlestickSeries({
      upColor: COLORS.CANDLESTICK.UP,
      downColor: COLORS.CANDLESTICK.DOWN,
      borderVisible: false,
      wickUpColor: '#26a69a',
      wickDownColor: '#ef5350',
    });

    candlestickSeries.setData(candlestickData);
    candlestickSeriesRef.current = candlestickSeries;

    // Update function for real-time data
    const updateCandlestick = (newCandle) => {
      if (!candlestickSeriesRef.current) return;
      
      const candleTime = Math.floor(newCandle.timestamp / API.TIMESTAMP_DIVISOR);
      
      // Find existing candle or add new one
      const existingIndex = candlestickData.findIndex(
        c => Math.floor(c.time) === candleTime
      );

      if (existingIndex >= 0) {
        // Update existing candle
        candlestickData[existingIndex] = {
          time: candleTime,
          open: newCandle.open,
          high: newCandle.high,
          low: newCandle.low,
          close: newCandle.close,
        };
      } else {
        // Add new candle
        candlestickData.push({
          time: candleTime,
          open: newCandle.open,
          high: newCandle.high,
          low: newCandle.low,
          close: newCandle.close,
        });
        // Sort by time
        candlestickData.sort((a, b) => a.time - b.time);
        
        // Keep only last N candles
        if (candlestickData.length > CHART.MAX_CANDLES) {
          candlestickData.splice(0, candlestickData.length - CHART.MAX_CANDLES);
        }
      }

      // Update chart
      candlestickSeriesRef.current.setData(candlestickData);
    };

    // Store update function for external access
    if (chartContainerRef.current) {
      chartContainerRef.current.updateCandlestick = updateCandlestick;
    }

    // Add liquidation levels as line series
    const leverageLevels = LEVERAGE_LEVELS;
    
    // Base colors for each leverage level
    const baseBuyColors = COLORS.LEVERAGE;
    const baseSellColors = COLORS.LEVERAGE;

    // Helper function to check if liquidation data changed significantly
    const hasSignificantChange = (oldData, newData, threshold = LIQUIDATION.SIGNIFICANT_CHANGE_THRESHOLD) => {
      if (!oldData) return true;
      
      for (const lev of leverageLevels) {
        const oldBuy = oldData.buy?.[lev]?.price || [];
        const newBuy = newData.buy?.[lev]?.price || [];
        const oldSell = oldData.sell?.[lev]?.price || [];
        const newSell = newData.sell?.[lev]?.price || [];
        
        // Check if top prices changed significantly
        if (oldBuy.length > 0 && newBuy.length > 0) {
          const oldTop = Math.max(...oldBuy);
          const newTop = Math.max(...newBuy);
          if (Math.abs(oldTop - newTop) / oldTop > threshold) return true;
        }
        
        if (oldSell.length > 0 && newSell.length > 0) {
          const oldTop = Math.max(...oldSell);
          const newTop = Math.max(...newSell);
          if (Math.abs(oldTop - newTop) / oldTop > threshold) return true;
        }
      }
      
      return false;
    };

    const currentLiquidationData = {
      buy: buyLiq,
      sell: sellLiq,
      currentPrice: currentPrice
    };

    const hasData = buyLiq && sellLiq && 
      (Object.keys(buyLiq).length > 0 || Object.keys(sellLiq).length > 0);
    
    const dataChanged = !prevLiquidationDataRef.current ||
      liquidationSeriesRef.current.length === 0 ||
      JSON.stringify(prevLiquidationDataRef.current.buy) !== JSON.stringify(buyLiq) ||
      JSON.stringify(prevLiquidationDataRef.current.sell) !== JSON.stringify(sellLiq) ||
      Math.abs(prevLiquidationDataRef.current.currentPrice - currentPrice) / currentPrice > LIQUIDATION.PRICE_CHANGE_THRESHOLD;

    if (hasData && dataChanged) {
      liquidationSeriesRef.current.forEach(series => {
        try {
          chart.removeSeries(series);
        } catch (e) {
        }
      });
      liquidationSeriesRef.current = [];

      // Use processor to get liquidation levels
      const { buyLevels, sellLevels, maxBuyAmount, maxSellAmount } = 
        processLiquidationLevels(buyLiq, sellLiq, currentPrice);

      // Aggregate by price
      const buyPriceMap = aggregateLiquidationByPrice(buyLevels);
      const sellPriceMap = aggregateLiquidationByPrice(sellLevels);

      const firstTime = candlestickData[0]?.time || Date.now() / API.TIMESTAMP_DIVISOR;
      const lastTime = candlestickData[candlestickData.length - 1]?.time || Date.now() / API.TIMESTAMP_DIVISOR;

      if (buyPriceMap.size > 0) {
        buyPriceMap.forEach((item) => {
          const { opacity, lineWidth } = calculateLineStyle(
            item.amount,
            maxBuyAmount,
            LIQUIDATION_LINE.OPACITY,
            LIQUIDATION_LINE.WIDTH
          );
          const baseColor = baseBuyColors[item.leverage] || baseBuyColors['10x'];
          
          try {
            const lineSeries = chart.addLineSeries({
              color: `rgba(${baseColor.r}, ${baseColor.g}, ${baseColor.b}, ${opacity})`,
              lineWidth: lineWidth,
              lineStyle: 1,
              title: `${item.leverage} Buy Liq`,
              priceFormat: {
                type: 'price',
                precision: CHART.PRICE_PRECISION,
                minMove: CHART.PRICE_MIN_MOVE,
              },
            });

            lineSeries.setData([
              { time: firstTime, value: item.price },
              { time: lastTime, value: item.price },
            ]);

            liquidationSeriesRef.current.push(lineSeries);
          } catch (error) {
            console.error('Error adding buy liquidation line:', error, item);
          }
        });
      }

      if (sellPriceMap.size > 0) {
        sellPriceMap.forEach((item) => {
          const { opacity, lineWidth } = calculateLineStyle(
            item.amount,
            maxSellAmount,
            LIQUIDATION_LINE.OPACITY,
            LIQUIDATION_LINE.WIDTH
          );
          const baseColor = baseSellColors[item.leverage] || baseSellColors['10x'];
          
          try {
            const lineSeries = chart.addLineSeries({
              color: `rgba(${baseColor.r}, ${baseColor.g}, ${baseColor.b}, ${opacity})`,
              lineWidth: lineWidth,
              lineStyle: 2,
              title: `${item.leverage} Sell Liq`,
              priceFormat: {
                type: 'price',
                precision: CHART.PRICE_PRECISION,
                minMove: CHART.PRICE_MIN_MOVE,
              },
            });

            lineSeries.setData([
              { time: firstTime, value: item.price },
              { time: lastTime, value: item.price },
            ]);

            liquidationSeriesRef.current.push(lineSeries);
          } catch (error) {
            console.error('Error adding sell liquidation line:', error, item);
          }
        });
      }

      prevLiquidationDataRef.current = currentLiquidationData;
    } else if (hasData && liquidationSeriesRef.current.length === 0) {
      const allBuyLevels = [];
      const allSellLevels = [];

      leverageLevels.forEach(lev => {
        if (buyLiq[lev]) {
          const prices = buyLiq[lev].price || [];
          const amounts = buyLiq[lev].amount || [];
          if (Array.isArray(prices) && prices.length > 0) {
            prices.forEach((price, idx) => {
              if (price != null && !isNaN(price) && price < currentPrice * 1.05) {
                const amount = (Array.isArray(amounts) && amounts[idx] != null) ? amounts[idx] : 0;
                if (amount > 0) {
                  allBuyLevels.push({ price, amount, leverage: lev });
                }
              }
            });
          }
        }
        if (sellLiq[lev]) {
          const prices = sellLiq[lev].price || [];
          const amounts = sellLiq[lev].amount || [];
          if (Array.isArray(prices) && prices.length > 0) {
            prices.forEach((price, idx) => {
              if (price != null && !isNaN(price) && price > currentPrice * 0.95) {
                const amount = (Array.isArray(amounts) && amounts[idx] != null) ? amounts[idx] : 0;
                if (amount > 0) {
                  allSellLevels.push({ price, amount, leverage: lev });
                }
              }
            });
          }
        }
      });

      if (allBuyLevels.length > 0 || allSellLevels.length > 0) {
        const maxBuyAmount = allBuyLevels.length > 0 ? Math.max(...allBuyLevels.map(l => l.amount)) : 1;
        const maxSellAmount = allSellLevels.length > 0 ? Math.max(...allSellLevels.map(l => l.amount)) : 1;

        const buyPriceMap = new Map();
        allBuyLevels.forEach(level => {
          const roundedPrice = Math.round(level.price * LIQUIDATION.PRICE_ROUNDING) / LIQUIDATION.PRICE_ROUNDING;
          const existing = buyPriceMap.get(roundedPrice) || { price: roundedPrice, amount: 0, leverage: level.leverage };
          existing.amount += level.amount;
          buyPriceMap.set(roundedPrice, existing);
        });

        const sellPriceMap = new Map();
        allSellLevels.forEach(level => {
          const roundedPrice = Math.round(level.price * LIQUIDATION.PRICE_ROUNDING) / LIQUIDATION.PRICE_ROUNDING;
          const existing = sellPriceMap.get(roundedPrice) || { price: roundedPrice, amount: 0, leverage: level.leverage };
          existing.amount += level.amount;
          sellPriceMap.set(roundedPrice, existing);
        });

        const firstTime = candlestickData[0]?.time || Date.now() / 1000;
        const lastTime = candlestickData[candlestickData.length - 1]?.time || Date.now() / 1000;

        buyPriceMap.forEach((item) => {
          const normalizedAmount = maxBuyAmount > 0 ? item.amount / maxBuyAmount : 0;
          const opacity = Math.max(LIQUIDATION_LINE.OPACITY.MIN, Math.min(LIQUIDATION_LINE.OPACITY.MAX, LIQUIDATION_LINE.OPACITY.MIN + normalizedAmount * LIQUIDATION_LINE.OPACITY.NORMALIZATION_FACTOR));
          const lineWidth = Math.max(LIQUIDATION_LINE.WIDTH.MIN, Math.min(LIQUIDATION_LINE.WIDTH.MAX, LIQUIDATION_LINE.WIDTH.MIN + normalizedAmount * LIQUIDATION_LINE.WIDTH.NORMALIZATION_FACTOR));
          const baseColor = baseBuyColors[item.leverage] || baseBuyColors['10x'];
          
          try {
            const lineSeries = chart.addLineSeries({
              color: `rgba(${baseColor.r}, ${baseColor.g}, ${baseColor.b}, ${opacity})`,
              lineWidth: lineWidth,
              lineStyle: 1,
              title: `${item.leverage} Buy Liq`,
              priceFormat: { type: 'price', precision: 2, minMove: 0.01 },
            });
            lineSeries.setData([
              { time: firstTime, value: item.price },
              { time: lastTime, value: item.price },
            ]);
            liquidationSeriesRef.current.push(lineSeries);
          } catch (error) {
            console.error('Error adding buy liquidation line (fallback):', error);
          }
        });

        sellPriceMap.forEach((item) => {
          const normalizedAmount = maxSellAmount > 0 ? item.amount / maxSellAmount : 0;
          const opacity = Math.max(LIQUIDATION_LINE.OPACITY.MIN, Math.min(LIQUIDATION_LINE.OPACITY.MAX, LIQUIDATION_LINE.OPACITY.MIN + normalizedAmount * LIQUIDATION_LINE.OPACITY.NORMALIZATION_FACTOR));
          const lineWidth = Math.max(LIQUIDATION_LINE.WIDTH.MIN, Math.min(LIQUIDATION_LINE.WIDTH.MAX, LIQUIDATION_LINE.WIDTH.MIN + normalizedAmount * LIQUIDATION_LINE.WIDTH.NORMALIZATION_FACTOR));
          const baseColor = baseSellColors[item.leverage] || baseSellColors['10x'];
          
          try {
            const lineSeries = chart.addLineSeries({
              color: `rgba(${baseColor.r}, ${baseColor.g}, ${baseColor.b}, ${opacity})`,
              lineWidth: lineWidth,
              lineStyle: 2,
              title: `${item.leverage} Sell Liq`,
              priceFormat: { type: 'price', precision: 2, minMove: 0.01 },
            });
            lineSeries.setData([
              { time: firstTime, value: item.price },
              { time: lastTime, value: item.price },
            ]);
            liquidationSeriesRef.current.push(lineSeries);
          } catch (error) {
            console.error('Error adding sell liquidation line (fallback):', error);
          }
        });

        prevLiquidationDataRef.current = currentLiquidationData;
      }
    }

    const currentPriceSeries = chart.addLineSeries({
      color: COLORS.CURRENT_PRICE,
      lineWidth: 2,
      lineStyle: 0,
      title: 'Current Price',
      priceFormat: {
        type: 'price',
        precision: 2,
        minMove: 0.01,
      },
    });

    const firstTime = candlestickData[0]?.time || Date.now() / 1000;
    const lastTime = candlestickData[candlestickData.length - 1]?.time || Date.now() / 1000;

    currentPriceSeries.setData([
      { time: firstTime, value: currentPrice },
      { time: lastTime, value: currentPrice },
    ]);

    liquidationSeriesRef.current.push(currentPriceSeries);

    const markers = [];
    
    largeBuys.forEach(trade => {
      const tradeTime = new Date(trade.timestamp).getTime() / API.TIMESTAMP_DIVISOR;
      if (tradeTime >= candlestickData[0]?.time && tradeTime <= candlestickData[candlestickData.length - 1]?.time) {
        markers.push({
          time: tradeTime,
          position: 'belowBar',
          color: COLORS.LARGE_BUY,
          shape: 'circle',
          size: 1,
          text: 'Large BUY',
        });
      }
    });

    largeSells.forEach(trade => {
      const tradeTime = new Date(trade.timestamp).getTime() / API.TIMESTAMP_DIVISOR;
      if (tradeTime >= candlestickData[0]?.time && tradeTime <= candlestickData[candlestickData.length - 1]?.time) {
        markers.push({
          time: tradeTime,
          position: 'aboveBar',
          color: COLORS.LARGE_SELL,
          shape: 'circle',
          size: 1,
          text: 'Large SELL',
        });
      }
    });

    markers.sort((a, b) => a.time - b.time);

    if (markers.length > 0) {
      candlestickSeries.setMarkers(markers);
      markersRef.current = markers;
    }

    let resizeObserver = null;
    const handleResize = () => {
      if (chartRef.current && chartContainerRef.current) {
        try {
          chartRef.current.applyOptions({
            width: chartContainerRef.current.clientWidth,
          });
        } catch (error) {
          if (error.message && !error.message.includes('disposed')) {
            console.error('Error resizing chart:', error);
          }
        }
      }
    };

    if (typeof ResizeObserver !== 'undefined' && chartContainerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        handleResize();
      });
      resizeObserver.observe(chartContainerRef.current);
    } else {
      window.addEventListener('resize', handleResize);
    }

    handleResize();

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener('resize', handleResize);
      }

      if (chartRef.current) {
        try {
          chartRef.current.remove();
        } catch (error) {
        }
        chartRef.current = null;
        candlestickSeriesRef.current = null;
        liquidationSeriesRef.current = [];
        markersRef.current = [];
      }
    };
  }, [data]);

  return <div ref={chartContainerRef} style={{ width: '100%', height: `${CHART.HEIGHT}px` }} />;
}

CandlestickChart.propTypes = {
  data: PropTypes.shape({
    price_timeline: PropTypes.shape({
      timestamp: PropTypes.arrayOf(PropTypes.string).isRequired,
      open: PropTypes.arrayOf(PropTypes.number).isRequired,
      high: PropTypes.arrayOf(PropTypes.number).isRequired,
      low: PropTypes.arrayOf(PropTypes.number).isRequired,
      close: PropTypes.arrayOf(PropTypes.number).isRequired,
      volume: PropTypes.arrayOf(PropTypes.number),
    }),
    current_price: PropTypes.number.isRequired,
    buy_liquidation: PropTypes.object,
    sell_liquidation: PropTypes.object,
    large_buys: PropTypes.arrayOf(PropTypes.object),
    large_sells: PropTypes.arrayOf(PropTypes.object),
  }).isRequired,
};
