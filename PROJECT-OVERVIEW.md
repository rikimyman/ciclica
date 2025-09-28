# 🚀 Candlestick Chart Project - File Overview

## 📁 Project Files

### 🎯 **Main Application Files**
- **`index.html`** - Main application (TradingView-style candlestick chart)
- **`advanced-candlestick.js`** - Advanced chart implementation with custom candlestick rendering
- **`styles.css`** - Complete styling for all charts

### 🧪 **Alternative Versions**
- **`advanced.html`** - Advanced version with feature info panel
- **`index-simple.html`** - Simple line chart version (fallback)
- **`simple-candlestick.js`** - Simple line chart implementation

### 🔧 **Utility Files**
- **`server.py`** - Local HTTP server for testing
- **`api-test.html`** - API connectivity test page
- **`candlestick-chart.js`** - Original implementation (not used)
- **`README.md`** - Complete documentation

## 🎮 **How to Run**

### **Quick Start:**
```bash
cd "/Users/riccardocutugno/Desktop/Ciclica"
python3 server.py
```
Then open: `http://localhost:8080`

### **What You'll See:**
1. **Professional dark theme** matching TradingView
2. **Real candlestick charts** with OHLC data
3. **Interactive controls**: zoom, pan, timeframe selection
4. **Symbol switcher**: BTC, ETH, ADA, DOGE, SOL, DOT
5. **Live price updates** and volume information

## 🔄 **Data Sources**
- **Primary**: Binance API (direct access)
- **Fallback**: CORS proxy for browser compatibility
- **Demo**: Generated realistic data if API fails

## ✨ **Key Features Delivered**

### 📊 **Chart Functionality**
- ✅ Custom candlestick rendering (green/red candles)
- ✅ Multiple timeframes (1m, 5m, 15m, 1h, 4h, 1d, 1w)
- ✅ Zoom in/out with mouse wheel
- ✅ Pan left/right by dragging
- ✅ Real-time price updates
- ✅ Volume data display

### 🎛️ **Controls**
- ✅ Symbol selector dropdown
- ✅ Timeframe buttons
- ✅ Zoom controls
- ✅ Reset and refresh buttons
- ✅ Mobile touch support

### 📱 **User Experience**
- ✅ Responsive design
- ✅ Loading indicators
- ✅ Error handling with fallbacks
- ✅ Smooth animations
- ✅ Professional tooltips

## 🎯 **Recommended Usage**
1. Start with **`index.html`** (main version)
2. Use **`advanced.html`** to see feature descriptions
3. Fall back to **`index-simple.html`** for basic functionality

## 🛠️ **Technical Notes**
- Uses Chart.js v3 for maximum compatibility
- Custom plugin for candlestick rendering
- CORS proxy fallback for API access
- Demo data generation for offline testing
- Performance optimized for smooth interactions

The main application (`index.html`) provides the complete TradingView-like experience you requested!