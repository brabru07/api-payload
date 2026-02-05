const sql = require("mssql");
const { db } = require("./config");

class Database {
  constructor() {
    this.pool = null;
  }

  async connect() {
    try {
      console.log("🔗 Intentando conectar a SQL Server...");
      console.log(`   Servidor: ${db.server}`);
      console.log(`   Base: ${db.database}`);
      console.log(`   Usuario: ${db.user}`);

      this.pool = await sql.connect(db);
      console.log("✅ Conectado a SQL Server");

      return this.pool;
    } catch (err) {
      console.error("❌ Error conectando a SQL Server:", err);
      throw err;
    }
  }
}

module.exports = new Database();

