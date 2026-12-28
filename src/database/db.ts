import type { SQLiteDatabase } from "expo-sqlite";

export const DATABASE_NAME = "control_negocio.db";
const DATABASE_VERSION = 1;

export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  // En SQLite las llaves foráneas se activan por conexión, por eso corre siempre
  await db.execAsync("PRAGMA foreign_keys = ON;");

  const result = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version"
  );
  const currentDbVersion = result?.user_version ?? 0;

  if (currentDbVersion >= DATABASE_VERSION) {
    return;
  }

  if (currentDbVersion === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS productos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        stock_actual INTEGER NOT NULL DEFAULT 0 CHECK (stock_actual >= 0),
        precio_costo INTEGER NOT NULL CHECK (precio_costo >= 0),
        precio_esperado INTEGER NOT NULL CHECK (precio_esperado >= 0),
        activo INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
        creado_en TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ventas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        producto_id INTEGER NOT NULL,
        cantidad INTEGER NOT NULL CHECK (cantidad > 0),
        precio_costo_momento INTEGER NOT NULL CHECK (precio_costo_momento >= 0),
        precio_esperado_momento INTEGER NOT NULL CHECK (precio_esperado_momento >= 0),
        precio_venta_real INTEGER NOT NULL CHECK (precio_venta_real >= 0),
        fecha_local TEXT NOT NULL,
        vendido_en TEXT NOT NULL,
        FOREIGN KEY (producto_id) REFERENCES productos(id)
      );

      CREATE INDEX IF NOT EXISTS idx_ventas_fecha_local ON ventas(fecha_local);
      CREATE INDEX IF NOT EXISTS idx_ventas_producto_id ON ventas(producto_id);
    `);

    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
  }
}