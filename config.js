require('dotenv').config();

const config = {
    database: {
        server: process.env.DB_SERVER || 'localhost',
        database: process.env.DB_DATABASE || 'ClockGuardDB',
        port: parseInt(process.env.DB_PORT, 10) || 1433,
        user: process.env.DB_USER || undefined,
        password: process.env.DB_PASSWORD || undefined,
        options: {
            encrypt: process.env.DB_ENCRYPT === 'true',
            trustServerCertificate: true
        }
    },
    api: {
        url: process.env.API_URL || 'http://localhost:3000/api/vl/import/business',
        token: process.env.API_TOKEN || '',
        businessId: process.env.BUSINESS_ID || '123'
    },
    filters: {
        codOficinaList: process.env.COD_OFICINA_LIST
            ? process.env.COD_OFICINA_LIST.split(',').map(c => c.trim())
            : ['COD001'],
        userIdList: process.env.USERID_LIST
            ? process.env.USERID_LIST.split(',').map(u => u.trim())
            : ['USER001'],
        startDate: process.env.START_DATE || '2024-01-01',
        tableName: process.env.DB_TABLE_NAME || 'CHECKINOUT',
        batchSize: parseInt(process.env.BATCH_SIZE, 10) || 100
    }
};

console.log('🔧 Configuración cargada:');
console.log(`   Servidor: ${config.database.server}`);
console.log(`   Base: ${config.database.database}`);
console.log(`   Auth: ${config.database.user ? 'SQL' : 'Windows'}`);

module.exports = config;
