class SimpleCandlestickChart {
    constructor() {
        console.log('SimpleCandlestickChart constructor started');
        this.chart = null;
        this.currentSymbol = 'BTCUSDT';
        this.currentInterval = '4h';
        this.chartData = [];
        this.isLoading = false;
        // Using CORS proxy to access Binance API
        this.baseUrl = 'https://cors-anywhere.herokuapp.com/https://api.binance.com/api/v3/klines';
        this.corsProxy = 'https://api.allorigins.win/get?url=';
        this.binanceUrl = 'https://api.binance.com/api/v3/klines';
        
        this.setLoading(true, 'Initializing chart...');
        
        // Initialize with a delay to ensure DOM is ready
        setTimeout(() => {
            try {
                this.initializeChart();
                this.setupEventListeners();
                this.loadInitialData();
            } catch (error) {
                console.error('Error in constructor:', error);
                this.showError('Failed to initialize chart: ' + error.message);
            }
        }, 100);
    }

    async fetchKlineData(symbol, interval, limit = 100) {
        console.log(`Fetching data for ${symbol} ${interval}`);
        try {
            // Try direct API first, then fallback to CORS proxy
            let url = `${this.binanceUrl}?symbol=${symbol}&interval=${interval}&limit=${limit}`;
            console.log('Trying direct URL:', url);
            
            let response;
            let data;
            
            try {
                response = await fetch(url);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                data = await response.json();
            } catch (corsError) {
                console.log('Direct API failed, trying CORS proxy...');
                // Use CORS proxy as fallback
                const proxyUrl = `${this.corsProxy}${encodeURIComponent(url)}`;
                console.log('Proxy URL:', proxyUrl);
                
                response = await fetch(proxyUrl);
                if (!response.ok) {
                    throw new Error(`Proxy HTTP ${response.status}: ${response.statusText}`);
                }
                
                const proxyResponse = await response.json();
                data = JSON.parse(proxyResponse.contents);
            }
            
            console.log('Raw data received:', data.length, 'candles');
            return this.formatKlineData(data);
        } catch (error) {
            console.error('Error fetching kline data:', error);
            throw error;
        }
    }

    formatKlineData(rawData) {
        return rawData.map((kline, index) => {
            const [
                openTime,
                open,
                high,
                low,
                close,
                volume
            ] = kline;

            return {
                x: new Date(openTime),
                open: parseFloat(open),
                high: parseFloat(high),
                low: parseFloat(low),
                close: parseFloat(close),
                volume: parseFloat(volume)
            };
        });
    }

