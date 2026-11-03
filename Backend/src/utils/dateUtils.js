/**
 * @file dateUtils.js
 * Utilidades de fecha y periodos sincronizadas con la zona horaria de Colombia (America/Bogota, UTC-5).
 */

export const MONTH_NAMES = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"
];

export const MONTH_NAMES_FULL = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

export function getColombiaDateString() {
  const colombiaNow = new Date().toLocaleString("en-CA", { timeZone: "America/Bogota", hour12: false });
  return colombiaNow.split(",")[0].trim(); // YYYY-MM-DD
}

/**
 * Devuelve la fecha y hora actual en Colombia (America/Bogota, UTC-5)
 * formateada como "YYYY-MM-DD HH:mm:ss" para persistencia nativa en columnas DATETIME de MySQL.
 */
export function getColombiaDateTimeString() {
  const d = new Date();
  const colombiaStr = d.toLocaleString("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });
  return colombiaStr.replace(",", "").trim();
}

/**
 * Convierte cualquier fecha, string de BD o timestamp local a formato ISO 8601 UTC estandarizado
 * reconociendo de forma determinista la zona horaria de Colombia (UTC-5) para evitar desfases de +5 horas.
 */
export function parseToIsoWithColombiaTz(input) {
  if (!input) return new Date().toISOString();
  if (input instanceof Date && !isNaN(input.getTime())) {
    return input.toISOString();
  }
  const str = String(input).trim();
  // Si ya tiene terminación 'Z' o desplazamiento explícito (+HH:mm o -HH:mm)
  if (/Z|[+-]\d{2}:\d{2}$/i.test(str)) {
    const d = new Date(str);
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  // Si es un datetime local (YYYY-MM-DD HH:mm:ss o YYYY-MM-DDTHH:mm:ss) sin zona horaria
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?/.test(str)) {
    const cleanStr = str.replace(" ", "T");
    const fullTimeStr = cleanStr.length === 16 ? cleanStr + ":00" : cleanStr.substring(0, 19);
    const d = new Date(`${fullTimeStr}-05:00`);
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  // Si es solo una fecha YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const d = new Date(`${str}T12:00:00-05:00`);
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  const d = new Date(str);
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function getWeekRange(dateStr) {
  const base = dateStr || getColombiaDateString();
  const d = new Date(base + "T12:00:00");
  const day = d.getDay(); // 0 is Sunday, 1 is Monday...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const mYear = monday.getFullYear();
  const mMonth = String(monday.getMonth() + 1).padStart(2, "0");
  const mDay = String(monday.getDate()).padStart(2, "0");

  const sYear = sunday.getFullYear();
  const sMonth = String(sunday.getMonth() + 1).padStart(2, "0");
  const sDay = String(sunday.getDate()).padStart(2, "0");

  return {
    monday: `${mYear}-${mMonth}-${mDay}`,
    sunday: `${sYear}-${sMonth}-${sDay}`
  };
}

/**
 * Genera el fragmento SQL WHERE y agrega los parámetros para filtrar por periodo y año.
 *
 * @param {string} field - Nombre del campo (ej: "v.fecha" o "fecha")
 * @param {Object} filters - { period, year, month, date, startDate, endDate }
 * @param {Array} params - Array acumulador de parámetros SQL
 * @returns {string} Fragmento SQL (ej: "AND SUBSTRING(v.fecha, 1, 4) = ?")
 */
export function buildPeriodSqlFilter(field, filters = {}, params = []) {
  const today = getColombiaDateString();
  const currentYear = today.substring(0, 4);
  const currentMonth = today.substring(5, 7);

  const {
    period = "all",
    year = "",
    month = "",
    date = "",
    startDate = "",
    endDate = ""
  } = filters;

  if (startDate && endDate) {
    params.push(startDate, endDate);
    return ` AND SUBSTRING(${field}, 1, 10) >= ? AND SUBSTRING(${field}, 1, 10) <= ?`;
  }
  if (startDate) {
    params.push(startDate);
    return ` AND SUBSTRING(${field}, 1, 10) >= ?`;
  }
  if (endDate) {
    params.push(endDate);
    return ` AND SUBSTRING(${field}, 1, 10) <= ?`;
  }

  if (period === "day") {
    const targetDate = date || today;
    params.push(targetDate);
    return ` AND SUBSTRING(${field}, 1, 10) = ?`;
  }

  if (period === "week") {
    const targetDate = date || today;
    const week = getWeekRange(targetDate);
    params.push(week.monday, week.sunday);
    return ` AND SUBSTRING(${field}, 1, 10) >= ? AND SUBSTRING(${field}, 1, 10) <= ?`;
  }

  if (period === "month") {
    const targetYear = year || currentYear;
    const targetMonth = month ? String(month).padStart(2, "0") : currentMonth;
    params.push(`${targetYear}-${targetMonth}`);
    return ` AND SUBSTRING(${field}, 1, 7) = ?`;
  }

  if (period === "year" || (year && year !== "all")) {
    const targetYear = year || currentYear;
    params.push(String(targetYear));
    let sql = ` AND SUBSTRING(${field}, 1, 4) = ?`;
    if (month && month !== "all") {
      params.push(String(month).padStart(2, "0"));
      sql += ` AND SUBSTRING(${field}, 6, 2) = ?`;
    }
    return sql;
  }

  return "";
}

/**
 * Evalúa si una fecha cumple con los filtros para MockStore / arreglos locales.
 */
export function matchesPeriodFilter(dateStr, filters = {}) {
  if (!dateStr) return false;
  const cleanDate = dateStr.includes(" ") ? dateStr.split(" ")[0] : dateStr.split("T")[0];
  const today = getColombiaDateString();
  const currentYear = today.substring(0, 4);
  const currentMonth = today.substring(5, 7);

  const {
    period = "all",
    year = "",
    month = "",
    date = "",
    startDate = "",
    endDate = ""
  } = filters;

  if (startDate && cleanDate < startDate) return false;
  if (endDate && cleanDate > endDate) return false;

  if (period === "day") {
    const targetDate = date || today;
    return cleanDate === targetDate;
  }

  if (period === "week") {
    const targetDate = date || today;
    const week = getWeekRange(targetDate);
    return cleanDate >= week.monday && cleanDate <= week.sunday;
  }

  if (period === "month") {
    const targetYear = year || currentYear;
    const targetMonth = month ? String(month).padStart(2, "0") : currentMonth;
    return cleanDate.startsWith(`${targetYear}-${targetMonth}`);
  }

  if (period === "year" || (year && year !== "all")) {
    const targetYear = year || currentYear;
    if (!cleanDate.startsWith(String(targetYear))) return false;
    if (month && month !== "all") {
      const mStr = String(month).padStart(2, "0");
      return cleanDate.substring(5, 7) === mStr;
    }
    return true;
  }

  return true;
}
