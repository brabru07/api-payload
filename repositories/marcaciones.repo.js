const db = require("../database");

async function obtenerMarcaciones() {
  if (!db.pool) {
    throw new Error("La base de datos no está conectada");
  }

  // Agregamos un ROW_NUMBER para orquestId temporal
  const result = await db.pool.request().query(`
    SELECT
      USERID AS employeeId,
      CHECKTIME AS date,
      CHECKTYPE AS recordType,
      SENSORID AS device,
      CAST(NULL AS VARCHAR(50)) AS locationId,
      'UNKNOWN' AS clockguardType,
      0 AS lat,
      0 AS lon,
      CAST(NULL AS VARCHAR(50)) AS zoneId,
      ROW_NUMBER() OVER (ORDER BY CHECKTIME) AS orquestId,
      '' AS error
    FROM dbo.CHECKINOUT
  `);

  return result.recordset;
}

module.exports = { obtenerMarcaciones };
