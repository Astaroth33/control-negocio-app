import type { SQLiteDatabase } from "expo-sqlite";
import type {
  EstadisticaVariacionProducto,
  NuevaVentaInput,
  Producto,
  ResumenDiario,
  VentaConProducto,
} from "@/types/models";
import { obtenerFechaHoraLocal, obtenerFechaLocal } from "@/utils/format";

/**
 * Registra una venta y descuenta el inventario en una sola transacción exclusiva.
 * Si no hay stock suficiente o algo falla, SQLite revierte todo automáticamente.
 */
export async function registrarVenta(
  db: SQLiteDatabase,
  input: NuevaVentaInput
): Promise<number> {
  if (!Number.isInteger(input.cantidad) || input.cantidad <= 0) {
    throw new Error("La cantidad vendida debe ser un número entero mayor a 0.");
  }
  if (!Number.isInteger(input.precio_venta_real) || input.precio_venta_real < 0) {
    throw new Error("El precio de venta no es válido.");
  }

  let ventaId = 0;

  await db.withExclusiveTransactionAsync(async (txn) => {
    const producto = await txn.getFirstAsync<Producto>(
      "SELECT * FROM productos WHERE id = ? AND activo = 1",
      [input.producto_id]
    );

    if (!producto) {
      throw new Error("El producto no existe o fue eliminado del catálogo.");
    }

    if (producto.stock_actual < input.cantidad) {
      throw new Error(
        `Stock insuficiente para "${producto.nombre}". Disponible: ${producto.stock_actual}.`
      );
    }

    const descuento = await txn.runAsync(
      `UPDATE productos
       SET stock_actual = stock_actual - ?
       WHERE id = ? AND stock_actual >= ?`,
      [input.cantidad, producto.id, input.cantidad]
    );

    if (descuento.changes !== 1) {
      throw new Error("No se pudo descontar el inventario del producto.");
    }

    const ahora = new Date();
    const fechaLocal = obtenerFechaLocal(ahora);
    const vendidoEn = obtenerFechaHoraLocal(ahora);

    const insercion = await txn.runAsync(
      `INSERT INTO ventas (
        producto_id,
        cantidad,
        precio_costo_momento,
        precio_esperado_momento,
        precio_venta_real,
        fecha_local,
        vendido_en
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        producto.id,
        input.cantidad,
        producto.precio_costo,
        producto.precio_esperado,
        input.precio_venta_real,
        fechaLocal,
        vendidoEn,
      ]
    );

    ventaId = insercion.lastInsertRowId;
  });

  return ventaId;
}

export async function obtenerVentasPorFecha(
  db: SQLiteDatabase,
  fechaLocal: string = obtenerFechaLocal()
): Promise<VentaConProducto[]> {
  return db.getAllAsync<VentaConProducto>(
    `SELECT
       v.id,
       v.producto_id,
       v.cantidad,
       v.precio_costo_momento,
       v.precio_esperado_momento,
       v.precio_venta_real,
       v.fecha_local,
       v.vendido_en,
       p.nombre AS producto_nombre
     FROM ventas v
     INNER JOIN productos p ON p.id = v.producto_id
     WHERE v.fecha_local = ?
     ORDER BY v.id DESC`,
    [fechaLocal]
  );
}

export async function obtenerResumenDiario(
  db: SQLiteDatabase,
  fechaLocal: string = obtenerFechaLocal()
): Promise<ResumenDiario> {
  const fila = await db.getFirstAsync<Omit<ResumenDiario, "fecha_local">>(
    `SELECT
       COUNT(*) AS total_ventas,
       COALESCE(SUM(cantidad), 0) AS total_unidades,
       COALESCE(SUM(precio_venta_real * cantidad), 0) AS ingresos_totales,
       COALESCE(SUM(precio_costo_momento * cantidad), 0) AS costo_total,
       COALESCE(SUM((precio_venta_real - precio_costo_momento) * cantidad), 0) AS ganancia_real,
       COALESCE(SUM((precio_venta_real - precio_esperado_momento) * cantidad), 0) AS diferencia_vs_esperado
     FROM ventas
     WHERE fecha_local = ?`,
    [fechaLocal]
  );

  return {
    fecha_local: fechaLocal,
    total_ventas: fila?.total_ventas ?? 0,
    total_unidades: fila?.total_unidades ?? 0,
    ingresos_totales: fila?.ingresos_totales ?? 0,
    costo_total: fila?.costo_total ?? 0,
    ganancia_real: fila?.ganancia_real ?? 0,
    diferencia_vs_esperado: fila?.diferencia_vs_esperado ?? 0,
  };
}

/**
 * Compara precio esperado vs precio real por producto.
 * Si se pasa fechaLocal filtra solo ese día; si se omite analiza todo el historial.
 * Ordena primero los productos donde se cedió más dinero en descuentos.
 */
export async function obtenerEstadisticasVariacion(
  db: SQLiteDatabase,
  fechaLocal?: string
): Promise<EstadisticaVariacionProducto[]> {
  const filtroFecha = fechaLocal ? "WHERE v.fecha_local = ?" : "";
  const parametros = fechaLocal ? [fechaLocal] : [];

  return db.getAllAsync<EstadisticaVariacionProducto>(
    `SELECT
       v.producto_id,
       p.nombre AS producto_nombre,
       COALESCE(SUM(v.cantidad), 0) AS unidades_vendidas,
       COALESCE(
         SUM(CASE WHEN v.precio_venta_real < v.precio_esperado_momento THEN v.cantidad ELSE 0 END),
         0
       ) AS unidades_bajo_esperado,
       COALESCE(SUM(v.precio_esperado_momento * v.cantidad), 0) AS total_esperado,
       COALESCE(SUM(v.precio_venta_real * v.cantidad), 0) AS total_real,
       COALESCE(SUM((v.precio_venta_real - v.precio_esperado_momento) * v.cantidad), 0) AS diferencia_total,
       COALESCE(SUM((v.precio_venta_real - v.precio_costo_momento) * v.cantidad), 0) AS ganancia_real
     FROM ventas v
     INNER JOIN productos p ON p.id = v.producto_id
     ${filtroFecha}
     GROUP BY v.producto_id, p.nombre
     ORDER BY diferencia_total ASC, unidades_vendidas DESC`,
    parametros
  );
}

/**
 * Devuelve las fechas (YYYY-MM-DD) que tienen al menos una venta dentro de un rango.
 * Útil para marcar días con actividad en el calendario mensual.
 */
export async function obtenerDiasConVentasEnRango(
  db: SQLiteDatabase,
  fechaInicio: string,
  fechaFin: string
): Promise<string[]> {
  const filas = await db.getAllAsync<{ fecha_local: string }>(
    `SELECT DISTINCT fecha_local
     FROM ventas
     WHERE fecha_local >= ? AND fecha_local <= ?
     ORDER BY fecha_local ASC`,
    [fechaInicio, fechaFin]
  );

  return filas.map((fila) => fila.fecha_local);
}

/**
 * Devuelve la fecha local (YYYY-MM-DD) de la primera venta registrada, o null si aún no hay ventas.
 */
export async function obtenerPrimeraFechaVenta(
  db: SQLiteDatabase
): Promise<string | null> {
  const fila = await db.getFirstAsync<{ primera_fecha: string | null }>(
    "SELECT MIN(fecha_local) AS primera_fecha FROM ventas"
  );

  return fila?.primera_fecha ?? null;
}