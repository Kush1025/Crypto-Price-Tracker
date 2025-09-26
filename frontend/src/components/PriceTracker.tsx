'use client';

import React, { useState, useEffect, useRef } from 'react';
import { client } from '../lib/client';
import type { PriceUpdate } from '../shared';

interface PriceData {
  ticker: string;
  price: string;
  timestamp: number;
}

export default function PriceTracker() {
  const [tickers, setTickers] = useState<PriceData[]>([]);
  const [newTicker, setNewTicker] = useState('');
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    startPriceStream();
    
    return () => {
      stopPriceStream();
    };
  }, []);

  const startPriceStream = () => {
    try {
      console.log('Starting price stream...');
      
      const eventSource = client.createPriceStream();
      eventSourceRef.current = eventSource;

      eventSource.onopen = () => {
        console.log('Price stream connected');
        setConnected(true);
        setError(null);
      };

      eventSource.onmessage = (event) => {
        try {
          const update: PriceUpdate = JSON.parse(event.data);
          console.log('Received price update:', update);

          setTickers(prev => {
            const updated = prev.filter(t => t.ticker !== update.ticker);
            updated.push({
              ticker: update.ticker,
              price: update.price,
              timestamp: update.timestamp
            });
            return updated.sort((a, b) => a.ticker.localeCompare(b.ticker));
          });
        } catch (err) {
          console.error('Error parsing price update:', err);
        }
      };

      eventSource.onerror = (error) => {
        console.error('Price stream error:', error);
        setError('Connection lost. Attempting to reconnect...');
        setConnected(false);
        
        setTimeout(() => {
          if (eventSourceRef.current?.readyState === EventSource.CLOSED) {
            startPriceStream();
          }
        }, 3000);
      };
    } catch (err: any) {
      console.error('Failed to start price stream:', err);
      setError('Failed to connect to price stream');
      setConnected(false);
    }
  };

  const stopPriceStream = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setConnected(false);
  };

  const handleAddTicker = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const ticker = newTicker.trim().toUpperCase();
    if (!ticker) return;

    if (tickers.some(t => t.ticker === ticker)) {
      setError('Ticker already exists');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('Adding ticker:', ticker);
      const response = await client.addTicker(ticker);
      
      if (response.success) {
        console.log('Ticker added successfully:', ticker);
        setNewTicker('');
      } else {
        setError(response.message);
      }
    } catch (err: any) {
      console.error('Error adding ticker:', err);
      setError(`Failed to add ticker: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveTicker = async (ticker: string) => {
    try {
      console.log('Removing ticker:', ticker);
      const response = await client.removeTicker(ticker);
      
      if (response.success) {
        console.log('Ticker removed successfully:', ticker);
        setTickers(prev => prev.filter(t => t.ticker !== ticker));
      } else {
        setError(response.message);
      }
    } catch (err: any) {
      console.error('Error removing ticker:', err);
      setError(`Failed to remove ticker: ${err.message}`);
    }
  };

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">
          Crypto Price Tracker
        </h1>

        <div className="mb-4 flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`}></div>
          <span className={`text-sm font-medium ${connected ? 'text-green-600' : 'text-red-600'}`}>
            {connected ? 'Connected' : 'Disconnected'}
          </span>
        </div>

        <form onSubmit={handleAddTicker} className="mb-6">
          <div className="flex gap-2">
            <input
              type="text"
              value={newTicker}
              onChange={(e) => setNewTicker(e.target.value)}
              placeholder="Enter ticker symbol (e.g., BTCUSD)"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !connected}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Adding...' : 'Add Ticker'}
            </button>
          </div>
        </form>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-gray-700 mb-4">
            Active Tickers ({tickers.length})
          </h2>
          
          {tickers.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No tickers added yet. Add a ticker to start tracking prices.
            </div>
          ) : (
            <div className="grid gap-2">
              {tickers.map((ticker) => (
                <div
                  key={ticker.ticker}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border"
                >
                  <div className="flex-1">
                    <div className="font-bold text-lg text-gray-800">
                      {ticker.ticker}
                    </div>
                    <div className="text-sm text-gray-500">
                      Last updated: {formatTimestamp(ticker.timestamp)}
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-2xl font-bold text-green-600">
                      ${ticker.price}
                    </div>
                  </div>
                  
                  <button
                    onClick={() => handleRemoveTicker(ticker.ticker)}
                    className="ml-4 px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-8 p-4 bg-blue-50 rounded-lg">
          <h3 className="font-semibold text-blue-800 mb-2">Instructions:</h3>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Add cryptocurrency ticker symbols (e.g., BTCUSD, ETHUSD, SOLUSD)</li>
            <li>• Prices are streamed live from TradingView</li>
            <li>• Click "Remove" to stop tracking a ticker</li>
            <li>• Tickers are displayed in alphabetical order</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
