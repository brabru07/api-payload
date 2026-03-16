const express = require("express");
const path = require("path");
const { obtenerMarcaciones, actualizarEstadoRegistro } = require("./repositories/marcaciones.repo");
const { enviarAOrquest } = require("./services/orqueste.service");
const {
  mapClockguardTypeFromCheckType,
  mapRecordType,
} = require("./dtos/orqueste.dto");
const db = require("./database");

// Frontend server config
const app = express();
app.use(express.static(path.join(__dirname, "frontend/dist")));

let appLogs = [];

app.get("/api/logs", (req, res) => {
  res.json(appLogs);
});

app.get("/api/data", async (req, res) => {
  try {
    if (!db.pool || !db.pool.connected) {
      await db.connect();
    }
    const marcaciones = await obtenerMarcaciones();
    res.json(marcaciones);
  } catch (err) {
    console.error("Error fetching DB records for UI:", err.message);
    res.status(500).json({ error: err.message });
  }
});



// 15 minutos
const INTERVALO_MS = 15 * 60 * 1000;
let ejecutando = false;

/**
 * Garantiza que el primer registro enviado por empleado sea IN.
 * - No modifica datos
 * - No elimina registros
 * - Solo reordena el lote en memoria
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

    // Orden cronológico ASC real
    lista.sort((a, b) => new Date(a.date) - new Date(b.date));

    // Buscar el primer IN
    const indexPrimerIN = lista.findIndex(
      (r) => r.recordType === "IN"
    );

    if (indexPrimerIN > 0) {
      // Rotar el array para que empiece desde el primer IN
      const reordered = [
        ...lista.slice(indexPrimerIN),
        ...lista.slice(0, indexPrimerIN),
      ];
      resultado.push(...reordered);
    } else {
      // Si ya empieza en IN o no hay IN, se deja igual
      resultado.push(...lista);
    }
  }

  return resultado;
}

async function procesarMarcaciones() {
  if (ejecutando) {
    console.log("⚠️ Proceso anterior aún en ejecución, saltando iteración");
    return;
  }

  ejecutando = true;
  const timestamp = new Date().toLocaleString();

  try {
    console.log(`\n🚀 [${timestamp}] Iniciando proceso...`);

    if (!db.pool || !db.pool.connected) {
      await db.connect();
      console.log(`✅ [${timestamp}] DB conectada`);
    } else {
      console.log(`✅ [${timestamp}] DB (conexión reusada)`);
    }

    const marcaciones = await obtenerMarcaciones();
    console.log(`📊 [${timestamp}] Registros obtenidos: ${marcaciones.length}`);

    if (!marcaciones.length) {
      console.log(`⚠️ [${timestamp}] No hay registros para enviar`);
      return;
    }

    // Transformación DTO (se conserva _id para rastrear el registro en la BD)
    const payloadOrquest = marcaciones.map((row) => ({
      _id: row.Id,              // PK de la tabla, se elimina antes de enviar a la API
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

    console.log("🧪 Primer registro antes de ordenar:");
    console.log(payloadOrquest[0]);

    // 🔥 Asegurar primer IN por empleado
    const payloadOrdenado = asegurarPrimerINPorEmpleado(payloadOrquest);

    console.log("🧪 Primer registro después de ordenar:");
    console.log(payloadOrdenado[0]);

    // Save to memory logs for frontend
    appLogs.unshift({
      timestamp: new Date().toISOString(),
      recordCount: payloadOrdenado.length,
      payload: payloadOrdenado
    });
    // Keep last 50 deliveries
    if (appLogs.length > 50) appLogs.pop();

    // Enviar a la API y obtener resultados por registro
    const resultado = await enviarAOrquest(payloadOrdenado);

    // ✅ Actualizar registros exitosos en la BD
    for (const { id, orquestId } of resultado.exitosos) {
      try {
        await actualizarEstadoRegistro(id, true, null, orquestId);
        console.log(`   ✅ BD actualizada: Id=${id} → isSent=1, orquestId=${orquestId || 'N/A'}`);
      } catch (updateErr) {
        console.warn(`⚠️ No se pudo actualizar Id=${id}: ${updateErr.message}`);
      }
    }

    // ❌ Actualizar registros fallidos en la BD
    for (const { id, error, orquestId } of resultado.fallidos) {
      try {
        await actualizarEstadoRegistro(id, false, error, orquestId);
        const orquestIdMsg = orquestId ? `, orquestId=${orquestId}` : '';
        console.log(`   ❌ BD actualizada: Id=${id} → isSent=0, error="${error}"${orquestIdMsg}`);
      } catch (updateErr) {
        console.warn(`⚠️ No se pudo actualizar Id=${id}: ${updateErr.message}`);
      }
    }

    console.log(`✅ [${timestamp}] Proceso completado`);
  } catch (err) {
    console.error(`❌ [${timestamp}] Error:`, err.message);
  } finally {
    ejecutando = false;
  }
}

function iniciarProcesoPeriodico() {
  console.log("🕐 Proceso automático cada 15 minutos iniciado");

  // Start HTTP Server for UI
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`🌍 Frontend Dashoard y API sirviendo en http://localhost:${PORT}`);
  });

  procesarMarcaciones();

  setInterval(() => {
    procesarMarcaciones();
  }, INTERVALO_MS);
}

process.on("SIGINT", async () => {
  console.log("\n👋 Cerrando proceso...");
  if (db.pool) {
    await db.pool.close();
  }
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("\n👋 Cerrando proceso...");
  if (db.pool) {
    await db.pool.close();
  }
  process.exit(0);
});

iniciarProcesoPeriodico();