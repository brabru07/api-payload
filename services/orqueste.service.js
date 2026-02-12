const axios = require("axios");

const BATCH_SIZE = 100;

async function enviarLote(url, batch, headers) {
  return axios.post(url, batch, {
    headers,
    timeout: 60000
  });
}

async function enviarAOrquest(payload) {
  if (!Array.isArray(payload) || payload.length === 0) {
    console.log("⚠️ Payload vacío, no se envía nada");
    return;
  }

  // ✅ Endpoint correcto confirmado
  const baseUrl = "https://test.orquest.es";

  const url = `${baseUrl}/api/api/v1/import/business/${process.env.ORQUEST_BUSINESS_ID}/clockguardrecords`;

  const headers = {
    Authorization: `Bearer ${process.env.ORQUEST_API_KEY_TEST}`,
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

    console.log(`➡️ Enviando lote ${i + 1}/${totalBatches}`);

    try {
      const response = await enviarLote(url, batch, headers);

      console.log(`✅ Lote ${i + 1} enviado | Status ${response.status}`);
      console.log("📨 Respuesta Orquest:");
      console.dir(response.data, { depth: null });

    } catch (error) {
      console.error(`❌ Error Orquest en lote ${i + 1}`);

      if (error.response) {
        console.error("Status:", error.response.status);
        console.error("Response:", error.response.data);
      } else {
        console.error("Error:", error.message);
      }

      throw error;
    }
  }

  console.log("🏁 Envío finalizado correctamente");
}

module.exports = {
  enviarAOrquest
};