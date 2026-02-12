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

  const baseUrl =
    process.env.ORQUEST_ENV === "test"
      ? "https://test.orquest.es"
      : "https://app.orquest.es";

  const url = `${baseUrl}/api/api/v1/import/business/${process.env.ORQUEST_BUSINESS_ID}/clockguardrecords`;

  const headers = {
    Authorization: `Bearer ${process.env.ORQUEST_API_KEY_TEST}`,
    "Content-Type": "application/json",
    Accept: "*/*"
  };

  console.log(`📤 Enviando ${payload.length} registros a Orquest`);

  const totalBatches = Math.ceil(payload.length / BATCH_SIZE);

  for (let i = 0; i < totalBatches; i++) {
    const batch = payload.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE);

    console.log(`➡️ Lote ${i + 1}/${totalBatches}`);

    try {
      const response = await enviarLote(url, batch, headers);
      console.log(`✅ Lote ${i + 1} enviado | Status ${response.status}`);
    } catch (error) {
      if (error.response) {
        console.error("❌ Error Orquest:", error.response.status);
        console.error(error.response.data);
      } else {
        console.error("❌ Error de red:", error.message);
      }
      throw error;
    }
  }

  console.log("🏁 Envío finalizado correctamente");
}

module.exports = {
  enviarAOrquest
};