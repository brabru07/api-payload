const { obtenerMarcaciones } = require("./repositories/marcaciones.repo");
const { enviarAOrquest } = require("./services/orqueste.service");
const {
  mapClockguardTypeFromCheckType,
  mapRecordType
} = require("./dtos/orqueste.dto");
const db = require("./database");

async function main() {
  try {
    console.log("🚀 Iniciando proceso...");

    await db.connect();
    console.log("✅ DB conectada");

    const marcaciones = await obtenerMarcaciones();
    console.log(`📊 Registros obtenidos: ${marcaciones.length}`);

    if (marcaciones.length === 0) {
      console.log("⚠️ No hay marcaciones para enviar");
      return;
    }

    // 🔁 TRANSFORMACIÓN DTO (AQUÍ ESTABA EL BUG)
    const payloadOrquest = marcaciones.map(row => ({
      employeeId: row.employeeId,
      locationId: row.locationId,
      clockguardType: mapClockguardTypeFromCheckType(row.recordType),
      recordType: mapRecordType(row.recordType),
      date: row.date,
      lat: row.lat ?? 0,
      lon: row.lon ?? 0,
      device: row.device,
      zoneId: row.zoneId ?? null
    }));

    console.log("🧪 Primer registro FINAL:");
    console.log(payloadOrquest[0]);

    await enviarAOrquest(payloadOrquest);

  } catch (err) {
    console.error("❌ Error:", err.message);
  } finally {
    if (db.pool) {
      await db.pool.close();
      console.log("🔌 Conexión cerrada");
    }
  }
}

main();