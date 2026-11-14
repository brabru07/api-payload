require("dotenv").config();
const axios = require("axios");
const { mapClockguardExterno } = require("../dtos/orqueste.dto");

const BATCH_SIZE = 100;
const PRODUCT_IDS = [
  "S_000006", "S_000007", "S_000010", "S_000012", "S_000014", "S_000016",
  "S_000022", "S_000024", "S_000026", "S_000028", "S_000029", "S_000033",
  "S_000034", "S_000035", "S_000037", "S_000039", "S_000040", "S_000041",
  "S_000042", "S_000043", "S_000044", "S_000045", "S_000046", "S_000047",
  "S_000048", "S_000049", "S_000050", "S_000051", "S_000052", "S_000053"
];

let offsetEnvioMsCache;

function getOffsetEnvioMs() {
  if (offsetEnvioMsCache !== undefined) return offsetEnvioMsCache;

  const raw = process.env.ORQUEST_DATE_OFFSET_HOURS;
  if (raw === undefined || raw === "") {
    offsetEnvioMsCache = 3 * 60 * 60 * 1000;
    return offsetEnvioMsCache;
  }

  const hours = Number(raw);
  if (Number.isNaN(hours)) {
    console.warn(`⚠️ ORQUEST_DATE_OFFSET_HOURS inválido ("${raw}"), usando 3`);
    offsetEnvioMsCache = 3 * 60 * 60 * 1000;
    return offsetEnvioMsCache;
  }

  offsetEnvioMsCache = hours * 60 * 60 * 1000;
  return offsetEnvioMsCache;
}

function normalizarFechaOrquest(valor) {
  if (!valor) return valor;

  if (valor instanceof Date) {
    return Number.isNaN(valor.getTime()) ? valor : valor.toISOString();
  }

  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? String(valor) : fecha.toISOString();
}

/** Suma ORQUEST_DATE_OFFSET_HOURS solo para el campo date del payload enviado a Orquest. */
function fechaParaEnvioOrquest(valor) {
  if (!valor) return valor;

  const offsetMs = getOffsetEnvioMs();
  if (offsetMs === 0) return normalizarFechaOrquest(valor);

  const fecha = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(fecha.getTime())) return normalizarFechaOrquest(valor);

  return new Date(fecha.getTime() + offsetMs).toISOString();
}

async function enviarLote(url, batch, headers) {
  return axios.post(url, batch, {
    headers,
    timeout: 60000
  });
}

function esErrorIgnorable(mensaje) {
  if (!mensaje) return false;
  const normalizado = String(mensaje).trim().toLowerCase();
  // Solo "Error sin descripción" es ignorable (se marca exitoso)
  // clock_guard_duplicated se trata como fallido con isSent=0 y contador separado
  return normalizado === "error sin descripción";
}

function esDuplicado(mensaje) {
  if (!mensaje) return false;
  return String(mensaje).toLowerCase().includes("clock_guard_duplicated");
}

/**
 * Envía los registros a Orquest en lotes y retorna resultados por registro.
 *
 * La API de Orquest retorna HTTP 200 con un array de los registros que
 * tuvieron error. Los registros que NO aparecen en ese array fueron exitosos OK.
 * La clave de matching es: employeeId + locationId + date (ISO string).
 *
 * @param {Array} payload - Registros a enviar. Cada uno debe incluir _id y _date.
 * @returns {{ exitosos: { id: number, orquestId: string|null }[], fallidos: { id: number, error: string, orquestId: string|null }[] }}
 */
