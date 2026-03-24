import React, { useState, useEffect } from 'react';

// ─── LogEntry ────────────────────────────────────────────────────────────────
function LogEntry({ log, index }) {
  const [isOpen, setIsOpen] = useState(index === 0);

  const byLocation = {};
  log.payload.forEach(record => {
    if (!byLocation[record.locationId]) byLocation[record.locationId] = [];
    byLocation[record.locationId].push(record);
  });

  const dateObj = new Date(log.timestamp);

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
          <span>{dateObj.toLocaleTimeString()} ({dateObj.toLocaleDateString()})</span>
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
                    <span className="record-time">{new Date(r.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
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

// ─── API Logs View con paginación ────────────────────────────────────────────
const PAGE_SIZE = 5;

function LogsView({ logs }) {
  const [page, setPage] = useState(1);

  if (!logs || logs.length === 0) {
    return (
      <div className="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '16px', color: 'var(--text-secondary)' }}><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>
        <p>No hay envíos registrados aún. El proceso corre cada 15 minutos.</p>
        <p style={{ marginTop: '10px', fontSize: '14px' }}>Usá el panel de "Envío Manual" para disparar uno ahora.</p>
      </div>
    );
  }

  const totalPages = Math.ceil(logs.length / PAGE_SIZE);
  const visible = logs.slice(0, page * PAGE_SIZE);
  const hayMas = page < totalPages;

  return (
    <div className="logs-container">
      {visible.map((log, index) => (
        <LogEntry key={`${log.timestamp}-${index}`} log={log} index={index} />
      ))}

      {(hayMas || page > 1) && (
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', marginTop: '0.5rem' }}>
          {hayMas && (
            <button className="btn" onClick={() => setPage(p => p + 1)}>
              Ver más ({logs.length - page * PAGE_SIZE} restantes)
            </button>
          )}
          {page > 1 && (
            <button className="btn" onClick={() => setPage(1)}>
              Ver menos
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── DbDataView ────────────────────────────────────────────────────────────────
function DbDataView({ dbData }) {
  if (!dbData) return null;

  const byLocation = {};
  dbData.forEach(record => {
    const locId = record.locationId || 'Desconocida';
    if (!byLocation[locId]) byLocation[locId] = [];
    byLocation[locId].push(record);
  });

  return (
    <div className="logs-container">
      {Object.entries(byLocation).map(([locId, records]) => (
        <div key={locId} className="log-entry">
          <div className="log-header">
            <div className="log-time">
              <span>Registros DB — Loc {locId}</span>
              <span className="badge" style={{ background: 'rgba(88, 166, 255, 0.1)', color: 'var(--accent-color)', borderColor: 'rgba(88, 166, 255, 0.2)' }}>
                {records.length} registros
              </span>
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

// ─── Panel de Envío Manual ────────────────────────────────────────────────────
function EnvioManualPanel() {
  const hoy = new Date().toISOString().slice(0, 10);
  const [fechaDesde, setFechaDesde] = useState(hoy);
  const [fechaHasta, setFechaHasta] = useState(hoy);
  const [locationId, setLocationId] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState(null);

  const ejecutar = async () => {
    if (!locationId.trim()) {
      setError('Ingresá el Location ID antes de enviar.');
      return;
    }
    setLoading(true);
    setError(null);
    setResultado(null);

    try {
      const res = await fetch('/api/envio-manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fechaDesde: `${fechaDesde}T00:00:00`,
          fechaHasta: `${fechaHasta}T23:59:59`,
          locationId: locationId.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error desconocido');
      setResultado(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="log-entry" style={{ padding: '1.5rem' }}>
      <div className="log-time" style={{ marginBottom: '1.25rem' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
        <span style={{ fontWeight: 600, fontSize: '16px' }}>Envío Manual</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
        <div className="field-group">
          <label className="field-label">Fecha desde</label>
          <input
            type="date"
            className="field-input"
            value={fechaDesde}
            onChange={e => setFechaDesde(e.target.value)}
          />
        </div>
        <div className="field-group">
          <label className="field-label">Fecha hasta</label>
          <input
            type="date"
            className="field-input"
            value={fechaHasta}
            onChange={e => setFechaHasta(e.target.value)}
          />
        </div>
        <div className="field-group">
          <label className="field-label">Location ID</label>
          <input
            type="text"
            className="field-input"
            placeholder="ej: 22"
            value={locationId}
            onChange={e => setLocationId(e.target.value)}
          />
        </div>
      </div>

      <button
        className={`btn primary-btn ${loading ? 'loading' : ''}`}
        onClick={ejecutar}
        disabled={loading}
        style={{ minWidth: '160px' }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
        {loading ? 'Enviando...' : 'Ejecutar envío'}
      </button>

      {error && (
        <div className="manual-result" style={{ background: 'rgba(248, 81, 73, 0.08)', borderColor: 'rgba(248, 81, 73, 0.3)', marginTop: '1rem' }}>
          <span style={{ color: 'var(--danger-color)' }}>❌ {error}</span>
        </div>
      )}

      {resultado && (
        <div className="manual-result" style={{ marginTop: '1rem' }}>
          <div style={{ fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
            🏁 {resultado.message}
          </div>
          <div className="result-stats">
            <span className="result-stat" style={{ color: 'var(--success-color)' }}>✅ Exitosos: {resultado.exitosos}</span>
            <span className="result-stat" style={{ color: 'var(--danger-color)' }}>❌ Fallidos: {resultado.fallidos}</span>
            <span className="result-stat" style={{ color: 'var(--warning-color)' }}>🔁 Duplicados: {resultado.duplicados}</span>
            <span className="result-stat" style={{ color: 'var(--text-secondary)' }}>📦 Total: {resultado.total}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
function App() {
  const [activeTab, setActiveTab] = useState('api'); // 'api' | 'db' | 'manual'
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
      setError('Error cargando logs: ' + err.message);
    } finally {
      setLoading(false);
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
      setError('Error conectando con BD: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const refreshAll = () => {
    if (activeTab === 'api') fetchLogs();
    else if (activeTab === 'db') fetchDbData();
  };

  useEffect(() => {
    if (activeTab === 'api') fetchLogs();
    else if (activeTab === 'db') fetchDbData();
  }, [activeTab]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (activeTab === 'api') fetchLogs();
      else if (activeTab === 'db') fetchDbData();
    }, 60000);
    return () => clearInterval(interval);
  }, [activeTab]);

  const tabs = [
    { id: 'api', label: 'Envíos a API' },
    { id: 'db', label: 'Envios a DB' },
    { id: 'manual', label: '⚡ Envío Manual' },
  ];

  return (
    <div className="app-container">
      <header>
        <div className="header-content">
          <h1> Dashboard</h1>
          <p>Visualización de Base de Datos y Envíos a Orquest</p>
        </div>
        <div className="status-indicator">
          <span className="dot"></span> Monitor Activo
        </div>
      </header>

      <main>
        {/* Tabs */}
        <div style={{ display: 'flex', gap: '0', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)' }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              style={{
                background: 'transparent',
                border: 'none',
                color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                borderBottom: activeTab === tab.id ? '2px solid var(--accent-color)' : '2px solid transparent',
                padding: '0.5rem 1.25rem',
                fontSize: '15px',
                fontWeight: '500',
                cursor: 'pointer',
                outline: 'none',
                transition: 'color 0.2s',
              }}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Controls — solo para tabs con fetch */}
        {activeTab !== 'manual' && (
          <section className="controls">
            <button onClick={refreshAll} className={`btn primary-btn ${loading ? 'loading' : ''}`} disabled={loading}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.59-8.21l-3.21 3.23" /></svg>
              Actualizar
            </button>
            <div className="last-sync">Última actualización: <span>{syncTime}</span></div>
          </section>
        )}

        {/* Tab: Envíos API */}
        {activeTab === 'api' && (
          <section>
            {error
              ? <div className="empty-state">{error}</div>
              : loading
                ? <div className="loading-text">Cargando datos...</div>
                : <LogsView logs={logs} />
            }
          </section>
        )}

        {/* Tab: Datos BD */}
        {activeTab === 'db' && (
          <section>
            {error
              ? <div className="empty-state">{error}</div>
              : loading
                ? <div className="loading-text">Cargando registros...</div>
                : !dbData || dbData.length === 0
                  ? <div className="empty-state"><p>No hay registros disponibles.</p></div>
                  : <DbDataView dbData={dbData} />
            }
          </section>
        )}

        {/* Tab: Envío Manual */}
        {activeTab === 'manual' && (
          <section>
            <EnvioManualPanel />
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
