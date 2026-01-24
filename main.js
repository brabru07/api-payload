const database = require('./database');
const apiClient = require('./apiClient');
const config = require('./config');
const readline = require('readline');
const fs = require('fs').promises;
const path = require('path');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function askQuestion(query) {
    return new Promise(resolve => {
        rl.question(query, answer => {
            resolve(answer);
        });
    });
}

async function saveRecordsToFile(records, filename = 'records_backup.json') {
    try {
        const filePath = path.join(__dirname, filename);
        await fs.writeFile(filePath, JSON.stringify(records, null, 2));
        console.log(`💾 Registros guardados en: ${filePath}`);
        return filePath;
    } catch (err) {
        console.error('❌ Error guardando archivo:', err.message);
    }
}

async function loadRecordsFromFile(filename = 'records_backup.json') {
    try {
        const filePath = path.join(__dirname, filename);
        const data = await fs.readFile(filePath, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error('❌ Error cargando archivo:', err.message);
        return null;
    }
}

async function main() {
    console.log('🚀 Iniciando prueba de API Clockguard Records');
    console.log('==========================================\n');
    
    try {
        // Conectar a la base de datos
        await database.connect();
        
        let records = [];
        let useExistingData = false;
        
        // Preguntar si usar datos existentes
        const useExisting = await askQuestion('¿Usar datos guardados anteriormente? (s/n): ');
        
        if (useExisting.toLowerCase() === 's') {
            records = await loadRecordsFromFile();
            if (records && records.length > 0) {
                console.log(`📂 Cargados ${records.length} registros desde archivo`);
                useExistingData = true;
            } else {
                console.log('⚠️  No se encontraron datos guardados, se obtendrán de la BD');
            }
        }
        
        if (!useExistingData) {
            // Obtener filtros adicionales
            const endDateInput = await askQuestion(`Fecha final (YYYY-MM-DD) [${new Date().toISOString().split('T')[0]}]: `);
            const endDate = endDateInput || new Date().toISOString().split('T')[0];
            
            // Obtener registros de la base de datos
            console.log('\n🔍 Obteniendo registros de SQL Server...');
            records = await database.getClockguardRecords({
                codOficinaList: config.filters.codOficinaList,
                userIdList: config.filters.userIdList,
                startDate: config.filters.startDate,
                endDate: endDate
            });
            
            if (records.length === 0) {
                console.log('❌ No se encontraron registros con los filtros especificados');
                await database.disconnect();
                rl.close();
                return;
            }
            
            // Mostrar ejemplo
            console.log('\n📋 Ejemplo de registro:');
            console.log(JSON.stringify(records[0], null, 2));
            
            // Preguntar si guardar los datos
            const saveData = await askQuestion('\n¿Guardar estos datos en archivo para uso futuro? (s/n): ');
            if (saveData.toLowerCase() === 's') {
                await saveRecordsToFile(records);
            }
        }
        
        // Preguntar si enviar a la API
        const sendToApi = await askQuestion('\n¿Enviar datos a la API? (s/n): ');
        
        if (sendToApi.toLowerCase() === 's') {
            // Enviar a la API
            console.log('\n📤 Enviando datos a la API...');
            const results = await apiClient.sendInBatches(config.api.businessId, records);
            
            // Mostrar resumen
            console.log('\n📊 RESULTADO DEL ENVÍO:');
            console.log('=======================');
            
            const successful = results.filter(r => r.success).length;
            const failed = results.filter(r => !r.success).length;
            
            console.log(`✅ Lotes exitosos: ${successful}/${results.length}`);
            console.log(`❌ Lotes fallidos: ${failed}/${results.length}`);
            
            if (failed > 0) {
                console.log('\n⚠️  Detalle de errores:');
                results.filter(r => !r.success).forEach(r => {
                    console.log(`  Lote ${r.batch}: ${r.error}`);
                });
            }
            
            // Guardar resultados
            const saveResults = await askQuestion('\n¿Guardar resultados del envío? (s/n): ');
            if (saveResults.toLowerCase() === 's') {
                const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
                await saveRecordsToFile(results, `api_results_${timestamp}.json`);
            }
        }
        
        console.log('\n🎯 Proceso completado!');
        
    } catch (error) {
        console.error('❌ Error en el proceso:', error.message);
    } finally {
        // Desconectar y cerrar
        await database.disconnect();
        rl.close();
    }
}

// Ejecutar si es el archivo principal
if (require.main === module) {
    main().catch(console.error);
}

module.exports = { main };