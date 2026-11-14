# pm2-manage.ps1 — Gestión rápida del servicio api-payload
# Uso: .\pm2-manage.ps1 [start|stop|restart|logs|status|install]

param(
    [Parameter(Position = 0)]
    [ValidateSet("start", "stop", "restart", "logs", "status", "install")]
    [string]$Action = "status"
)

$AppName = "api-payload"

switch ($Action) {
    "start" {
        Write-Host "▶️  Iniciando $AppName..." -ForegroundColor Green
        pm2 start ecosystem.config.js
        pm2 save
    }
    "stop" {
        Write-Host "⏹️  Deteniendo $AppName..." -ForegroundColor Yellow
        pm2 stop $AppName
        pm2 save
    }
    "restart" {
        Write-Host "🔄 Reiniciando $AppName..." -ForegroundColor Cyan
        pm2 restart $AppName
    }
    "logs" {
        Write-Host "📋 Logs de $AppName (Ctrl+C para salir):" -ForegroundColor Magenta
        pm2 logs $AppName
    }
    "status" {
        Write-Host "📊 Estado actual de PM2:" -ForegroundColor Blue
        pm2 status
    }
    "install" {
        Write-Host "🔧 Registrando PM2 como servicio Windows (requiere terminal Admin)..." -ForegroundColor Green
        pm2 start ecosystem.config.js
        pm2 save
        pm2-startup install
        Write-Host "✅ Servicio Windows registrado. PM2 arrancará automáticamente con Windows." -ForegroundColor Green
    }
}
