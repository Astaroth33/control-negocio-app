/**
 * Convierte un texto ingresado por el usuario (ej. "15.50" o "15,50")
 * a centavos enteros (1550). Devuelve null si el formato no es válido.
 */
export function pesosACentavos(texto: string): number | null {
  const limpio = texto.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) {
    return null;
  }

  const valor = Number(limpio);
  if (!Number.isFinite(valor) || valor < 0) {
    return null;
  }

  return Math.round(valor * 100);
}

/**
 * Formatea un monto guardado en centavos (ej. 1550 -> "$15.50", -500 -> "-$5.00").
 */
export function formatearMoneda(centavos: number): string {
  const esNegativo = centavos < 0;
  const absoluto = Math.abs(centavos) / 100;
  const [entero, decimales] = absoluto.toFixed(2).split(".");
  const enteroConComas = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  return `${esNegativo ? "-" : ""}$${enteroConComas}.${decimales}`;
}

/**
 * Convierte centavos a texto editable para inputs (ej. 1550 -> "15.50").
 */
export function centavosATextoInput(centavos: number): string {
  return (centavos / 100).toFixed(2);
}

/**
 * Devuelve la fecha local del dispositivo en formato YYYY-MM-DD.
 * Evita usar toISOString(), que convierte a UTC y puede adelantar el día por la noche.
 */
export function obtenerFechaLocal(fecha: Date = new Date()): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

/**
 * Devuelve fecha y hora local legible (YYYY-MM-DD HH:mm:ss).
 */
export function obtenerFechaHoraLocal(fecha: Date = new Date()): string {
  const fechaBase = obtenerFechaLocal(fecha);
  const horas = String(fecha.getHours()).padStart(2, "0");
  const minutos = String(fecha.getMinutes()).padStart(2, "0");
  const segundos = String(fecha.getSeconds()).padStart(2, "0");
  return `${fechaBase} ${horas}:${minutos}:${segundos}`;
}

const MESES_CORTOS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
] as const;

/**
 * Suma o resta días a una fecha local YYYY-MM-DD usando hora local del dispositivo
 * para evitar desfases de zona horaria (UTC).
 */
export function sumarDiasAFechaLocal(fechaLocal: string, dias: number): string {
  const [anio = 2000, mes = 1, dia = 1] = fechaLocal.split("-").map(Number);
  const fecha = new Date(anio, mes - 1, dia + dias);
  return obtenerFechaLocal(fecha);
}

/**
 * Devuelve una etiqueta legible para el selector de día ("Hoy", "Ayer" o "27 dic 2026").
 */
export function formatearFechaLegible(fechaLocal: string): string {
  const hoy = obtenerFechaLocal();
  if (fechaLocal === hoy) {
    return "Hoy";
  }

  const ayer = sumarDiasAFechaLocal(hoy, -1);
  if (fechaLocal === ayer) {
    return "Ayer";
  }

  const [anio = 2000, mes = 1, dia = 1] = fechaLocal.split("-").map(Number);
  const nombreMes = MESES_CORTOS[mes - 1] ?? "";
  return `${dia} ${nombreMes} ${anio}`;
}

/**
 * Extrae la hora en formato HH:mm desde una cadena "YYYY-MM-DD HH:mm:ss".
 */
export function extraerHoraCorta(fechaHoraLocal: string): string {
  const partes = fechaHoraLocal.split(" ");
  return partes[1]?.slice(0, 5) ?? "";
}