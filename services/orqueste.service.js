const axios = require("axios");

const BATCH_SIZE = 100;

/**
 * Envía un lote de registros a Orquest
 */
async function enviarLote(url, batch, headers) {
  return axios.post(url, batch, {
    headers,
    timeout: 60000
  });
}

/**
 * Envía registros a Orquest en batches
 */
async function enviarAOrquest(payload) {
  if (!Array.isArray(payload) || payload.length === 0) {
    console.log("⚠️ Payload vacío, no se envía nada");
    return;
  }

  const baseUrl =
    process.env.ORQUEST_ENV === "test"
      ? "https://test.orquest.es/api"
      : "https://app.orquest.es/api";

  const url = `${baseUrl}/api/v1/import/business/${process.env.ORQUEST_BUSINESS_ID}/clockguardrecords`;

  const headers = {
    Authorization: `Bearer ${process.env.ORQUEST_API_KEY_TEST}`,
    "Content-Type": "application/json",
    Accept: "*/*"
  };

  console.log(`📤 Enviando ${payload.length} registros a Orquest`);
  console.log(`📦 Tamaño de lote: ${BATCH_SIZE}`);

  const totalBatches = Math.ceil(payload.length / BATCH_SIZE);

  for (let i = 0; i < totalBatches; i++) {
    const inicio = i * BATCH_SIZE;
    const fin = inicio + BATCH_SIZE;
    const batch = payload.slice(inicio, fin);

    console.log(`➡️ Enviando lote ${i + 1}/${totalBatches} (${batch.length} registros)`);

    try {
      const response = await enviarLote(url, batch, headers);
      console.log(`✅ Lote ${i + 1} enviado | Status ${response.status}`);
    } catch (error) {
      if (error.response) {
        console.error(`❌ Error en lote ${i + 1}`);
        console.error("Status:", error.response.status);
        console.error(error.response.data);
      } else {
        console.error(`❌ Error de red en lote ${i + 1}:`, error.message);
      }

      // Cortamos el proceso para no seguir enviando datos
      throw error;
    }
  }

  console.log("🏁 Envío a Orquest finalizado correctamente");
}

module.exports = {
  enviarAOrquest
};
