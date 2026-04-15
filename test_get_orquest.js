require('dotenv').config();
const axios = require('axios');

async function testGet() {
  const baseUrl = process.env.ORQUEST_BASE_URL || "https://api-test.orquest.es";
  const serviceId = "S_000040"; // We know locationId '40' exists
  const from = "2026-03-01";
  const to = "2026-03-28";
  
  const url = `${baseUrl}/api/api/v2/businesses/${process.env.ORQUEST_BUSINESS_ID}/services/${serviceId}/clockguards?from=${from}&to=${to}`;
  
  const headers = {
    Authorization: `Bearer ${process.env.ORQUEST_API_KEY_TEST}`,
    "Content-Type": "application/json",
    Accept: "*/*"
  };
  
  try {
    console.log(`GET ${url}`);
    const response = await axios.get(url, { headers });
    console.log("Status:", response.status);
    console.log("Data count:", response.data.length);
    if (response.data.length > 0) {
      console.log("First item sample:", JSON.stringify(response.data[0], null, 2));
    } else {
        console.log("No data returned.");
    }
  } catch (err) {
    if (err.response) {
      console.error("Error Status:", err.response.status);
      console.error("Error Data:", err.response.data);
    } else {
      console.error("Error:", err.message);
    }
  }
}

testGet();
