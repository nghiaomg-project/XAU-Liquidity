import { useState, useEffect, useCallback, useMemo } from 'react';
import { useLiquidationData } from './hooks/useLiquidationData';
import { useWebSocketData } from './hooks/useWebSocketData';
import { Navbar } from './components/Layout/Navbar';
import { InfoCard } from './components/UI/InfoCard';
import { LoadingSpinner } from './components/UI/LoadingSpinner';
import { ErrorMessage } from './components/UI/ErrorMessage';
import { CandlestickChart } from './components/Charts/CandlestickChart';
import { LiquidationHeatmap } from './components/Charts/LiquidationHeatmap';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DEFAULT_SYMBOL, DEFAULT_EXCHANGE, API } from './utils/constants';

const REFRESH_INTERVAL = API.REFRESH_INTERVAL;
import './App.css';

function App() {
  const [symbol, setSymbol] = useState(DEFAULT_SYMBOL);
  const [exchange, setExchange] = useState(DEFAULT_EXCHANGE);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [useWebSocket, setUseWebSocket] = useState(true);

  // Initial data from REST API (only fetch once, no auto-refresh)
  const { data: initialData, loading: initialLoading, error: initialError, refresh } = useLiquidationData(
    symbol,
    exchange,
    useWebSocket ? 0 : REFRESH_INTERVAL // 0 = no auto-refresh when using WebSocket
  );

  // Real-time WebSocket data
  const { data: wsData, loading: wsLoading, error: wsError, connected } = useWebSocketData(
    symbol,
    exchange,
    initialData
  );

  // Use WebSocket data if available and connected, otherwise use REST data
  const data = useMemo(() => {
    return useWebSocket && wsData && connected ? wsData : initialData;
  }, [useWebSocket, wsData, connected, initialData]);
  
  const loading = useMemo(() => {
    return useWebSocket ? (initialLoading || (wsLoading && !connected)) : initialLoading;
  }, [useWebSocket, initialLoading, wsLoading, connected]);
  
  const error = useMemo(() => {
    return useWebSocket ? (wsError || initialError) : initialError;
  }, [useWebSocket, wsError, initialError]);

  const handleRefresh = useCallback(() => {
    refresh();
    setLastUpdate(new Date().toLocaleString());
  }, [refresh]);

  // Update lastUpdate when data changes
  useEffect(() => {
    if (data) {
      setLastUpdate(new Date().toLocaleString());
    }
  }, [data]);

  return (
    <ErrorBoundary>
      <div className="App">
        <Navbar 
        onRefresh={handleRefresh} 
        refreshInterval={useWebSocket ? 0 : REFRESH_INTERVAL / API.TIMESTAMP_DIVISOR}
        useWebSocket={useWebSocket}
        connected={connected}
      />
      
      <div className="container-fluid mt-4">
        {useWebSocket && (
          <div className="alert alert-info d-flex align-items-center gap-2 mb-3">
            <span className={`badge ${connected ? 'bg-success' : 'bg-warning'}`}>
              {connected ? '●' : '○'} WebSocket {connected ? 'Connected' : 'Connecting...'}
            </span>
            <button 
              className="btn btn-sm btn-outline-secondary"
              onClick={() => setUseWebSocket(false)}
            >
              Switch to Polling
            </button>
          </div>
        )}
        {!useWebSocket && (
          <div className="alert alert-secondary d-flex align-items-center gap-2 mb-3">
            <span>Using REST API (Polling every 60s)</span>
            <button 
              className="btn btn-sm btn-outline-primary"
              onClick={() => setUseWebSocket(true)}
            >
              Switch to WebSocket
            </button>
          </div>
        )}
        <InfoCard data={data} lastUpdate={lastUpdate} />

        {loading && <LoadingSpinner />}
        
        {error && <ErrorMessage error={error} onRetry={handleRefresh} />}

        {data && !loading && (
          <>
            <div className="card mb-3">
              <div className="card-body">
                <h5 className="card-title">Price Timeline with Liquidation Levels</h5>
                <CandlestickChart data={data} />
              </div>
            </div>

            <div className="card mb-3">
              <div className="card-body">
                <h5 className="card-title">Estimated Liquidation Amount by Price Level</h5>
                <LiquidationHeatmap data={data} />
              </div>
            </div>
          </>
        )}
      </div>
      </div>
    </ErrorBoundary>
  );
}

export default App;
