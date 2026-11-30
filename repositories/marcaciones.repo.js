const db = require("../database");

async function obtenerMarcaciones() {
  if (!db.pool) {
    throw new Error("La base de datos no está conectada");
  }

  // Locales a procesar. Si LOCATION_IDS tiene valor (ej. "22,34,40") se procesan
  // solo esos; si está vacío, se procesan TODOS los locales.
  const locationIds = (process.env.LOCATION_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  const request = db.pool.request();

  let filtroLocal = "";
  if (locationIds.length > 0) {
    const params = locationIds.map((id, i) => {
      request.input(`locationId${i}`, id);
      return `@locationId${i}`;
    });
    filtroLocal = `AND locationId IN (${params.join(", ")})`;
  }

  const result = await request.query(`
SELECT 
    Id,
    employeeId,
    locationId,
    clockguardType,
    recordType,
    checktime AS date,
    lat,
    lon,
    device,
    zoneId,
    orquestId,
    error,
    isSent,
    sentAt,
    createdAt
FROM dbo.OrquestClockguardRecords AS main
WHERE checktime >= DATEADD(MINUTE, -61, GETDATE())
    ${filtroLocal}
    AND (isSent = 0 OR isSent IS NULL)
    AND NOT EXISTS (
        SELECT 1
        FROM dbo.OrquestClockguardRecords AS dup
        WHERE dup.employeeId   = main.employeeId
          AND dup.recordType   = main.recordType
          AND dup.Id           < main.Id
          AND dup.checktime   >= DATEADD(MINUTE, -1, main.checktime)
          AND dup.checktime    < main.checktime
          AND dup.locationId   = main.locationId
        )
  `);

  return result.recordset;
}

/**
 * Actualiza el estado de un registro en la BD tras el intento de envío.
 * @param {number} id - PK del registro (columna Id)
 * @param {boolean} exitoso - true si el envío fue exitoso
 * @param {string|null} mensajeError - Mensaje de error (null si fue exitoso)
 * @param {string|null} orquestId - ID retornado por Orquest (puede existir incluso en fallos)
 */
async function actualizarEstadoRegistro(id, exitoso, mensajeError = null, orquestId = null) {
  if (!db.pool) {
    throw new Error("La base de datos no está conectada");
  }

  const ahora = new Date();

  const request = db.pool.request();
  request.input("id", id);
  request.input("isSent", exitoso ? 1 : 0);
  request.input("sentAt", ahora);
  request.input("error", exitoso ? null : mensajeError);
  request.input("orquestId", orquestId);

  await request.query(`
    UPDATE dbo.OrquestClockguardRecords
    SET
      isSent    = @isSent,
      sentAt    = @sentAt,
      error     = @error,
      orquestId = @orquestId
    WHERE Id = @id
  `);
}

/**
 * Marca la fecha de creación (createdAt) de un registro al insertarlo.
 * Llamar al momento de crear el registro en la BD.
 * @param {string|number} orquestId - Identificador del registro
 */
async function registrarCreacion(orquestId) {
  if (!db.pool) {
    throw new Error("La base de datos no está conectada");
  }

  const ahora = new Date();

  const request = db.pool.request();
  request.input("orquestId", orquestId);
  request.input("createdAt", ahora);

  await request.query(`
    UPDATE [IntegrationOrquest].[dbo].[OrquestClockguardRecords]
    SET createdAt = @createdAt
    WHERE orquestId = @orquestId
      AND createdAt IS NULL
  `);
}

/**
 * Obtiene marcaciones filtradas por rango de fecha y locationId para envíos manuales.
 * @param {string} fechaDesde - ISO string o Date inicio del rango
 * @param {string} fechaHasta - ISO string o Date fin del rango
 * @param {string|string[]} locationId - ID o array de IDs del local/tienda
 */
async function obtenerMarcacionesFiltradas({ fechaDesde, fechaHasta, locationId }) {
  if (!db.pool) {
    throw new Error("La base de datos no está conectada");
  }

  const request = db.pool.request();
  request.input("fechaDesde", new Date(fechaDesde));
  request.input("fechaHasta", new Date(fechaHasta));

  // Soporte para uno o múltiples locationIds
  const locationIds = Array.isArray(locationId) ? locationId : [locationId];
  const locationParams = locationIds.map((id, i) => {
    request.input(`locationId${i}`, id);
    return `@locationId${i}`;
  });
  const locationInClause = locationParams.join(", ");

  const result = await request.query(`
    WITH MarcacionesUnicas AS (
      SELECT
        Id,
        employeeId,
        locationId,
        clockguardType,
        recordType,
        [checktime] AS date,
        lat,
        lon,
        device,
        zoneId,
        orquestId,
        error,
        isSent,
        sentAt,
        createdAt,
        ROW_NUMBER() OVER (
          PARTITION BY employeeId, [checktime]
          ORDER BY Id DESC
        ) AS rn
      FROM dbo.OrquestClockguardRecords
      WHERE [checktime] >= @fechaDesde
        AND [checktime] <= @fechaHasta
        AND locationId IN (${locationInClause})
    )
    SELECT *
    FROM MarcacionesUnicas
    WHERE rn = 1
    ORDER BY date ASC;
  `);

  return result.recordset;
}

module.exports = {
  obtenerMarcaciones,
  obtenerMarcacionesFiltradas,
  actualizarEstadoRegistro,
  registrarCreacion,
};