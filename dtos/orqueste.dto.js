function toOrquesteDTO(row) {
  let tipo;
  if (row.recordType === "I") tipo = "IN";
  else if (row.recordType === "O") tipo = "OUT";
  else tipo = "IN"; // fallback por seguridad

  return {
    employeeId: String(row.employeeId),
    locationId: String(row.locationId),
    clockguardType: String(row.clockguardType),
    recordType: tipo,
    date: new Date(row.date).toISOString(),
    lat: Number(row.lat),
    lon: Number(row.lon),
    device: String(row.device),
    zoneId: row.zoneId ? String(row.zoneId) : null,
    orquestId: 0, // TEST siempre 0
    error: ""
  };
}

module.exports = {
  toOrquesteDTO
};

