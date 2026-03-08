import React, { useState, useEffect } from 'react';

function LogEntry({ log, index }) {
  const [isOpen, setIsOpen] = useState(index === 0);

  // Group payload by locationId
  const byLocation = {};
  log.payload.forEach(record => {
    if (!byLocation[record.locationId]) {
      byLocation[record.locationId] = [];
    }
    byLocation[record.locationId].push(record);
  });

  const dateObj = new Date(log.timestamp);
  const timeStr = dateObj.toLocaleTimeString();
  const dateStr = dateObj.toLocaleDateString();

  return (
    <div className="log-entry">
      <div className="log-header" onClick={() => setIsOpen(!isOpen)}>
        <div className="log-time">
          <span>Envío a API</span>
          <span className="badge" style={{ 
            background: index === 0 ? 'rgba(63, 185, 80, 0.1)' : 'rgba(139, 148, 158, 0.1)', 
            color: index === 0 ? 'var(--success-color)' : 'var(--text-secondary)', 
            borderColor: index === 0 ? 'rgba(63, 185, 80, 0.2)' : 'rgba(139, 148, 158, 0.2)' 
          }}>
            {index === 0 ? 'Último' : 'Historial'}
          </span>
        </div>
        <div className="log-summary">
          <span>{log.recordCount} marcaciones</span>
          <span>{timeStr} ({dateStr})</span>
          <svg className={`chevron ${isOpen ? 'open' : ''}`} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
        </div>
      </div>
      
      {isOpen && (
        <div className="log-content">
          {Object.entries(byLocation).map(([locId, records]) => (
            <div key={locId} className="location-card">
              <div className="location-header">
                <span className="location-id">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                  Location {locId}
                </span>
                <span className="location-stats">{records.length} records</span>
              </div>
              <div className="records-preview">
                {records.slice(0, 5).map((r, i) => (
                  <div key={i} className="record-item">
                    <span className="record-user">{r.employeeId || 'Unknown'}</span>
                    <span className={`record-type ${r.recordType === 'IN' ? 'type-in' : 'type-out'}`}>{r.recordType}</span>
                    <span className="record-time">{new Date(r.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                  </div>
                ))}
                {records.length > 5 && (
                  <div style={{ textAlign: 'center', fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px' }}>
                    +{records.length - 5} más
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DbDataView({ dbData, refreshData, loading }) {
  if (!dbData) return null;
  
  // Group by locationId for the view (most likely 34 as per repo query)
  const byLocation = {};
  dbData.forEach(record => {
    const locId = record.locationId || 'Desconocida';
    if (!byLocation[locId]) {
      byLocation[locId] = [];
    }
    byLocation[locId].push(record);
  });

  return (
    <div className="logs-container">
      {Object.entries(byLocation).map(([locId, records]) => (
        <div key={locId} className="log-entry">
          <div className="log-header">
            <div className="log-time">
              <span>Registros Actuales DB (Loc {locId})</span>
              <span className="badge" style={{ background: 'rgba(88, 166, 255, 0.1)', color: 'var(--accent-color)', borderColor: 'rgba(88, 166, 255, 0.2)' }}>
                Top 15 Últimos
              </span>
            </div>
            <div className="log-summary">
              <span>{records.length} marcaciones en espera de envío / recientes</span>
            </div>
          </div>
          <div className="log-content open">
            <div className="location-card" style={{ gridColumn: '1 / -1' }}>
               <div className="records-preview">
                {records.map((r, i) => {
                   const recordType = r.recordType === 'O' || r.recordType === '1' || String(r.recordType) === 'OUT' ? 'OUT' : 'IN';
                   return (
                    <div key={i} className="record-item">
                      <span className="record-user">{r.employeeId || 'Unknown'}</span>
                      <span className={`record-type ${recordType === 'IN' ? 'type-in' : 'type-out'}`}>
                         {recordType} (Raw: {r.recordType})
                      </span>
                      <span className="record-time">{new Date(r.date).toLocaleString()}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState('api'); // 'api' or 'db'
  const [logs, setLogs] = useState(null);
  const [dbData, setDbData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [syncTime, setSyncTime] = useState('-');

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/logs');
      if (!response.ok) throw new Error('Network error (logs)');
      const data = await response.json();
      setLogs(data);
      setSyncTime(new Date().toLocaleTimeString());
    } catch (err) {
      console.error('Error fetching logs:', err);
      setError('Error cargando los datos de la API. ' + err.message);
    } finally {
      if (activeTab === 'api') setLoading(false);
    }
  };

  const fetchDbData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/data');
      if (!response.ok) throw new Error('Network error (db)');
      const data = await response.json();
      setDbData(data);
      setSyncTime(new Date().toLocaleTimeString());
    } catch (err) {
      console.error('Error fetching db data:', err);
      setError('Error conectando con la Base de Datos. ' + err.message);
    } finally {
      if (activeTab === 'db') setLoading(false);
    }
  };

  const refreshAll = () => {
    if (activeTab === 'api') fetchLogs();
    else fetchDbData();
  };

  useEffect(() => {
    if (activeTab === 'api') {
      fetchLogs();
    } else {
      fetchDbData();
    }
  }, [activeTab]);

  useEffect(() => {
    const interval = setInterval(() => {
       if (activeTab === 'api') fetchLogs();
       else fetchDbData();
    }, 60000);
    return () => clearInterval(interval);
  }, [activeTab]);

  return (
    <div className="app-container">
      <header>
        <div className="header-content">
          <h1>SyncFlow Monitor</h1>
          <p>Visualización de Base de Datos y Envíos a Orquest</p>
        </div>
        <div className="status-indicator">
          <span className="dot"></span> {activeTab === 'api' ? 'Monitor API Activo' : 'Monitor DB Activo'}
        </div>
      </header>

      <main>
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)' }}>
          <button 
            style={{
               background: 'transparent', border: 'none', color: activeTab === 'api' ? 'var(--text-primary)' : 'var(--text-secondary)',
               borderBottom: activeTab === 'api' ? '2px solid var(--accent-color)' : '2px solid transparent',
               padding: '0.5rem 1rem', fontSize: '16px', fontWeight: '500', cursor: 'pointer', outline: 'none'
            }}
            onClick={() => setActiveTab('api')}
          >
            Envíos a API Orquest
          </button>
          <button 
             style={{
               background: 'transparent', border: 'none', color: activeTab === 'db' ? 'var(--text-primary)' : 'var(--text-secondary)',
               borderBottom: activeTab === 'db' ? '2px solid var(--accent-color)' : '2px solid transparent',
               padding: '0.5rem 1rem', fontSize: '16px', fontWeight: '500', cursor: 'pointer', outline: 'none'
            }}
            onClick={() => setActiveTab('db')}
          >
            Datos crudos de la BD
          </button>
        </div>

        <section className="controls">
          <button onClick={refreshAll} className={`btn primary-btn ${loading ? 'loading' : ''}`} disabled={loading}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.59-8.21l-3.21 3.23"/></svg>
            Actualizar Datos
          </button>
          <div className="last-sync">Última actualización: <span>{syncTime}</span></div>
        </section>

        {activeTab === 'api' && (
          <section className="logs-container">
            {error ? (
               <div className="empty-state">{error}</div>
            ) : !logs ? (
               <div className="loading-text">Cargando datos...</div>
            ) : logs.length === 0 ? (
              <div className="empty-state">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '16px', color: 'var(--text-secondary)' }}><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                <p>No hay envíos registrados en el historial de memoria aún. El proceso de envío corre cada 15 minutos.</p>
                <p style={{marginTop: '10px', fontSize: '14px'}}>Cambia a la pestaña "Datos crudos de la BD" para visualizar la base de datos directamente.</p>
              </div>
            ) : (
              logs.map((log, index) => (
                <LogEntry key={`${log.timestamp}-${index}`} log={log} index={index} />
              ))
            )}
          </section>
        )}

        {activeTab === 'db' && (
           <section className="logs-container">
            {error ? (
               <div className="empty-state">{error}</div>
            ) : !dbData ? (
               <div className="loading-text">Cargando datos de la base de datos...</div>
            ) : dbData.length === 0 ? (
              <div className="empty-state">
                <p>No hay registros disponibles en la base de datos actualmente.</p>
              </div>
            ) : (
              <DbDataView dbData={dbData} />
            )}
           </section>
        )}

      </main>
    </div>
  );
}

export default App;
