/**
 * Chart Configuration
 * Centralized configuration for chart components
 */

import { CHART, LIQUIDATION, HEATMAP, COLORS, LEVERAGE_LEVELS } from '../utils/constants';

/**
 * Chart configuration object
 */
export const chartConfig = {
  // Candlestick chart settings
  candlestick: {
    height: CHART.HEIGHT,
    barSpacing: CHART.BAR_SPACING,
    scaleMargins: CHART.SCALE_MARGINS,
    maxCandles: CHART.MAX_CANDLES,
    pricePrecision: CHART.PRICE_PRECISION,
    priceMinMove: CHART.PRICE_MIN_MOVE,
    colors: {
      up: COLORS.CANDLESTICK.UP,
      down: COLORS.CANDLESTICK.DOWN,
      currentPrice: COLORS.CURRENT_PRICE,
    },
  },

  // Liquidation line settings
  liquidation: {
    leverageLevels: LEVERAGE_LEVELS,
    colors: COLORS.LEVERAGE,
    opacity: LIQUIDATION.OPACITY,
    width: LIQUIDATION.WIDTH,
    priceFilterRange: LIQUIDATION.PRICE_FILTER_RANGE,
    priceChangeThreshold: LIQUIDATION.PRICE_CHANGE_THRESHOLD,
    significantChangeThreshold: LIQUIDATION.SIGNIFICANT_CHANGE_THRESHOLD,
  },

  // Heatmap settings
  heatmap: {
    height: HEATMAP.HEIGHT,
    padding: HEATMAP.PADDING,
    barHeight: HEATMAP.BAR_HEIGHT,
    axisDivisions: HEATMAP.AXIS_DIVISIONS,
    currentPriceHighlightThreshold: HEATMAP.CURRENT_PRICE_HIGHLIGHT_THRESHOLD,
    debounceMs: HEATMAP.DEBOUNCE_MS,
    colors: COLORS.HEATMAP,
    legend: HEATMAP.LEGEND,
  },

  // Marker settings
  markers: {
    largeBuy: {
      color: COLORS.LARGE_BUY,
      position: 'belowBar',
      shape: 'circle',
      size: 1,
    },
    largeSell: {
      color: COLORS.LARGE_SELL,
      position: 'aboveBar',
      shape: 'circle',
      size: 1,
    },
  },
};

/**
 * Get candlestick chart configuration
 * @returns {Object} Candlestick chart config
 */
export function getCandlestickConfig() {
  return chartConfig.candlestick;
}

/**
 * Get liquidation configuration
 * @returns {Object} Liquidation config
 */
export function getLiquidationConfig() {
  return chartConfig.liquidation;
}

/**
 * Get heatmap configuration
 * @returns {Object} Heatmap config
 */
export function getHeatmapConfig() {
  return chartConfig.heatmap;
}

/**
 * Get marker configuration
 * @param {string} type - Marker type ('buy' or 'sell')
 * @returns {Object} Marker config
 */
export function getMarkerConfig(type) {
  return type === 'buy' ? chartConfig.markers.largeBuy : chartConfig.markers.largeSell;
}
