const axios = require('axios');
const config = require('./config');

class ApiClient {
    constructor() {
        this.client = axios.create({
            baseURL: config.api.url,
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.api.token}`
            }
        });
    }

    async sendClockguardRecords(businessId, records) {
        const url = `${businessId}/clockguardrecords`;
        
        try {
            const response = await this.client.post(url, records);
            return {
                success: true,
                status: response.status,
                data: response.data
            };
        } catch (error) {
            console.error('❌ Error en API:', error.message);
            return {
                success: false,
                status: error.response?.status || 500,
                error: error.response?.data || error.message
            };
        }
    }

    async sendInBatches(businessId, records, batchSize = config.filters.batchSize) {
        const batches = [];
        const results = [];
        
        // Dividir en lotes
        for (let i = 0; i < records.length; i += batchSize) {
            batches.push(records.slice(i, i + batchSize));
        }
        
        console.log(`📦 Enviando ${records.length} registros en ${batches.length} lotes`);
        
        // Enviar cada lote
        for (let i = 0; i < batches.length; i++) {
            const batch = batches[i];
            console.log(`📤 Enviando lote ${i + 1}/${batches.length} (${batch.length} registros)`);
            
            const result = await this.sendClockguardRecords(businessId, batch);
            results.push({
                batch: i + 1,
                ...result
            });
            
            // Pequeña pausa entre lotes
            if (i < batches.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }
        
        return results;
    }
}

module.exports = new ApiClient();