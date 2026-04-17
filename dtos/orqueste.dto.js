function mapClockguardTypeFromCheckType() {
  return "WORK";
}

function mapRecordType(checkType) {
  // Normaliza múltiples representaciones posibles desde BD/UI:
  // I/O, IN/OUT, 1/0, true/false.
  const normalizado = String(checkType ?? "").trim().toUpperCase();

  if (["I", "IN", "1", "TRUE"].includes(normalizado)) return "IN";
  if (["O", "OUT", "0", "FALSE"].includes(normalizado)) return "OUT";

  if (checkType === 1 || checkType === true) return "IN";
  if (checkType === 0 || checkType === false) return "OUT";

  return "IN";
}

module.exports = {
  mapClockguardTypeFromCheckType,
  mapRecordType
};