async function enviarAOrquest(payload) {
  const resultado = {
    exitosos: [],
    fallidos: [],
    duplicados: []   // clock_guard_duplicated: isSent=0, contador separado
  };

  if (!Array.isArray(payload) || payload.length === 0) {
    console.log("⚠️ Payload vacío, no se envía nada");
    return resultado;
  }

  const baseUrl = (process.env.ORQUEST_BASE_URL || "https://importer.orquest.es").replace(/\/$/, "");
  const url = `${baseUrl}/api/v1/import/business/${process.env.ORQUEST_BUSINESS_ID}/clockguardrecords`;

  const headers = {
    Authorization: `Bearer ${process.env.ORQUEST_API_KEY}`,
    "Content-Type": "application/json",
    Accept: "*/*"
  };

  console.log("🌐 Endpoint Orquest:");
  console.log(url);
  console.log(`📤 Enviando ${payload.length} registros a Orquest`);

  const totalBatches = Math.ceil(payload.length / BATCH_SIZE);

  for (let i = 0; i < totalBatches; i++) {
    const inicio = i * BATCH_SIZE;
    const fin = inicio + BATCH_SIZE;
    const batch = payload.slice(inicio, fin);

    // Guardar metadata interna antes de limpiar
    const metaBatch = batch.map((r) => ({
      _id: r._id,
      employeeId: r.employeeId,
      locationId: r.locationId,
      date: fechaParaEnvioOrquest(r.date),
    }));

    const batchSinMeta = batch.map(({ _id, ...rest }) => ({
      ...rest,
      date: fechaParaEnvioOrquest(rest.date),
    }));

    console.log(`➡️ Enviando lote ${i + 1}/${totalBatches} (${batch.length} registros)`);

    try {
      const response = await enviarLote(url, batchSinMeta, headers);

      console.log(`✅ Lote ${i + 1} enviado | Status ${response.status}`);

      // La API retorna un array con los registros que tuvieron error
      const registrosConError = Array.isArray(response.data) ? response.data : [];

      console.log(`   ↪ Registros con error en respuesta: ${registrosConError.length}`);
      if (registrosConError.length > 0) {
        console.log("📨 Respuesta Orquest (errores por registro):");
        console.dir(registrosConError, { depth: null });
      }

      // Construir clave de lookup para los que fallaron
      // Orquest devuelve date como ISO string
      const clavesFallidas = new Map();
      // Clave → orquestId para registros con error ignorable (se tratan como exitosos)
      const clavesIgnorables = new Map();

      for (const r of registrosConError) {
        // Normalizar la fecha a ISO string para comparar
        const fechaISO = normalizarFechaOrquest(r.date);
        const clave = `${r.employeeId}|${r.locationId}|${fechaISO}`;

        // Capturar el mensaje de error real
        let mensajeError = "Error sin descripción";
        if (r.error) {
          mensajeError = typeof r.error === 'string' ? r.error : JSON.stringify(r.error);
        } else if (r.message) {
          mensajeError = r.message;
        } else if (r.errorMessage) {
          mensajeError = r.errorMessage;
        }

        // Capturar orquestId si existe (incluso en errores)
        const orquestId = r.id || r.orquestId || r.recordId || null;

        if (esErrorIgnorable(mensajeError)) {
          // Se trata como "envío exitoso" a nivel de proceso/BD.
          // Se guarda el orquestId para actualizarlo en la BD.
          console.log(`   🟡 Ignorando error (se marca exitoso): "${mensajeError}" | clave=${clave} | orquestId=${orquestId || 'N/A'}`);
          clavesIgnorables.set(clave, orquestId);
          continue;
        }

        clavesFallidas.set(clave, { error: mensajeError, orquestId });
      }

      // Construir mapa de orquestId para registros exitosos
      // La respuesta puede incluir un array de registros exitosos con su ID
      const registrosExitosos = response.data?.success || response.data?.successful || [];
      const clavesExitosas = new Map();
      if (Array.isArray(registrosExitosos) && registrosExitosos.length > 0) {
        for (const r of registrosExitosos) {
          const fechaISO = normalizarFechaOrquest(r.date);
          const clave = `${r.employeeId}|${r.locationId}|${fechaISO}`;
          // El orquestId puede venir como 'id', 'orquestId', o 'recordId'
          const orquestId = r.id || r.orquestId || r.recordId;
          if (orquestId) {
            clavesExitosas.set(clave, String(orquestId));
          }
        }
      }

      // Clasificar cada registro del lote
      for (const meta of metaBatch) {
        const fechaISO = meta.date;
        const clave = `${meta.employeeId}|${meta.locationId}|${fechaISO}`;

        if (clavesFallidas.has(clave)) {
          const fallidoData = clavesFallidas.get(clave);
          // Separar duplicados del resto de fallidos
          if (esDuplicado(fallidoData.error)) {
            resultado.duplicados.push({
              id: meta._id,
              error: fallidoData.error,
              orquestId: fallidoData.orquestId
            });
          } else {
            resultado.fallidos.push({
              id: meta._id,
              error: fallidoData.error,
              orquestId: fallidoData.orquestId
            });
          }
        } else if (clavesIgnorables.has(clave)) {
          // Error ignorable ("Error sin descripción") → exitoso con orquestId
          const orquestId = clavesIgnorables.get(clave);
          resultado.exitosos.push({
            id: meta._id,
            orquestId: orquestId
          });
        } else {
          // Registro exitoso normal
          const orquestId = clavesExitosas.get(clave) || null;
          resultado.exitosos.push({
            id: meta._id,
            orquestId: orquestId
          });
        }
      }

    } catch (error) {
      console.error(`❌ Error HTTP en lote ${i + 1}`);

      let mensajeError = error.message;
      if (error.response) {
        console.error("Status:", error.response.status);
        console.error("Response:", error.response.data);
        mensajeError = `HTTP ${error.response.status}: ${JSON.stringify(error.response.data)}`;
      } else {
        console.error("Error:", error.message);
      }

      // Todo el lote falla
      for (const meta of metaBatch) {
        resultado.fallidos.push({ id: meta._id, error: mensajeError });
      }
    }
  }

  return resultado;
}

