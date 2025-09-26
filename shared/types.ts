// Shared types for the application
export interface PriceUpdate {
  ticker: string;
  price: string;
  timestamp: number;
}

export interface AddTickerRequest {
  ticker: string;
}

export interface AddTickerResponse {
  success: boolean;
  message: string;
}

export interface RemoveTickerRequest {
  ticker: string;
}

export interface RemoveTickerResponse {
  success: boolean;
  message: string;
}

export interface StreamPricesRequest {}
