const sql = require('mssql');
require('dotenv').config();

async function testSimpleConnection() {
    console.log('🧪 Prueba de conexión simple a SQL Server\n');
    
    // Configuración directa para Windows Authentication
    const config = {
        server: process.env.DB_SERVER || 'localhost',
        database: process.env.DB_DATABASE || 'master',
        options: {
            trustedConnection: true,  // Esto es clave para Windows Auth
            encrypt: false,
            trustServerCertificate: true
        }
    };
    
    console.log('Configuración:');
    console.log(`  Servidor: ${config.server}`);
    console.log(`  Base de datos: ${config.database}`);
    console.log(`  Windows Auth: ${config.options.trustedConnection ? 'SÍ' : 'NO'}`);
    
    try {
        console.log('\n🔗 Conectando...');
        const pool = await sql.connect(config);
        console.log('✅ ¡CONECTADO!');
        
        // Probar consulta simple
        console.log('\n📊 Probando consulta...');
        const result = await pool.request().query('SELECT @@VERSION as version');
        console.log('✅ Consulta exitosa');
        console.log(`\nℹ️  Versión SQL Server: ${result.recordset[0].version.split('\n')[0]}`);
        
        // Listar bases de datos
        console.log('\n🗃️  Bases de datos disponibles:');
        const dbResult = await pool.request().query(`
            SELECT name 
            FROM sys.databases 
            WHERE name NOT IN ('master', 'tempdb', 'model', 'msdb')
            ORDER BY name
        `);
        
        dbResult.recordset.forEach(db => {
            console.log(`  • ${db.name}`);
        });
        
        // Verificar si existe la base de datos IRMCOV
        const irmcovExists = dbResult.recordset.some(db => db.name === 'IRMCOV');
        console.log(`\n📌 ¿Base de datos IRMCOV existe? ${irmcovExists ? '✅ SÍ' : '❌ NO'}`);
        
        if (irmcovExists) {
            console.log('\n🔍 Explorando tablas en IRMCOV...');
            // Cambiar a base de datos IRMCOV
            await pool.request().query('USE IRMCOV');
            
            const tablesResult = await pool.request().query(`
                SELECT 
                    TABLE_SCHEMA as schemaName,
                    TABLE_NAME as tableName
                FROM INFORMATION_SCHEMA.TABLES
                WHERE TABLE_TYPE = 'BASE TABLE'
                ORDER BY TABLE_NAME
            `);
            
            console.log(`\n📋 Tablas en IRMCOV (${tablesResult.recordset.length}):`);
            tablesResult.recordset.forEach(table => {
                console.log(`  • ${table.schemaName}.${table.tableName}`);
            });
        }
        
        await pool.close();
        console.log('\n🎉 ¡Prueba completada con éxito!');
        
    } catch (error) {
        console.error('\n❌ ERROR:', error.message);
        
        // Diagnóstico del error
        console.log('\n🔧 Diagnóstico del error:');
        if (error.message.includes('getaddrinfo ENOTFOUND')) {
            console.log('   Problema: No puede encontrar el servidor');
            console.log('   Solución: Verifica el nombre del servidor en DB_SERVER');
            console.log('   Prueba con: localhost\\SQLEXPRESS o .\\SQLEXPRESS');
        } else if (error.message.includes('Login failed')) {
            console.log('   Problema: Error de autenticación');
            console.log('   Solución: Usa Windows Authentication (trustedConnection: true)');
        } else if (error.message.includes('Cannot open database')) {
            console.log('   Problema: La base de datos no existe');
            console.log('   Solución: Verifica el nombre de la base de datos');
        }
    }
}

// Ejecutar
testSimpleConnection();