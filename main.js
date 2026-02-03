const db = require("./database");
const { obtenerMarcaciones } = require("./repositories/marcaciones.repo");
const { toOrquesteDTO } = require("./dtos/orqueste.dto");
const fs = require("fs");

(async () => {
  try {
    await db.connect();

    const rows = await obtenerMarcaciones();

    const payload = rows.map(toOrquesteDTO);

    console.log("Payload generado:");
    console.log(JSON.stringify(payload, null, 2));

    // Guardar JSON para validar con Orqueste
    fs.writeFileSync(
      "payload-orqueste.json",
      JSON.stringify(payload, null, 2)
    );

  } catch (error) {
    console.error("❌ Error general:", error);
  } finally {
    if (db.pool) {
      await db.pool.close();
    }
    process.exit(0);
  }
})();