async function obtenerClockguardsPorServicios({ from, to, serviceIds }) {
  const businessId = process.env.ORQUEST_BUSINESS_ID || "MCDPRY";
  const apiBase = (
    process.env.ORQUEST_IMPORTER_BASE_URL ||
    process.env.ORQUEST_BASE_URL ||
    "https://importer.orquest.es"
  ).replace(/\/$/, "");
  const apiKey =
    process.env.ORQUEST_IMPORTER_API_KEY ||
    process.env.ORQUEST_API_KEY_TEST;
  const ids = Array.isArray(serviceIds) && serviceIds.length > 0 ? serviceIds : PRODUCT_IDS;
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    Accept: "application/json",
  };

  const requests = ids.map(async (serviceId) => {
    const url = `${apiBase}/api/v2/businesses/${businessId}/services/${serviceId}/clockguards`;
    const response = await axios.get(url, {
      headers,
      params: { from, to },
      timeout: 60000,
    });

    const items = Array.isArray(response.data) ? response.data : [];
    return items
      .map((item) => mapClockguardExterno(item, serviceId))
      .filter(Boolean);
  });

  const settled = await Promise.allSettled(requests);
  const data = [];
  const errors = [];

  settled.forEach((result, index) => {
    const serviceId = ids[index];
    if (result.status === "fulfilled") {
      data.push(...result.value);
      return;
    }

    const error = result.reason;
    let message = error?.message || "Error desconocido";
    if (error?.response) {
      message = `HTTP ${error.response.status}: ${JSON.stringify(error.response.data)}`;
    }

    errors.push({ serviceId, productId: serviceId, error: message });
  });

  return {
    from,
    to,
    businessId,
    apiBase,
    totalServicios: ids.length,
    serviciosConError: errors.length,
    totalRegistros: data.length,
    data,
    errors,
  };
}

module.exports = {
  enviarAOrquest,
  obtenerClockguardsPorServicios
};