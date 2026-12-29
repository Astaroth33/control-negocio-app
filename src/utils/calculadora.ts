export interface ResultadoMetodo {
  /** Precio sugerido de venta en centavos */
  precioSugeridoCentavos: number;
  /** Ganancia neta por pieza en centavos */
  gananciaCentavos: number;
  /** Porcentaje equivalente bajo el método contrario (para comparar) */
  porcentajeEquivalente: number;
}

export interface ResultadoCalculadora {
  /** Ganancia calculada sobre el costo: Costo * (1 + % / 100) */
  markup: ResultadoMetodo;
  /** Margen calculado sobre la venta: Costo / (1 - % / 100). Es null si % >= 100 */
  margen: ResultadoMetodo | null;
}

/**
 * Convierte un texto de porcentaje (ej. "30" o "25.5") a número positivo.
 * Devuelve null si el formato no es válido o es menor o igual a 0.
 */
export function textoAPorcentaje(texto: string): number | null {
  const limpio = texto.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) {
    return null;
  }

  const valor = Number(limpio);
  if (!Number.isFinite(valor) || valor <= 0 || valor > 10000) {
    return null;
  }

  return valor;
}

/**
 * Calcula en paralelo ambos precios sugeridos a partir del costo en centavos y el porcentaje deseado.
 */
export function calcularPreciosSugeridos(
  costoCentavos: number,
  porcentaje: number
): ResultadoCalculadora {
  const precioMarkup = Math.round(costoCentavos * (1 + porcentaje / 100));
  const gananciaMarkup = precioMarkup - costoCentavos;
  const margenReal =
    precioMarkup > 0 ? (gananciaMarkup / precioMarkup) * 100 : 0;

  let margen: ResultadoMetodo | null = null;

  if (porcentaje < 100) {
    const precioMargen = Math.round(costoCentavos / (1 - porcentaje / 100));
    const gananciaMargen = precioMargen - costoCentavos;
    const markupEquivalente =
      costoCentavos > 0 ? (gananciaMargen / costoCentavos) * 100 : 0;

    margen = {
      precioSugeridoCentavos: precioMargen,
      gananciaCentavos: gananciaMargen,
      porcentajeEquivalente: markupEquivalente,
    };
  }

  return {
    markup: {
      precioSugeridoCentavos: precioMarkup,
      gananciaCentavos: gananciaMarkup,
      porcentajeEquivalente: margenReal,
    },
    margen,
  };
}

/**
 * Formatea un porcentaje con máximo 1 decimal limpio (ej. 30 -> "30%", 23.08 -> "23.1%").
 */
export function formatearPorcentaje(valor: number): string {
  const redondeado = Math.round(valor * 10) / 10;
  return `${redondeado}%`;
}