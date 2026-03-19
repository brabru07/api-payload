const db = require("../database");

async function obtenerMarcaciones() {
  if (!db.pool) {
    throw new Error("La base de datos no está conectada");
  }

  const result = await db.pool.request().query(`
SELECT TOP 500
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
FROM dbo.OrquestClockguardRecords
WHERE isSent = 0
AND locationId = '33'
AND checktime >= DATEADD(MINUTE, -150000, GETDATE())
ORDER BY checktime ASC;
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

module.exports = {
  obtenerMarcaciones,
  actualizarEstadoRegistro,
  registrarCreacion,
};