const axios = require("axios");

async function enviarAOrquest(payload) {
  const baseUrl =
    process.env.ORQUEST_ENV === "test"
      ? "https://test.orquest.es/api"
      : "https://app.orquest.es/api";

  const url = `${baseUrl}/api/v1/import/business/${process.env.ORQUEST_BUSINESS_ID}/clockguardrecords`;

  try {
    console.log("⏱ Iniciando envío de payload...");
    const inicio = Date.now();

    const response = await axios.post(url, payload, {
      headers: {
        Authorization: `Bearer ${process.env.ORQUEST_API_KEY_TEST}`,
        "Content-Type": "application/json",
        Accept: "*/*"
      },
      timeout: 60000 // 60 segundos
    });

    console.log("✅ Datos enviados a Orquest correctamente");
    console.log("📨 Status:", response.status);
    console.log(`⏱ Tiempo de envío: ${(Date.now() - inicio) / 1000}s`);

    return response.data;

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

module.exports = {
  enviarAOrquest
};

