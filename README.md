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
- [ ] Esquema relacional en SQLite (`productos` y `ventas`)
- [ ] Navegación principal y pantallas base
- [ ] Gestión de inventario (alta y edición de productos)
- [ ] Registro de ventas con ajuste de precio en tiempo real
- [ ] Corte del día y estadísticas de ganancia / variación de precio