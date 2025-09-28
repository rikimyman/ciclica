class CandlestickChartAdvanced {
    constructor() {
        console.log('Advanced CandlestickChart constructor started');
        this.chart = null;
        this.currentSymbol = 'BTCUSDT';
        this.currentInterval = '4h';
        this.chartData = [];
        this.isLoading = false;
        this.corsProxy = 'https://api.allorigins.win/get?url=';
        this.binanceUrl = 'https://api.binance.com/api/v3/klines';
        this.zoomLevel = 1;
        
        this.setLoading(true, 'Initializing advanced chart...');
        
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
            let url = `${this.binanceUrl}?symbol=${symbol}&interval=${interval}&limit=${limit}`;
            console.log('Trying direct URL:', url);
            
            let response;
            let data;
            
            try {
                response = await fetch(url);
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                data = await response.json();
            } catch (corsError) {
                console.log('Direct API failed, trying CORS proxy...');
                const proxyUrl = `${this.corsProxy}${encodeURIComponent(url)}`;
                
                response = await fetch(proxyUrl);
                if (!response.ok) throw new Error(`Proxy HTTP ${response.status}`);
                
                const proxyResponse = await response.json();
                data = JSON.parse(proxyResponse.contents);
            }
            
            return this.formatKlineData(data);
        } catch (error) {
            console.error('API error:', error);
            throw error;
        }
    }

    formatKlineData(rawData) {
        return rawData.map(kline => {
            const [openTime, open, high, low, close, volume] = kline;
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
        console.log('Initializing candlestick chart...');
        
        const ctx = document.getElementById('candlestickChart').getContext('2d');
        
        // Create chart with custom candlestick rendering using bar chart
        this.chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [
                    {
                        label: 'Candlesticks',
                        data: [],
                        backgroundColor: function(context) {
                            const data = context.raw;
                            if (!data) return '#999999';
                            return data.c >= data.o ? '#26a69a' : '#ef5350';
                        },
                        borderColor: function(context) {
                            const data = context.raw;
                            if (!data) return '#999999';
                            return data.c >= data.o ? '#26a69a' : '#ef5350';
                        },
                        borderWidth: 1,
                        barThickness: 'flex',
                        maxBarThickness: 20,
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: '#ffffff',
                            filter: function(legendItem, chartData) {
                                return legendItem.text !== 'Candlesticks';
                            }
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
                                const data = context.raw;
                                if (data && typeof data === 'object') {
                                    return [
                                        `Open: ${data.o.toFixed(6)}`,
                                        `High: ${data.h.toFixed(6)}`,
                                        `Low: ${data.l.toFixed(6)}`,
                                        `Close: ${data.c.toFixed(6)}`,
                                        `Volume: ${data.v.toFixed(2)}`
                                    ];
                                }
                                return `Price: ${context.parsed.y.toFixed(6)}`;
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
                },
                onHover: (event, activeElements) => {
                    event.native.target.style.cursor = activeElements.length > 0 ? 'crosshair' : 'default';
                }
            },
            plugins: [{
                id: 'candlestickRenderer',
                beforeDatasetDraw: (chart, args, options) => {
                    const { ctx, data, chartArea, scales } = chart;
                    const dataset = data.datasets[args.index];
                    
                    if (dataset.label !== 'Candlesticks') return;
                    
                    ctx.save();
                    
                    dataset.data.forEach((dataPoint, index) => {
                        if (!dataPoint || typeof dataPoint !== 'object') return;
                        
                        const x = scales.x.getPixelForValue(dataPoint.x);
                        const yHigh = scales.y.getPixelForValue(dataPoint.h);
                        const yLow = scales.y.getPixelForValue(dataPoint.l);
                        const yOpen = scales.y.getPixelForValue(dataPoint.o);
                        const yClose = scales.y.getPixelForValue(dataPoint.c);
                        
                        const candleWidth = Math.max(2, (chartArea.width / dataset.data.length) * 0.8);
                        const isGreen = dataPoint.c >= dataPoint.o;
                        
                        // Set colors
                        ctx.strokeStyle = isGreen ? '#26a69a' : '#ef5350';
                        ctx.fillStyle = isGreen ? '#26a69a' : '#ef5350';
                        ctx.lineWidth = 1;
                        
                        // Draw high-low line (wick)
                        ctx.beginPath();
                        ctx.moveTo(x, yHigh);
                        ctx.lineTo(x, yLow);
                        ctx.stroke();
                        
                        // Draw body rectangle
                        const bodyTop = Math.min(yOpen, yClose);
                        const bodyHeight = Math.abs(yClose - yOpen);
                        
                        if (isGreen) {
                            // Green candle - hollow (outline only)
                            ctx.strokeRect(x - candleWidth/2, bodyTop, candleWidth, bodyHeight);
                        } else {
                            // Red candle - filled
                            ctx.fillRect(x - candleWidth/2, bodyTop, candleWidth, bodyHeight);
                        }
                    });
                    
                    ctx.restore();
                }
            }]
        });

        // Add zoom and pan functionality
        this.addInteractivity();
        console.log('Advanced chart initialized successfully');
    }

    addInteractivity() {
        const canvas = document.getElementById('candlestickChart');
        let isDragging = false;
        let startX = 0;

        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const zoom = e.deltaY < 0 ? 1.1 : 0.9;
            this.handleZoom(zoom);
        });

        canvas.addEventListener('mousedown', (e) => {
            isDragging = true;
            startX = e.clientX;
            canvas.style.cursor = 'grabbing';
        });

        canvas.addEventListener('mousemove', (e) => {
            if (isDragging) {
                const deltaX = e.clientX - startX;
                this.handlePan(deltaX);
                startX = e.clientX;
            }
        });

        canvas.addEventListener('mouseup', () => {
            isDragging = false;
            canvas.style.cursor = 'default';
        });

        canvas.addEventListener('mouseleave', () => {
            isDragging = false;
            canvas.style.cursor = 'default';
        });
    }

    handleZoom(factor) {
        this.zoomLevel *= factor;
        this.zoomLevel = Math.max(0.5, Math.min(5, this.zoomLevel));
        
        const visibleCount = Math.floor(this.chartData.length / this.zoomLevel);
        const startIndex = Math.max(0, this.chartData.length - visibleCount);
        
        const visibleData = this.chartData.slice(startIndex);
        this.chart.data.labels = visibleData.map(d => d.x);
        this.chart.data.datasets[0].data = visibleData;
        this.chart.update('none');
    }

    handlePan(deltaX) {
        // Simple pan implementation - could be enhanced
        console.log('Panning:', deltaX);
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

        // Control buttons
        document.getElementById('zoom-in').addEventListener('click', () => {
            this.handleZoom(1.2);
        });

        document.getElementById('zoom-out').addEventListener('click', () => {
            this.handleZoom(0.8);
        });

        document.getElementById('reset-zoom').addEventListener('click', () => {
            this.zoomLevel = 1;
            this.updateChart();
        });

        document.getElementById('refresh-data').addEventListener('click', () => {
            this.loadInitialData();
        });
    }

    async loadInitialData() {
        try {
            this.setLoading(true, `Loading ${this.currentSymbol} ${this.currentInterval} data...`);
            
            try {
                this.chartData = await this.fetchKlineData(this.currentSymbol, this.currentInterval, 100);
            } catch (apiError) {
                console.log('API failed, using demo data...');
                this.chartData = this.generateDemoData();
            }
            
            this.updateChart();
            this.updatePriceInfo();
            this.setLoading(false);
        } catch (error) {
            console.error('Error loading data:', error);
            this.showError('Failed to load chart data: ' + error.message);
        }
    }

    updateChart() {
        if (!this.chart || this.chartData.length === 0) return;

        console.log('Updating chart with data:', this.chartData.length, 'candles');
        console.log('Sample data point:', this.chartData[0]);

        this.chart.data.labels = this.chartData.map(d => d.x);
        this.chart.data.datasets[0].data = this.chartData;
        this.chart.data.datasets[0].label = `${this.currentSymbol} ${this.currentInterval}`;
        this.chart.update();
    }

    updatePriceInfo() {
        if (this.chartData.length === 0) return;

        const latest = this.chartData[this.chartData.length - 1];
        const previous = this.chartData[this.chartData.length - 2];

        document.getElementById('current-price').textContent = `$${latest.c.toFixed(6)}`;

        if (previous) {
            const change = latest.c - previous.c;
            const changePercent = ((change / previous.c) * 100).toFixed(2);
            
            const priceChange = document.getElementById('price-change');
            priceChange.textContent = `${change >= 0 ? '+' : ''}${change.toFixed(6)} (${changePercent}%)`;
            priceChange.className = change >= 0 ? 'positive' : 'negative';
        }

        document.getElementById('volume').textContent = `Volume: ${latest.v.toFixed(2)}`;
    }

    generateDemoData() {
        const data = [];
        const now = new Date();
        let price = 45000;
        
        for (let i = 99; i >= 0; i--) {
            const time = new Date(now.getTime() - i * 4 * 60 * 60 * 1000);
            const open = price;
            const change = (Math.random() - 0.5) * 1000;
            const high = Math.max(open, open + change) + Math.random() * 200;
            const low = Math.min(open, open + change) - Math.random() * 200;
            const close = open + change;
            
            data.push({
                x: time,
                o: open,
                h: high,
                l: low,
                c: close,
                v: Math.random() * 1000
            });
            
            price = close;
        }
        
        return data;
    }

    setLoading(isLoading, message = 'Loading...') {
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

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    console.log('Creating advanced candlestick chart...');
    new CandlestickChartAdvanced();
});