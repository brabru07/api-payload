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

/**
 * Reordena los registros para que el primer registro enviado
 * por cada empleado sea un IN (sin modificar datos).
 */
function asegurarPrimerINPorEmpleado(registros) {
  const agrupado = {};

  // Agrupar por employeeId
  for (const reg of registros) {
    if (!agrupado[reg.employeeId]) {
      agrupado[reg.employeeId] = [];
    }
    agrupado[reg.employeeId].push(reg);
  }

  const resultado = [];

  for (const employeeId in agrupado) {
    const lista = agrupado[employeeId];

    // Orden cronológico ascendente
    lista.sort((a, b) => new Date(a.date) - new Date(b.date));

    // Buscar el primer IN
    const indexPrimerIN = lista.findIndex(
      (r) => r.recordType === "IN"
    );

    if (indexPrimerIN > 0) {
      // Mover el primer IN al inicio sin alterar datos
      const [primerIN] = lista.splice(indexPrimerIN, 1);
      lista.unshift(primerIN);
    }

    resultado.push(...lista);
  }

  return resultado;
}

async function procesarMarcaciones() {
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

    console.log(`🧪 [${timestamp}] Primer registro antes de ordenar:`);
    console.log(payloadOrquest[0]);

    // 🔥 Asegurar que el primer registro por empleado sea IN
    const payloadOrdenado = asegurarPrimerINPorEmpleado(payloadOrquest);

    console.log(`🧪 [${timestamp}] Primer registro después de ordenar:`);
    console.log(payloadOrdenado[0]);

    await enviarAOrquest(payloadOrdenado);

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

function iniciarProcesoPeriodico() {
  console.log("🕐 Iniciando proceso programado - Se ejecutará cada 15 minutos");
  console.log(
    `🕐 Próxima ejecución: ${new Date(Date.now() + INTERVALO_MS).toLocaleString()}`,
  );

  procesarMarcaciones();

  setInterval(() => {
    procesarMarcaciones();
  }, INTERVALO_MS);
}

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

iniciarProcesoPeriodico();