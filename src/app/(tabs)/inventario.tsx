import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { ProductoFormModal } from "@/components/ProductoFormModal";
import { SurtirStockModal } from "@/components/SurtirStockModal";
import { COLORS } from "@/constants/colors";
import {
  actualizarProducto,
  agregarStock,
  crearProducto,
  desactivarProducto,
  obtenerProductosActivos,
} from "@/database/productos";
import type { NuevoProductoInput, Producto } from "@/types/models";
import { formatearMoneda } from "@/utils/format";

export default function InventarioScreen() {
  const db = useSQLiteContext();
  const [productos, setProductos] = useState<Producto[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);

  const [modalFormVisible, setModalFormVisible] = useState(false);
  const [productoEditar, setProductoEditar] = useState<Producto | null>(null);
  const [productoSurtir, setProductoSurtir] = useState<Producto | null>(null);

  const cargarProductos = useCallback(async () => {
    try {
      const lista = await obtenerProductosActivos(db);
      setProductos(lista);
    } catch {
      Alert.alert("Error", "No se pudo cargar el inventario.");
    } finally {
      setCargando(false);
    }
  }, [db]);

  // Recarga el inventario cada vez que regresas a esta pestaña (por ejemplo, tras registrar una venta)
  useFocusEffect(
    useCallback(() => {
      void cargarProductos();
    }, [cargarProductos])
  );

  const resumen = useMemo(() => {
    const totalProductos = productos.length;
    const totalPiezas = productos.reduce((acc, p) => acc + p.stock_actual, 0);
    const sinStock = productos.filter((p) => p.stock_actual === 0).length;
    return { totalProductos, totalPiezas, sinStock };
  }, [productos]);

  const productosFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    if (termino.length === 0) {
      return productos;
    }
    return productos.filter((p) => p.nombre.toLowerCase().includes(termino));
  }, [productos, busqueda]);

  function abrirNuevoProducto() {
    setProductoEditar(null);
    setModalFormVisible(true);
  }

  function abrirEditarProducto(producto: Producto) {
    setProductoEditar(producto);
    setModalFormVisible(true);
  }

  async function manejarGuardarProducto(datos: NuevoProductoInput) {
    if (productoEditar) {
      await actualizarProducto(db, productoEditar.id, datos);
    } else {
      await crearProducto(db, datos);
    }
    setModalFormVisible(false);
    setProductoEditar(null);
    await cargarProductos();
  }

  async function manejarSurtirStock(cantidadExtra: number) {
    if (!productoSurtir) {
      return;
    }
    await agregarStock(db, productoSurtir.id, cantidadExtra);
    setProductoSurtir(null);
    await cargarProductos();
  }

  function confirmarEliminar(producto: Producto) {
    Alert.alert(
      "Eliminar producto",
      `¿Seguro que deseas quitar "${producto.nombre}" del catálogo?\n\nSus ventas pasadas seguirán intactas en tus reportes.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: () => {
            void (async () => {
              try {
                await desactivarProducto(db, producto.id);
                await cargarProductos();
              } catch {
                Alert.alert("Error", "No se pudo eliminar el producto.");
              }
            })();
          },
        },
      ]
    );
  }

  function renderProducto({ item }: { item: Producto }) {
    const gananciaEstimada = item.precio_esperado - item.precio_costo;
    const sinExistencias = item.stock_actual === 0;

    return (
      <View
        style={[
          styles.tarjetaProducto,
          sinExistencias && styles.tarjetaSinStock,
        ]}
      >
        <View style={styles.filaSuperior}>
          <Text style={styles.nombreProducto} numberOfLines={2}>
            {item.nombre}
          </Text>

          <View
            style={[
              styles.badgeStock,
              sinExistencias ? styles.badgeSinStock : styles.badgeConStock,
            ]}
          >
            <Text
              style={[
                styles.textoBadge,
                sinExistencias
                  ? styles.textoBadgePeligro
                  : styles.textoBadgeOk,
              ]}
            >
              {sinExistencias ? "Sin stock" : `${item.stock_actual} pzas`}
            </Text>
          </View>
        </View>

        <View style={styles.filaMetricas}>
          <View style={styles.metricaItem}>
            <Text style={styles.metricaLabel}>Te cuesta</Text>
            <Text style={styles.metricaValor}>
              {formatearMoneda(item.precio_costo)}
            </Text>
          </View>

          <View style={styles.metricaItem}>
            <Text style={styles.metricaLabel}>Lo vendes</Text>
            <Text style={styles.metricaValor}>
              {formatearMoneda(item.precio_esperado)}
            </Text>
          </View>

          <View style={styles.metricaItem}>
            <Text style={styles.metricaLabel}>Ganas / pza</Text>
            <Text
              style={[
                styles.metricaValor,
                gananciaEstimada < 0
                  ? styles.textoPeligro
                  : styles.textoExito,
              ]}
            >
              {formatearMoneda(gananciaEstimada)}
            </Text>
          </View>
        </View>

        <View style={styles.filaAcciones}>
          <Pressable
            style={[styles.botonAccion, styles.botonSurtir]}
            onPress={() => setProductoSurtir(item)}
          >
            <Ionicons name="add-circle-outline" size={16} color={COLORS.primary} />
            <Text style={styles.textoBotonSurtir}>Surtir</Text>
          </Pressable>

          <Pressable
            style={[styles.botonAccion, styles.botonEditar]}
            onPress={() => abrirEditarProducto(item)}
          >
            <Ionicons name="create-outline" size={16} color={COLORS.text} />
            <Text style={styles.textoBotonEditar}>Editar</Text>
          </Pressable>

          <Pressable
            style={[styles.botonAccion, styles.botonEliminar]}
            onPress={() => confirmarEliminar(item)}
          >
            <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
            <Text style={styles.textoBotonEliminar}>Eliminar</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.resumenRow}>
        <View style={styles.resumenCard}>
          <Text style={styles.resumenNumero}>{resumen.totalProductos}</Text>
          <Text style={styles.resumenLabel}>Productos</Text>
        </View>

        <View style={styles.resumenCard}>
          <Text style={styles.resumenNumero}>{resumen.totalPiezas}</Text>
          <Text style={styles.resumenLabel}>Piezas totales</Text>
        </View>

        <View
          style={[
            styles.resumenCard,
            resumen.sinStock > 0 && styles.resumenCardAlerta,
          ]}
        >
          <Text
            style={[
              styles.resumenNumero,
              resumen.sinStock > 0 && styles.textoPeligro,
            ]}
          >
            {resumen.sinStock}
          </Text>
          <Text style={styles.resumenLabel}>Sin stock</Text>
        </View>
      </View>

      <View style={styles.barraControl}>
        <View style={styles.buscadorBox}>
          <Ionicons name="search" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.buscadorInput}
            placeholder="Buscar producto..."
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

        <Pressable style={styles.botonNuevo} onPress={abrirNuevoProducto}>
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.textoBotonNuevo}>Nuevo</Text>
        </Pressable>
      </View>

      <FlatList
        data={productosFiltrados}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderProducto}
        contentContainerStyle={styles.listaContenido}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.vacioBox}>
            <Ionicons name="cube-outline" size={44} color={COLORS.textMuted} />
            <Text style={styles.vacioTitulo}>
              {cargando
                ? "Cargando inventario..."
                : productos.length === 0
                  ? "Aún no tienes productos"
                  : "Sin coincidencias"}
            </Text>
            <Text style={styles.vacioSubtitulo}>
              {cargando
                ? ""
                : productos.length === 0
                  ? 'Toca "+ Nuevo" para registrar tu primer artículo con cuánto te cuesta, en cuanto lo vendes y cuantas piezas tienes.'
                  : "Prueba buscando con otro nombre."}
            </Text>
          </View>
        }
      />

      <ProductoFormModal
        visible={modalFormVisible}
        productoEditar={productoEditar}
        onCerrar={() => {
          setModalFormVisible(false);
          setProductoEditar(null);
        }}
        onGuardar={manejarGuardarProducto}
      />

      <SurtirStockModal
        visible={productoSurtir !== null}
        producto={productoSurtir}
        onCerrar={() => setProductoSurtir(null)}
        onConfirmar={manejarSurtirStock}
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
    gap: 10,
    marginBottom: 12,
  },
  resumenCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resumenCardAlerta: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  resumenNumero: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.text,
  },
  resumenLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  barraControl: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  buscadorBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    gap: 6,
  },
  buscadorInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
  },
  botonNuevo: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    gap: 4,
  },
  textoBotonNuevo: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  listaContenido: {
    paddingBottom: 24,
    gap: 10,
    flexGrow: 1,
  },
  tarjetaProducto: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tarjetaSinStock: {
    borderColor: "#FECACA",
  },
  filaSuperior: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  nombreProducto: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
  },
  badgeStock: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeConStock: {
    backgroundColor: "#EFF6FF",
  },
  badgeSinStock: {
    backgroundColor: "#FEF2F2",
  },
  textoBadge: {
    fontSize: 12,
    fontWeight: "700",
  },
  textoBadgeOk: {
    color: COLORS.primary,
  },
  textoBadgePeligro: {
    color: COLORS.danger,
  },
  filaMetricas: {
    flexDirection: "row",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  metricaItem: {
    flex: 1,
  },
  metricaLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  metricaValor: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 2,
  },
  textoExito: {
    color: COLORS.success,
  },
  textoPeligro: {
    color: COLORS.danger,
  },
  filaAcciones: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  botonAccion: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  botonSurtir: {
    backgroundColor: "#EFF6FF",
    borderColor: "#BFDBFE",
  },
  botonEditar: {
    backgroundColor: COLORS.background,
    borderColor: COLORS.border,
  },
  botonEliminar: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  textoBotonSurtir: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
  },
  textoBotonEditar: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.text,
  },
  textoBotonEliminar: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.danger,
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