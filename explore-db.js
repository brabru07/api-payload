const database = require('./database');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

async function exploreDatabase() {
    console.log('🔍 Explorador de base de datos SQL Server\n');
    
    try {
        console.log('⏳ Conectando a la base de datos...');
        await database.connect();
        
        console.log('\n1. 📋 Listar todas las tablas:');
        const tables = await database.getDatabaseTables();
        console.log(`   Total tablas: ${tables.length}`);
        
        if (tables.length > 0) {
            tables.slice(0, 15).forEach(table => {
                console.log(`   - ${table.schemaName}.${table.tableName}`);
            });
            if (tables.length > 15) {
                console.log(`   ... y ${tables.length - 15} más`);
            }
        } else {
            console.log('   No se encontraron tablas');
        }
        
        console.log('\n2. 🔎 Buscar tablas de marcaciones:');
        const clockguardTables = await database.findClockguardTables();
        const tableNames = Object.keys(clockguardTables);
        console.log(`   Tablas encontradas: ${tableNames.length}`);
        
        if (tableNames.length > 0) {
            tableNames.forEach(tableName => {
                console.log(`\n   📊 Tabla: ${clockguardTables[tableName].schema}.${tableName}`);
                const table = clockguardTables[tableName];
                
                // Mostrar columnas relevantes
                const relevantColumns = table.columns.filter(col => 
                    col.name.toLowerCase().includes('user') ||
                    col.name.toLowerCase().includes('cod') ||
                    col.name.toLowerCase().includes('check') ||
                    col.name.toLowerCase().includes('time') ||
                    col.name.toLowerCase().includes('status') ||
                    col.name.toLowerCase().includes('fecha') ||
                    col.name.toLowerCase().includes('hora')
                );
                
                if (relevantColumns.length > 0) {
                    console.log('   Columnas relevantes:');
                    relevantColumns.forEach(column => {
                        console.log(`      - ${column.name} (${column.type})`);
                    });
                }
                
                // Mostrar todas las columnas si hay pocas
                if (table.columns.length <= 8) {
                    console.log('   Todas las columnas:');
                    table.columns.forEach(column => {
                        console.log(`      - ${column.name} (${column.type})`);
                    });
                } else {
                    console.log(`   Total columnas: ${table.columns.length}`);
                }
            });
            
            console.log('\n💡 Sugerencia: Copia el nombre de la tabla más adecuada');
            console.log('   y actualiza la variable DB_TABLE_NAME en tu archivo .env');
            
            // Preguntar al usuario
            rl.question('\n¿Quieres ver una vista previa de los datos de alguna tabla? (s/n): ', async (answer) => {
                if (answer.toLowerCase() === 's') {
                    rl.question('Escribe el nombre de la tabla (ej: CHECKINOUT): ', async (tableName) => {
                        try {
                            console.log(`\n📊 Vista previa de la tabla ${tableName}:`);
                            const query = `SELECT TOP 5 * FROM ${tableName}`;
                            const result = await database.pool.request().query(query);
                            
                            if (result.recordset.length > 0) {
                                console.log('Primeras 5 filas:');
                                console.log('Columnas:', Object.keys(result.recordset[0]).join(', '));
                                
                                result.recordset.forEach((row, index) => {
                                    console.log(`\nFila ${index + 1}:`);
                                    Object.keys(row).forEach(key => {
                                        console.log(`   ${key}: ${row[key]}`);
                                    });
                                });
                            } else {
                                console.log('La tabla está vacía');
                            }
                        } catch (error) {
                            console.error(`❌ Error al consultar la tabla ${tableName}:`, error.message);
                        }
                        
                        // Prueba de conexión
                        const isConnected = await database.testConnection();
                        console.log(`\n3. ✅ Test de conexión: ${isConnected ? 'OK' : 'FAILED'}`);
                        
                        await database.disconnect();
                        rl.close();
                    });
                } else {
                    // Prueba de conexión
                    const isConnected = await database.testConnection();
                    console.log(`\n3. ✅ Test de conexión: ${isConnected ? 'OK' : 'FAILED'}`);
                    
                    await database.disconnect();
                    rl.close();
                }
            });
        } else {
            console.log('   No se encontraron tablas relacionadas con marcaciones');
            
            // Prueba de conexión
            const isConnected = await database.testConnection();
            console.log(`\n3. ✅ Test de conexión: ${isConnected ? 'OK' : 'FAILED'}`);
            
            await database.disconnect();
            rl.close();
        }
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        
        // Mostrar ayuda específica
        if (error.message.includes('Cannot open database')) {
            console.log('\n💡 Posibles soluciones:');
            console.log('1. Verifica el nombre de la base de datos en DB_DATABASE');
            console.log('2. Asegúrate de que la base de datos existe');
            console.log('3. Prueba conectarte primero a la base de datos "master"');
        } else if (error.message.includes('Login failed')) {
            console.log('\n💡 Posibles soluciones:');
            console.log('1. Verifica usuario y contraseña');
            console.log('2. Para Windows Auth, deja DB_USER y DB_PASSWORD vacíos');
            console.log('3. Prueba con "trustedConnection: true" en la configuración');
        }
        
        await database.disconnect();
        rl.close();
    }
}

// Si es el archivo principal, ejecutar
if (require.main === module) {
    exploreDatabase().catch(console.error);
}

module.exports = { exploreDatabase };