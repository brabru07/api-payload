function toOrquesteDTO(row) {
  return {
    employeeId: String(row.employeeId),

    // null real (no "null")
    locationId: null,

    // Regla Orquest
    clockguardType: mapClockguardType(row.recordType),

    // Hardcode solicitado
    recordType: "34",

    date: new Date(row.date).toISOString(),

    lat: 0,
    lon: 0,

    // Asegurar string
    device: String(row.device),

    zoneId: null,

    // NO enviar orquestId
    error: ""
  };
}

// Mapeo lógico según CHECKTYPE
function mapClockguardType(checkType) {
  /*
    Ajustá esta lógica si cambia la regla:
    Ejemplo común:
    IN  -> WORK
    OUT -> REST
  */
  if (checkType === "I" || checkType === "IN") {
    return "WORK";
  }

  return "REST";
}

module.exports = {
  toOrquesteDTO
};

