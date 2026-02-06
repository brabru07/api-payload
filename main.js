require("dotenv").config();

const db = require("./database");
const { obtenerMarcaciones } = require("./repositories/marcaciones.repo");
const { toOrquesteDTO } = require("./dtos/orqueste.dto");
// const { enviarAOrquest } = require("./services/orqueste.service"); // aún comentado

async function main() {
  console.log("🚀 Iniciando proceso...");

  try {
    // 1️⃣ Conectar DB
    await db.connect();
    console.log("✅ DB conectada");

    // 2️⃣ Obtener datos
    const rows = await obtenerMarcaciones();
    console.log(`📊 Registros obtenidos: ${rows.length}`);

    if (!rows.length) {
      console.log("⚠️ No hay datos para enviar");
      return;
    }

    // 3️⃣ Mapear a DTO Orquest
    const payload = rows.map(toOrquesteDTO);

    console.log("🧪 Primer registro transformado:");
    console.log(payload[0]);

    // 4️⃣ Envío a Orquest (DESACTIVADO por ahora)
    // await enviarAOrquest(payload);

  } catch (error) {
    console.error("🔥 Error en main:", error.message);
  } finally {
    if (db.pool) {
      await db.pool.close();
      console.log("🔌 Conexión cerrada");
    }
  }
}

main();