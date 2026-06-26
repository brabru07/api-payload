import React, { useState, useEffect } from 'react';

// ─── Mapeo local (antes lo hacía el backend) ──────────────────────────────────
const SERVICE_ID_TO_CODOFICINA = {
  S_000044: "ABA", S_000047: "AGA", S_000006: "AVI", S_000050: "CAA",
  S_000014: "CDE", S_000034: "COV", S_000033: "ECA", S_000022: "ESP",
  S_000040: "FDM", S_000045: "FLX", S_000039: "GAL", S_000046: "ITA",
  S_000041: "JKY", S_000029: "LAM", S_000048: "LIM", S_000042: "LUQ",
  S_000012: "MCL", S_000035: "MRA", S_000016: "MUL", S_000049: "NBY",
  S_000024: "PDO", S_000028: "PDP", S_000037: "PJC", S_000043: "RCA",
  S_000007: "SAJ", S_000026: "SAN", S_000010: "SUP", S_000051: "CHI",
  S_000052: "ELI", S_000053: "FCE",
};

function mapClockguardExterno(item, serviceId) {
  if (!item || typeof item !== 'object') return null;
  const productId = item.productId ?? serviceId ?? null;
  return {
    employeeId: item.employeeId ?? null,
    productId,
    locationId: item.locationId ?? null,
    zoneId: item.zoneId ?? null,
    type: item.type ?? null,
    checkIn: item.checkIn ?? null,
    deviceIn: item.deviceIn ?? null,
    checkOut: item.checkOut ?? null,
    deviceOut: item.deviceOut ?? null,
    orquestId: item.orquestId ?? item.id ?? null,
    status: 'Ok',
    codmotmod: 'NM',
    codoficina: SERVICE_ID_TO_CODOFICINA[String(productId ?? '').trim()] ?? null,
  };
}

