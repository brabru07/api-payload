const db = require("./database");

(async () => {
  await db.connect();
  process.exit(0);
})();
