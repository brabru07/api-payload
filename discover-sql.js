const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

async function discoverSQLServer() {
    console.log('🕵️‍♂️ Descubriendo configuración de SQL Server...\n');
    
    // Comandos para descubrir SQL Server
    const commands = [
        {
            name: 'Servicios SQL Server',
            command: 'sc query | findstr "SQL Server"',
            description: 'Busca servicios SQL Server corriendo'
        },
        {
            name: 'Conexiones activas',
            command: 'netstat -an | findstr :1433',
            description: 'Verifica si SQL Server escucha en puerto 1433'
        },
        {
            name: 'Instancias SQL',
            command: 'sqlcmd -L',
            description: 'Lista instancias SQL Server disponibles'
        }
    ];
    
    for (const cmd of commands) {
        console.log(`📌 ${cmd.name}: ${cmd.description}`);
        try {
            const { stdout, stderr } = await execAsync(cmd.command, { shell: true });
            if (stdout.trim()) {
                console.log(`✅ Resultado:\n${stdout}`);
            } else {
                console.log(`ℹ️  No se encontró información`);
            }
        } catch (error) {
            console.log(`❌ Comando falló o no disponible`);
        }
        console.log('─'.repeat(50));
    }
    
    // Probar configuraciones comunes
    console.log('\n🔧 Probando configuraciones comunes:');
    
    const testConfigs = [
        { server: 'DESKTOP-EKIKAEJ', database: 'IRMCOV' },
        { server: 'DESKTOP-EKIKAEJ\\SQLEXPRESS', database: 'IRMCOV' },
        { server: 'DESKTOP-EKIKAEJ\\MSSQLSERVER', database: 'IRMCOV' },
        { server: 'localhost', database: 'IRMCOV' },
        { server: 'localhost\\SQLEXPRESS', database: 'IRMCOV' },
        { server: '.', database: 'IRMCOV' },
        { server: '.\\SQLEXPRESS', database: 'IRMCOV' },
        { server: '127.0.0.1', database: 'IRMCOV' }
    ];
    
    for (const config of testConfigs) {
        console.log(`\n🔍 Probando: ${config.server}`);
        
        // Crear un comando sqlcmd simple
        const testCmd = `sqlcmd -S "${config.server}" -d "${config.database}" -Q "SELECT 1" -E`;
        
        try {
            const { stdout } = await execAsync(testCmd, { shell: true, timeout: 5000 });
            if (stdout.includes('1')) {
                console.log(`✅ ¡FUNCIONA! Usa esta configuración:`);
                console.log(`   DB_SERVER=${config.server}`);
                console.log(`   DB_DATABASE=${config.database}`);
                return config;
            }
        } catch (error) {
            console.log(`❌ No funcionó`);
        }
    }
    
    console.log('\n⚠️  No se pudo conectar automáticamente.');
    console.log('\n💡 Prueba manualmente desde SSMS o cmd:');
    console.log('   1. Abre SQL Server Management Studio');
    console.log('   2. Mira el nombre del servidor que usas para conectarte');
    console.log('   3. Copia ese nombre exacto en DB_SERVER');
    
    return null;
}

async function main() {
    console.log('🚀 Descubridor de SQL Server');
    console.log('============================\n');
    
    const workingConfig = await discoverSQLServer();
    
    if (workingConfig) {
        console.log('\n🎯 Configuración encontrada!');
        console.log('\nActualiza tu archivo .env con:');
        console.log('=============================');
        console.log(`DB_SERVER=${workingConfig.server}`);
        console.log(`DB_DATABASE=${workingConfig.database}`);
        console.log(`DB_USER=`);
        console.log(`DB_PASSWORD=`);
        console.log(`DB_PORT=1433`);
    }
}

main().catch(console.error);