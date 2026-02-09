function mapClockguardTypeFromCheckType(checkType) {
  // Regla acordada con Orquest
  // O = REST
  // I = WORK
  if (checkType === "O") return "REST";
  if (checkType === "I") return "WORK";
  return "WORK";
}

function mapRecordType(checkType) {
  // Entrada / salida
  if (checkType === "I") return "IN";
  if (checkType === "O") return "OUT";
  return "IN";
}

module.exports = {
  mapClockguardTypeFromCheckType,
  mapRecordType
};