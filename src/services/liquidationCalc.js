/**
 * Liquidation Calculator
 * Port logic từ Python _calculate_liquidation_levels()
 */

import { LEVERAGE_LEVELS, LEVERAGE_THRESHOLDS, LIQUIDATION } from '../utils/constants';

/**
 * Calculate estimated liquidation levels from order book
 * @param {Array<[number, number]>} orders - Array of [price, amount] tuples
 * @param {number} currentPrice - Current market price
 * @param {string} side - 'buy' or 'sell'
 * @returns {Object} Liquidation data by leverage level
 */
export function calculateLiquidationLevels(orders, currentPrice, side) {
  if (!orders || orders.length === 0) {
    const emptyData = {};
    LEVERAGE_LEVELS.forEach(level => {
      emptyData[level] = { price: [], amount: [] };
    });
    return emptyData;
  }

  // Use leverage thresholds from constants
  const leverages = LEVERAGE_THRESHOLDS;

  const liquidationData = {};

  for (const [leverageName, movePct] of Object.entries(leverages)) {
    // Convert orders to array of objects
    const orderData = orders.map(([price, amount]) => ({
      price: parseFloat(price),
      amount: parseFloat(amount)
    }));

    // Calculate liquidation prices
    let filteredOrders = orderData.map(order => {
      let liquidationPrice;
      if (side === 'buy') {
        // Long positions liquidate when price drops
        liquidationPrice = order.price * (1 - movePct);
      } else {
        // Short positions liquidate when price rises
        liquidationPrice = order.price * (1 + movePct);
      }
      return {
        ...order,
        liquidationPrice
      };
    });

    // Filter by current price - use wider range to capture more liquidation levels
    if (side === 'buy') {
      // Buy liquidations: show prices below or within configured range of current price
      filteredOrders = filteredOrders.filter(o => o.liquidationPrice < currentPrice * LIQUIDATION.PRICE_FILTER_RANGE.BUY);
    } else {
      // Sell liquidations: show prices above or within configured range of current price
      filteredOrders = filteredOrders.filter(o => o.liquidationPrice > currentPrice * LIQUIDATION.PRICE_FILTER_RANGE.SELL);
    }

    if (filteredOrders.length === 0) {
      liquidationData[leverageName] = {
        price: [],
        amount: []
      };
      continue;
    }

    // Group by price bins and aggregate
    const priceBins = createPriceBins(
      filteredOrders.map(o => o.liquidationPrice),
      currentPrice,
      LIQUIDATION.PRICE_BIN_SIZE
    );

    if (priceBins.length < 2) {
      liquidationData[leverageName] = {
        price: [],
        amount: []
      };
      continue;
    }

    // Assign orders to bins
    const binMap = new Map();
    
    filteredOrders.forEach(order => {
      const binIndex = findBinIndex(order.liquidationPrice, priceBins);
      if (binIndex >= 0 && binIndex < priceBins.length - 1) {
        const binKey = `${priceBins[binIndex]}-${priceBins[binIndex + 1]}`;
        
        if (!binMap.has(binKey)) {
          binMap.set(binKey, {
            prices: [],
            amounts: [],
            liquidationPrices: []
          });
        }
        
        const bin = binMap.get(binKey);
        bin.prices.push(order.price);
        bin.amounts.push(order.amount);
        bin.liquidationPrices.push(order.liquidationPrice);
      }
    });

    // Aggregate by bin
    const aggregated = Array.from(binMap.entries()).map(([binKey, bin]) => {
      const meanPrice = bin.liquidationPrices.reduce((a, b) => a + b, 0) / bin.liquidationPrices.length;
      const totalAmount = bin.amounts.reduce((a, b) => a + b, 0);
      const valueUsdt = meanPrice * totalAmount;
      
      return {
        price: meanPrice,
        amount: valueUsdt
      };
    });

    // Extract data
    const prices = aggregated.map(a => a.price);
    const amounts = aggregated.map(a => a.amount);

    liquidationData[leverageName] = {
      price: prices,
      amount: amounts
    };
  }

  return liquidationData;
}

/**
 * Create price bins for aggregation
 * @param {Array<number>} prices - Array of prices
 * @param {number} currentPrice - Current market price
 * @param {number} binSizePct - Bin size as percentage of price
 * @returns {Array<number>} Array of bin edges
 */
function createPriceBins(prices, currentPrice, binSizePct = 0.001) {
  if (prices.length === 0) return [];
  
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  
  // Use percentage-based binning
  const binSize = currentPrice * binSizePct;
  
  const bins = [];
  let price = minPrice;
  
  while (price <= maxPrice) {
    bins.push(price);
    price += binSize;
  }
  
  if (bins.length > 0 && bins[bins.length - 1] < maxPrice) {
    bins.push(maxPrice);
  }
  
  return bins;
}

/**
 * Find which bin a price belongs to
 * @param {number} price - Price to find bin for
 * @param {Array<number>} bins - Array of bin edges
 * @returns {number} Bin index
 */
function findBinIndex(price, bins) {
  for (let i = 0; i < bins.length - 1; i++) {
    if (price >= bins[i] && price < bins[i + 1]) {
      return i;
    }
  }
  // If price is exactly at the last bin edge
  if (price === bins[bins.length - 1]) {
    return bins.length - 2;
  }
  return -1;
}

/**
 * Get large orders from order book
 * @param {Array<[number, number]>} orders - Array of [price, amount] tuples
 * @param {number} currentPrice - Current market price
 * @param {number} threshold - Minimum order value in USDT
 * @returns {Array<Object>} Array of large orders
 */
export function getLargeOrders(orders, currentPrice, threshold = LIQUIDATION.LARGE_ORDER_THRESHOLD) {
  if (!orders || orders.length === 0) return [];
  
  const largeOrders = orders
    .map(([price, amount]) => ({
      price: parseFloat(price),
      amount: parseFloat(amount),
      value: parseFloat(price) * parseFloat(amount)
    }))
    .filter(order => order.value >= threshold);
  
  return largeOrders.map(order => ({
    timestamp: new Date().toISOString().slice(0, 19).replace('T', ' '),
    price: order.price,
    amount: order.value
  }));
}
