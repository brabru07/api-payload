const db = require("../database");

/**
 * Obtiene marcaciones de los últimos 30 días
 * Cambio: Agregado filtro WHERE para evitar error 406 de Orquest
 */
async function obtenerMarcaciones() {
  if (!db.pool) {
    throw new Error("La base de datos no está conectada");
  }

  const result = await db.pool.request().query(`
    SELECT
      USERID AS employeeId,
      CHECKTIME AS date,
      CHECKTYPE AS recordType,
      SENSORID AS device
    FROM dbo.CHECKINOUT
    WHERE CHECKTIME >= DATEADD(DAY, -30, GETDATE())
    ORDER BY CHECKTIME DESC
  `);

  console.log(`📊 Registros obtenidos de BD: ${result.recordset.length}`);

  return result.recordset;
}

module.exports = { obtenerMarcaciones };

