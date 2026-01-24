const apiClient = require('./apiClient');
const config = require('./config');

async function quickTest() {
    console.log('🧪 Prueba rápida de API');
    
    // Datos de prueba manuales
    const testRecords = [
        {
            "employeeId": "12345",
            "locationId": "COD001",
            "clockguardType": "WORK",
            "recordType": "IN",
            "date": new Date().toISOString(),
            "lat": 40.4168,
            "lon": -3.7038,
            "device": "TEST_DEVICE",
            "zoneId": "ZONE_TEST",
            "orquestId": 999999,
            "error": null
        }
    ];
    
    console.log('Enviando registro de prueba...');
    const result = await apiClient.sendClockguardRecords(config.api.businessId, testRecords);
    
    console.log('Resultado:', result);
}

// Ejecutar con: node test.js
if (require.main === module) {
    quickTest();
}