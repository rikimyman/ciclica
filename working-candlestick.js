class WorkingCandlestickChart {
    constructor() {
        console.log('WorkingCandlestickChart starting...');
        this.chart = null;
        this.currentSymbol = 'SUIUSDT';
        this.currentInterval = '4h';
        this.chartData = [];
        this.isLoading = false;
        this.isLoadingMore = false;
        this.hasMoreData = true;
        
        // Add drag panning variables
        this.isDragging = false;
        this.dragStartX = 0;
        this.panOffset = 0;
        this.visibleStartIndex = 0;
        this.visibleCount = 120; // Show more candles by default
        this.showUpgradeMessage = false;
        
        // Cycle detection properties
        this.marketCycles = [];
        this.cycleSettings = {
            minCycleLength: 24,
            maxCycleLength: 44,
            pumpThreshold: 0.015, // 1.5% minimum pump for minor timeframes
            redSequenceMin: 2,    // Minimum consecutive red candles after pump
            currentTimeframe: '4h'
        };
        
        // API endpoints
        this.binanceUrl = 'https://api.binance.com/api/v3/klines';
        this.wsUrl = 'wss://stream.binance.com:9443/ws/';
        this.websocket = null;
        this.corsProxies = [
            'https://api.allorigins.win/get?url=',
            'https://cors-anywhere.herokuapp.com/',
            'https://api.codetabs.com/v1/proxy?quest='
        ];
        
        setTimeout(() => {
            this.adjustCycleSettingsForTimeframe(this.currentInterval); // Set initial timeframe settings
            this.initializeChart();
            this.setupEventListeners();
            this.loadRealData();
        }, 100);
    }

    async fetchBinanceData(symbol, interval, limit = 100) {
        console.log(`Attempting to fetch real data for ${symbol} ${interval}...`);
        
        const apiUrl = `${this.binanceUrl}?symbol=${symbol}&interval=${interval}&limit=${limit}`;
        
        // Strategy 1: Try direct API call
        try {
            console.log('Trying direct API call...');
            const response = await fetch(apiUrl);
            if (response.ok) {
                const data = await response.json();
                console.log('✅ Direct API success!', data.length, 'candles');
                return this.formatBinanceData(data);
            }
            throw new Error(`Direct API failed: ${response.status}`);
        } catch (directError) {
            console.log('❌ Direct API failed:', directError.message);
        }

        // Strategy 2: Try CORS proxies
        for (let i = 0; i < this.corsProxies.length; i++) {
            try {
                console.log(`Trying CORS proxy ${i + 1}/${this.corsProxies.length}...`);
                
                let proxyUrl;
                let response;
                
                if (this.corsProxies[i].includes('allorigins')) {
                    proxyUrl = `${this.corsProxies[i]}${encodeURIComponent(apiUrl)}`;
                    response = await fetch(proxyUrl);
                    const proxyData = await response.json();
                    if (proxyData.contents) {
                        const data = JSON.parse(proxyData.contents);
                        console.log('✅ AllOrigins proxy success!', data.length, 'candles');
                        return this.formatBinanceData(data);
                    }
                } else {
                    proxyUrl = `${this.corsProxies[i]}${apiUrl}`;
                    response = await fetch(proxyUrl);
                    if (response.ok) {
                        const data = await response.json();
                        console.log(`✅ Proxy ${i + 1} success!`, data.length, 'candles');
                        return this.formatBinanceData(data);
                    }
                }
                
                throw new Error(`Proxy ${i + 1} failed`);
            } catch (proxyError) {
                console.log(`❌ Proxy ${i + 1} failed:`, proxyError.message);
                continue;
            }
        }

        // Strategy 3: Use alternative API (CoinGecko as fallback)
        try {
            console.log('Trying alternative API (CoinGecko)...');
            const coinGeckoSymbol = symbol.replace('USDT', '').toLowerCase();
            const response = await fetch(`https://api.coingecko.com/api/v3/coins/${coinGeckoSymbol === 'btc' ? 'bitcoin' : coinGeckoSymbol}/ohlc?vs_currency=usd&days=7`);
            
            if (response.ok) {
                const data = await response.json();
                console.log('✅ CoinGecko fallback success!', data.length, 'data points');
                return this.formatCoinGeckoData(data);
            }
        } catch (altError) {
            console.log('❌ Alternative API failed:', altError.message);
        }

        // Strategy 4: Demo data as last resort
        console.log('🔄 All APIs failed, using realistic demo data...');
        return this.generateRealisticDemoData(symbol);
    }

    formatBinanceData(rawData) {
        return rawData.map(kline => {
            const [openTime, open, high, low, close, volume] = kline;
            return {
                x: parseInt(openTime),
                o: parseFloat(open),
                h: parseFloat(high),
                l: parseFloat(low),
                c: parseFloat(close),
                v: parseFloat(volume)
            };
        });
    }

    formatCoinGeckoData(rawData) {
        return rawData.slice(-100).map((ohlc, index) => {
            const [timestamp, open, high, low, close] = ohlc;
            return {
                x: timestamp,
                o: open,
                h: high,
                l: low,
                c: close,
                v: Math.random() * 1000 // CoinGecko doesn't provide volume in OHLC
            };
        });
    }

    generateRealisticDemoData(symbol) {
        console.log(`Generating realistic demo data for ${symbol}...`);
        const data = [];
        const now = new Date();
        
        // Set realistic starting prices based on symbol
        const basePrices = {
            'BTCUSDT': 43000,
            'ETHUSDT': 2300,
            'ADAUSDT': 0.35,
            'DOGEUSDT': 0.08,
            'SOLUSDT': 140,
            'DOTUSDT': 4.2
        };
        
        let price = basePrices[symbol] || 45000;
        
        for (let i = 99; i >= 0; i--) {
            const time = new Date(now.getTime() - i * this.getIntervalMs(this.currentInterval));
            const open = price;
            
            // More realistic price movements
            const trend = Math.sin(i / 10) * 0.02; // Slight trend
            const volatility = (Math.random() - 0.5) * 0.03; // ±1.5% volatility
            const change = open * (trend + volatility);
            const close = open + change;
            
            const spread = Math.abs(change) * (1 + Math.random());
            const high = Math.max(open, close) + spread * Math.random();
            const low = Math.min(open, close) - spread * Math.random();
            
            data.push({
                x: time.getTime(),
                o: parseFloat(open.toFixed(symbol.includes('USDT') && open < 1 ? 6 : 2)),
                h: parseFloat(high.toFixed(symbol.includes('USDT') && high < 1 ? 6 : 2)),
                l: parseFloat(low.toFixed(symbol.includes('USDT') && low < 1 ? 6 : 2)),
                c: parseFloat(close.toFixed(symbol.includes('USDT') && close < 1 ? 6 : 2)),
                v: Math.random() * 10000
            });
            
            price = close;
        }
        
        console.log('Generated realistic demo data:', data.length, 'candles');
        return data;
    }

    getIntervalMs(interval) {
        const intervals = {
            '1m': 60 * 1000,
            '5m': 5 * 60 * 1000,
            '15m': 15 * 60 * 1000,
            '1h': 60 * 60 * 1000,
            '4h': 4 * 60 * 60 * 1000,
            '1d': 24 * 60 * 60 * 1000,
            '1w': 7 * 24 * 60 * 60 * 1000
        };
        return intervals[interval] || intervals['4h'];
    }

    async loadMoreHistoricalData() {
        if (this.isLoadingMore || !this.hasMoreData || this.chartData.length === 0) {
            return;
        }

        console.log('📈 Loading more historical data...');
        this.isLoadingMore = true;
        this.setLoadingState(true, 'Loading more historical data...');

        try {
            // Get the timestamp of the oldest candle
            const oldestTime = this.chartData[0].x;
            const endTime = oldestTime - 1; // End before the oldest candle
            
            // Fetch 50 more candles when user needs them
            const olderData = await this.fetchBinanceDataWithTime(
                this.currentSymbol, 
                this.currentInterval, 
                50, 
                null, 
                endTime
            );

            if (olderData && olderData.length > 0) {
                console.log(`✅ Loaded ${olderData.length} more historical candles`);
                
                // Prepend the older data to the beginning
                this.chartData = [...olderData, ...this.chartData];
                
                // Update the chart
                this.updateChart();
                
                // Check if we got less data than requested (might be at the beginning)
                if (olderData.length < 50) {
                    this.hasMoreData = false;
                    console.log('📊 Reached the beginning of available data - upgrade message will show at limit');
                }
            } else {
                this.hasMoreData = false;
                console.log('📊 No more historical data available - upgrade message will show');
            }

        } catch (error) {
            console.error('❌ Error loading more historical data:', error);
        } finally {
            this.isLoadingMore = false;
            this.setLoadingState(false);
        }
    }

    async fetchBinanceDataWithTime(symbol, interval, limit = 100, startTime = null, endTime = null) {
        console.log(`Fetching data for ${symbol} ${interval} with time constraints...`);
        
        let apiUrl = `${this.binanceUrl}?symbol=${symbol}&interval=${interval}&limit=${limit}`;
        
        if (startTime) {
            apiUrl += `&startTime=${startTime}`;
        }
        if (endTime) {
            apiUrl += `&endTime=${endTime}`;
        }

        // Try the same strategies as before but with time parameters
        try {
            const response = await fetch(apiUrl);
            if (response.ok) {
                const data = await response.json();
                return this.formatBinanceData(data);
            }
        } catch (error) {
            console.log('Direct API failed, trying proxies...');
        }

        // Try CORS proxies
        for (const proxy of this.corsProxies) {
            try {
                let proxyUrl;
                if (proxy.includes('allorigins')) {
                    proxyUrl = `${proxy}${encodeURIComponent(apiUrl)}`;
                    const response = await fetch(proxyUrl);
                    const proxyData = await response.json();
                    if (proxyData.contents) {
                        const data = JSON.parse(proxyData.contents);
                        return this.formatBinanceData(data);
                    }
                } else {
                    proxyUrl = `${proxy}${apiUrl}`;
                    const response = await fetch(proxyUrl);
                    if (response.ok) {
                        const data = await response.json();
                        return this.formatBinanceData(data);
                    }
                }
            } catch (error) {
                continue;
            }
        }

        throw new Error('All API methods failed for historical data');
    }

    async loadBackBuffer() {
        if (!this.hasMoreData || this.chartData.length === 0) return;
        
        console.log('� Loading 30 candles behind current view for drag-back...');
        
        try {
            const oldestTime = this.chartData[0].x;
            const endTime = oldestTime - 1;
            
            // Load exactly 30 candles behind for drag-back functionality
            const bufferData = await this.fetchBinanceDataWithTime(
                this.currentSymbol, 
                this.currentInterval, 
                30, 
                null, 
                endTime
            );

            if (bufferData && bufferData.length > 0) {
                console.log(`✅ Added ${bufferData.length} candles behind for drag-back`);
                this.chartData = [...bufferData, ...this.chartData];
                
                // Adjust visible start index to show the same view (now with buffer behind)
                this.visibleStartIndex = bufferData.length;
                
                // If we got less than 30, we're near the limit
                if (bufferData.length < 30) {
                    this.hasMoreData = false;
                    console.log('📊 Close to historical data limit');
                }
            } else {
                this.hasMoreData = false;
            }
        } catch (error) {
            console.log('⚠️ Buffer load failed:', error.message);
            this.hasMoreData = false;
        }
    }

    // Market Cycle Detection Algorithm
    detectMarketCycles() {
        if (this.chartData.length < this.cycleSettings.minCycleLength) {
            return;
        }

        console.log('🔄 Detecting market cycles...');
        this.marketCycles = [];

        for (let i = 3; i < this.chartData.length - this.cycleSettings.minCycleLength; i++) {
            // Look for significant pump (upward movement)
            const pump = this.detectPump(i);
            
            if (pump.isPump) {
                // Look for first red candle after pump
                let firstRedIndex = -1;
                for (let j = i + 1; j < Math.min(i + 5, this.chartData.length); j++) {
                    if (this.chartData[j].c < this.chartData[j].o) {
                        firstRedIndex = j;
                        break;
                    }
                }
                
                if (firstRedIndex !== -1) {
                    // Check if there are enough red candles after the first red
                    const redSequence = this.detectRedSequence(firstRedIndex);
                    
                    if (redSequence.hasSequence) {
                        // Try to find cycle end within 24-44 candles from first red candle
                        const cycleEnd = this.findCycleEnd(firstRedIndex, i);
                        
                        if (cycleEnd !== -1) {
                            const cycle = {
                                startIndex: firstRedIndex, // Start at first red candle after pump
                                endIndex: cycleEnd,
                                pumpIndex: i,
                                length: cycleEnd - firstRedIndex + 1,
                                pumpStrength: pump.strength,
                                priceRange: {
                                    high: Math.max(...this.chartData.slice(firstRedIndex, cycleEnd + 1).map(c => c.h)),
                                    low: Math.min(...this.chartData.slice(firstRedIndex, cycleEnd + 1).map(c => c.l))
                                }
                            };
                        
                        this.marketCycles.push(cycle);
                        console.log(`📈 Detected cycle: ${cycle.length} candles, pump: ${(pump.strength * 100).toFixed(1)}%`);
                        
                            this.marketCycles.push(cycle);
                            console.log(`📈 Detected cycle: ${cycle.length} candles, pump: ${(pump.strength * 100).toFixed(1)}%`);
                            
                            // Skip ahead to avoid overlapping cycles
                            i = cycleEnd;
                        }
                    }
                }
            }
        }
        
        console.log(`✅ Found ${this.marketCycles.length} market cycles`);
    }

    adjustCycleSettingsForTimeframe(timeframe) {
        // Adjust thresholds and cycle lengths based on timeframe
        switch(timeframe) {
            case '1m':
            case '3m':
                this.cycleSettings.pumpThreshold = 0.005; // 0.5% for very small timeframes
                this.cycleSettings.redSequenceMin = 2;
                this.cycleSettings.minCycleLength = 24; // Keep standard cycle length
                this.cycleSettings.maxCycleLength = 44;
                break;
            case '5m':
                this.cycleSettings.pumpThreshold = 0.007; // 0.7% for 5m
                this.cycleSettings.redSequenceMin = 2;
                this.cycleSettings.minCycleLength = 24;
                this.cycleSettings.maxCycleLength = 44;
                break;
            case '15m':
            case '30m':
                this.cycleSettings.pumpThreshold = 0.010; // 1.0% for medium timeframes
                this.cycleSettings.redSequenceMin = 2;
                this.cycleSettings.minCycleLength = 24;
                this.cycleSettings.maxCycleLength = 44;
                break;
            case '1h':
            case '2h':
                this.cycleSettings.pumpThreshold = 0.015; // 1.5% for hourly
                this.cycleSettings.redSequenceMin = 2;
                this.cycleSettings.minCycleLength = 24;
                this.cycleSettings.maxCycleLength = 44;
                break;
            case '4h':
            case '6h':
            case '8h':
            case '12h':
                this.cycleSettings.pumpThreshold = 0.020; // 2% for multi-hour
                this.cycleSettings.redSequenceMin = 3;
                this.cycleSettings.minCycleLength = 24;
                this.cycleSettings.maxCycleLength = 44;
                break;
            case '1d':
            case '3d':
            case '1w':
                this.cycleSettings.pumpThreshold = 0.025; // 2.5% for daily+
                this.cycleSettings.redSequenceMin = 3;
                this.cycleSettings.minCycleLength = 24;
                this.cycleSettings.maxCycleLength = 44;
                break;
            default:
                this.cycleSettings.pumpThreshold = 0.015; // Default 1.5%
                this.cycleSettings.redSequenceMin = 2;
                this.cycleSettings.minCycleLength = 24;
                this.cycleSettings.maxCycleLength = 44;
        }
        console.log(`📊 Adjusted cycle settings for ${timeframe}: pump threshold ${(this.cycleSettings.pumpThreshold * 100).toFixed(1)}%`);
    }

    getCandleCountForTimeframe(timeframe) {
        // Load more candles for shorter timeframes to provide enough data for cycle detection
        switch(timeframe) {
            case '1m':
            case '3m':
                return 1000; // ~16-50 hours of data
            case '5m':
                return 600;  // ~50 hours of data
            case '15m':
                return 400;  // ~100 hours of data
            case '30m':
                return 300;  // ~9 days of data
            case '1h':
                return 200;  // ~8 days of data
            case '2h':
                return 150;  // ~12 days of data
            case '4h':
            case '6h':
            case '8h':
                return 100;  // ~16-33 days of data
            case '12h':
            case '1d':
                return 100;  // ~3+ months of data
            default:
                return 100;
        }
    }

    detectPump(index) {
        if (index < 3) return { isPump: false, strength: 0 };
        
        const current = this.chartData[index];
        const previous = this.chartData[index - 1];
        const beforePrev = this.chartData[index - 2];
        
        // Calculate pump strength (price increase)
        const pumpStrength = (current.h - beforePrev.l) / beforePrev.l;
        const isGreenCandle = current.c > current.o;
        const isPrevGreen = previous.c > previous.o;
        
        // Must be significant upward movement and preferably green candles
        const isPump = pumpStrength >= this.cycleSettings.pumpThreshold && 
                      (isGreenCandle || isPrevGreen);
        
        return {
            isPump,
            strength: pumpStrength
        };
    }

    detectRedSequence(startIndex) {
        let consecutiveReds = 0;
        let i = startIndex;
        
        while (i < this.chartData.length && consecutiveReds < 10) {
            const candle = this.chartData[i];
            if (candle.c < candle.o) { // Red candle
                consecutiveReds++;
                i++;
            } else {
                break;
            }
        }
        
        return {
            hasSequence: consecutiveReds >= this.cycleSettings.redSequenceMin,
            startIndex: startIndex,
            length: consecutiveReds
        };
    }

    findCycleEnd(cycleStart, pumpIndex) {
        const minEnd = cycleStart + this.cycleSettings.minCycleLength;
        const maxEnd = Math.min(
            cycleStart + this.cycleSettings.maxCycleLength,
            this.chartData.length - 1
        );
        
        // Look for the next pump pattern within the valid range
        for (let i = minEnd; i <= maxEnd; i++) {
            const pump = this.detectPump(i);
            if (pump.isPump) {
                // Find the first red candle after this pump (start of next cycle)
                for (let j = i + 1; j < Math.min(i + 5, this.chartData.length); j++) {
                    if (this.chartData[j].c < this.chartData[j].o) {
                        return j - 1; // End current cycle just before next cycle starts
                    }
                }
                return i - 1; // Fallback: end before pump if no red candle found
            }
        }
        
        // If no clear next cycle found, find last red candle in range
        for (let i = maxEnd; i >= minEnd; i--) {
            if (this.chartData[i].c < this.chartData[i].o) {
                return i; // End on a red candle
            }
        }
        
        return maxEnd; // Fallback
    }

    initializeChart() {
        console.log('Initializing working candlestick chart...');
        
        const ctx = document.getElementById('candlestickChart').getContext('2d');
        
        // Create the chart with a simple approach - use scatter plot with custom drawing
        this.chart = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: `${this.currentSymbol} ${this.currentInterval}`,
                    data: [],
                    showLine: false,
                    pointRadius: 0, // Hide the default points
                    pointHoverRadius: 0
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
                        filter: function(tooltipItem) {
                            return tooltipItem.dataIndex < this.chartData.length;
                        }.bind(this),
                        callbacks: {
                            title: function(context) {
                                const index = context[0].dataIndex;
                                if (this.chartData[index]) {
                                    return new Date(this.chartData[index].x).toLocaleString();
                                }
                                return '';
                            }.bind(this),
                            label: function(context) {
                                const index = context.dataIndex;
                                const dataToRender = this.visibleChartData || this.chartData;
                                const candle = dataToRender[index];
                                if (candle) {
                                    const formatVolume = (vol) => {
                                        if (vol >= 1000000) return `${(vol/1000000).toFixed(2)}M`;
                                        if (vol >= 1000) return `${(vol/1000).toFixed(2)}K`;
                                        return vol.toFixed(2);
                                    };
                                    
                                    return [
                                        `Open: $${candle.o.toFixed(2)}`,
                                        `High: $${candle.h.toFixed(2)}`,
                                        `Low: $${candle.l.toFixed(2)}`,
                                        `Close: $${candle.c.toFixed(2)}`,
                                        `Volume: ${formatVolume(candle.v)}`
                                    ];
                                }
                                return '';
                            }.bind(this)
                        }
                    }
                },
                scales: {
                    x: {
                        type: 'linear',
                        position: 'bottom',
                        grid: {
                            color: '#404040'
                        },
                        ticks: {
                            color: '#ffffff',
                            callback: function(value) {
                                return new Date(value).toLocaleDateString();
                            }
                        }
                    },
                    y: {
                        grid: {
                            color: '#404040'
                        },
                        ticks: {
                            color: '#ffffff',
                            callback: function(value) {
                                return '$' + value.toFixed(0);
                            }
                        }
                    }
                },
                onHover: (event, activeElements) => {
                    const rect = event.native.target.getBoundingClientRect();
                    const hoverX = event.native.clientX - rect.left;
                    
                    // Check if hovering over upgrade message area
                    if (this.showUpgradeMessage && hoverX < rect.width * 0.3) {
                        event.native.target.style.cursor = 'pointer';
                    } else if (activeElements.length > 0) {
                        event.native.target.style.cursor = 'crosshair';
                    } else {
                        event.native.target.style.cursor = this.isDragging ? 'grabbing' : 'default';
                    }
                }
            },
            plugins: [{
                id: 'candlestickDrawer',
                afterDatasetsDraw: (chart) => {
                    this.drawCandlesticks(chart);
                }
            }]
        });

        // Add mouse drag functionality
        this.addDragFunctionality();
        
        console.log('Chart initialized successfully');
    }

    addDragFunctionality() {
        const canvas = document.getElementById('candlestickChart');
        
        // Mouse events for dragging
        canvas.addEventListener('mousedown', (e) => {
            this.isDragging = true;
            this.dragStartX = e.clientX;
            canvas.style.cursor = 'grabbing';
            e.preventDefault();
        });

        canvas.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                const deltaX = e.clientX - this.dragStartX;
                this.handleDrag(deltaX);
                this.dragStartX = e.clientX;
            }
        });

        canvas.addEventListener('mouseup', () => {
            this.isDragging = false;
            canvas.style.cursor = 'default';
        });

        canvas.addEventListener('mouseleave', () => {
            this.isDragging = false;
            canvas.style.cursor = 'default';
        });

        // Touch events for mobile
        canvas.addEventListener('touchstart', (e) => {
            if (e.touches.length === 1) {
                this.isDragging = true;
                this.dragStartX = e.touches[0].clientX;
                e.preventDefault();
            }
        });

        canvas.addEventListener('touchmove', (e) => {
            if (this.isDragging && e.touches.length === 1) {
                const deltaX = e.touches[0].clientX - this.dragStartX;
                this.handleDrag(deltaX);
                this.dragStartX = e.touches[0].clientX;
                e.preventDefault();
            }
        });

        canvas.addEventListener('touchend', () => {
            this.isDragging = false;
        });

        // Click handler for upgrade message
        canvas.addEventListener('click', (e) => {
            if (this.showUpgradeMessage) {
                const rect = canvas.getBoundingClientRect();
                const clickX = e.clientX - rect.left;
                
                // Check if click is in the upgrade message area (left 30%)
                if (clickX < rect.width * 0.3) {
                    this.handleUpgradeClick();
                }
            }
        });
    }

    handleUpgradeClick() {
        // Show upgrade modal or redirect to upgrade page
        const upgradeModal = confirm(
            '🚀 Upgrade to Pro for Unlimited Historical Data!\n\n' +
            '✨ Features:\n' +
            '• Unlimited historical candles\n' +
            '• Advanced technical indicators\n' +
            '• Export data functionality\n' +
            '• Priority support\n\n' +
            'Would you like to learn more?'
        );
        
        if (upgradeModal) {
            // In a real app, this would redirect to your upgrade page
            console.log('🎯 User interested in upgrade!');
            window.open('https://your-upgrade-page.com', '_blank');
        }
    }

    handleDrag(deltaX) {
        const sensitivity = 2; // Adjust this to make dragging more/less sensitive
        const candleMove = Math.round(deltaX / sensitivity);
        
        if (Math.abs(candleMove) >= 1) {
            // Calculate new visible range with proper limits
            const newStartIndex = this.visibleStartIndex - candleMove;
            const maxStartIndex = Math.max(0, this.chartData.length - this.visibleCount);
            
            // Apply limits without resetting
            if (newStartIndex < 0) {
                // At the beginning of historical data - only show upgrade if no more data available
                this.visibleStartIndex = 0;
                this.showUpgradeMessage = !this.hasMoreData; // Only show if truly no more data
            } else if (newStartIndex > maxStartIndex) {
                // At the end of available data (latest candles)
                this.visibleStartIndex = maxStartIndex;
                this.showUpgradeMessage = false;
            } else {
                // Normal range
                this.visibleStartIndex = newStartIndex;
                this.showUpgradeMessage = false;
                
                // Only load more data when very close to the start and more data exists
                if (candleMove > 0 && this.visibleStartIndex <= 5 && this.hasMoreData && !this.isLoadingMore) {
                    this.loadMoreHistoricalData();
                }
            }
            
            // Update the visible chart data
            this.updateVisibleChart();
        }
    }

    updateVisibleChart() {
        if (this.chartData.length === 0) return;
        
        // Get the visible portion of data
        const endIndex = Math.min(this.visibleStartIndex + this.visibleCount, this.chartData.length);
        const visibleData = this.chartData.slice(this.visibleStartIndex, endIndex);
        
        if (visibleData.length > 0) {
            // Update chart with visible data only
            const scatterData = visibleData.map(candle => ({
                x: candle.x,
                y: (candle.h + candle.l) / 2
            }));

            this.chart.data.datasets[0].data = scatterData;
            
            // Store visible data for drawing candles
            this.visibleChartData = visibleData;
            
            // Update scales
            const prices = visibleData.flatMap(c => [c.h, c.l]);
            const minPrice = Math.min(...prices);
            const maxPrice = Math.max(...prices);
            const padding = (maxPrice - minPrice) * 0.1;
            
            this.chart.options.scales.y.min = minPrice - padding;
            this.chart.options.scales.y.max = maxPrice + padding;
            
            this.chart.update('none'); // Use 'none' for better performance during dragging
            
            console.log(`📊 Showing candles ${this.visibleStartIndex} to ${endIndex} of ${this.chartData.length}`);
        }
    }

    drawCandlesticks(chart) {
        const { ctx, chartArea, scales } = chart;
        
        // Use visible data for drawing, fallback to all data
        const dataToRender = this.visibleChartData || this.chartData;
        if (!dataToRender || dataToRender.length === 0) return;
        
        ctx.save();
        
        const candleWidth = Math.max(3, Math.min(20, chartArea.width / dataToRender.length * 0.6));
        
        // Calculate volume data for scaling
        const volumes = dataToRender.map(c => c.v);
        const maxVolume = Math.max(...volumes);
        const minVolume = Math.min(...volumes);
        
        // Reserve bottom 25% of chart area for volume bars
        const priceAreaHeight = chartArea.height * 0.75;
        const volumeAreaHeight = chartArea.height * 0.25;
        const volumeAreaTop = chartArea.top + priceAreaHeight;
        
        dataToRender.forEach((candle, index) => {
            const x = scales.x.getPixelForValue(candle.x);
            
            // Adjust price coordinates to use only top 75% of chart
            const yHigh = chartArea.top + ((scales.y.getPixelForValue(candle.h) - chartArea.top) * 0.75);
            const yLow = chartArea.top + ((scales.y.getPixelForValue(candle.l) - chartArea.top) * 0.75);
            const yOpen = chartArea.top + ((scales.y.getPixelForValue(candle.o) - chartArea.top) * 0.75);
            const yClose = chartArea.top + ((scales.y.getPixelForValue(candle.c) - chartArea.top) * 0.75);
            
            // Skip if outside chart area
            if (x < chartArea.left || x > chartArea.right) return;
            
            const isGreen = candle.c >= candle.o;
            const color = isGreen ? '#26a69a' : '#ef5350';
            
            // === DRAW PRICE CANDLE ===
            
            // Draw the wicks (thin lines from high to body and body to low)
            const bodyTop = Math.min(yOpen, yClose);
            const bodyBottom = Math.max(yOpen, yClose);
            
            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            
            // Upper wick (from high to top of body)
            if (yHigh < bodyTop) {
                ctx.beginPath();
                ctx.moveTo(x, yHigh);
                ctx.lineTo(x, bodyTop);
                ctx.stroke();
            }
            
            // Lower wick (from bottom of body to low)
            if (yLow > bodyBottom) {
                ctx.beginPath();
                ctx.moveTo(x, bodyBottom);
                ctx.lineTo(x, yLow);
                ctx.stroke();
            }
            
            // Draw the body (open-close rectangle)
            const bodyHeight = Math.abs(yClose - yOpen);
            
            if (bodyHeight > 0) {
                // Both green and red candles are now filled
                ctx.fillStyle = color;
                ctx.fillRect(x - candleWidth/2, bodyTop, candleWidth, bodyHeight);
                
                // Add a border to make them look more professional
                ctx.strokeStyle = color;
                ctx.lineWidth = 1;
                ctx.strokeRect(x - candleWidth/2, bodyTop, candleWidth, bodyHeight);
            } else {
                // Doji candle (open = close) - draw a horizontal line
                ctx.strokeStyle = color;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(x - candleWidth/2, yOpen);
                ctx.lineTo(x + candleWidth/2, yOpen);
                ctx.stroke();
            }
            
            // === DRAW VOLUME BAR ===
            
            // Calculate volume bar height (scale volume to available area)
            const volumeRatio = (candle.v - minVolume) / (maxVolume - minVolume) || 0;
            const volumeBarHeight = volumeRatio * volumeAreaHeight * 0.9; // Use 90% of volume area
            
            // Volume bar position (from bottom of volume area upwards)
            const volumeBarTop = chartArea.bottom - volumeBarHeight;
            const volumeBarWidth = candleWidth * 0.8; // Slightly thinner than candle
            
            // Volume bar color (same as candle but more transparent)
            ctx.fillStyle = isGreen ? 'rgba(38, 166, 154, 0.6)' : 'rgba(239, 83, 80, 0.6)';
            ctx.fillRect(x - volumeBarWidth/2, volumeBarTop, volumeBarWidth, volumeBarHeight);
            
            // Volume bar border
            ctx.strokeStyle = isGreen ? 'rgba(38, 166, 154, 0.8)' : 'rgba(239, 83, 80, 0.8)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x - volumeBarWidth/2, volumeBarTop, volumeBarWidth, volumeBarHeight);
        });
        
        // Draw separator line between price and volume areas
        ctx.strokeStyle = '#404040';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(chartArea.left, volumeAreaTop);
        ctx.lineTo(chartArea.right, volumeAreaTop);
        ctx.stroke();
        
        // Add volume label
        ctx.fillStyle = '#888888';
        ctx.font = '12px Arial';
        ctx.textAlign = 'left';
        ctx.fillText('Volume', chartArea.left + 5, volumeAreaTop + 15);
        
        // Draw market cycle parabolas
        this.drawCycleParabolas(ctx, chartArea, scales, dataToRender);
        
        // Draw upgrade message if at the beginning of data
        if (this.showUpgradeMessage && this.visibleStartIndex === 0) {
            this.drawUpgradeMessage(ctx, chartArea);
        }
        
        ctx.restore();
    }

    drawUpgradeMessage(ctx, chartArea) {
        ctx.save();
        
        // Semi-transparent overlay on the left side
        const overlayWidth = chartArea.width * 0.3; // 30% of chart width
        
        // Gradient background
        const gradient = ctx.createLinearGradient(chartArea.left, 0, chartArea.left + overlayWidth, 0);
        gradient.addColorStop(0, 'rgba(0, 0, 0, 0.8)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(chartArea.left, chartArea.top, overlayWidth, chartArea.height);
        
        // Border line
        ctx.strokeStyle = '#404040';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(chartArea.left + overlayWidth, chartArea.top);
        ctx.lineTo(chartArea.left + overlayWidth, chartArea.bottom);
        ctx.stroke();
        
        // Message text
        const centerX = chartArea.left + overlayWidth / 2;
        const centerY = chartArea.top + chartArea.height / 2;
        
        // Main message
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('📈 More History Available', centerX, centerY - 20);
        
        // Upgrade text
        ctx.fillStyle = '#0078d4';
        ctx.font = 'bold 14px Arial';
        ctx.fillText('🚀 Upgrade for More Candles', centerX, centerY + 10);
        
        // Subtitle
        ctx.fillStyle = '#cccccc';
        ctx.font = '12px Arial';
        ctx.fillText('Get unlimited historical data', centerX, centerY + 35);
        
        // Pro badge with rounded corners effect
        ctx.fillStyle = '#26a69a';
        ctx.font = 'bold 10px Arial';
        const badgeText = 'PRO FEATURE';
        const textWidth = ctx.measureText(badgeText).width;
        const badgeX = centerX - textWidth / 2 - 5;
        const badgeY = centerY + 55;
        
        // Badge background with glow effect
        ctx.shadowColor = '#26a69a';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#26a69a';
        ctx.fillRect(badgeX, badgeY - 10, textWidth + 10, 15);
        
        // Reset shadow
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        
        // Badge text
        ctx.fillStyle = '#ffffff';
        ctx.fillText(badgeText, centerX, badgeY);
        
        // Add click hint
        ctx.fillStyle = '#888888';
        ctx.font = '10px Arial';
        ctx.fillText('Click to learn more', centerX, centerY + 80);
        
        ctx.restore();
    }

    drawCycleParabolas(ctx, chartArea, scales, dataToRender) {
        if (!this.marketCycles || this.marketCycles.length === 0) return;
        
        ctx.save();
        
        // Find cycles that are visible in current view
        const startTime = dataToRender[0]?.x;
        const endTime = dataToRender[dataToRender.length - 1]?.x;
        
        this.marketCycles.forEach((cycle, cycleIndex) => {
            // Check if cycle overlaps with visible data
            const cycleStartTime = this.chartData[cycle.startIndex]?.x;
            const cycleEndTime = this.chartData[cycle.endIndex]?.x;
            
            if (!cycleStartTime || !cycleEndTime) return;
            if (cycleEndTime < startTime || cycleStartTime > endTime) return;
            
            // Get cycle price data
            const cycleData = this.chartData.slice(cycle.startIndex, cycle.endIndex + 1);
            if (cycleData.length < 2) return;
            
            // Calculate cycle boundaries on screen
            const startX = scales.x.getPixelForValue(cycleStartTime);
            const endX = scales.x.getPixelForValue(cycleEndTime);
            
            // Calculate price range for this cycle (adjust for 75% price area)
            const cycleHigh = cycle.priceRange.high;
            const cycleLow = cycle.priceRange.low;
            
            const topY = chartArea.top + ((scales.y.getPixelForValue(cycleHigh) - chartArea.top) * 0.75);
            const bottomY = chartArea.top + ((scales.y.getPixelForValue(cycleLow) - chartArea.top) * 0.75);
            
            // Draw downward parabola that follows price action
            this.drawDownwardParabola(ctx, startX, endX, cycle, cycleIndex, scales, chartArea);
            
            // Draw cycle markers
            this.drawCycleMarkers(ctx, startX, endX, cycle, scales, chartArea);
        });
        
        ctx.restore();
    }

    drawDownwardParabola(ctx, startX, endX, cycle, cycleIndex, scales, chartArea) {
        const width = endX - startX;
        if (width <= 0) return;
        
        // Get actual cycle data to follow price movement
        const cycleData = this.chartData.slice(cycle.startIndex, cycle.endIndex + 1);
        if (cycleData.length < 2) return;
        
        // Find the actual high point in the cycle (usually at or near the start)
        let highestPrice = cycleData[0].h;
        let highestIndex = 0;
        for (let i = 0; i < Math.min(5, cycleData.length); i++) {
            if (cycleData[i].h > highestPrice) {
                highestPrice = cycleData[i].h;
                highestIndex = i;
            }
        }
        
        // Use the cycle end candle as the endpoint (where the red marker is)
        const endCandle = cycleData[cycleData.length - 1]; // Last candle in cycle
        const endCandlePrice = Math.min(endCandle.o, endCandle.c); // Use the lower of open/close for red candle
        
        // Calculate screen coordinates for high and end points (adjust for 75% price area)
        const highY = chartArea.top + ((scales.y.getPixelForValue(highestPrice) - chartArea.top) * 0.75);
        const endY = chartArea.top + ((scales.y.getPixelForValue(endCandlePrice) - chartArea.top) * 0.75);
        const highX = scales.x.getPixelForValue(cycleData[highestIndex].x);
        
        // Create gradient for parabola
        const gradient = ctx.createLinearGradient(startX, highY, endX, endY);
        gradient.addColorStop(0, 'rgba(255, 165, 0, 0.9)');    // Orange start
        gradient.addColorStop(0.5, 'rgba(255, 69, 0, 1.0)');   // Red-orange middle  
        gradient.addColorStop(1, 'rgba(255, 165, 0, 0.9)');    // Orange end
        
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(255, 165, 0, 0.3)';
        ctx.shadowBlur = 8;
        
        // Draw parabola that follows price action from high to low
        ctx.beginPath();
        
        // Create smooth parabolic curve that follows the natural price movement
        const segments = 30;
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            
            // X coordinate interpolation from start to end
            const x = startX + (endX - startX) * t;
            
            // Y coordinate follows parabolic path from start to end
            // Create a proper downward parabola regardless of price levels
            const timeFactor = (highX - startX) / (endX - startX); // Where the high occurs relative to cycle
            
            let y;
            if (t <= timeFactor && timeFactor > 0) {
                // Rising phase to high (if high is not at start)
                const localT = t / timeFactor;
                const startCandle = cycleData[0];
                const startPrice = Math.max(startCandle.o, startCandle.c); // Use higher of open/close for start
                const startY = chartArea.top + ((scales.y.getPixelForValue(startPrice) - chartArea.top) * 0.75);
                y = startY + (highY - startY) * localT;
            } else {
                // Main parabolic descent from high point to end
                const effectiveT = timeFactor > 0 ? (t - timeFactor) / (1 - timeFactor) : t;
                
                // Create downward parabola from high to end
                const totalHeight = Math.abs(endY - highY);
                const minHeight = 50; // Minimum curve depth for visibility
                const curveDepth = Math.max(minHeight, totalHeight * 0.4);
                
                // Parabolic curve: starts at highY, curves down, ends at endY
                const parabolicFactor = 4 * effectiveT * (1 - effectiveT); // Creates inverted parabola
                const linearProgress = effectiveT; // Linear progression from high to end
                
                y = highY + (endY - highY) * linearProgress + curveDepth * parabolicFactor;
            }
            
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        
        ctx.stroke();
        
        // Reset shadow
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        
        // Add cycle number label at the high point
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.strokeStyle = 'rgba(255, 165, 0, 1)';
        ctx.lineWidth = 2;
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        
        // Draw text outline
        ctx.strokeText(`C${cycleIndex + 1}`, highX, highY - 15);
        ctx.fillText(`C${cycleIndex + 1}`, highX, highY - 15);
        
        // Add cycle length at midpoint
        ctx.fillStyle = 'rgba(255, 165, 0, 0.8)';
        ctx.font = '11px Arial';
        const midX = startX + width / 2;
        const midY = (highY + lowY) / 2;
        ctx.fillText(`${cycle.length} candles`, midX, midY - 10);
    }

    drawCycleMarkers(ctx, startX, endX, cycle, scales, chartArea) {
        // Get actual start and end candle positions
        const startCandle = this.chartData[cycle.startIndex];
        const endCandle = this.chartData[cycle.endIndex];
        
        if (!startCandle || !endCandle) return;
        
        // Calculate Y positions at candle high points (adjust for 75% price area)
        const startY = chartArea.top + ((scales.y.getPixelForValue(startCandle.h) - chartArea.top) * 0.75);
        const endY = chartArea.top + ((scales.y.getPixelForValue(endCandle.h) - chartArea.top) * 0.75);
        
        // Start marker (green circle) - positioned at first red candle after pump
        ctx.fillStyle = 'rgba(38, 166, 154, 0.9)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(startX, startY - 10, 8, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        
        // End marker (red circle) - positioned at cycle end
        ctx.fillStyle = 'rgba(239, 83, 80, 0.9)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(endX, endY - 10, 8, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
    }

    setupEventListeners() {
        // Symbol selector
        document.getElementById('symbol-select').addEventListener('change', async (e) => {
            this.currentSymbol = e.target.value;
            await this.refreshData();
        });

        // Timeframe buttons
        document.querySelectorAll('.timeframe-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                document.querySelector('.timeframe-btn.active').classList.remove('active');
                e.target.classList.add('active');
                this.currentInterval = e.target.dataset.interval;
                
                // Update cycle settings for new timeframe and reset cycles
                this.cycleSettings.currentTimeframe = this.currentInterval;
                this.adjustCycleSettingsForTimeframe(this.currentInterval);
                this.marketCycles = []; // Reset cycles for new timeframe
                
                await this.refreshData();
            });
        });

        // Control buttons
        document.getElementById('refresh-data').addEventListener('click', async () => {
            await this.refreshData();
        });

        document.getElementById('load-more').addEventListener('click', async () => {
            await this.loadMoreHistoricalData();
        });

        document.getElementById('zoom-in').addEventListener('click', () => {
            this.zoom(1.2);
        });

        document.getElementById('zoom-out').addEventListener('click', () => {
            this.zoom(0.8);
            // Load more data when zooming out to show more history
            setTimeout(() => this.loadMoreHistoricalData(), 300);
        });

        document.getElementById('reset-zoom').addEventListener('click', () => {
            this.chart.resetZoom();
            // Load more data when resetting zoom
            setTimeout(() => this.loadMoreHistoricalData(), 300);
        });
    }

    async loadRealData(maintainPosition = false) {
        try {
            this.setLoadingState(true, `Loading ${this.currentSymbol} ${this.currentInterval} data...`);
            console.log(`Loading real data for ${this.currentSymbol} ${this.currentInterval}`);
            
            // Disconnect existing WebSocket
            this.disconnectWebSocket();
            
            // Load initial data (dynamic based on timeframe)
            const candleCount = this.getCandleCountForTimeframe(this.currentInterval);
            this.chartData = await this.fetchBinanceData(this.currentSymbol, this.currentInterval, candleCount);
            
            // Reset historical data flags
            this.hasMoreData = true;
            
            this.updateChart(maintainPosition);
            this.updatePriceInfo();
            this.setLoadingState(false);
            
            // Load 30 candles behind current view for drag-back functionality
            setTimeout(() => {
                this.loadBackBuffer();
            }, 500);
            
            // Start real-time WebSocket updates
            setTimeout(() => {
                this.initWebSocket();
            }, 1000);
            
        } catch (error) {
            console.error('Failed to load data:', error);
            this.setLoadingState(false, 'Error loading data');
        }
    }

    async refreshData(maintainPosition = true) {
        console.log(`Refreshing data for ${this.currentSymbol} ${this.currentInterval}`);
        await this.loadRealData(maintainPosition);
    }

    setLoadingState(isLoading, message = 'Loading...') {
        this.isLoading = isLoading;
        const statusBar = document.querySelector('.status-bar');
        
        if (isLoading) {
            statusBar.style.backgroundColor = '#2a4d3a';
            document.getElementById('current-price').textContent = message;
        } else {
            statusBar.style.backgroundColor = '#2a2a2a';
        }
    }

    initWebSocket() {
        if (this.websocket) {
            this.websocket.close();
        }

        const symbol = this.currentSymbol.toLowerCase();
        const interval = this.currentInterval;
        const streamName = `${symbol}@kline_${interval}`;
        const wsUrl = `${this.wsUrl}${streamName}`;

        console.log(`🔌 Connecting to WebSocket: ${wsUrl}`);

        this.websocket = new WebSocket(wsUrl);

        this.websocket.onopen = () => {
            console.log('✅ WebSocket connected for real-time updates');
            this.updateConnectionStatus(true);
        };

        this.websocket.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.k) { // Kline data
                    this.handleRealtimeKline(data.k);
                }
            } catch (error) {
                console.error('❌ WebSocket message parsing error:', error);
            }
        };

        this.websocket.onclose = () => {
            console.log('🔌 WebSocket disconnected');
            this.updateConnectionStatus(false);
            
            // Reconnect after 3 seconds
            setTimeout(() => {
                if (!this.websocket || this.websocket.readyState === WebSocket.CLOSED) {
                    console.log('🔄 Attempting to reconnect WebSocket...');
                    this.initWebSocket();
                }
            }, 3000);
        };

        this.websocket.onerror = (error) => {
            console.error('❌ WebSocket error:', error);
            this.updateConnectionStatus(false);
        };
    }

    handleRealtimeKline(klineData) {
        const {
            t: openTime,
            o: open,
            h: high,
            l: low,
            c: close,
            v: volume,
            x: isClosed // true if this kline is closed
        } = klineData;

        const newCandle = {
            x: parseInt(openTime),
            o: parseFloat(open),
            h: parseFloat(high),
            l: parseFloat(low),
            c: parseFloat(close),
            v: parseFloat(volume),
            isLive: !isClosed
        };

        if (this.chartData.length > 0) {
            const lastCandle = this.chartData[this.chartData.length - 1];
            
            if (lastCandle.x === newCandle.x) {
                // Update the existing candle (same time period)
                this.chartData[this.chartData.length - 1] = newCandle;
                console.log('🔄 Updated live candle:', newCandle.c);
            } else if (newCandle.x > lastCandle.x) {
                // New candle period started
                if (isClosed) {
                    this.chartData.push(newCandle);
                    console.log('✅ Added new completed candle:', newCandle.c);
                }
            }

            // Only update if we're showing the latest data (not scrolled back in history)
            const isShowingLatest = this.visibleStartIndex + this.visibleCount >= this.chartData.length;
            
            if (isShowingLatest) {
                // Auto-scroll to keep showing the latest data
                this.visibleStartIndex = Math.max(0, this.chartData.length - this.visibleCount);
                this.updateVisibleChart();
            }
            
            this.updatePriceInfo();
            this.updateRealtimePriceInfo(newCandle);
        }
    }

    updateConnectionStatus(isConnected) {
        const statusIndicator = document.getElementById('current-price');
        if (isConnected) {
            statusIndicator.style.borderLeft = '3px solid #26a69a';
        } else {
            statusIndicator.style.borderLeft = '3px solid #ef5350';
        }
    }

    updateRealtimePriceInfo(candle) {
        // Update with live data
        document.getElementById('current-price').textContent = `$${candle.c.toFixed(candle.c < 1 ? 6 : 2)}`;
        
        if (this.chartData.length > 1) {
            const prevCandle = this.chartData[this.chartData.length - 2];
            const change = candle.c - prevCandle.c;
            const changePercent = ((change / prevCandle.c) * 100).toFixed(2);
            
            const priceChange = document.getElementById('price-change');
            priceChange.textContent = `${change >= 0 ? '+' : ''}$${change.toFixed(candle.c < 1 ? 6 : 2)} (${changePercent}%)`;
            priceChange.className = change >= 0 ? 'positive' : 'negative';
        }

        document.getElementById('volume').textContent = `Volume: ${candle.v.toFixed(2)}`;
        
        // Add live indicator
        if (candle.isLive) {
            document.getElementById('volume').textContent += ' 🔴 LIVE';
        }
    }

    disconnectWebSocket() {
        if (this.websocket) {
            this.websocket.close();
            this.websocket = null;
            console.log('🔌 WebSocket disconnected manually');
        }
    }

    zoom(factor) {
        const currentZoom = this.chart.getZoomLevel();
        this.chart.zoom(factor);
    }

    updateChart(maintainPosition = false) {
        if (!this.chart || this.chartData.length === 0) return;

        console.log('Updating chart with', this.chartData.length, 'candles');

        // Only reset position if not maintaining current view
        if (!maintainPosition) {
            this.visibleStartIndex = Math.max(0, this.chartData.length - this.visibleCount);
        } else {
            // Maintain current position but ensure it's within bounds
            this.visibleStartIndex = Math.min(this.visibleStartIndex, 
                Math.max(0, this.chartData.length - this.visibleCount));
        }
        
        // Update visible chart
        this.updateVisibleChart();
        
        // Detect market cycles after data update
        this.detectMarketCycles();
        
        // Update chart label
        this.chart.data.datasets[0].label = `${this.currentSymbol} ${this.currentInterval}`;
    }

    updatePriceInfo() {
        if (this.chartData.length === 0) return;

        const latest = this.chartData[this.chartData.length - 1];
        const previous = this.chartData[this.chartData.length - 2];

        document.getElementById('current-price').textContent = `$${latest.c.toFixed(2)}`;

        if (previous) {
            const change = latest.c - previous.c;
            const changePercent = ((change / previous.c) * 100).toFixed(2);
            
            const priceChange = document.getElementById('price-change');
            priceChange.textContent = `${change >= 0 ? '+' : ''}$${change.toFixed(2)} (${changePercent}%)`;
            priceChange.className = change >= 0 ? 'positive' : 'negative';
        }

        document.getElementById('volume').textContent = `Volume: ${latest.v.toFixed(2)}`;
    }
}

// Test API connectivity on page load
async function testAPI() {
    console.log('🔍 Testing API connectivity...');
    
    try {
        // Test Binance ping
        const response = await fetch('https://api.binance.com/api/v3/ping');
        if (response.ok) {
            console.log('✅ Binance API is reachable');
        } else {
            console.log('❌ Binance API ping failed');
        }
    } catch (error) {
        console.log('❌ Binance API connection blocked (CORS):', error.message);
    }
    
    try {
        // Test a simple klines call
        const response = await fetch('https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=5');
        if (response.ok) {
            const data = await response.json();
            console.log('✅ Direct Binance API works! Sample data:', data[0]);
        } else {
            console.log('❌ Binance klines API failed');
        }
    } catch (error) {
        console.log('❌ Binance klines blocked (CORS):', error.message);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
    console.log('DOM ready, testing APIs and creating chart...');
    
    // Test API first
    await testAPI();
    
    // Create chart
    new WorkingCandlestickChart();
});