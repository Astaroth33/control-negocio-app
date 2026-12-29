# Control de Negocio

Aplicación móvil **100% offline** para Android enfocada en el control de inventario, registro ágil de ventas con precio flexible, cálculo de ganancia real, estadísticas de variación de precios y cálculo de precios sugeridos de venta.

## Funcionalidades objetivo

- **Catálogo de productos:** alta y administración de productos con nombre, cantidad disponible, costo de compra y precio normal de venta.
- **Registro de ventas flexible:** descuento automático de inventario, permitiendo mantener el precio normal o ajustarlo al momento de la venta.
- **Control diario:** consulta rápida de stock restante, ganancia real del día y navegación por calendario sobre fechas con ventas.
- **Análisis de variación de precios:** comparación entre el precio normal planeado y el precio real de venta para identificar dónde se ceden descuentos y qué mejorar.
- **Calculadora independiente de precio de venta:** herramienta de apoyo que calcula y compara en paralelo el precio sugerido usando **Markup (sobre el costo)** y **Margen de utilidad bruta (sobre la venta)**.

## Reglas de negocio (v1)

- **Unidades enteras:** el stock y las cantidades vendidas se manejan por piezas enteras (`INTEGER`).
- **Bloqueo estricto sin stock:** no se permite registrar una venta si la cantidad supera el inventario disponible, protegiendo el stock tanto en la interfaz como en SQLite (`CHECK (stock_actual >= 0)`).
- **Historial de ventas en solo consulta:** en esta primera versión el detalle de ventas registradas es únicamente informativo para mantener la trazabilidad simple.

## Enfoque de UX / HCI

- **Lenguaje alineado al usuario final:** aunque el esquema SQLite conserva nombres descriptivos de dominio (`precio_costo` y `precio_esperado`), la interfaz utiliza preguntas directas con ayudas contextuales (*"¿Cuánto te cuesta?"* y *"¿En cuánto lo vendes?"*) y métricas escaneables (*"Te cuesta"*, *"Lo vendes"*, *"Ganas / pza"*) para reducir la carga cognitiva y evitar confusiones.
- **Prevención de errores:** vista previa en vivo de la ganancia estimada (con alerta si se vende por debajo del costo), atajos rápidos de reposición (`+1`, `+5`, `+10`) y confirmación antes de desactivar productos.
- **Flujo ágil de cobro:** selector híbrido de cantidad (`−` / campo editable / `+` limitado al stock disponible), precio normal precargado con opción rápida de restaurar (*"Usar normal"*), priorización visual de productos con existencias sobre artículos agotados y confirmación mediante banner temporal no bloqueante para encadenar ventas rápido.
- **Navegación temporal eficiente:** combinación de flechas rápidas para días cercanos con un calendario mensual propio (`CalendarioModal`) que marca con un punto los días con actividad, bloquea fechas futuras y ofrece atajos directos a **Primera venta** e **Ir a hoy**.
- **Comparativa educativa en precios:** la calculadora recalcula en tiempo real con atajos de porcentaje (`20%`, `30%`, `40%`, `50%`), muestra equivalencias cruzadas entre ambos métodos, explica con lenguaje simple cuándo usar cada uno y protege el margen sobre venta cuando se ingresan porcentajes de 100% o mayores sin bloquear el cálculo sobre costo.

## Stack tecnológico

- **Framework:** Expo (~58.1) + React Native (0.88) + React (19.3)
- **Lenguaje:** TypeScript (~6.0) en modo estricto (`strict: true`)
- **Navegación:** Expo Router (navegación por pestañas inferiores en `src/app/(tabs)/`)
- **Iconografía:** `@expo/vector-icons` (`Ionicons`)
- **Base de datos local:** `expo-sqlite` (almacenamiento relacional local en el dispositivo)
- **Gestor de paquetes:** `pnpm`

## Base de datos local (SQLite)

La aplicación utiliza un archivo local `control_negocio.db` administrado mediante `SQLiteProvider` con dos tablas principales:

- **`productos`:** catálogo activo e inventario (`id`, `nombre`, `stock_actual`, `precio_costo`, `precio_esperado`, `activo`, `creado_en`).
- **`ventas`:** historial transaccional ligado a `productos(id)` (`id`, `producto_id`, `cantidad`, `precio_costo_momento`, `precio_esperado_momento`, `precio_venta_real`, `fecha_local`, `vendido_en`).

### Decisiones técnicas clave

