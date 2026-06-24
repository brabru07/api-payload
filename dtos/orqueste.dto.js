const SERVICE_ID_TO_CODOFICINA = {
  S_000044: "ABA",
  S_000047: "AGA",
  S_000006: "AVI",
  S_000050: "CAA",
  S_000014: "CDE",
  S_000034: "COV",
  S_000033: "ECA",
  S_000022: "ESP",
  S_000040: "FDM",
  S_000045: "FLX",
  S_000039: "GAL",
  S_000046: "ITA",
  S_000041: "JKY",
  S_000029: "LAM",
  S_000048: "LIM",
  S_000042: "LUQ",
  S_000012: "MCL",
  S_000035: "MRA",
  S_000016: "MUL",
  S_000049: "NBY",
  S_000024: "PDO",
  S_000028: "PDP",
  S_000037: "PJC",
  S_000043: "RCA",
  S_000007: "SAJ",
  S_000026: "SAN",
  S_000010: "SUP",
  S_000051: "CHI",
  S_000052: "ELI",
  S_000053: "FCE",
};

function mapCodoficinaFromServiceId(serviceId) {
  if (!serviceId) return null;
  return SERVICE_ID_TO_CODOFICINA[String(serviceId).trim()] ?? null;
}

function mapClockguardTypeFromCheckType() {
  return "WORK";
}

/** Normaliza un registro de GET .../services/{serviceId}/clockguards (importer.orquest.es). */
function mapClockguardExterno(item, serviceId) {
  if (!item || typeof item !== "object") return null;

  const productId = item.productId ?? serviceId ?? null;

  return {
    employeeId: item.employeeId ?? null,
    productId,
    locationId: item.locationId ?? null,
    zoneId: item.zoneId ?? null,
    type: item.type ?? null,
    checkIn: item.checkIn ?? null,
    deviceIn: item.deviceIn ?? null,
    checkOut: item.checkOut ?? null,
    deviceOut: item.deviceOut ?? null,
    orquestId: item.orquestId ?? item.id ?? null,
    status: "Ok",
    codmotmod: "NM",
    codoficina: mapCodoficinaFromServiceId(productId),
  };
}

function mapRecordType(checkType) {
  const normalizado = String(checkType ?? "").trim().toUpperCase();

  if (["I", "IN", "1", "TRUE"].includes(normalizado)) return "IN";
  if (["O", "OUT", "0", "FALSE"].includes(normalizado)) return "OUT";

  if (checkType === 1 || checkType === true) return "IN";
  if (checkType === 0 || checkType === false) return "OUT";

  return "IN";
}

module.exports = {
  mapClockguardTypeFromCheckType,
  mapRecordType,
  mapClockguardExterno,
  mapCodoficinaFromServiceId,
  SERVICE_ID_TO_CODOFICINA,
};
