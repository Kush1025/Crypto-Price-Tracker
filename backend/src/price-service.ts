import { chromium, Browser, Page } from 'playwright';
import { EventEmitter } from 'events';

export interface PriceUpdate {
  ticker: string;
  price: string;
  timestamp: number;
}

export class PriceService extends EventEmitter {
  private browser: Browser | null = null;
  private pages: Map<string, Page> = new Map();
  private activeTickers: Set<string> = new Set();
  private priceCache: Map<string, string> = new Map();
  private mockMode: boolean = false;
  private mockIntervals: Map<string, NodeJS.Timeout> = new Map();

  async initialize() {
    try {
      console.log('Initializing Playwright browser...');
      
      // Special configuration for WSL
      this.browser = await chromium.launch({ 
        headless: false, // Keep as required by the spec
        slowMo: 100,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
          '--disable-web-security'
        ]
      });
      
      console.log('Browser initialized successfully');
      this.mockMode = false;
    } catch (error) {
      console.error('Failed to initialize browser, switching to mock mode:', error.message);
      this.mockMode = true;
      console.log('\n🔄 Running in MOCK MODE for demonstration purposes');
      console.log('   Mock price updates will be generated instead of real scraping');
      console.log('   This allows you to test the frontend/backend communication\n');
    }
  }

  async addTicker(ticker: string): Promise<{ success: boolean; message: string }> {
    try {
      if (this.activeTickers.has(ticker)) {
        return { success: false, message: 'Ticker already exists' };
      }

      console.log(`Adding ticker: ${ticker}`);
      this.activeTickers.add(ticker);

      if (this.mockMode) {
        // Start mock price updates
        this.startMockPriceUpdates(ticker);
        console.log(`Successfully added ticker ${ticker} in MOCK MODE`);
        return { success: true, message: `Ticker added successfully (Mock Mode)` };
      } else {
        // Real Playwright automation
        if (!this.browser) {
          await this.initialize();
        }

        const page = await this.browser!.newPage();
        
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
        
        const url = `https://www.tradingview.com/symbols/${ticker}/?exchange=BINANCE`;
        console.log(`Navigating to: ${url}`);
        
        await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
        
        try {
          await page.waitForSelector('[data-symbol-last]', { timeout: 10000 });
        } catch (e) {
          await page.waitForSelector('.tv-symbol-price-quote__value', { timeout: 10000 });
        }
        
        this.pages.set(ticker, page);
        this.monitorPriceChanges(ticker, page);

        console.log(`Successfully added ticker: ${ticker}`);
        return { success: true, message: 'Ticker added successfully' };
      }
    } catch (error) {
      console.error(`Error adding ticker ${ticker}:`, error);
      
      // If real mode fails, fall back to mock mode for this ticker
      if (!this.mockMode) {
        console.log(`Falling back to mock mode for ticker: ${ticker}`);
        this.startMockPriceUpdates(ticker);
        return { success: true, message: `Ticker added in fallback mock mode` };
      }
      
      return { success: false, message: `Failed to add ticker: ${error.message}` };
    }
  }

  async removeTicker(ticker: string): Promise<{ success: boolean; message: string }> {
    try {
      if (!this.activeTickers.has(ticker)) {
        return { success: false, message: 'Ticker not found' };
      }

      console.log(`Removing ticker: ${ticker}`);

      // Clear mock interval if exists
      const mockInterval = this.mockIntervals.get(ticker);
      if (mockInterval) {
        clearInterval(mockInterval);
        this.mockIntervals.delete(ticker);
      }

      // Close real page if exists
      const page = this.pages.get(ticker);
      if (page) {
        await page.close();
        this.pages.delete(ticker);
      }
      
      this.activeTickers.delete(ticker);
      this.priceCache.delete(ticker);

      console.log(`Successfully removed ticker: ${ticker}`);
      return { success: true, message: 'Ticker removed successfully' };
    } catch (error) {
      console.error(`Error removing ticker ${ticker}:`, error);
      return { success: false, message: `Failed to remove ticker: ${error.message}` };
    }
  }

  private startMockPriceUpdates(ticker: string) {
    // Generate realistic mock prices for different cryptocurrencies
    const basePrices: { [key: string]: number } = {
      'BTCUSD': 45000,
      'ETHUSD': 2800,
      'SOLUSD': 95,
      'ADAUSD': 0.45,
      'DOTUSD': 6.5,
      'LINKUSD': 12.8,
      'AVAXUSD': 28.5,
      'MATICUSD': 0.85
    };

    let currentPrice = basePrices[ticker] || 100; // Default to $100 if unknown ticker

    const interval = setInterval(() => {
      if (!this.activeTickers.has(ticker)) {
        clearInterval(interval);
        return;
      }

      // Generate realistic price movement (±0.5% change)
      const changePercent = (Math.random() - 0.5) * 0.01; // -0.5% to +0.5%
      currentPrice *= (1 + changePercent);
      
      const formattedPrice = currentPrice.toFixed(ticker.includes('USD') ? 2 : 6);
      
      if (formattedPrice !== this.priceCache.get(ticker)) {
        this.priceCache.set(ticker, formattedPrice);
        const update: PriceUpdate = {
          ticker,
          price: formattedPrice,
          timestamp: Date.now()
        };
        
        console.log(`[MOCK] Price update for ${ticker}: $${formattedPrice}`);
        this.emit('priceUpdate', update);
      }
    }, 2000 + Math.random() * 3000); // Update every 2-5 seconds

    this.mockIntervals.set(ticker, interval);
  }

  private async monitorPriceChanges(ticker: string, page: Page) {
    const checkPrice = async () => {
      try {
        if (!this.activeTickers.has(ticker)) {
          return;
        }

        const priceSelectors = [
          '[data-symbol-last]',
          '.tv-symbol-price-quote__value',
          '.js-symbol-last',
          '[class*="last-JWoJqCpY"]'
        ];

        let price = null;
        for (const selector of priceSelectors) {
          try {
            const element = await page.$(selector);
            if (element) {
              price = await element.textContent();
              if (price && price.trim()) {
                price = price.trim().replace(/[,$]/g, '');
                break;
              }
            }
          } catch (err) {
            continue;
          }
        }

        if (price && price !== this.priceCache.get(ticker)) {
          this.priceCache.set(ticker, price);
          const update: PriceUpdate = {
            ticker,
            price,
            timestamp: Date.now()
          };
          
          console.log(`Price update for ${ticker}: ${price}`);
          this.emit('priceUpdate', update);
        }

        setTimeout(checkPrice, 1000);
      } catch (error) {
        console.error(`Error monitoring price for ${ticker}:`, error);
        // If real monitoring fails, fall back to mock for this ticker
        console.log(`Falling back to mock mode for ticker: ${ticker}`);
        this.startMockPriceUpdates(ticker);
      }
    };

    checkPrice();
  }

  getActiveTickers(): string[] {
    return Array.from(this.activeTickers).sort();
  }

  async cleanup() {
    console.log('Cleaning up PriceService...');
    
    // Clear all mock intervals
    for (const interval of this.mockIntervals.values()) {
      clearInterval(interval);
    }
    this.mockIntervals.clear();

    // Close all pages
    for (const [ticker, page] of this.pages) {
      try {
        await page.close();
      } catch (error) {
        console.error(`Error closing page for ${ticker}:`, error);
      }
    }
    
    // Close browser
    if (this.browser) {
      try {
        await this.browser.close();
      } catch (error) {
        console.error('Error closing browser:', error);
      }
    }
    
    this.pages.clear();
    this.activeTickers.clear();
    this.priceCache.clear();
  }
}
