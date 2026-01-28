const sql = require("mssql");
const config = require("./config"); // tu config que ya conecta

async function verDatos() {
  try {
    await sql.connect({
      server: config.db.server,
      database: config.db.database,
      user: config.db.user,
      password: config.db.password,
      port: config.db.port,
      options: config.db.options,
    });

    const result = await sql.query(`
      SELECT TOP 10 *
      FROM dbo.USERINFO
    `);

    console.log("📊 Datos encontrados:");
    console.table(result.recordset);
  } catch (err) {
    console.error("❌ Error:", err.message);
  } finally {
    await sql.close();
  }
}

verDatos();
