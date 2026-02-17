/**
 * Liquidation Data Processor
 * Centralized logic for processing liquidation data
 * Eliminates duplication between CandlestickChart and LiquidationHeatmap
 */

import { LEVERAGE_LEVELS, LIQUIDATION } from '../constants';

/**
 * Process liquidation levels from buy/sell liquidation data
 * @param {Object} buyLiquidation - Buy liquidation data by leverage
 * @param {Object} sellLiquidation - Sell liquidation data by leverage
 * @param {number} currentPrice - Current market price
 * @returns {Object} Processed liquidation levels { buyLevels, sellLevels, maxBuyAmount, maxSellAmount }
 */
export function processLiquidationLevels(buyLiquidation, sellLiquidation, currentPrice) {
  const allBuyLevels = [];
  const allSellLevels = [];

  // Process buy liquidation levels
  LEVERAGE_LEVELS.forEach(lev => {
    if (buyLiquidation[lev]) {
      const prices = buyLiquidation[lev].price || [];
      const amounts = buyLiquidation[lev].amount || [];
      
      if (Array.isArray(prices) && prices.length > 0) {
        prices.forEach((price, idx) => {
          if (price != null && !isNaN(price) && price > 0) {
            // Filter by price range
            if (price < currentPrice * LIQUIDATION.PRICE_FILTER_RANGE.BUY) {
              const amount = (Array.isArray(amounts) && amounts[idx] != null && amounts[idx] > 0) 
                ? amounts[idx] 
                : 0;
              if (amount > 0) {
                allBuyLevels.push({
                  price,
                  amount,
                  leverage: lev
                });
              }
            }
          }
        });
      }
    }
  });

  // Process sell liquidation levels
  LEVERAGE_LEVELS.forEach(lev => {
    if (sellLiquidation[lev]) {
      const prices = sellLiquidation[lev].price || [];
      const amounts = sellLiquidation[lev].amount || [];
      
      if (Array.isArray(prices) && prices.length > 0) {
        prices.forEach((price, idx) => {
          if (price != null && !isNaN(price) && price > 0) {
            // Filter by price range
            if (price > currentPrice * LIQUIDATION.PRICE_FILTER_RANGE.SELL) {
              const amount = (Array.isArray(amounts) && amounts[idx] != null && amounts[idx] > 0) 
                ? amounts[idx] 
                : 0;
              if (amount > 0) {
                allSellLevels.push({
                  price,
                  amount,
                  leverage: lev
                });
              }
            }
          }
        });
      }
    }
  });

  // Calculate max amounts for normalization
  const maxBuyAmount = allBuyLevels.length > 0 
    ? Math.max(...allBuyLevels.map(l => l.amount)) 
    : 1;
  const maxSellAmount = allSellLevels.length > 0 
    ? Math.max(...allSellLevels.map(l => l.amount)) 
    : 1;

  return {
    buyLevels: allBuyLevels,
    sellLevels: allSellLevels,
    maxBuyAmount,
    maxSellAmount,
  };
}

/**
 * Aggregate liquidation levels by rounded price
 * Groups levels at the same price and sums their amounts
 * @param {Array} levels - Array of { price, amount, leverage } objects
 * @returns {Map} Map of roundedPrice -> { price, amount, leverage }
 */
export function aggregateLiquidationByPrice(levels) {
  const priceMap = new Map();
  
  levels.forEach(level => {
    const roundedPrice = Math.round(level.price * LIQUIDATION.PRICE_ROUNDING) / LIQUIDATION.PRICE_ROUNDING;
    const existing = priceMap.get(roundedPrice) || { 
      price: roundedPrice, 
      amount: 0, 
      leverage: level.leverage 
    };
    existing.amount += level.amount;
    priceMap.set(roundedPrice, existing);
  });

  return priceMap;
}

/**
 * Calculate normalized opacity and line width based on amount
 * @param {number} amount - Liquidation amount
 * @param {number} maxAmount - Maximum amount for normalization
 * @param {Object} opacityConfig - Opacity configuration { MIN, MAX, NORMALIZATION_FACTOR }
 * @param {Object} widthConfig - Width configuration { MIN, MAX, NORMALIZATION_FACTOR }
 * @returns {Object} { opacity, lineWidth }
 */
export function calculateLineStyle(amount, maxAmount, opacityConfig, widthConfig) {
  const normalizedAmount = maxAmount > 0 ? amount / maxAmount : 0;
  
  const opacity = Math.max(
    opacityConfig.MIN,
    Math.min(
      opacityConfig.MAX,
      opacityConfig.MIN + normalizedAmount * opacityConfig.NORMALIZATION_FACTOR
    )
  );
  
  const lineWidth = Math.max(
    widthConfig.MIN,
    Math.min(
      widthConfig.MAX,
      widthConfig.MIN + normalizedAmount * widthConfig.NORMALIZATION_FACTOR
    )
  );

  return { opacity, lineWidth };
}

/**
 * Check if liquidation data has significant changes
 * @param {Object} oldData - Previous liquidation data
 * @param {Object} newData - New liquidation data
 * @param {number} threshold - Price change threshold (default: 0.01 = 1%)
 * @returns {boolean} True if significant change detected
 */
export function hasSignificantLiquidationChange(oldData, newData, threshold = LIQUIDATION.SIGNIFICANT_CHANGE_THRESHOLD) {
  if (!oldData) return true;
  
  for (const lev of LEVERAGE_LEVELS) {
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
}
