export interface Producto {
  id: number;
  nombre: string;
  stock_actual: number;  
  precio_costo: number; /** Guardado en centavos (ej. $15.50 = 1550) */  
  precio_esperado: number; /** Guardado en centavos (ej. $25.00 = 2500) */  
  activo: number; /** 1 = activo en catálogo, 0 = eliminado lógicamente */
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

export interface NuevaVentaInput {
  producto_id: number;
  cantidad: number;
  precio_venta_real: number;
}