- **Montos en centavos (`INTEGER`):** los precios se almacenan como enteros (por ejemplo, `$15.50` se guarda como `1550`) para evitar errores de redondeo propios de punto flotante (`REAL`).
- **Transacciones exclusivas atómicas:** el registro de cada venta se ejecuta dentro de `withExclusiveTransactionAsync`, verificando stock, descontando `stock_actual` e insertando la venta en una sola operación indivisible (si algo falla, SQLite revierte todo).
- **Integridad histórica:** cada venta guarda una copia del costo y precio esperado vigentes en ese momento, y los productos eliminados usan borrado lógico (`activo = 0`) para no alterar reportes pasados.
- **Corte diario y calendario sin desfase UTC:** tanto `fecha_local` como el desplazamiento entre días (`sumarDiasAFechaLocal`) se construyen desde componentes locales de `Date` (sin usar `toISOString()` ni `new Date("YYYY-MM-DD")`) para evitar saltos de día por zona horaria.
- **Consultas indexadas para estadísticas y calendario:** aprovechamiento de `idx_ventas_fecha_local` para el corte diario, el marcado de días con ventas en el mes (`obtenerDiasConVentasEnRango`), la búsqueda de la primera venta (`obtenerPrimeraFechaVenta`) y el ordenamiento de variación por mayor descuento cedido (`diferencia_total ASC`).
- **Sincronización entre pestañas:** las pantallas de lectura recargan datos desde SQLite mediante `useFocusEffect` al recuperar el foco, manteniendo el stock y los reportes actualizados tras cada operación.
- **Configuración de motor:** activación de `PRAGMA foreign_keys = ON` en cada conexión, modo `WAL` (*Write-Ahead Logging*), índices sobre `fecha_local` y `producto_id`, y versionado del esquema mediante `PRAGMA user_version`.

## Estructura y convenciones

- Todo el código fuente vive dentro de `src/` con alias de importación `@/*` configurado en `tsconfig.json`.
- `src/app/`: **únicamente pantallas y archivos de layout** (regla de Expo Router). Las 4 vistas principales viven en el grupo `src/app/(tabs)/` (`index.tsx` para Vender, `inventario.tsx`, `resumen.tsx` y `calculadora.tsx`).
- `src/database/`: inicialización del esquema (`db.ts`) y consultas separadas por dominio (`productos.ts`, `ventas.ts`).
- `src/types/`: interfaces y tipos de TypeScript (`models.ts`).
- `src/utils/`: funciones puras de conversión de moneda y fechas locales (`format.ts`) y fórmulas de precios sugeridos (`calculadora.ts`).
- `src/constants/`: paleta de colores centralizada (`colors.ts`).
- `src/components/`: componentes visuales reutilizables (`ProductoFormModal.tsx`, `SurtirStockModal.tsx`, `RegistrarVentaModal.tsx`, `CalendarioModal.tsx`).

## Requisitos e instalación local

1. Clonar el repositorio e instalar dependencias:
   ```bash
   pnpm install
   ```
   > **Nota sobre `pnpm` y Metro:** El repositorio incluye un archivo `.npmrc` con `node-linker=hoisted` para evitar errores de resolución de módulos con el empaquetador Metro de React Native.

2. Iniciar el servidor de desarrollo:
   ```bash
   pnpm start
   ```

3. Escanear el código QR con **Expo Go** en un dispositivo Android conectado a la misma red Wi-Fi.

### Nota para Linux / openSUSE (`firewalld`)

Si el dispositivo móvil no logra conectarse al servidor de desarrollo por Wi-Fi, es necesario permitir el tráfico entrante en el puerto `8081/tcp` (usado por Metro):

```bash
# Temporal (solo para la sesión actual)
sudo firewall-cmd --add-port=8081/tcp

# Permanente (opcional)
sudo firewall-cmd --permanent --add-port=8081/tcp
sudo firewall-cmd --reload
```

## Progreso

- [x] Inicialización del proyecto con Expo, TypeScript y `expo-sqlite`
- [x] Limpieza de plantilla base y documentación inicial
- [x] Esquema relacional en SQLite (`productos` y `ventas`)
- [x] Capa de consultas SQLite y utilidades de moneda/fecha
- [x] Navegación principal y pantallas base
- [x] Gestión de inventario (alta, edición, reposición de stock y borrado lógico)
- [x] Registro de ventas con ajuste de precio en tiempo real
- [x] Corte del día, calendario interactivo y estadísticas de variación de precio
- [x] Calculadora independiente de precio de venta (Markup vs. Margen)