const sql = require("mssql");
require("dotenv").config();

const config = {
  server: process.env.DB_SERVER,   // 👈 ESTE es el problema
  database: process.env.DB_DATABASE,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

let pool = null;

async function connect() {
  if (!config.server) {
    throw new Error("DB_SERVER no está definido en el .env");
  }

  console.log("🔗 Intentando conectar a SQL Server...");
  console.log("   Servidor:", config.server);
  console.log("   Base:", config.database);
  console.log("   Usuario:", config.user);

  pool = await sql.connect(config);
  return pool;
}

module.exports = {
  connect,
  get pool() {
    return pool;
  }
};
