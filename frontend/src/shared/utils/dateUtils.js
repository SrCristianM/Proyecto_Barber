/**
 * Utilidades para manejo seguro de fechas en hora local.
 * Evita el desfase de zona horaria provocado por toISOString() que convierte a UTC.
 */

/**
 * Obtiene la fecha en formato YYYY-MM-DD usando la zona horaria LOCAL del navegador/sistema.
 * @param {Date|string|number} [date=new Date()]
 * @returns {string} Fecha local en formato "YYYY-MM-DD"
 */
export function getLocalDateString(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Parsea un string "YYYY-MM-DD" a un objeto Date en hora local a medio día (12:00:00).
 * Usar las 12:00 evita que cambios de horario de verano o redondeos desplacen el día.
 * @param {string|Date} isoDate
 * @returns {Date}
 */
export function parseLocalDate(isoDate) {
  if (!isoDate) return new Date();
  if (isoDate instanceof Date) return isoDate;
  const str = String(isoDate).split("T")[0];
  const parts = str.split("-");
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    return new Date(year, month, day, 12, 0, 0);
  }
  return new Date(isoDate);
}

/**
 * Suma o resta días a una fecha en formato "YYYY-MM-DD" de manera segura en hora local.
 * @param {string} isoDate "YYYY-MM-DD"
 * @param {number} n Número de días a sumar (o restar si es negativo)
 * @returns {string} "YYYY-MM-DD"
 */
export function addDays(isoDate, n) {
  const d = parseLocalDate(isoDate);
  d.setDate(d.getDate() + n);
  return getLocalDateString(d);
}

/**
 * Formatea una fecha "YYYY-MM-DD" a formato legible en español (ej. "miércoles, 7 de octubre de 2026").
 * @param {string|Date} isoDate
 * @returns {string}
 */
export function formatDateDisplay(isoDate) {
  if (!isoDate) return "";
  const d = parseLocalDate(isoDate);
  return d.toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

/**
 * Obtiene la marca de tiempo actual en formato "YYYY-MM-DD HH:mm:ss" en hora local.
 * @returns {string}
 */
export function getNowLocalDateTimeString() {
  const d = new Date();
  const date = getLocalDateString(d);
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const seconds = String(d.getSeconds()).padStart(2, "0");
  return `${date} ${hours}:${minutes}:${seconds}`;
}

/**
 * Obtiene la fecha actual en formato YYYY-MM-DD en la zona horaria de Colombia.
 */
export function getColombiaDateString() {
  const colombiaNow = new Date().toLocaleString("en-CA", { timeZone: "America/Bogota", hour12: false });
  return colombiaNow.split(",")[0].trim();
}

/**
 * Calcula el rango lunes-domingo para una fecha determinada.
 */
export function getWeekRange(dateStr) {
  const base = dateStr || getColombiaDateString();
  const d = new Date(base + "T12:00:00");
  const day = d.getDay();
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
 * Evalúa si una fecha cumple con un filtro de periodo (day, week, month, year, all).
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
      const targetMonth = String(month).padStart(2, "0");
      return cleanDate.substring(5, 7) === targetMonth;
    }
    return true;
  }

  return true;
}
