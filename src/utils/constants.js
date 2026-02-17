/**
 * Application Constants
 * Organized by domain for better maintainability
 */

// ==================== Exchange Configuration ====================
export const EXCHANGES = {
  BYBIT: 'bybit',
  BINANCE: 'binance'
};

export const DEFAULT_SYMBOL = 'XAUTUSDT';
export const DEFAULT_EXCHANGE = EXCHANGES.BYBIT;

// ==================== API Configuration ====================
export const API = {
  ORDERBOOK_LIMIT: 1000,
  ORDERBOOK_WEBSOCKET_DEPTH: 200,
  KLINE_INTERVAL: '60', // 1 hour in minutes
  KLINE_LIMIT: 360, // 15 days at 1h interval
  REFRESH_INTERVAL: 60000, // 60 seconds
  ORDERBOOK_FETCH_INTERVAL: 60000, // 1 minute
  DAYS_BACK: 15,
  TIMESTAMP_DIVISOR: 1000, // Convert milliseconds to seconds
};

// ==================== Liquidation Configuration ====================
export const LEVERAGE_LEVELS = ['10x', '25x', '50x', '100x'];

export const LEVERAGE_THRESHOLDS = {
  '10x': 0.10,   // 10% price move triggers liquidation
  '25x': 0.04,   // 4% price move triggers liquidation
  '50x': 0.02,   // 2% price move triggers liquidation
  '100x': 0.01   // 1% price move triggers liquidation
};

export const LIQUIDATION = {
  LARGE_ORDER_THRESHOLD: 100000, // USDT
  PRICE_BIN_SIZE: 0.001, // 0.1% bins
  PRICE_FILTER_RANGE: {
    BUY: 1.1,   // Show buy liquidations within 10% above current price
    SELL: 0.9,  // Show sell liquidations within 10% below current price
  },
  PRICE_CHANGE_THRESHOLD: 0.001, // 0.1% price change threshold
  PRICE_ROUNDING: 100, // Round to 2 decimal places
  SIGNIFICANT_CHANGE_THRESHOLD: 0.01, // 1% for significant change detection
};

// ==================== Chart Configuration ====================
export const CHART = {
  HEIGHT: 500,
  BAR_SPACING: 3,
  SCALE_MARGINS: {
    TOP: 0.1,
    BOTTOM: 0.1,
  },
  MAX_CANDLES: 360, // Keep last 360 candles
  PRICE_PRECISION: 2,
  PRICE_MIN_MOVE: 0.01,
};

// ==================== Liquidation Line Styling ====================
export const LIQUIDATION_LINE = {
  OPACITY: {
    MIN: 0.4,
    MAX: 0.95,
    NORMALIZATION_FACTOR: 0.55, // 0.4 + normalizedAmount * 0.55
  },
  WIDTH: {
    MIN: 1.5,
    MAX: 5,
    NORMALIZATION_FACTOR: 3.5, // 1.5 + normalizedAmount * 3.5
  },
};

// ==================== Heatmap Configuration ====================
export const HEATMAP = {
  PADDING: {
    TOP: 20,
    RIGHT: 100,
    BOTTOM: 40,
    LEFT: 100,
  },
  BAR_HEIGHT: 20,
  CURRENT_PRICE_HIGHLIGHT_THRESHOLD: 0.01, // Highlight if within 0.01 of current price
  AXIS_DIVISIONS: 5,
  LEGEND: {
    X_OFFSET: 150,
    Y_OFFSET: 10,
    BOX_SIZE: 15,
    SPACING: 20,
  },
  Y_AXIS_LABEL_OFFSET: 15,
  X_AXIS_LABEL_OFFSET: 10,
  DEBOUNCE_MS: 300,
  HEIGHT: 500,
};

// ==================== WebSocket Configuration ====================
export const WEBSOCKET = {
  MAX_RECONNECT_ATTEMPTS: 5,
  RECONNECT_DELAY: 1000, // Base delay in ms
  ORDERBOOK_THROTTLE_MS: 3000, // Throttle orderbook updates to 3 seconds
  CONNECTION_CHECK_DELAY: 1000, // Delay before checking connection status
  INITIAL_CONNECT_DELAY: 500, // Delay before initial WebSocket connection
};

// ==================== Color Configuration ====================
export const COLORS = {
  LEVERAGE: {
    '10x': { r: 220, g: 53, b: 69 },   // Red
    '25x': { r: 25, g: 135, b: 84 },   // Green
    '50x': { r: 13, g: 110, b: 253 },  // Blue
    '100x': { r: 255, g: 193, b: 7 },  // Yellow
  },
  CANDLESTICK: {
    UP: '#26a69a',
    DOWN: '#ef5350',
  },
  CURRENT_PRICE: '#000000',
  LARGE_BUY: '#0d6efd',
  LARGE_SELL: '#dc3545',
  HEATMAP: {
    BUY: 'rgba(220, 53, 69, 0.6)',
    SELL: 'rgba(13, 110, 253, 0.6)',
  },
};

// ==================== UI Configuration ====================
export const UI = {
  COUNTDOWN_INTERVAL: 60, // Default countdown in seconds
  COUNTDOWN_UPDATE_INTERVAL: 1000, // Update every second
};
