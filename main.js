require("dotenv").config();

const db = require("./database");
const fs = require("fs");

const { obtenerMarcaciones } = require("./repositories/marcaciones.repo");
const { toOrquesteDTO } = require("./dtos/orqueste.dto");
const { enviarAOrquest } = require("./services/orqueste.service");

(async () => {
  try {
    // 1️⃣ Conectar a SQL Server
    await db.connect();

    // 2️⃣ Obtener marcaciones
    const rows = await obtenerMarcaciones();

    if (!rows || rows.length === 0) {
      console.log("⚠️ No se encontraron marcaciones para enviar");
      return;
    }

    // 3️⃣ Mapear a DTO Orquest
    const payload = rows.map(toOrquesteDTO);

    // 4️⃣ Mostrar ejemplo en consola
    console.log("🧪 Payload ejemplo:");
    console.log(JSON.stringify(payload.slice(0, 1), null, 2));

    // 5️⃣ Guardar JSON completo
    fs.writeFileSync("payload-orqueste.json", JSON.stringify(payload, null, 2));
    console.log("📄 Archivo payload-orqueste.json generado");

    // 6️⃣ Enviar a Orquest (TEST)
    console.log("📤 Enviando datos a Orquest (TEST)...");
    await enviarAOrquest(payload);

  } catch (error) {
    console.error("❌ Error general:", error.message);
  } finally {
    if (db.pool) {
      await db.pool.close();
    }
    process.exit(0);
  }
})();
