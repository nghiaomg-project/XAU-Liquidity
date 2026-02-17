import { useEffect, useRef, useMemo, useCallback } from 'react';
import PropTypes from 'prop-types';
import { LEVERAGE_LEVELS, LIQUIDATION, HEATMAP, COLORS, CHART } from '../../utils/constants';
import { useDebouncedCallback } from '../../hooks/useDebounce';

/**
 * Liquidation Heatmap Component
 * Horizontal bar chart showing liquidation amounts by price level
 * Price levels on Y-axis (vertical), Amount on X-axis (horizontal)
 * 
 * @param {Object} props
 * @param {Object} props.data - Liquidation data object
 * @param {number} props.data.current_price - Current market price
 * @param {Object} props.data.buy_liquidation - Buy liquidation levels by leverage
 * @param {Object} props.data.sell_liquidation - Sell liquidation levels by leverage
 */
export function LiquidationHeatmap({ data }) {
  const canvasRef = useRef(null);
  const lastDataRef = useRef(null);

  // Memoize processed data to avoid unnecessary recalculations
  const processedData = useMemo(() => {
    if (!data) {
      console.log('LiquidationHeatmap: No data');
      return null;
    }

    if (!data.buy_liquidation || !data.sell_liquidation) {
      console.log('LiquidationHeatmap: Missing liquidation data', {
        hasBuy: !!data.buy_liquidation,
        hasSell: !!data.sell_liquidation,
        currentPrice: data.current_price
      });
      return null;
    }

    if (!data.current_price) {
      console.log('LiquidationHeatmap: No current price');
      return null;
    }

    const buyLiq = data.buy_liquidation || {};
    const sellLiq = data.sell_liquidation || {};
    const currentPrice = data.current_price;

    // Collect all price levels and amounts
    const allPriceAmounts = new Map();
    const leverageLevels = LEVERAGE_LEVELS;

    leverageLevels.forEach(lev => {
      // Buy liquidation
      if (buyLiq[lev]) {
        const prices = buyLiq[lev].price || [];
        const amounts = buyLiq[lev].amount || [];
        
        if (Array.isArray(prices) && prices.length > 0) {
          prices.forEach((price, idx) => {
            if (price != null && !isNaN(price) && price > 0) {
              // Wider filter: allow prices within configured range of current price for buy liquidations
              if (price < currentPrice * LIQUIDATION.PRICE_FILTER_RANGE.BUY) {
                const roundedPrice = Math.round(price * LIQUIDATION.PRICE_ROUNDING) / LIQUIDATION.PRICE_ROUNDING;
                const amount = (Array.isArray(amounts) && amounts[idx] != null && amounts[idx] > 0) ? amounts[idx] : 0;
                if (amount > 0) {
                  const existing = allPriceAmounts.get(roundedPrice) || { buy: 0, sell: 0 };
                  existing.buy += amount;
                  allPriceAmounts.set(roundedPrice, existing);
                }
              }
            }
          });
        }
      }

      // Sell liquidation
      if (sellLiq[lev]) {
        const prices = sellLiq[lev].price || [];
        const amounts = sellLiq[lev].amount || [];
        
        if (Array.isArray(prices) && prices.length > 0) {
          prices.forEach((price, idx) => {
            if (price != null && !isNaN(price) && price > 0) {
              // Wider filter: allow prices within configured range of current price for sell liquidations
              if (price > currentPrice * LIQUIDATION.PRICE_FILTER_RANGE.SELL) {
                const roundedPrice = Math.round(price * LIQUIDATION.PRICE_ROUNDING) / LIQUIDATION.PRICE_ROUNDING;
                const amount = (Array.isArray(amounts) && amounts[idx] != null && amounts[idx] > 0) ? amounts[idx] : 0;
                if (amount > 0) {
                  const existing = allPriceAmounts.get(roundedPrice) || { buy: 0, sell: 0 };
                  existing.sell += amount;
                  allPriceAmounts.set(roundedPrice, existing);
                }
              }
            }
          });
        }
      }
    });

    if (allPriceAmounts.size === 0) {
      // Check if we have any data at all (even if filtered out)
      let hasAnyData = false;
      let totalPrices = 0;
      leverageLevels.forEach(lev => {
        if (buyLiq[lev] && Array.isArray(buyLiq[lev].price) && buyLiq[lev].price.length > 0) {
          hasAnyData = true;
          totalPrices += buyLiq[lev].price.length;
        }
        if (sellLiq[lev] && Array.isArray(sellLiq[lev].price) && sellLiq[lev].price.length > 0) {
          hasAnyData = true;
          totalPrices += sellLiq[lev].price.length;
        }
      });

      if (hasAnyData) {
        // Data exists but was filtered out - log for debugging
        const debugInfo = {
          buyLiqKeys: Object.keys(buyLiq),
          sellLiqKeys: Object.keys(sellLiq),
          currentPrice,
          totalPrices,
          buyLiqSample: buyLiq['10x'] ? {
            hasPrice: !!buyLiq['10x'].price,
            priceLength: buyLiq['10x'].price?.length || 0,
            priceSample: buyLiq['10x'].price?.slice(0, 5),
            hasAmount: !!buyLiq['10x'].amount,
            amountLength: buyLiq['10x'].amount?.length || 0,
            amountSample: buyLiq['10x'].amount?.slice(0, 5),
            priceRange: buyLiq['10x'].price?.length > 0 ? {
              min: Math.min(...buyLiq['10x'].price),
              max: Math.max(...buyLiq['10x'].price),
              withinRange: buyLiq['10x'].price.filter(p => p < currentPrice * 1.1).length
            } : null
          } : null
        };
        console.log('LiquidationHeatmap: Data exists but filtered out (check price range)', debugInfo);
      }
      return null;
    }

    // Sort prices
    const sortedPrices = Array.from(allPriceAmounts.entries())
      .sort((a, b) => a[0] - b[0]);

    // Calculate max amount for scaling
    const maxAmount = Math.max(
      ...sortedPrices.map(([, amounts]) => Math.max(amounts.buy || 0, amounts.sell || 0))
    );

    return {
      sortedPrices,
      maxAmount,
      currentPrice
    };
  }, [data]);

  // Memoize formatAmount function
  const formatAmount = useCallback((amount) => {
    if (amount >= 1e9) return (amount / 1e9).toFixed(1) + 'B';
    if (amount >= 1e6) return (amount / 1e6).toFixed(1) + 'M';
    if (amount >= 1e3) return (amount / 1e3).toFixed(1) + 'K';
    return amount.toFixed(0);
  }, []);

  // Use debounced callback for rendering
  const debouncedRender = useDebouncedCallback(() => {
    if (!canvasRef.current) return;

    // Check if data actually changed
    const dataKey = data ? JSON.stringify({
      buy: Object.keys(data.buy_liquidation || {}),
      sell: Object.keys(data.sell_liquidation || {}),
      price: data.current_price
    }) : null;

    if (dataKey === lastDataRef.current && processedData) {
      return; // Skip if data hasn't changed
    }

    lastDataRef.current = dataKey;

      if (!processedData) {
        // Draw "No data" message
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;

        canvas.width = width * window.devicePixelRatio;
        canvas.height = height * window.devicePixelRatio;
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = '#999';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('No liquidation data available', width / 2, height / 2);
        return;
      }

      const { sortedPrices, maxAmount, currentPrice } = processedData;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      // Set canvas size
      canvas.width = width * window.devicePixelRatio;
      canvas.height = height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

      // Clear canvas
      ctx.clearRect(0, 0, width, height);

    // Chart dimensions
    const padding = HEATMAP.PADDING;
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const barHeight = Math.min(HEATMAP.BAR_HEIGHT, chartHeight / sortedPrices.length);

    // Draw axes
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.beginPath();
    // Y-axis (price levels)
    ctx.moveTo(padding.left, padding.top);
    ctx.lineTo(padding.left, padding.top + chartHeight);
    // X-axis (amount)
    ctx.moveTo(padding.left, padding.top + chartHeight);
    ctx.lineTo(padding.left + chartWidth, padding.top + chartHeight);
    ctx.stroke();

    // Draw bars
    sortedPrices.forEach(([price, amounts], index) => {
      const y = padding.top + index * (chartHeight / sortedPrices.length) + barHeight / 2;

      // Buy liquidation (left side, red)
      if (amounts.buy > 0) {
        const barWidth = (amounts.buy / maxAmount) * chartWidth;
        ctx.fillStyle = COLORS.HEATMAP.BUY;
        ctx.fillRect(padding.left, y - barHeight / 2, -barWidth, barHeight);
      }

      // Sell liquidation (right side, blue)
      if (amounts.sell > 0) {
        const barWidth = (amounts.sell / maxAmount) * chartWidth;
        ctx.fillStyle = COLORS.HEATMAP.SELL;
        ctx.fillRect(padding.left, y - barHeight / 2, barWidth, barHeight);
      }

      // Price label
      ctx.fillStyle = '#333';
      ctx.font = '12px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(price.toFixed(CHART.PRICE_PRECISION), padding.left - HEATMAP.X_AXIS_LABEL_OFFSET, y + 4);

      // Highlight current price
      if (Math.abs(price - currentPrice) < HEATMAP.CURRENT_PRICE_HIGHLIGHT_THRESHOLD) {
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padding.left - 5, y);
        ctx.lineTo(padding.left + chartWidth, y);
        ctx.stroke();
      }
    });

    // X-axis labels (amount)
    ctx.fillStyle = '#333';
    ctx.font = '11px Arial';
    ctx.textAlign = 'center';
    for (let i = 0; i <= HEATMAP.AXIS_DIVISIONS; i++) {
      const amount = (maxAmount / HEATMAP.AXIS_DIVISIONS) * i;
      const x = padding.left + (chartWidth / HEATMAP.AXIS_DIVISIONS) * i;
      ctx.fillText(formatAmount(amount), x, padding.top + chartHeight + 20);
    }

    // Y-axis title
    ctx.save();
    ctx.translate(HEATMAP.Y_AXIS_LABEL_OFFSET, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#333';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Price (USDT)', 0, 0);
    ctx.restore();

    // X-axis title
    ctx.fillStyle = '#333';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Liquidation Amount (USDT)', width / 2, height - 10);

    // Legend
    const legendY = padding.top + HEATMAP.LEGEND.Y_OFFSET;
    ctx.fillStyle = COLORS.HEATMAP.BUY;
    ctx.fillRect(padding.left + chartWidth - HEATMAP.LEGEND.X_OFFSET, legendY, HEATMAP.LEGEND.BOX_SIZE, HEATMAP.LEGEND.BOX_SIZE);
    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Buy (Below Price)', padding.left + chartWidth - (HEATMAP.LEGEND.X_OFFSET - 20), legendY + 12);

    ctx.fillStyle = COLORS.HEATMAP.SELL;
    ctx.fillRect(padding.left + chartWidth - HEATMAP.LEGEND.X_OFFSET, legendY + HEATMAP.LEGEND.SPACING, HEATMAP.LEGEND.BOX_SIZE, HEATMAP.LEGEND.BOX_SIZE);
    ctx.fillStyle = '#333';
    ctx.fillText('Sell (Above Price)', padding.left + chartWidth - (HEATMAP.LEGEND.X_OFFSET - 20), legendY + HEATMAP.LEGEND.SPACING + 12);
  }, HEATMAP.DEBOUNCE_MS);

  useEffect(() => {
    debouncedRender();
  }, [processedData, data, debouncedRender]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: '100%',
        height: `${HEATMAP.HEIGHT}px`,
        display: 'block',
      }}
    />
  );
}

LiquidationHeatmap.propTypes = {
  data: PropTypes.shape({
    current_price: PropTypes.number.isRequired,
    buy_liquidation: PropTypes.object,
    sell_liquidation: PropTypes.object,
  }).isRequired,
};
