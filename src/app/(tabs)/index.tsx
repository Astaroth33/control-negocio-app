import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { RegistrarVentaModal } from "@/components/RegistrarVentaModal";
import { COLORS } from "@/constants/colors";
import { obtenerProductosActivos } from "@/database/productos";
import { obtenerResumenDiario, registrarVenta } from "@/database/ventas";
import type { Producto, ResumenDiario } from "@/types/models";
import { formatearMoneda, obtenerFechaLocal } from "@/utils/format";

const RESUMEN_INICIAL: ResumenDiario = {
  fecha_local: obtenerFechaLocal(),
  total_ventas: 0,
  total_unidades: 0,
  ingresos_totales: 0,
  costo_total: 0,
  ganancia_real: 0,
  diferencia_vs_esperado: 0,
};

export default function VenderScreen() {
  const db = useSQLiteContext();
  const [productos, setProductos] = useState<Producto[]>([]);
  const [resumenHoy, setResumenHoy] = useState<ResumenDiario>(RESUMEN_INICIAL);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [productoSeleccionado, setProductoSeleccionado] =
    useState<Producto | null>(null);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const cargarDatos = useCallback(async () => {
    try {
      const [listaProductos, resumen] = await Promise.all([
        obtenerProductosActivos(db),
        obtenerResumenDiario(db),
      ]);
      setProductos(listaProductos);
      setResumenHoy(resumen);
    } catch {
      Alert.alert("Error", "No se pudieron cargar los datos para vender.");
    } finally {
      setCargando(false);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void cargarDatos();
    }, [cargarDatos])
  );

  // Filtra por búsqueda y coloca los productos disponibles arriba y los sin stock al final
  const productosFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    const filtrados =
      termino.length === 0
        ? productos
        : productos.filter((p) => p.nombre.toLowerCase().includes(termino));

    const disponibles = filtrados.filter((p) => p.stock_actual > 0);
    const agotados = filtrados.filter((p) => p.stock_actual === 0);
    return [...disponibles, ...agotados];
  }, [productos, busqueda]);

  function mostrarAvisoExito(texto: string) {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }
    setMensajeExito(texto);
    timerRef.current = setTimeout(() => {
      setMensajeExito(null);
    }, 3500);
  }

  function manejarSeleccionProducto(producto: Producto) {
    if (producto.stock_actual === 0) {
      Alert.alert(
        "Sin stock disponible",
        `"${producto.nombre}" tiene 0 piezas.\n\nVe a la pestaña Inventario y usa "+ Surtir" para agregar existencias antes de venderlo.`
      );
      return;
    }
    setProductoSeleccionado(producto);
  }

  async function manejarConfirmarVenta(
    cantidad: number,
    precioVentaReal: number
  ) {
    if (!productoSeleccionado) {
      return;
    }

    const nombreVendido = productoSeleccionado.nombre;
    const totalCobrado = cantidad * precioVentaReal;

    await registrarVenta(db, {
      producto_id: productoSeleccionado.id,
      cantidad,
      precio_venta_real: precioVentaReal,
    });

    setProductoSeleccionado(null);
    await cargarDatos();
    mostrarAvisoExito(
      `Venta guardada: ${cantidad} × ${nombreVendido} (${formatearMoneda(totalCobrado)})`
    );
  }

  function renderProducto({ item }: { item: Producto }) {
    const sinStock = item.stock_actual === 0;

    return (
      <Pressable
        style={({ pressed }) => [
          styles.tarjetaProducto,
          sinStock && styles.tarjetaAgotada,
          pressed && !sinStock && styles.tarjetaPresionada,
        ]}
        onPress={() => manejarSeleccionProducto(item)}
      >
        <View style={styles.infoProducto}>
          <Text
            style={[styles.nombreProducto, sinStock && styles.textoApagado]}
            numberOfLines={2}
          >
            {item.nombre}
          </Text>

          <View style={styles.filaSubdatos}>
            <Text style={styles.precioNormal}>
              Lo vendes: {formatearMoneda(item.precio_esperado)}
            </Text>
            <View
              style={[
                styles.badgeStock,
                sinStock ? styles.badgeSinStock : styles.badgeConStock,
              ]}
            >
              <Text
                style={[
                  styles.textoBadge,
                  sinStock ? styles.textoPeligro : styles.textoPrimario,
                ]}
              >
                {sinStock ? "Sin stock" : `${item.stock_actual} disp.`}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.botonVenderChip,
            sinStock && styles.botonVenderDeshabilitado,
          ]}
        >
          <Ionicons
            name={sinStock ? "lock-closed-outline" : "cash-outline"}
            size={18}
            color={sinStock ? COLORS.textMuted : "#FFFFFF"}
          />
          <Text
            style={[
              styles.textoVenderChip,
              sinStock && styles.textoApagado,
            ]}
          >
            {sinStock ? "Agotado" : "Vender"}
          </Text>
        </View>
      </Pressable>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.resumenRow}>
        <View style={styles.resumenCard}>
          <Text style={styles.resumenNumero}>{resumenHoy.total_ventas}</Text>
          <Text style={styles.resumenLabel}>
            Ventas hoy ({resumenHoy.total_unidades} pzas)
          </Text>
        </View>

        <View style={styles.resumenCard}>
          <Text style={styles.resumenNumero}>
            {formatearMoneda(resumenHoy.ingresos_totales)}
          </Text>
          <Text style={styles.resumenLabel}>Cobrado hoy</Text>
        </View>

        <View style={[styles.resumenCard, styles.resumenCardGanancia]}>
          <Text
            style={[
              styles.resumenNumero,
              resumenHoy.ganancia_real < 0
                ? styles.textoPeligro
                : styles.textoExito,
            ]}
          >
            {formatearMoneda(resumenHoy.ganancia_real)}
          </Text>
          <Text style={styles.resumenLabel}>Ganas hoy</Text>
        </View>
      </View>

      {mensajeExito !== null && (
        <View style={styles.bannerExito}>
          <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
          <Text style={styles.textoBannerExito} numberOfLines={2}>
            {mensajeExito}
          </Text>
        </View>
      )}

      <View style={styles.buscadorBox}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.buscadorInput}
          placeholder="Buscar producto para vender..."
          placeholderTextColor={COLORS.textMuted}
          value={busqueda}
          onChangeText={setBusqueda}
        />
        {busqueda.length > 0 && (
          <Pressable onPress={() => setBusqueda("")}>
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </Pressable>
        )}
      </View>

      <FlatList
        data={productosFiltrados}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderProducto}
        contentContainerStyle={styles.listaContenido}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.vacioBox}>
            <Ionicons name="cart-outline" size={44} color={COLORS.textMuted} />
            <Text style={styles.vacioTitulo}>
              {cargando
                ? "Cargando productos..."
                : productos.length === 0
                  ? "No hay productos en inventario"
                  : "Sin coincidencias"}
            </Text>
            <Text style={styles.vacioSubtitulo}>
              {cargando
                ? ""
                : productos.length === 0
                  ? 'Ve a la pestaña "Inventario" y agrega tus productos para empezar a registrar ventas.'
                  : "Prueba buscando con otro nombre."}
            </Text>
          </View>
        }
      />

      <RegistrarVentaModal
        visible={productoSeleccionado !== null}
        producto={productoSeleccionado}
        onCerrar={() => setProductoSeleccionado(null)}
        onConfirmar={manejarConfirmarVenta}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  resumenRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  resumenCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resumenCardGanancia: {
    backgroundColor: "#F0FDF4",
    borderColor: "#BBF7D0",
  },
  resumenNumero: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },
  resumenLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
    textAlign: "center",
  },
  bannerExito: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  textoBannerExito: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.success,
  },
  buscadorBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    gap: 6,
    marginBottom: 12,
  },
  buscadorInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
  },
  listaContenido: {
    paddingBottom: 24,
    gap: 10,
    flexGrow: 1,
  },
  tarjetaProducto: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  tarjetaAgotada: {
    backgroundColor: "#F8FAFC",
    borderColor: "#E2E8F0",
    opacity: 0.75,
  },
  tarjetaPresionada: {
    backgroundColor: "#F8FAFC",
  },
  infoProducto: {
    flex: 1,
    gap: 6,
  },
  nombreProducto: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },
  filaSubdatos: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  precioNormal: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  badgeStock: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeConStock: {
    backgroundColor: "#EFF6FF",
  },
  badgeSinStock: {
    backgroundColor: "#FEF2F2",
  },
  textoBadge: {
    fontSize: 11,
    fontWeight: "700",
  },
  botonVenderChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  botonVenderDeshabilitado: {
    backgroundColor: "#E2E8F0",
  },
  textoVenderChip: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
  textoPrimario: {
    color: COLORS.primary,
  },
  textoExito: {
    color: COLORS.success,
  },
  textoPeligro: {
    color: COLORS.danger,
  },
  textoApagado: {
    color: COLORS.textMuted,
  },
  vacioBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 8,
  },
  vacioTitulo: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 4,
  },
  vacioSubtitulo: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
  },
});