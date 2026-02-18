const { obtenerMarcaciones } = require("./repositories/marcaciones.repo");
const { enviarAOrquest } = require("./services/orqueste.service");
const {
  mapClockguardTypeFromCheckType,
  mapRecordType,
} = require("./dtos/orqueste.dto");
const db = require("./database");

// Configuración del intervalo (15 minutos en milisegundos)
const INTERVALO_MS = 15 * 60 * 1000; // 900,000 ms
let ejecutando = false;

async function procesarMarcaciones() {
  // Evitar ejecuciones simultáneas
  if (ejecutando) {
    console.log(
      "⚠️ Proceso anterior aún en ejecución, saltando esta iteración",
    );
    return;
  }

  ejecutando = true;
  const timestamp = new Date().toLocaleString();

  try {
    console.log(`\n🚀 [${timestamp}] Iniciando proceso de marcaciones...`);

    await db.connect();
    console.log(`✅ [${timestamp}] DB conectada`);

    const marcaciones = await obtenerMarcaciones();
    console.log(`📊 [${timestamp}] Registros obtenidos: ${marcaciones.length}`);

    if (marcaciones.length === 0) {
      console.log(`⚠️ [${timestamp}] No hay marcaciones para enviar`);
      return;
    }

    // Transformación DTO
    const payloadOrquest = marcaciones.map((row) => ({
      employeeId: row.employeeId,
      locationId: row.locationId,
      clockguardType: mapClockguardTypeFromCheckType(row.recordType),
      recordType: mapRecordType(row.recordType),
      date: row.date,
      lat: row.lat ?? 0,
      lon: row.lon ?? 0,
      device: row.device,
      zoneId: row.zoneId ?? null,
    }));

    console.log(`🧪 [${timestamp}] Primer registro FINAL:`);
    console.log(payloadOrquest[0]);

    await enviarAOrquest(payloadOrquest);
    console.log(`✅ [${timestamp}] Proceso completado exitosamente`);
  } catch (err) {
    console.error(`❌ [${timestamp}] Error:`, err.message);
  } finally {
    if (db.pool) {
      await db.pool.close();
      console.log(`🔌 [${timestamp}] Conexión cerrada`);
    }
    ejecutando = false;
  }
}

// Función para iniciar el proceso periódico
function iniciarProcesoPeriodico() {
  console.log("🕐 Iniciando proceso programado - Se ejecutará cada 15 minutos");
  console.log(
    `🕐 Próxima ejecución: ${new Date(Date.now() + INTERVALO_MS).toLocaleString()}`,
  );

  // Ejecutar inmediatamente al inicio
  procesarMarcaciones();

  // Programar ejecuciones cada 15 minutos
  setInterval(() => {
    procesarMarcaciones();
  }, INTERVALO_MS);
}

// Manejar el cierre graceful del proceso
process.on("SIGINT", async () => {
  console.log("\n👋 Recibida señal de terminación. Cerrando proceso...");
  if (db.pool) {
    await db.pool.close();
    console.log("🔌 Conexión cerrada");
  }
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("\n👋 Recibida señal de terminación. Cerrando proceso...");
  if (db.pool) {
    await db.pool.close();
    console.log("🔌 Conexión cerrada");
  }
  process.exit(0);
});

// Iniciar el proceso
iniciarProcesoPeriodico();
