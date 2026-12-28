import type { SQLiteDatabase } from "expo-sqlite";
import type {
  ActualizarProductoInput,
  NuevoProductoInput,
  Producto,
} from "@/types/models";
import { obtenerFechaHoraLocal } from "@/utils/format";

function validarDatosProducto(input: NuevoProductoInput): string {
  const nombreLimpio = input.nombre.trim();

  if (nombreLimpio.length === 0) {
    throw new Error("El nombre del producto es obligatorio.");
  }
  if (!Number.isInteger(input.stock_actual) || input.stock_actual < 0) {
    throw new Error("El stock debe ser un número entero mayor o igual a 0.");
  }
  if (!Number.isInteger(input.precio_costo) || input.precio_costo < 0) {
    throw new Error("El precio de costo no es válido.");
  }
  if (!Number.isInteger(input.precio_esperado) || input.precio_esperado < 0) {
    throw new Error("El precio esperado no es válido.");
  }

  return nombreLimpio;
}

export async function obtenerProductosActivos(
  db: SQLiteDatabase
): Promise<Producto[]> {
  return db.getAllAsync<Producto>(
    "SELECT * FROM productos WHERE activo = 1 ORDER BY nombre COLLATE NOCASE ASC"
  );
}

export async function obtenerProductoPorId(
  db: SQLiteDatabase,
  id: number
): Promise<Producto | null> {
  return db.getFirstAsync<Producto>(
    "SELECT * FROM productos WHERE id = ?",
    [id]
  );
}

export async function crearProducto(
  db: SQLiteDatabase,
  input: NuevoProductoInput
): Promise<number> {
  const nombreLimpio = validarDatosProducto(input);
  const creadoEn = obtenerFechaHoraLocal();

  const resultado = await db.runAsync(
    `INSERT INTO productos (nombre, stock_actual, precio_costo, precio_esperado, activo, creado_en)
     VALUES (?, ?, ?, ?, 1, ?)`,
    [
      nombreLimpio,
      input.stock_actual,
      input.precio_costo,
      input.precio_esperado,
      creadoEn,
    ]
  );

  return resultado.lastInsertRowId;
}

export async function actualizarProducto(
  db: SQLiteDatabase,
  id: number,
  input: ActualizarProductoInput
): Promise<void> {
  const nombreLimpio = validarDatosProducto(input);

  const resultado = await db.runAsync(
    `UPDATE productos
     SET nombre = ?, stock_actual = ?, precio_costo = ?, precio_esperado = ?
     WHERE id = ? AND activo = 1`,
    [
      nombreLimpio,
      input.stock_actual,
      input.precio_costo,
      input.precio_esperado,
      id,
    ]
  );

  if (resultado.changes === 0) {
    throw new Error("No se encontró el producto activo para actualizar.");
  }
}

export async function agregarStock(
  db: SQLiteDatabase,
  id: number,
  cantidadExtra: number
): Promise<void> {
  if (!Number.isInteger(cantidadExtra) || cantidadExtra <= 0) {
    throw new Error("La cantidad a agregar debe ser un número entero positivo.");
  }

  const resultado = await db.runAsync(
    `UPDATE productos
     SET stock_actual = stock_actual + ?
     WHERE id = ? AND activo = 1`,
    [cantidadExtra, id]
  );

  if (resultado.changes === 0) {
    throw new Error("No se encontró el producto para surtir stock.");
  }
}

export async function desactivarProducto(
  db: SQLiteDatabase,
  id: number
): Promise<void> {
  await db.runAsync("UPDATE productos SET activo = 0 WHERE id = ?", [id]);
}