const db = require("../database");

async function obtenerMarcaciones() {
  if (!db.pool) {
    throw new Error("La base de datos no está conectada");
  }

  const result = await db.pool.request().query(`
    SELECT TOP 15
      u.BADGENUMBER  AS employeeId,
      34             AS locationId,
      c.CHECKTYPE    AS recordType,
      c.CHECKTIME    AS date,
      0              AS lat,
      0              AS lon,
      c.SENSORID     AS device,
      NULL           AS zoneId
    FROM dbo.CHECKINOUT c
    INNER JOIN dbo.USERINFO u ON c.USERID = u.USERID
    ORDER BY c.CHECKTIME DESC
  `);

  return result.recordset;
}

module.exports = {
  obtenerMarcaciones,
};
