module.exports = {
  apps: [
    {
      name: "api-payload",
      script: "main.js",
      cwd: "c:\\desarrollo\\api-payload",

      // No reiniciar ante cambios de archivo en producción
      watch: false,

      // Manejo de crashes
      max_restarts: 10,
      restart_delay: 5000,
      min_uptime: "10s",

      // Variables de entorno (se leen del .env via dotenv dentro de main.js)
      env: {
        NODE_ENV: "production",
      },

      // Logs
      output: "c:\\desarrollo\\api-payload\\logs\\out.log",
      error: "c:\\desarrollo\\api-payload\\logs\\error.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss",
      merge_logs: true,

      // Rotación de logs (requiere pm2-logrotate)
      max_size: "10M",
      retain: 7,
    },
  ],
};
