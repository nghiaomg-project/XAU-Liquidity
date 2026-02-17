# XAUT Liquidation Heatmap - React + Vite Web App

React + Vite web application for visualizing cryptocurrency liquidation heatmaps. This is a migration from the Python desktop application to a modern web application.

## Features

- ✅ **Candlestick Chart** with liquidation levels overlay
- ✅ **Liquidation Heatmap** showing estimated liquidation amounts by price level
- ✅ **Real-time Updates** - Auto-refresh every 60 seconds
- ✅ **Countdown Timer** - Visual countdown to next refresh
- ✅ **No Backend Required** - Calls exchange APIs directly from browser
- ✅ **Responsive Design** - Works on desktop, tablet, and mobile
- ✅ **Support Multiple Exchanges** - Bybit and Binance

## Tech Stack

- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **Lightweight Charts** - High-performance financial charts (by TradingView)
- **Bootstrap 5** - UI styling
- **date-fns** - Date formatting

## Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Usage

1. Start the development server: `npm run dev`
2. Open browser to `http://localhost:3000`
3. The app will automatically fetch data from Bybit for XAUTUSDT
4. Charts will update every 60 seconds automatically

## Project Structure

```
src/
├── components/
│   ├── Charts/
│   │   ├── CandlestickChart.jsx      # Candlestick with liquidation overlay
│   │   └── LiquidationHeatmap.jsx    # Bar chart heatmap
│   ├── Layout/
│   │   └── Navbar.jsx                 # Navigation bar
│   └── UI/
│       ├── CountdownTimer.jsx         # Countdown timer
│       ├── InfoCard.jsx               # Info display
│       ├── LoadingSpinner.jsx         # Loading state
│       └── ErrorMessage.jsx           # Error display
├── hooks/
│   ├── useLiquidationData.js         # Data fetching hook
│   └── useCountdown.js                # Countdown hook
├── services/
│   ├── exchangeApi.js                 # Exchange API calls
│   ├── liquidationCalc.js             # Liquidation calculation
│   ├── heatmapGenerator.js            # Heatmap data generation
│   └── dataFormatter.js               # Data formatting
├── utils/
│   └── constants.js                   # Constants
└── styles/
    ├── variables.css                  # CSS variables
    └── components.css                 # Component styles
```

## Configuration

Default settings in `src/utils/constants.js`:

- **Symbol**: XAUTUSDT
- **Exchange**: bybit
- **Refresh Interval**: 60 seconds
- **Days Back**: 15 days

## Exchange APIs

The app calls exchange REST APIs directly:

- **Bybit**: `https://api.bybit.com/v5/market/...`
- **Binance**: `https://fapi.binance.com/fapi/v1/...`

No API keys required for public market data.

## Deployment

### Static Hosting

The app can be deployed to any static hosting service:

```bash
# Build
npm run build

# Deploy dist/ folder to:
# - Vercel
# - Netlify
# - GitHub Pages
# - AWS S3 + CloudFront
# - etc.
```

### Vercel

```bash
npm i -g vercel
vercel
```

### Netlify

```bash
npm i -g netlify-cli
netlify deploy --prod
```

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## License

MIT
