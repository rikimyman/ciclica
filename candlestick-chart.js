class CandlestickChart {
    constructor() {
        console.log('CandlestickChart constructor started');
        this.chart = null;
        this.currentSymbol = 'BTCUSDT';
        this.currentInterval = '4h';
        this.chartData = [];
        this.isLoading = false;
        this.baseUrl = 'https://api.binance.com/api/v3/klines';
        this.limit = 500; // Number of candles to fetch
        this.zoomLevel = 1;
        this.panOffset = 0;
        
        try {
            console.log('Initializing chart...');
            this.initializeChart();
            console.log('Setting up event listeners...');
            this.setupEventListeners();
            console.log('Loading initial data...');
            this.loadInitialData();
        } catch (error) {
            console.error('Error in constructor:', error);
            this.showError('Failed to initialize chart: ' + error.message);
        }
    }

    async fetchKlineData(symbol, interval, limit = 500, startTime = null, endTime = null) {
        try {
            let url = `${this.baseUrl}?symbol=${symbol}&interval=${interval}&limit=${limit}`;
            
            if (startTime) {
                url += `&startTime=${startTime}`;
            }
            if (endTime) {
                url += `&endTime=${endTime}`;
            }

            const data = await this.fetchWithRetry(url);
            return this.formatKlineData(data);
        } catch (error) {
            console.error('Error fetching kline data:', error);
            throw error;
        }
    }

    formatKlineData(rawData) {
        return rawData.map(kline => {
            const [
                openTime,
                open,
                high,
                low,
                close,
                volume,
                closeTime,
                quoteAssetVolume,
                numberOfTrades,
                takerBuyBaseAssetVolume,
                takerBuyQuoteAssetVolume,
                ignored
            ] = kline;

            return {
                x: new Date(openTime),
                o: parseFloat(open),
                h: parseFloat(high),
                l: parseFloat(low),
                c: parseFloat(close),
                v: parseFloat(volume)
            };
        });
    }

    initializeChart() {
        console.log('initializeChart called');
        
        // Check if Chart.js is loaded
        if (typeof Chart === 'undefined') {
            throw new Error('Chart.js is not loaded');
        }
        
        // Check if candlestick chart type is available
        console.log('Available chart types:', Object.keys(Chart.registry.controllers.items));
        if (!Chart.registry.controllers.items.candlestick && !Chart.registry.controllers.items.ohlc) {
            console.warn('Candlestick chart type is not available. Financial plugin may not be loaded.');
            // We'll create a fallback implementation
        }
        
        const ctx = document.getElementById('candlestickChart').getContext('2d');
        console.log('Canvas context obtained');
        
        this.chart = new Chart(ctx, {
            type: 'candlestick',
            data: {
                datasets: [{
                    label: `${this.currentSymbol} ${this.currentInterval}`,
                    data: [],
                    borderColor: {
                        up: '#26a69a',
                        down: '#ef5350',
                        unchanged: '#999999'
                    },
                    backgroundColor: {
                        up: 'rgba(38, 166, 154, 0.8)',
                        down: 'rgba(239, 83, 80, 0.8)',
                        unchanged: 'rgba(153, 153, 153, 0.8)'
                    },
                    borderWidth: 1,
                    barThickness: 'flex',
                    maxBarThickness: 20,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: {
                        display: true,
                        labels: {
                            color: '#ffffff'
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: '#555555',
                        borderWidth: 1,
                        callbacks: {
                            title: function(context) {
                                const date = new Date(context[0].parsed.x);
                                return date.toLocaleString();
                            },
                            label: function(context) {
                                const data = context.raw;
                                return [
                                    `Open: ${data.o.toFixed(6)}`,
                                    `High: ${data.h.toFixed(6)}`,
                                    `Low: ${data.l.toFixed(6)}`,
                                    `Close: ${data.c.toFixed(6)}`,
                                    `Volume: ${data.v.toFixed(2)}`
                                ];
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        type: 'time',
                        time: {
                            displayFormats: {
                                minute: 'HH:mm',
                                hour: 'MMM dd HH:mm',
                                day: 'MMM dd',
                                week: 'MMM dd',
                                month: 'MMM yyyy'
                            }
                        },
                        grid: {
                            color: '#404040'
                        },
                        ticks: {
                            color: '#ffffff',
                            maxRotation: 0
                        }
                    },
                    y: {
                        type: 'linear',
                        position: 'right',
                        grid: {
                            color: '#404040'
                        },
                        ticks: {
                            color: '#ffffff',
                            callback: function(value) {
                                return value.toFixed(6);
                            }
                        }
                    }
                },
                onHover: (event, activeElements) => {
                    event.native.target.style.cursor = activeElements.length > 0 ? 'crosshair' : 'default';
                },
                onClick: (event, activeElements) => {
                    if (activeElements.length > 0) {
                        const dataIndex = activeElements[0].index;
                        const candle = this.chartData[dataIndex];
                        this.updatePriceInfo(candle);
                    }
                }
            }
        });

        // Add pan and zoom functionality
        this.addChartInteractivity();
    }

    addChartInteractivity() {
        const canvas = document.getElementById('candlestickChart');
        let isPanning = false;
        let startX = 0;
        let currentTransform = 0;

        // Mouse events for panning
        canvas.addEventListener('mousedown', (e) => {
            isPanning = true;
            startX = e.clientX;
            canvas.style.cursor = 'grabbing';
        });

        canvas.addEventListener('mousemove', (e) => {
            if (isPanning) {
                const deltaX = e.clientX - startX;
                this.handlePan(deltaX);
                startX = e.clientX;
            }
        });

        canvas.addEventListener('mouseup', () => {
            isPanning = false;
            canvas.style.cursor = 'default';
        });

        canvas.addEventListener('mouseleave', () => {
            isPanning = false;
            canvas.style.cursor = 'default';
        });

        // Wheel event for zooming
        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const zoomIntensity = 0.1;
            const zoom = e.deltaY < 0 ? (1 + zoomIntensity) : (1 - zoomIntensity);
            this.handleZoom(zoom);
        });

        // Touch events for mobile
        let touchStartX = 0;
        let touchStartDistance = 0;

        canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (e.touches.length === 1) {
                touchStartX = e.touches[0].clientX;
            } else if (e.touches.length === 2) {
                touchStartDistance = this.getTouchDistance(e.touches);
            }
        });

        canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (e.touches.length === 1) {
                const deltaX = e.touches[0].clientX - touchStartX;
                this.handlePan(deltaX);
                touchStartX = e.touches[0].clientX;
            } else if (e.touches.length === 2) {
                const currentDistance = this.getTouchDistance(e.touches);
                const zoom = currentDistance / touchStartDistance;
                this.handleZoom(zoom);
                touchStartDistance = currentDistance;
            }
        });
    }

    getTouchDistance(touches) {
        const dx = touches[0].clientX - touches[1].clientX;
        const dy = touches[0].clientY - touches[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    handlePan(deltaX) {
        // Implement panning logic
        const sensitivity = 0.01;
        this.panOffset += deltaX * sensitivity;
        
        // Load more data if panning to edges
        if (this.panOffset > 50) {
            this.loadMoreHistoricalData();
            this.panOffset = 0;
        }
    }

    handleZoom(zoomFactor) {
        this.zoomLevel *= zoomFactor;
        this.zoomLevel = Math.max(0.1, Math.min(10, this.zoomLevel));
        
        // Update chart scales based on zoom
        const visibleRange = Math.floor(this.chartData.length / this.zoomLevel);
        const startIndex = Math.max(0, this.chartData.length - visibleRange);
        
        this.chart.options.scales.x.min = this.chartData[startIndex]?.x;
        this.chart.options.scales.x.max = this.chartData[this.chartData.length - 1]?.x;
        
        this.chart.update('none');
    }

    async loadMoreHistoricalData() {
        if (this.isLoading || this.chartData.length === 0) return;

        try {
            this.setLoading(true);
            const oldestTime = this.chartData[0].x.getTime();
            const newData = await this.fetchKlineData(
                this.currentSymbol,
                this.currentInterval,
                this.limit,
                null,
                oldestTime - 1
            );

            if (newData.length > 0) {
                this.chartData = [...newData, ...this.chartData];
                this.updateChart();
            }
        } catch (error) {
            console.error('Error loading more historical data:', error);
        } finally {
            this.setLoading(false);
        }
    }

    setupEventListeners() {
        // Symbol selector
        const symbolSelect = document.getElementById('symbol-select');
        symbolSelect.addEventListener('change', (e) => {
            this.currentSymbol = e.target.value;
            this.loadInitialData();
        });

        // Timeframe buttons
        document.querySelectorAll('.timeframe-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelector('.timeframe-btn.active').classList.remove('active');
                e.target.classList.add('active');
                this.currentInterval = e.target.dataset.interval;
                this.loadInitialData();
            });
        });

        // Chart control buttons
        document.getElementById('zoom-in').addEventListener('click', () => {
            this.handleZoom(1.2);
        });

        document.getElementById('zoom-out').addEventListener('click', () => {
            this.handleZoom(0.8);
        });

        document.getElementById('reset-zoom').addEventListener('click', () => {
            this.resetZoom();
        });

        document.getElementById('refresh-data').addEventListener('click', () => {
            this.loadInitialData();
        });
    }

    resetZoom() {
        this.zoomLevel = 1;
        this.panOffset = 0;
        this.chart.options.scales.x.min = undefined;
        this.chart.options.scales.x.max = undefined;
        this.chart.update();
    }

    async loadInitialData() {
        try {
            this.setLoading(true);
            this.chartData = await this.fetchKlineData(this.currentSymbol, this.currentInterval, this.limit);
            this.updateChart();
            this.updatePriceInfo(this.chartData[this.chartData.length - 1]);
        } catch (error) {
            console.error('Error loading initial data:', error);
            alert('Error loading chart data. Please try again.');
        } finally {
            this.setLoading(false);
        }
    }

    updateChart() {
        if (!this.chart) return;

        this.chart.data.datasets[0].data = this.chartData;
        this.chart.data.datasets[0].label = `${this.currentSymbol} ${this.currentInterval}`;
        this.chart.update('active');
    }

    updatePriceInfo(candle) {
        if (!candle) return;

        const currentPrice = document.getElementById('current-price');
        const priceChange = document.getElementById('price-change');
        const volume = document.getElementById('volume');

        currentPrice.textContent = `$${candle.c.toFixed(6)}`;

        // Calculate price change from previous candle
        const prevIndex = this.chartData.indexOf(candle) - 1;
        if (prevIndex >= 0) {
            const prevCandle = this.chartData[prevIndex];
            const change = candle.c - prevCandle.c;
            const changePercent = ((change / prevCandle.c) * 100).toFixed(2);
            
            priceChange.textContent = `${change >= 0 ? '+' : ''}${change.toFixed(6)} (${changePercent}%)`;
            priceChange.className = change >= 0 ? 'positive' : 'negative';
        }

        volume.textContent = `Volume: ${candle.v.toFixed(2)}`;
    }

    setLoading(isLoading) {
        this.isLoading = isLoading;
        const loadingIndicator = document.getElementById('loading');
        if (isLoading) {
            loadingIndicator.classList.add('active');
        } else {
            loadingIndicator.classList.remove('active');
        }
    }

    showError(message) {
        console.error('Chart Error:', message);
        const loadingIndicator = document.getElementById('loading');
        loadingIndicator.textContent = `Error: ${message}`;
        loadingIndicator.style.color = '#f44336';
        loadingIndicator.classList.add('active');
    }

    // Method to start real-time updates
    startRealTimeUpdates() {
        // Update every 30 seconds for real-time data
        this.realTimeInterval = setInterval(async () => {
            if (document.hidden) return; // Don't update when tab is not visible
            
            try {
                const latestData = await this.fetchKlineData(this.currentSymbol, this.currentInterval, 1);
                if (latestData.length > 0) {
                    const latestCandle = latestData[0];
                    const lastCandle = this.chartData[this.chartData.length - 1];
                    
                    // Update the last candle if it's the same time period, otherwise add new candle
                    if (lastCandle && lastCandle.x.getTime() === latestCandle.x.getTime()) {
                        this.chartData[this.chartData.length - 1] = latestCandle;
                    } else {
                        this.chartData.push(latestCandle);
                        // Keep only the last 1000 candles for performance
                        if (this.chartData.length > 1000) {
                            this.chartData = this.chartData.slice(-1000);
                        }
                    }
                    
                    this.updateChart();
                    this.updatePriceInfo(latestCandle);
                }
            } catch (error) {
                console.error('Error updating real-time data:', error);
            }
        }, 30000);
    }

    // Method to stop real-time updates
    stopRealTimeUpdates() {
        if (this.realTimeInterval) {
            clearInterval(this.realTimeInterval);
            this.realTimeInterval = null;
        }
    }

    // Performance optimization: Debounced chart update
    debouncedUpdate = this.debounce(() => {
        if (this.chart) {
            this.chart.update('none');
        }
    }, 100);

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // Enhanced error handling and retry logic
    async fetchWithRetry(url, maxRetries = 3) {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                const response = await fetch(url);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                return await response.json();
            } catch (error) {
                console.warn(`Attempt ${attempt} failed:`, error.message);
                if (attempt === maxRetries) {
                    throw error;
                }
                // Wait before retrying (exponential backoff)
                await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
            }
        }
    }
}

// Initialize the chart when the page loads
document.addEventListener('DOMContentLoaded', () => {
    const chartApp = new CandlestickChart();
    
    // Start real-time updates after initial load
    setTimeout(() => {
        chartApp.startRealTimeUpdates();
    }, 2000);

    // Handle page visibility for performance
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            chartApp.stopRealTimeUpdates();
        } else {
            // Resume updates when page becomes visible
            chartApp.startRealTimeUpdates();
            // Refresh data to catch up
            chartApp.loadInitialData();
        }
    });

    // Handle window resize
    window.addEventListener('resize', () => {
        if (chartApp.chart) {
            chartApp.chart.resize();
        }
    });
});