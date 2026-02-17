# XAUTUSDT Liquidation Map Desktop App

Desktop application for visualizing XAUTUSDT liquidation maps with real-time updates.

## Features

- **Real-time Updates**: Auto-refreshes every 60 seconds with countdown timer
- **Interactive Charts**: Plotly.js charts with zoom, pan, and hover capabilities
- **Bootstrap UI**: Modern, responsive interface
- **15-Day Data**: Automatically loads last 15 days of trading data
- **Liquidation Levels**: Shows liquidation estimates for 10x, 25x, 50x, and 100x leverage

## Requirements

- Python 3.8+
- PyQt5
- PyQtWebEngine
- ccxt (for real-time data from exchanges)
- pandas, numpy

## Installation

```bash
# Install dependencies
pip install PyQt5 PyQtWebEngine
pip install ccxt pandas numpy
```

## Usage

Run the application:

```bash
python xaut_app.py
```

The application will:
1. Fetch real-time order book data from Binance
2. Calculate liquidation levels from order book depth
3. Fetch price history (last 15 days) for timeline
4. Display interactive charts
5. Auto-refresh every 60 seconds

## Application Structure

- `xaut_app.py`: Main PyQt application with QWebEngineView
- `data_processor_ccxt.py`: Extracts real-time liquidation data using CCXT
- `templates/index.html`: Bootstrap UI with Plotly charts
- `data_processor.py`: Original historical data processor (reference)
- `generate_xaut_map.py`: Original script (reference)

## Configuration

You can modify the following in `xaut_app.py`:

- `self.symbol`: Trading symbol (default: "XAUTUSDT")
- `self.exchange`: Exchange name (default: "bybit")
- `self.days_back`: Number of days to look back (default: 15)
- `self.refresh_interval`: Refresh interval in seconds (default: 60)

## Notes

- Uses real-time data from Binance via CCXT
- Order book data is fetched fresh on each refresh
- Price history uses 1-hour candles for the last 15 days
- The app uses background threads to avoid blocking the UI during data processing
- No local data caching - all data is fetched in real-time