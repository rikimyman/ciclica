# Advanced Candlestick Chart - Binance Data

A professional-grade candlestick chart application built with Chart.js and Binance API, featuring all the interactive capabilities of TradingView.

## Features

### 📊 **Chart Features**
- Real-time candlestick charts with OHLCV data
- Multiple timeframes (1m, 5m, 15m, 1h, 4h, 1d, 1w)
- Interactive zoom in/out functionality
- Pan/drag to view historical data
- Crosshair cursor with detailed tooltips
- Professional dark theme

### 🚀 **Interactive Controls**
- **Zoom**: Mouse wheel, touch pinch, or control buttons
- **Pan**: Click and drag, or touch and drag
- **Symbol Selection**: Choose from popular crypto pairs
- **Timeframe Switching**: Instant switching between intervals
- **Real-time Updates**: Automatic data refresh every 30 seconds

### 💹 **Trading Data**
- Live price information
- Price change indicators (positive/negative)
- Volume data
- Historical data loading on demand
- Smooth chart performance with data optimization

### 📱 **Responsive Design**
- Works on desktop, tablet, and mobile
- Touch-friendly controls
- Adaptive layout

## Quick Start

1. **Open the application**:
   ```bash
   # Simply open index.html in your web browser
   open index.html
   ```

2. **For local server** (recommended):
   ```bash
   # Using Python 3
   python -m http.server 8000
   
   # Using Node.js (if you have http-server installed)
   npx http-server
   
   # Then visit http://localhost:8000
   ```

## Usage Guide

### Basic Navigation
- **Zoom In/Out**: Use mouse wheel, pinch gestures, or zoom buttons
- **Pan**: Click and drag the chart to view different time periods
- **Reset View**: Click "Reset Zoom" to return to default view
- **Refresh**: Click "Refresh" to reload current data

### Selecting Assets
1. Use the dropdown menu to select different cryptocurrency pairs
2. Popular pairs included: BTC/USDT, ETH/USDT, ADA/USDT, etc.

### Changing Timeframes
1. Click any timeframe button (1m, 5m, 15m, 1h, 4h, 1d, 1w)
2. Chart will automatically reload with new timeframe data

### Reading Chart Data
- **Green Candles**: Price closed higher than it opened
- **Red Candles**: Price closed lower than it opened
- **Tooltip**: Hover over any candle to see detailed OHLCV data
- **Status Bar**: Shows current price, change, and volume

## Technical Implementation

### Architecture
- **Frontend**: Pure HTML, CSS, JavaScript
- **Charting Library**: Chart.js with Financial plugin
- **Data Source**: Binance Public API
- **Styling**: Custom CSS with dark theme

### Key Components
1. **CandlestickChart Class**: Main chart controller
2. **Binance API Integration**: Real-time and historical data fetching
3. **Interactive Controls**: Zoom, pan, and navigation
4. **Performance Optimizations**: Data caching and efficient rendering

### API Endpoints Used
- **Kline Data**: `https://api.binance.com/api/v3/klines`
- **Parameters**: symbol, interval, limit, startTime, endTime

## Performance Features

### Optimizations Implemented
- **Data Chunking**: Loads data in manageable chunks (500 candles)
- **Lazy Loading**: Historical data loaded on demand
- **Memory Management**: Keeps only last 1000 candles in memory
- **Efficient Rendering**: Uses Chart.js optimized update methods
- **Debounced Updates**: Real-time updates every 30 seconds

### Browser Compatibility
- Chrome 70+
- Firefox 65+
- Safari 12+
- Edge 79+
- Mobile browsers (iOS Safari, Chrome Mobile)

## Customization

### Adding New Symbols
Edit the symbol dropdown in `index.html`:
```html
<select id="symbol-select">
    <option value="BTCUSDT">BTC/USDT</option>
    <option value="YOURNEWSYMBOL">YOUR/SYMBOL</option>
</select>
```

### Modifying Timeframes
Add new timeframe buttons in `index.html`:
```html
<button class="timeframe-btn" data-interval="30m">30m</button>
```

### Styling Changes
Modify `styles.css` to change:
- Color scheme
- Layout dimensions
- Font sizes
- Button styles

## File Structure
```
Ciclica/
├── index.html              # Main HTML file
├── styles.css              # Styling and theme
├── candlestick-chart.js     # Main JavaScript application
└── README.md               # This documentation
```

## Troubleshooting

### Common Issues

1. **Chart not loading**
   - Check internet connection (requires Binance API access)
   - Ensure all CDN scripts are loading properly
   - Check browser console for errors

2. **CORS errors**
   - Run from a local server instead of file:// protocol
   - Use Python HTTP server or similar

3. **Performance issues**
   - Reduce the data limit in the code
   - Use longer timeframes for better performance
   - Clear browser cache

### Error Messages
- "Error loading chart data": API connection issue
- "HTTP error! status: XXX": Binance API rate limiting or server error

## Future Enhancements

### Planned Features
- [ ] Technical indicators (RSI, MACD, Moving Averages)
- [ ] Drawing tools (trend lines, support/resistance)
- [ ] Multiple chart layouts
- [ ] Export functionality
- [ ] More cryptocurrency exchanges
- [ ] WebSocket real-time updates
- [ ] Volume profile
- [ ] Order book integration

## License

This project is open source and available under the MIT License.

## Contributing

Feel free to submit issues, fork the repository, and create pull requests for any improvements.

---

**Note**: This application uses public APIs and is for educational/demonstration purposes. For production trading applications, consider rate limiting, error handling, and proper API key management.