function mapClockguardTypeFromCheckType() {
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