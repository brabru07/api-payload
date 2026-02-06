const db = require("../database");

async function obtenerMarcaciones() {
  if (!db.pool) {
    throw new Error("La base de datos no está conectada");
  }

  const result = await db.pool.request().query(`
    SELECT TOP 50
      USERID AS employeeId,
      34 AS locationId,
      CASE 
        WHEN CHECKTYPE = 'O' THEN 'WORK'
        WHEN CHECKTYPE = 'I' THEN 'REST'
        ELSE 'WORK'
      END AS clockguardType,
      CHECKTYPE AS recordType,
      CHECKTIME AS date,
      0 AS lat,
      0 AS lon,
      SENSORID AS device,
      NULL AS zoneId
    FROM dbo.CHECKINOUT
    ORDER BY CHECKTIME DESC
  `);

  return result.recordset;
}

module.exports = {
  obtenerMarcaciones
};

