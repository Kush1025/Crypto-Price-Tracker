import type { 
  PriceUpdate, 
  AddTickerRequest, 
  AddTickerResponse,
  RemoveTickerRequest,
  RemoveTickerResponse 
} from '../shared';

const API_BASE = 'http://localhost:8080/api';

export class PriceClient {
  async addTicker(ticker: string): Promise<AddTickerResponse> {
    const response = await fetch(`${API_BASE}/add-ticker`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ticker } as AddTickerRequest),
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response.json();
  }

  async removeTicker(ticker: string): Promise<RemoveTickerResponse> {
    const response = await fetch(`${API_BASE}/remove-ticker`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ticker } as RemoveTickerRequest),
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response.json();
  }

  createPriceStream(): EventSource {
    return new EventSource(`${API_BASE}/stream-prices`);
  }

  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE}/health`);
      return response.ok;
    } catch {
      return false;
    }
  }
}

export const client = new PriceClient();