    initializeChart() {
        console.log('Initializing simple line chart...');
        
        const ctx = document.getElementById('candlestickChart').getContext('2d');
        
        // Create a simple line chart first to test
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: `${this.currentSymbol} ${this.currentInterval} (Close Price)`,
                    data: [],
                    borderColor: '#26a69a',
                    backgroundColor: 'rgba(38, 166, 154, 0.1)',
                    borderWidth: 2,
                    fill: false,
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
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
                                return new Date(context[0].label).toLocaleString();
                            },
                            label: function(context) {
                                const dataIndex = context.dataIndex;
                                const candle = this.chartData[dataIndex];
                                if (candle) {
                                    return [
                                        `Open: ${candle.open.toFixed(6)}`,
                                        `High: ${candle.high.toFixed(6)}`,
                                        `Low: ${candle.low.toFixed(6)}`,
                                        `Close: ${candle.close.toFixed(6)}`,
                                        `Volume: ${candle.volume.toFixed(2)}`
                                    ];
                                }
                                return `Price: ${context.parsed.y.toFixed(6)}`;
                            }.bind(this)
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
                                day: 'MMM dd'
                            }
                        },
                        grid: {
                            color: '#404040'
                        },
                        ticks: {
                            color: '#ffffff'
                        }
                    },
                    y: {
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
                }
            }
        });

        console.log('Chart initialized successfully');
    }

    setupEventListeners() {
        console.log('Setting up event listeners...');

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
        document.getElementById('refresh-data').addEventListener('click', () => {
            this.loadInitialData();
        });

        console.log('Event listeners set up successfully');
    }

    async loadInitialData() {
        try {
            this.setLoading(true, `Loading ${this.currentSymbol} ${this.currentInterval} data...`);
            console.log(`Loading data for ${this.currentSymbol} ${this.currentInterval}`);
            
            try {
                this.chartData = await this.fetchKlineData(this.currentSymbol, this.currentInterval, 100);
                console.log('Data loaded:', this.chartData.length, 'candles');
            } catch (apiError) {
                console.log('API failed, using demo data...');
                this.chartData = this.generateDemoData();
                this.setLoading(true, 'Using demo data (API unavailable)');
            }
            
            this.updateChart();
            this.updatePriceInfo();
            
            this.setLoading(false);
        } catch (error) {
            console.error('Error loading initial data:', error);
            this.showError('Failed to load chart data: ' + error.message);
        }
    }

    generateDemoData() {
        const data = [];
        const now = new Date();
        let price = 45000; // Starting BTC price
        
        for (let i = 99; i >= 0; i--) {
            const time = new Date(now.getTime() - i * 4 * 60 * 60 * 1000); // 4 hours ago
            
            // Generate realistic OHLCV data
            const open = price;
            const change = (Math.random() - 0.5) * 1000; // Random change up to ±500
            const high = Math.max(open, open + change) + Math.random() * 200;
            const low = Math.min(open, open + change) - Math.random() * 200;
            const close = open + change;
            const volume = Math.random() * 1000;
            
            data.push({
                x: time,
                open: open,
                high: high,
                low: low,
                close: close,
                volume: volume
            });
            
            price = close; // Next candle starts where this one ended
        }
        
        return data;
    }

    updateChart() {
        if (!this.chart || this.chartData.length === 0) return;

        console.log('Updating chart with', this.chartData.length, 'data points');

        // Update labels and data
        this.chart.data.labels = this.chartData.map(d => d.x);
        this.chart.data.datasets[0].data = this.chartData.map(d => d.close);
        this.chart.data.datasets[0].label = `${this.currentSymbol} ${this.currentInterval} (Close Price)`;
        
        this.chart.update();
        console.log('Chart updated successfully');
    }

    updatePriceInfo() {
        if (this.chartData.length === 0) return;

        const latest = this.chartData[this.chartData.length - 1];
        const previous = this.chartData[this.chartData.length - 2];

        const currentPrice = document.getElementById('current-price');
        const priceChange = document.getElementById('price-change');
        const volume = document.getElementById('volume');

        currentPrice.textContent = `$${latest.close.toFixed(6)}`;

        if (previous) {
            const change = latest.close - previous.close;
            const changePercent = ((change / previous.close) * 100).toFixed(2);
            
            priceChange.textContent = `${change >= 0 ? '+' : ''}${change.toFixed(6)} (${changePercent}%)`;
            priceChange.className = change >= 0 ? 'positive' : 'negative';
        }

        volume.textContent = `Volume: ${latest.volume.toFixed(2)}`;
    }

    setLoading(isLoading, message = 'Loading...') {
        this.isLoading = isLoading;
        const loadingIndicator = document.getElementById('loading');
        
        if (isLoading) {
            loadingIndicator.textContent = message;
            loadingIndicator.style.color = '#0078d4';
            loadingIndicator.classList.add('active');
        } else {
            loadingIndicator.classList.remove('active');
        }
    }

    showError(message) {
        console.error('Chart Error:', message);
        const loadingIndicator = document.getElementById('loading');
        loadingIndicator.textContent = message;
        loadingIndicator.style.color = '#f44336';
        loadingIndicator.classList.add('active');
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, creating chart...');
    
    // Test basic functionality first
    console.log('Chart.js version:', Chart.version);
    
    new SimpleCandlestickChart();
});