// ─── LogEntry ────────────────────────────────────────────────────────────────
function LogEntry({ log, index }) {
  const [isOpen, setIsOpen] = useState(index === 0);
  const [expandedLocations, setExpandedLocations] = useState({});

  const byLocation = {};
  log.payload.forEach(record => {
    if (!byLocation[record.locationId]) byLocation[record.locationId] = [];
    byLocation[record.locationId].push(record);
  });

  const dateObj = new Date(log.timestamp);
  const toggleLocation = (locationId) => {
    setExpandedLocations((prev) => ({
      ...prev,
      [locationId]: !prev[locationId],
    }));
  };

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
                {(expandedLocations[locId] ? records : records.slice(0, 5)).map((r, i) => (
                  <div key={i} className="record-item">
                    <span className="record-user">{r.employeeId || 'Unknown'}</span>
                    <span className={`record-type ${r.recordType === 'IN' ? 'type-in' : 'type-out'}`}>{r.recordType}</span>
                    <span className="record-time">{new Date(r.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                ))}
                {records.length > 5 && (
                  <div style={{ textAlign: 'center', marginTop: '10px' }}>
                    <button className="btn" onClick={() => toggleLocation(locId)}>
                      {expandedLocations[locId]
                        ? 'Ver menos'
                        : `Ver más (${records.length - 5} restantes)`}
                    </button>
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
        <span style={{ fontWeight: 600, fontSize: '16px' }}>Envío Manual (Registro masivo)</span>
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
          <label className="field-label">Tienda</label>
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

// ─── Panel de Envío Individual ────────────────────────────────────────────────
function EnvioIndividualPanel() {
  // Ajuste de fecha al formato datetime-local "YYYY-MM-DDThh:mm"
  const now = new Date();
  // Compensar timezone local para que el string coincida con hora local
  const offsetMs = now.getTimezoneOffset() * 60 * 1000;
  const localIso = new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);

  const camposVacio = {
    employeeId: '',
    locationId: '',
    clockguardType: 'WORK',
    recordType: 'IN',
    date: localIso
  };

  const [campos, setCampos] = useState(camposVacio);
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    setCampos({ ...campos, [e.target.name]: e.target.value });
  };

  const ejecutar = async () => {
    setLoading(true);
    setError(null);
    setResultado(null);

    // Validar date
    if (!campos.date) {
      setError('La fecha es obligatoria.');
      setLoading(false);
      return;
    }

    try {
      const formatISO = new Date(campos.date).toISOString();

      const payload = {
        ...campos,
        date: formatISO
      };

      const res = await fetch('/api/envio-manual/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        let errMsg = data.error || 'Error desconocido';
        if (data.faltantes) {
          errMsg += ` Faltan: ${data.faltantes.join(', ')}`;
        }
        throw new Error(errMsg);
      }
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
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" /></svg>
        <span style={{ fontWeight: 600, fontSize: '16px' }}>Envío Manual (Registro Individual)</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
        <div className="field-group">
          <label className="field-label">CI del Empleado</label>
          <input name="employeeId" type="text" className="field-input" value={campos.employeeId} onChange={handleChange} placeholder="ej. 12345" />
        </div>
        <div className="field-group">
          <label className="field-label">Sucursal/Tienda</label>
          <input name="locationId" type="text" className="field-input" value={campos.locationId} onChange={handleChange} placeholder="ej. 22" />
        </div>
        <div className="field-group">
          <label className="field-label"> Tipo de Marcacion</label>
          <select name="clockguardType" className="field-input" value={campos.clockguardType} onChange={handleChange}>
            <option value="WORK">WORK</option>
            <option value="REST">REST</option>
            <option value="OTHER">OTHER</option>
          </select>
        </div>
        <div className="field-group">
          <label className="field-label">Tipo de registro</label>
          <select name="recordType" className="field-input" value={campos.recordType} onChange={handleChange}>
            <option value="IN">IN</option>
            <option value="OUT">OUT</option>
          </select>
        </div>
        <div className="field-group">
          <label className="field-label">Fecha y hora</label>
          <input name="date" type="datetime-local" className="field-input" value={campos.date} onChange={handleChange} />
        </div>
      </div>

      <button
        className={`btn primary-btn ${loading ? 'loading' : ''}`}
        onClick={ejecutar}
        disabled={loading}
        style={{ minWidth: '160px' }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>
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
            Resultados del envío Individual:
          </div>
          <div className="result-stats">
            <span className="result-stat" style={{ color: 'var(--text-secondary)' }}>🆔 Orquest ID: {resultado.orquestId ?? '-'}</span>
            <span className="result-stat" style={{
              color: resultado.estado === 'exito' ? 'var(--success-color)' :
                resultado.estado === 'duplicado' ? 'var(--warning-color)' : 'var(--danger-color)'
            }}>
              {resultado.estado === 'exito' ? '✅ Éxito' :
                resultado.estado === 'duplicado' ? '🔁 Duplicado' : '❌ Error'}
            </span>
            {resultado.error && <span className="result-stat" style={{ color: 'var(--danger-color)' }}>{resultado.error}</span>}
          </div>
        </div>
      )}
    </div>
  );
}

function ClockguardsExternosView() {
  const hoy = new Date().toISOString().slice(0, 10);
  const PRODUCT_IDS = [
    "S_000006", "S_000007", "S_000010", "S_000012", "S_000014", "S_000016",
    "S_000022", "S_000024", "S_000026", "S_000028", "S_000029", "S_000033",
    "S_000034", "S_000035", "S_000037", "S_000039", "S_000040", "S_000041",
    "S_000042", "S_000043", "S_000044", "S_000045", "S_000046", "S_000047",
    "S_000048", "S_000049", "S_000050", "S_000051", "S_000052", "S_000053"
  ];
  const [startDate, setStartDate] = useState(hoy);
  const [endDate, setEndDate] = useState(hoy);
  const [selectedProductIds, setSelectedProductIds] = useState(PRODUCT_IDS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [resultado, setResultado] = useState(null);

  const toggleProductId = (productId) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const seleccionarTodos = () => setSelectedProductIds(PRODUCT_IDS);
  const limpiarSeleccion = () => setSelectedProductIds([]);

  const consultar = async () => {
    if (!startDate || !endDate) {
      setError('Seleccioná startDate y endDate.');
      return;
    }
    if (selectedProductIds.length === 0) {
      setError('Seleccioná al menos un servicio (PRODUCT_ID).');
      return;
    }

    setLoading(true);
    setError(null);

    const businessId = import.meta.env.VITE_ORQUEST_BUSINESS_ID || 'MCDPRY';
    const apiKey = import.meta.env.VITE_IMPORTER_API_KEY;
    const headers = { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' };

    try {
      const requests = selectedProductIds.map(async (serviceId) => {
        const params = new URLSearchParams({ from: startDate, to: endDate });
        const url = `/importer-api/api/v2/businesses/${businessId}/services/${serviceId}/clockguards?${params}`;
        const res = await fetch(url, { headers });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw Object.assign(new Error(body?.message || `HTTP ${res.status}`), { serviceId });
        }
        const items = await res.json();
        return { serviceId, items: Array.isArray(items) ? items : [] };
      });

      const settled = await Promise.allSettled(requests);
      const data = [];
      const errors = [];

      settled.forEach((result) => {
        if (result.status === 'fulfilled') {
          const { serviceId, items } = result.value;
        items.forEach((item) => {
            const mapped = mapClockguardExterno(item, serviceId);
            if (mapped) data.push(mapped);
          });
        } else {
          const err = result.reason;
          errors.push({ serviceId: err.serviceId || '?', error: err.message });
        }
      });

      setResultado({
        totalServicios: selectedProductIds.length,
        serviciosConError: errors.length,
        totalRegistros: data.length,
        data,
        errors,
      });
    } catch (err) {
      setError(err.message);
      setResultado(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="logs-container">
      <div className="log-entry" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          <div className="field-group">
            <label className="field-label">startDate</label>
            <input type="date" className="field-input" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div className="field-group">
            <label className="field-label">endDate</label>
            <input type="date" className="field-input" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
        </div>

        <div className="manual-result" style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', gap: '0.5rem', flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '14px' }}>Tienda (seleccionados: {selectedProductIds.length})</strong>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn" onClick={seleccionarTodos} disabled={loading}>Seleccionar todos</button>
              <button className="btn" onClick={limpiarSeleccion} disabled={loading}>Limpiar</button>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '0.5rem' }}>
            {PRODUCT_IDS.map((id) => (
              <label key={id} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                <input
                  type="checkbox"
                  checked={selectedProductIds.includes(id)}
                  onChange={() => toggleProductId(id)}
                  disabled={loading}
                />
                <span style={{ fontWeight: 600 }}>{SERVICE_ID_TO_CODOFICINA[id] ?? id}</span>
                <span style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>({id})</span>
              </label>
            ))}
          </div>
        </div>

        <button className={`btn primary-btn ${loading ? 'loading' : ''}`} onClick={consultar} disabled={loading}>
          {loading ? 'Consultando...' : 'Consultar clockguards'}
        </button>
      </div>

      {error && <div className="empty-state">{error}</div>}

      {resultado && (
        <div className="log-entry" style={{ padding: '1.25rem' }}>
          <div className="result-stats" style={{ marginBottom: '1rem' }}>
            <span className="result-stat">Servicios: {resultado.totalServicios}</span>
            <span className="result-stat">Con error: {resultado.serviciosConError}</span>
            <span className="result-stat">Registros unificados: {resultado.totalRegistros}</span>
          </div>

          {resultado.errors?.length > 0 && (
            <div className="manual-result" style={{ marginBottom: '1rem', background: 'rgba(248, 81, 73, 0.08)', borderColor: 'rgba(248, 81, 73, 0.3)' }}>
              {resultado.errors.map((item) => (
                <div key={item.serviceId || item.productId} style={{ color: 'var(--danger-color)', fontSize: '13px', marginBottom: '6px' }}>
                  {item.serviceId || item.productId}: {item.error}
                </div>
              ))}
            </div>
          )}

          {!resultado.data || resultado.data.length === 0 ? (
            <div className="empty-state" style={{ padding: '1.5rem' }}>No hay marcaciones para el rango seleccionado.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>Empleado</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>Oficina</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>Local</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>Tipo</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>Check-in</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>Check-out</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>Orquest ID</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>Status</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>Codmotmod</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>checktime</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>checktime_mod</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>dateadded</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>datechanged</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>checktype</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>checktype_mod</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>addedby</th>
                    <th style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', padding: '8px' }}>changedby</th>
                  </tr>
                </thead>
                <tbody>
                  {resultado.data.map((row, index) => {
                    const fmtSql = (val) => {
                      if (!val) return '-';
                      const d = new Date(val);
                      if (isNaN(d.getTime())) return '-';
                      const p = (n, w = 2) => String(n).padStart(w, '0');
                      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
                    };
                    const checktime = fmtSql(row.checkIn);
                    const checktimeMod = fmtSql(row.checkOut || row.checkIn);
                    const dateadded = fmtSql(row.checkIn);
                    const datechanged = fmtSql(row.checkOut || row.checkIn);
                    return (
                      <tr key={`${row.orquestId || row.employeeId || 'row'}-${index}`}>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)' }}>{row.employeeId ?? '-'}</td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)' }}>{row.codoficina ?? '-'}</td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)' }}>{row.locationId ?? '-'}</td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)' }}>{row.type ?? '-'}</td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)' }}>
                          {row.checkIn ? new Date(row.checkIn).toLocaleString() : '-'}
                        </td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)' }}>
                          {row.checkOut ? new Date(row.checkOut).toLocaleString() : '-'}
                        </td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)' }}>{row.orquestId ?? '-'}</td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)' }}>{row.status ?? '-'}</td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)' }}>{row.codmotmod ?? '-'}</td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)', whiteSpace: 'nowrap' }}>{checktime}</td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)', whiteSpace: 'nowrap' }}>{checktimeMod}</td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)', whiteSpace: 'nowrap' }}>{dateadded}</td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)', whiteSpace: 'nowrap' }}>{datechanged}</td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)' }}>O</td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)' }}>O</td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)' }}>SYS</td>
                        <td style={{ padding: '8px', borderBottom: '1px solid rgba(48, 54, 61, 0.4)' }}>SYS</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
function App() {
  const [activeTab, setActiveTab] = useState('api'); // 'api' | 'db' | 'manual' | 'clockguards'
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
    { id: 'clockguards', label: 'Clockguards Externos' },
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
        {(activeTab === 'api' || activeTab === 'db') && (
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
          <section style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <EnvioManualPanel />
            <EnvioIndividualPanel />
          </section>
        )}

        {/* Tab: Clockguards externos */}
        {activeTab === 'clockguards' && (
          <ClockguardsExternosView />
        )}
      </main>
    </div>
  );
}

export default App;
