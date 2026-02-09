const { obtenerMarcaciones } = require('./repositories/marcaciones.repo');
const { enviarAOrquest } = require('./services/orqueste.service');
const db = require('./database');

async function main() {
    try {
        console.log('🚀 Iniciando proceso...');

        await db.connect();
        console.log('✅ DB conectada');

        const marcaciones = await obtenerMarcaciones();
        console.log(`📊 Registros obtenidos: ${marcaciones.length}`);

        if (marcaciones.length === 0) {
            console.log('⚠️ No hay marcaciones para enviar');
            return;
        }

        console.log('🧪 Primer registro transformado:');
        console.log(marcaciones[0]);

        await enviarAOrquest(marcaciones);

    } catch (err) {
        console.error('❌ Error:', err.message);
    } finally {
        if (db.pool) {
            await db.pool.close();
            console.log('🔌 Conexión cerrada');
        }
    }
}

main();