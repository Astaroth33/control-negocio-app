# Control de Negocio

Aplicación móvil **100% offline** para Android enfocada en el control de inventario, registro ágil de ventas con precio flexible, cálculo de ganancia real y estadísticas de variación de precios.

## Funcionalidades objetivo

- **Catálogo de productos:** alta de productos con nombre, cantidad disponible, precio de costo y precio de venta esperado.
- **Registro de ventas flexible:** descuento automático de inventario, permitiendo mantener el precio esperado o ajustarlo al momento de la venta.
- **Control diario:** consulta rápida de stock restante y ganancia real del día.
- **Análisis de variación de precios:** comparación entre el precio esperado y el precio real de venta para identificar dónde se ceden descuentos y qué mejorar.

## Stack tecnológico

- **Framework:** Expo (~58.1) + React Native (0.88) + React (19.3)
- **Lenguaje:** TypeScript (~6.0) en modo estricto (`strict: true`)
- **Navegación:** Expo Router
- **Base de datos local:** `expo-sqlite` (almacenamiento relacional local en el dispositivo)
- **Gestor de paquetes:** `pnpm`

## Estructura y convenciones

- Todo el código fuente vive dentro de `src/` con alias de importación `@/*` configurado en `tsconfig.json`.
- Dentro de `src/app/` se colocan **únicamente pantallas y archivos de layout** (regla de Expo Router).
- La lógica de negocio, base de datos, tipos y componentes reutilizables se organizan en carpetas separadas dentro de `src/`.

## Requisitos e instalación local

1. Clonar el repositorio e instalar dependencias:
   ```bash
   pnpm install