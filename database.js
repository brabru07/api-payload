const sql = require('mssql');
const config = require('./config');

class Database {
    constructor() {
        this.pool = null;
    }

    async connect() {
        try {
            // Configuración de conexión dinámica
            const dbConfig = {
                server: config.database.server,
                database: config.database.database,
                port: config.database.port,
                options: {
                    encrypt: config.database.options.encrypt,
                    trustServerCertificate: config.database.options.trustServerCertificate,
                    enableArithAbort: true
                }
            };

            // Si hay usuario y contraseña, usar SQL Server Authentication
            if (config.database.user && config.database.password) {
                dbConfig.user = config.database.user;
                dbConfig.password = config.database.password;
            } else {
                // Si no, usar Windows Authentication
                dbConfig.options.trustedConnection = true;
            }

            console.log('🔗 Intentando conectar a SQL Server...');
            console.log(`   Servidor: ${dbConfig.server}`);
            console.log(`   Base de datos: ${dbConfig.database}`);
            console.log(`   Autenticación: ${dbConfig.user ? 'SQL Server' : 'Windows'}`);

            this.pool = await sql.connect(dbConfig);
            console.log('✅ Conectado a SQL Server');
            
            // Verificar versión de SQL Server
            const versionResult = await this.pool.request().query('SELECT @@VERSION as version');
            console.log('📋 Información del servidor:');
            console.log(versionResult.recordset[0].version.substring(0, 100) + '...');
            
            return this.pool;
        } catch (err) {
            console.error('❌ Error conectando a SQL Server:', err.message);
            
            // Mensajes de error más descriptivos
            if (err.code === 'ELOGIN') {
                console.error('\n💡 Posibles soluciones:');
                console.error('1. Verifica que SQL Server esté corriendo');
                console.error('2. Asegúrate de que el nombre del servidor es correcto');
                console.error('3. Si usas SQL Server Express, prueba con: localhost\\SQLEXPRESS');
                console.error('4. Para Windows Auth, asegúrate de tener permisos');
                console.error('5. Verifica que el puerto 1433 esté abierto');
            }
            
            throw err;
        }
    }

    async disconnect() {
        try {
            if (this.pool) {
                await this.pool.close();
                console.log('🔌 Desconectado de SQL Server');
            }
        } catch (err) {
            console.error('Error desconectando:', err.message);
        }
    }

    async getDatabaseTables() {
        try {
            const query = `
                SELECT 
                    TABLE_SCHEMA as schemaName,
                    TABLE_NAME as tableName
                FROM INFORMATION_SCHEMA.TABLES
                WHERE TABLE_TYPE = 'BASE TABLE'
                ORDER BY TABLE_SCHEMA, TABLE_NAME
            `;

            const result = await this.pool.request().query(query);
            return result.recordset;
        } catch (err) {
            console.error('Error obteniendo tablas:', err.message);
            return [];
        }
    }

    async findClockguardTables() {
        try {
            const query = `
                SELECT 
                    TABLE_SCHEMA as schemaName,
                    TABLE_NAME as tableName,
                    COLUMN_NAME as columnName,
                    DATA_TYPE as dataType
                FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_NAME LIKE '%marca%' 
                   OR TABLE_NAME LIKE '%asist%'
                   OR TABLE_NAME LIKE '%check%'
                   OR TABLE_NAME LIKE '%time%'
                   OR TABLE_NAME LIKE '%attendance%'
                   OR TABLE_NAME LIKE '%registro%'
                ORDER BY TABLE_NAME, ORDINAL_POSITION
            `;

            const result = await this.pool.request().query(query);
            
            // Agrupar por tabla
            const tables = {};
            result.recordset.forEach(row => {
                if (!tables[row.tableName]) {
                    tables[row.tableName] = {
                        schema: row.schemaName,
                        columns: []
                    };
                }
                tables[row.tableName].columns.push({
                    name: row.columnName,
                    type: row.dataType
                });
            });

            return tables;
        } catch (err) {
            console.error('Error buscando tablas:', err.message);
            return {};
        }
    }

