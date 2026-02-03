function toOrquesteDTO(row) {
  return {
    employeeId: String(row.employeeId),
    locationId: String(row.locationId),
    clockguardType: String(row.clockguardType),
    recordType: String(row.recordType),
    date: new Date(row.date).toISOString(),
    lat: Number(row.lat),
    lon: Number(row.lon),
    device: String(row.device),
    zoneId: row.zoneId ? String(row.zoneId) : null,
    orquestId: Number(row.orquestId),
    error: ""
  };
}

module.exports = {
  toOrquesteDTO
};
