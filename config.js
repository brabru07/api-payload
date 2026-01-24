require('dotenv').config();

const config = {
    database: {
        server: process.env.DB_SERVER || 'localhost',
        database: process.env.DB_DATABASE || 'master',
        user: process.env.DB_USER || '',
        password: process.env.DB_PASSWORD || '',
        port: parseInt(process.env.DB_PORT) || 1433,
        options: {
            encrypt: process.env.DB_ENCRYPT === 'true' || false,
            trustServerCertificate: process.env.DB_TRUST_CERT === 'true' || true,
            trustedConnection: true  // <-- Esto es lo importante para Windows Auth
        }
    },
    api: {
        url: process.env.API_URL || 'http://localhost:3000/api/vl/import/business',
        token: process.env.API_TOKEN || '',
        businessId: process.env.BUSINESS_ID || '123'
    },
    filters: {
        codOficinaList: process.env.COD_OFICINA_LIST ? 
            process.env.COD_OFICINA_LIST.split(',').map(cod => cod.trim()) : 
            ['COD001', 'COD002'],
        userIdList: process.env.USERID_LIST ? 
            process.env.USERID_LIST.split(',').map(id => id.trim()) : 
            ['USER001', 'USER002'],
        startDate: process.env.START_DATE || '2024-01-01',
        tableName: process.env.DB_TABLE_NAME || 'CHECKINOUT',
        batchSize: parseInt(process.env.BATCH_SIZE) || 100
    }
};

// Validar configuración
console.log('🔧 Configuración cargada desde .env:');
console.log(`   Servidor BD: ${config.database.server}`);
console.log(`   Base de datos: ${config.database.database}`);
console.log(`   Windows Auth: ${!config.database.user ? 'SÍ' : 'NO'}`);
console.log(`   Tabla: ${config.filters.tableName}`);

module.exports = config;