    async getClockguardRecords(filters) {
        try {
            const { 
                codOficinaList, 
                userIdList, 
                startDate, 
                endDate,
                tableName = 'tu_tabla_marcaciones'  // Puedes cambiar el nombre por defecto
            } = filters;
            
            // Validar parámetros
            if (!codOficinaList || codOficinaList.length === 0) {
                throw new Error('Debe proporcionar al menos un código de oficina');
            }
            
            if (!userIdList || userIdList.length === 0) {
                throw new Error('Debe proporcionar al menos un userid');
            }
            
            // Crear listas formateadas para la consulta SQL (evitar SQL injection)
            const codOficinaStr = codOficinaList.map(cod => `'${cod.replace(/'/g, "''")}'`).join(',');
            const userIdStr = userIdList.map(id => `'${id.replace(/'/g, "''")}'`).join(',');
            
            // Primero, verificar si la tabla existe y tiene las columnas necesarias
            const tableCheckQuery = `
                SELECT 
                    COLUMN_NAME
                FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_NAME = '${tableName.replace(/'/g, "''")}'
                    AND COLUMN_NAME IN ('userid', 'codoficina', 'checktime', 'status')
            `;
            
            const tableCheck = await this.pool.request().query(tableCheckQuery);
            
            if (tableCheck.recordset.length < 4) {
                console.warn(`⚠️  La tabla ${tableName} no tiene todas las columnas necesarias`);
                console.warn('   Columnas encontradas:', tableCheck.recordset.map(r => r.COLUMN_NAME).join(', '));
                
                // Buscar tablas alternativas
                const altTables = await this.findClockguardTables();
                console.log('\n🔍 Tablas alternativas encontradas:');
                Object.keys(altTables).forEach(table => {
                    console.log(`   - ${altTables[table].schema}.${table}`);
                });
                
                throw new Error(`La tabla ${tableName} no tiene la estructura esperada`);
            }
            
            console.log(`📋 Consultando datos de la tabla: ${tableName}`);
            console.log(`   Códigos de oficina: ${codOficinaList.join(', ')}`);
            console.log(`   Usuarios: ${userIdList.join(', ')}`);
            console.log(`   Fecha inicio: ${startDate}`);
            console.log(`   Fecha fin: ${endDate || 'actual'}`);
            
            const query = `
                SELECT 
                    userid AS employeeId,
                    codoficina AS locationId,
                    'WORK' AS clockguardType,
                    CASE 
                        WHEN UPPER(status) = 'IN' THEN 'IN'
                        WHEN UPPER(status) = 'OUT' THEN 'OUT'
                        WHEN UPPER(status) = 'ENTRADA' THEN 'IN'
                        WHEN UPPER(status) = 'SALIDA' THEN 'OUT'
                        ELSE 'WORK' 
                    END AS recordType,
                    CONVERT(varchar, checktime, 127) AS date,
                    ISNULL(lat, 0.0) AS lat,
                    ISNULL(lon, 0.0) AS lon,
                    'DEVICE_' + CAST(userid AS varchar) AS device,
                    'ZONE_' + codoficina AS zoneId,
                    ROW_NUMBER() OVER (ORDER BY checktime) AS orquestId,
                    NULL AS error
                FROM ${tableName}
                WHERE codoficina IN (${codOficinaStr})
                    AND userid IN (${userIdStr})
                    AND checktime BETWEEN @startDate AND @endDate
                    AND status IS NOT NULL
                ORDER BY userid, checktime
            `;

            const request = this.pool.request();
            request.input('startDate', sql.DateTime, new Date(startDate));
            request.input('endDate', sql.DateTime, new Date(endDate || new Date()));

            console.log('⏳ Ejecutando consulta...');
            const result = await request.query(query);
            
            // Convertir tipos de datos
            const records = result.recordset.map(record => ({
                employeeId: String(record.employeeId || ''),
                locationId: String(record.locationId || ''),
                clockguardType: 'WORK',
                recordType: record.recordType || 'WORK',
                date: record.date ? new Date(record.date).toISOString() : new Date().toISOString(),
                lat: parseFloat(record.lat) || 0.0,
                lon: parseFloat(record.lon) || 0.0,
                device: record.device || `DEVICE_${record.employeeId}`,
                zoneId: record.zoneId || `ZONE_${record.locationId}`,
                orquestId: parseInt(record.orquestId) || 1,
                error: null
            }));

            console.log(`📊 Se encontraron ${records.length} registros`);
            
            // Mostrar estadísticas
            if (records.length > 0) {
                const uniqueUsers = [...new Set(records.map(r => r.employeeId))];
                const uniqueLocations = [...new Set(records.map(r => r.locationId))];
                const recordTypes = records.reduce((acc, r) => {
                    acc[r.recordType] = (acc[r.recordType] || 0) + 1;
                    return acc;
                }, {});
                
                console.log(`   👥 Usuarios únicos: ${uniqueUsers.length}`);
                console.log(`   🏢 Ubicaciones únicas: ${uniqueLocations.length}`);
                console.log(`   📈 Tipos de registro:`, recordTypes);
                
                // Mostrar un ejemplo
                console.log('\n📄 Ejemplo de registro transformado:');
                console.log(JSON.stringify(records[0], null, 2));
            }
            
            return records;
        } catch (err) {
            console.error('❌ Error en consulta SQL:', err.message);
            console.error('   Consulta fallida');
            
            // Si es error de tabla no encontrada, mostrar sugerencias
            if (err.message.includes('Invalid object name')) {
                console.log('\n💡 Sugerencias:');
                console.log('1. Verifica el nombre de la tabla en tu base de datos');
                console.log('2. Ejecuta este comando para ver las tablas disponibles:');
                console.log('   await database.getDatabaseTables()');
                console.log('3. Usa findClockguardTables() para buscar tablas relacionadas');
            }
            
            throw err;
        }
    }

    async testConnection() {
        try {
            const result = await this.pool.request().query('SELECT 1 as test');
            return result.recordset[0].test === 1;
        } catch (err) {
            console.error('Error en test de conexión:', err.message);
            return false;
        }
    }
}

module.exports = new Database();