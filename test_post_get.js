require('dotenv').config();
const axios = require('axios');

async function testPostAndGet() {
  const baseUrl = "https://api-test.orquest.es";
  const urlPost = `${baseUrl}/api/api/v1/import/business/${process.env.ORQUEST_BUSINESS_ID}/clockguardrecords`;
  
  const headers = {
    Authorization: `Bearer ${process.env.ORQUEST_API_KEY_TEST}`,
    "Content-Type": "application/json",
    Accept: "*/*"
  };
  
  // Create a unique time
  const dateStr = new Date().toISOString().substring(0, 19) + "Z";
  const payload = [
    {
      employeeId: "TEST_EMP_06",
      locationId: "06",
      clockguardType: "WORK",
      recordType: "IN",
      date: dateStr,
      lat: 0,
      lon: 0,
      device: "TEST"
    }
  ];

  try {
    console.log("POSTing a new record...");
    await axios.post(urlPost, payload, { headers });
    console.log("POST successful.");

    // wait a second for indexing
    await new Promise(r => setTimeout(r, 2000));

    // Now GET the records for S_000006
    const fromDate = new Date().toISOString().substring(0, 10);
    const urlGet = `${baseUrl}/api/api/v2/businesses/${process.env.ORQUEST_BUSINESS_ID}/services/S_000006/clockguards?from=${fromDate}&to=${fromDate}`;
    
    console.log(`GET ${urlGet}`);
    const resGet = await axios.get(urlGet, { headers });
    console.log("GET Response:", JSON.stringify(resGet.data, null, 2));

  } catch(error) {
    if (error.response) {
      console.log("Error Status:", error.response.status);
      console.log("Error Data:", JSON.stringify(error.response.data, null, 2));
    } else {
      console.log("Error:", error.message);
    }
  }
}

testPostAndGet();
