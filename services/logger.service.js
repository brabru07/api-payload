const fs = require("fs");
const path = require("path");

const ENVIOS_DIR = process.env.ENVIOS_LOG_DIR
  ? path.resolve(process.env.ENVIOS_LOG_DIR)
  : path.join(__dirname, "..", "envios");

/**
 * Asegura que la carpeta envios/ exista.
 * Se llama una vez al inicio para no hacer fs.existsSync en cada log.
 */
function inicializarDirectorio() {
  if (!fs.existsSync(ENVIOS_DIR)) {
    fs.mkdirSync(ENVIOS_DIR, { recursive: true });
    console.log(`📁 Carpeta de logs creada: ${ENVIOS_DIR}`);
  }
}

/**
 * Retorna la ruta del archivo .log correspondiente al día actual.
 * Formato: envios/YYYY-MM-DD.log
 */
function rutaLogDelDia() {
  const hoy = new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
  return path.join(ENVIOS_DIR, `${hoy}.log`);
}

/**
 * Registra un evento de envío en el archivo .log del día.
 *
 * @param {number|string} id          - ID del registro (PK de la BD o identificador local)
 * @param {"exito"|"error"|"duplicado"} estado - Resultado del envío
 * @param {string|object|null} respuesta - Mensaje o datos de la respuesta de la API
 * @param {string|number|null} employeeId - Identificador del empleado
 */
function registrarEnvio(id, estado, respuesta = null, employeeId = null) {
  try {
    const linea =
      JSON.stringify({
        fecha: new Date().toISOString(),
        id,
        employeeId,
        estado,
        respuesta:
          respuesta !== null && typeof respuesta === "object"
            ? JSON.stringify(respuesta)
            : respuesta,
      }) + "\n";

    fs.appendFileSync(rutaLogDelDia(), linea, "utf8");
  } catch (err) {
    // No dejamos que un fallo de log rompa el flujo principal
    console.warn(`⚠️ No se pudo escribir en el log de envíos: ${err.message}`);
  }
}

// Inicializar directorio al cargar el módulo
inicializarDirectorio();

module.exports = { registrarEnvio };
