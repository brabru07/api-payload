// dtos/orqueste.dto.js

function mapClockguardTypeFromCheckType(checkType) {
  // Regla acordada:
  // O = WORK
  // I = REST
  if (checkType === "O") return "WORK";
  if (checkType === "I") return "REST";
  return "WORK"; // fallback seguro
}

function mapRecordType(raw) {
  // CHECKTYPE también define IN / OUT
  if (raw === "I") return "IN";
  if (raw === "O") return "OUT";
  return "IN"; // fallback seguro
}

function toOrquesteDTO(row) {
  return {
    employeeId: String(row.employeeId),
    locationId: Number(row.locationId), // 34
    clockguardType: mapClockguardTypeFromCheckType(row.recordType),
    recordType: mapRecordType(row.recordType),
    date: new Date(row.date).toISOString(),
    lat: Number(row.lat),
    lon: Number(row.lon),
    device: String(row.device),
    zoneId: row.zoneId ? String(row.zoneId) : null,
    orquestId: 0, // Orquest lo genera
    error: ""
  };
}

module.exports = {
  toOrquesteDTO
};
