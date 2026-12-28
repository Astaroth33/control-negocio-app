export interface Producto {
  id: number;
  nombre: string;
  stock_actual: number;
  /** Guardado en centavos (ej. $15.50 = 1550) */
  precio_costo: number;
  /** Guardado en centavos (ej. $25.00 = 2500) */
  precio_esperado: number;
  /** 1 = activo en catálogo, 0 = eliminado lógicamente */
  activo: number;
  creado_en: string;
}

export interface Venta {
  id: number;
  producto_id: number;
  cantidad: number;
  /** Copia congelada del costo al momento de vender (en centavos) */
  precio_costo_momento: number;
  /** Copia congelada del precio esperado al momento de vender (en centavos) */
  precio_esperado_momento: number;
  /** Precio real al que se vendió cada unidad (en centavos) */
  precio_venta_real: number;
  /** Fecha local en formato YYYY-MM-DD para el corte del día */
  fecha_local: string;
  vendido_en: string;
}

export interface NuevoProductoInput {
  nombre: string;
  stock_actual: number;
  precio_costo: number;
  precio_esperado: number;
}

export type ActualizarProductoInput = NuevoProductoInput;

export interface NuevaVentaInput {
  producto_id: number;
  cantidad: number;
  precio_venta_real: number;
}

export interface VentaConProducto extends Venta {
  producto_nombre: string;
}

export interface ResumenDiario {
  fecha_local: string;
  total_ventas: number;
  total_unidades: number;
  /** Dinero bruto ingresado en el día (centavos) */
  ingresos_totales: number;
  /** Costo acumulado de los productos vendidos (centavos) */
  costo_total: number;
  /** Ganancia real = ingresos_totales - costo_total (centavos) */
  ganancia_real: number;
  /** Negativo = dinero cedido en descuentos frente al precio esperado (centavos) */
  diferencia_vs_esperado: number;
}

export interface EstadisticaVariacionProducto {
  producto_id: number;
  producto_nombre: string;
  unidades_vendidas: number;
  /** Cuántas unidades de este producto se vendieron por debajo de lo esperado */
  unidades_bajo_esperado: number;
  total_esperado: number;
  total_real: number;
  /** Negativo = pérdida acumulada por vender más barato de lo planeado (centavos) */
  diferencia_total: number;
  ganancia_real: number;
}