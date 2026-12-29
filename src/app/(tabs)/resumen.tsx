import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { CalendarioModal } from "@/components/CalendarioModal";
import { COLORS } from "@/constants/colors";
import {
  obtenerEstadisticasVariacion,
  obtenerResumenDiario,
  obtenerVentasPorFecha,
} from "@/database/ventas";
import type {
  EstadisticaVariacionProducto,
  ResumenDiario,
  VentaConProducto,
} from "@/types/models";
import {
  extraerHoraCorta,
  formatearFechaLegible,
  formatearMoneda,
  obtenerFechaLocal,
  sumarDiasAFechaLocal,
} from "@/utils/format";

type ModoVariacion = "dia" | "historial";

function crearResumenVacio(fechaLocal: string): ResumenDiario {
  return {
    fecha_local: fechaLocal,
    total_ventas: 0,
    total_unidades: 0,
    ingresos_totales: 0,
    costo_total: 0,
    ganancia_real: 0,
    diferencia_vs_esperado: 0,
  };
}

function formatearDiferencia(centavos: number): string {
  if (centavos > 0) {
    return `+${formatearMoneda(centavos)}`;
  }
  return formatearMoneda(centavos);
}

export default function ResumenScreen() {
  const db = useSQLiteContext();
  const hoy = obtenerFechaLocal();

  const [fechaSeleccionada, setFechaSeleccionada] = useState<string>(hoy);
  const [modoVariacion, setModoVariacion] = useState<ModoVariacion>("dia");
  const [resumen, setResumen] = useState<ResumenDiario>(() =>
    crearResumenVacio(hoy)
  );
  const [variaciones, setVariaciones] = useState<
    EstadisticaVariacionProducto[]
  >([]);
  const [ventasDia, setVentasDia] = useState<VentaConProducto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [recargando, setRecargando] = useState(false);
  const [calendarioVisible, setCalendarioVisible] = useState(false);

  const cargarDatos = useCallback(async () => {
    try {
      const [resumenDatos, listaVariaciones, listaVentas] = await Promise.all([
        obtenerResumenDiario(db, fechaSeleccionada),
        obtenerEstadisticasVariacion(
          db,
          modoVariacion === "dia" ? fechaSeleccionada : undefined
        ),
        obtenerVentasPorFecha(db, fechaSeleccionada),
      ]);

      setResumen(resumenDatos);
      setVariaciones(listaVariaciones);
      setVentasDia(listaVentas);
    } catch {
      Alert.alert("Error", "No se pudieron cargar las estadísticas.");
    } finally {
      setCargando(false);
      setRecargando(false);
    }
  }, [db, fechaSeleccionada, modoVariacion]);

  useFocusEffect(
    useCallback(() => {
      void cargarDatos();
    }, [cargarDatos])
  );

  const esHoy = fechaSeleccionada === hoy;

  function irADiaAnterior() {
    setFechaSeleccionada((actual) => sumarDiasAFechaLocal(actual, -1));
  }

  function irADiaSiguiente() {
    if (esHoy) {
      return;
    }
    setFechaSeleccionada((actual) => {
      const siguiente = sumarDiasAFechaLocal(actual, 1);
      return siguiente > hoy ? hoy : siguiente;
    });
  }

  function volverAHoy() {
    setFechaSeleccionada(hoy);
  }

  function manejarRecargaManual() {
    setRecargando(true);
    void cargarDatos();
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contenido}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={recargando}
          onRefresh={manejarRecargaManual}
        />
      }
    >
      {/* Selector de día */}
      <View style={styles.selectorFechaCard}>
        <Pressable
          style={styles.botonFlecha}
          onPress={irADiaAnterior}
          accessibilityLabel="Día anterior"
        >
          <Ionicons name="chevron-back" size={20} color={COLORS.text} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.centroFecha,
            pressed && styles.centroFechaPresionado,
          ]}
          onPress={() => setCalendarioVisible(true)}
          accessibilityLabel="Abrir calendario para elegir fecha"
        >
          <View style={styles.filaFechaTitulo}>
            <Ionicons
              name="calendar-outline"
              size={16}
              color={COLORS.primary}
            />
            <Text style={styles.textoFechaPrincipal}>
              {formatearFechaLegible(fechaSeleccionada)}
            </Text>
            <Ionicons
              name="chevron-down"
              size={15}
              color={COLORS.textMuted}
            />
          </View>
          <Text style={styles.textoFechaCodigo}>{fechaSeleccionada}</Text>
        </Pressable>

        <Pressable
          style={[styles.botonFlecha, esHoy && styles.botonFlechaDeshabilitado]}
          onPress={irADiaSiguiente}
          disabled={esHoy}
          accessibilityLabel="Día siguiente"
        >
          <Ionicons
            name="chevron-forward"
            size={20}
            color={esHoy ? COLORS.textMuted : COLORS.text}
          />
        </Pressable>
      </View>

      {!esHoy && (
        <Pressable style={styles.botonVolverHoy} onPress={volverAHoy}>
          <Text style={styles.textoVolverHoy}>Volver a hoy</Text>
        </Pressable>
      )}

      {/* Tarjeta principal de ganancia real */}
      <View
        style={[
          styles.tarjetaGanancia,
          resumen.ganancia_real < 0 && styles.tarjetaGananciaPeligro,
        ]}
      >
        <Text style={styles.gananciaLabel}>
          {esHoy ? "Ganas hoy (ganancia real)" : "Ganaste este día"}
        </Text>
        <Text
          style={[
            styles.gananciaValor,
            resumen.ganancia_real < 0 ? styles.textoPeligro : styles.textoExito,
          ]}
        >
          {formatearMoneda(resumen.ganancia_real)}
        </Text>
        <Text style={styles.gananciaSubtexto}>
          {resumen.total_ventas === 1
            ? "1 venta registrada"
            : `${resumen.total_ventas} ventas registradas`}{" "}
          ·{" "}
          {resumen.total_unidades === 1
            ? "1 pieza vendida"
            : `${resumen.total_unidades} piezas vendidas`}
        </Text>
      </View>

      {/* Métricas secundarias del día */}
      <View style={styles.metricasRow}>
        <View style={styles.metricaCard}>
          <Text style={styles.metricaLabel}>Cobrado</Text>
          <Text style={styles.metricaValor}>
            {formatearMoneda(resumen.ingresos_totales)}
          </Text>
        </View>

        <View style={styles.metricaCard}>
          <Text style={styles.metricaLabel}>Tu costo</Text>
          <Text style={styles.metricaValor}>
            {formatearMoneda(resumen.costo_total)}
          </Text>
        </View>

        <View style={styles.metricaCard}>
          <Text style={styles.metricaLabel}>Vs. precio normal</Text>
          <Text
            style={[
              styles.metricaValor,
              resumen.diferencia_vs_esperado < 0
                ? styles.textoAviso
                : resumen.diferencia_vs_esperado > 0
                  ? styles.textoExito
                  : styles.textoNeutro,
            ]}
          >
            {formatearDiferencia(resumen.diferencia_vs_esperado)}
          </Text>
        </View>
      </View>

      {/* Sección de variación de precios por producto */}
      <View style={styles.seccionHeader}>
        <View style={styles.seccionTituloBox}>
          <Text style={styles.seccionTitulo}>¿Dónde estás bajando precio?</Text>
          <Text style={styles.seccionSubtitulo}>
            Ordenado de mayor descuento cedido a mejor precio logrado.
          </Text>
        </View>

        <View style={styles.segmentado}>
          <Pressable
            style={[
              styles.segmentoBtn,
              modoVariacion === "dia" && styles.segmentoBtnActivo,
            ]}
            onPress={() => setModoVariacion("dia")}
          >
            <Text
              style={[
                styles.segmentoTexto,
                modoVariacion === "dia" && styles.segmentoTextoActivo,
              ]}
            >
              Este día
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.segmentoBtn,
              modoVariacion === "historial" && styles.segmentoBtnActivo,
            ]}
            onPress={() => setModoVariacion("historial")}
          >
            <Text
              style={[
                styles.segmentoTexto,
                modoVariacion === "historial" && styles.segmentoTextoActivo,
              ]}
            >
              Historial
            </Text>
          </Pressable>
        </View>
      </View>

      {variaciones.length === 0 ? (
        <View style={styles.vacioCard}>
          <Ionicons
            name="analytics-outline"
            size={28}
            color={COLORS.textMuted}
          />
          <Text style={styles.vacioTexto}>
            {cargando
              ? "Calculando variaciones..."
              : modoVariacion === "dia"
                ? "No hay ventas en este día para comparar precios."
                : "Aún no hay ventas registradas en el historial."}
          </Text>
        </View>
      ) : (
        <View style={styles.listaCards}>
          {variaciones.map((item) => {
            const huboDescuento = item.diferencia_total < 0;
            const huboExtra = item.diferencia_total > 0;

            return (
              <View key={item.producto_id} style={styles.tarjetaItem}>
                <View style={styles.filaSuperiorItem}>
                  <Text style={styles.nombreItem} numberOfLines={2}>
                    {item.producto_nombre}
                  </Text>

                  <View
                    style={[
                      styles.badgeVariacion,
                      huboDescuento
                        ? styles.badgeAviso
                        : huboExtra
                          ? styles.badgeExito
                          : styles.badgeNeutro,
                    ]}
                  >
                    <Text
                      style={[
                        styles.textoBadge,
                        huboDescuento
                          ? styles.textoAviso
                          : huboExtra
                            ? styles.textoExito
                            : styles.textoNeutro,
                      ]}
                    >
                      {item.diferencia_total === 0
                        ? "Al precio normal"
                        : formatearDiferencia(item.diferencia_total)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.detalleSecundario}>
                  Vendiste {item.unidades_vendidas}{" "}
                  {item.unidades_vendidas === 1 ? "pieza" : "piezas"}
                  {item.unidades_bajo_esperado > 0
                    ? ` · ${item.unidades_bajo_esperado} por debajo de tu precio normal`
                    : " · Ninguna por debajo de tu precio normal"}
                </Text>

                <View style={styles.filaDetalleGrid}>
                  <View style={styles.detalleCol}>
                    <Text style={styles.detalleLabel}>Esperabas cobrar</Text>
                    <Text style={styles.detalleValor}>
                      {formatearMoneda(item.total_esperado)}
                    </Text>
                  </View>

                  <View style={styles.detalleCol}>
                    <Text style={styles.detalleLabel}>Cobraste real</Text>
                    <Text style={styles.detalleValor}>
                      {formatearMoneda(item.total_real)}
                    </Text>
                  </View>

                  <View style={styles.detalleCol}>
                    <Text style={styles.detalleLabel}>Ganancia real</Text>
                    <Text
                      style={[
                        styles.detalleValor,
                        item.ganancia_real < 0
                          ? styles.textoPeligro
                          : styles.textoExito,
                      ]}
                    >
                      {formatearMoneda(item.ganancia_real)}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Sección de historial de ventas del día */}
      <View style={styles.seccionHeaderSimple}>
        <Text style={styles.seccionTitulo}>
          Ventas de {formatearFechaLegible(fechaSeleccionada).toLowerCase()}
        </Text>
        <Text style={styles.seccionSubtitulo}>
          Detalle individual en orden de la más reciente a la primera.
        </Text>
      </View>

      {ventasDia.length === 0 ? (
        <View style={styles.vacioCard}>
          <Ionicons
            name="receipt-outline"
            size={28}
            color={COLORS.textMuted}
          />
          <Text style={styles.vacioTexto}>
            {cargando
              ? "Cargando ventas..."
              : "No se registraron ventas en esta fecha."}
          </Text>
        </View>
      ) : (
        <View style={styles.listaCards}>
          {ventasDia.map((venta) => {
            const totalCobrado = venta.precio_venta_real * venta.cantidad;
            const ganancia =
              (venta.precio_venta_real - venta.precio_costo_momento) *
              venta.cantidad;
            const diferencia =
              (venta.precio_venta_real - venta.precio_esperado_momento) *
              venta.cantidad;

            return (
              <View key={venta.id} style={styles.tarjetaItem}>
                <View style={styles.filaSuperiorItem}>
                  <View style={styles.ventaTituloBox}>
                    <Text style={styles.nombreItem} numberOfLines={1}>
                      {venta.producto_nombre}
                    </Text>
                    <Text style={styles.ventaMeta}>
                      {extraerHoraCorta(venta.vendido_en)} · {venta.cantidad} ×{" "}
                      {formatearMoneda(venta.precio_venta_real)}
                    </Text>
                  </View>

                  <View style={styles.ventaMontosBox}>
                    <Text style={styles.ventaTotal}>
                      {formatearMoneda(totalCobrado)}
                    </Text>
                    <Text
                      style={[
                        styles.ventaGanancia,
                        ganancia < 0 ? styles.textoPeligro : styles.textoExito,
                      ]}
                    >
                      Ganas {formatearMoneda(ganancia)}
                    </Text>
                  </View>
                </View>

                {diferencia !== 0 && (
                  <Text
                    style={[
                      styles.notaVariacionVenta,
                      diferencia < 0 ? styles.textoAviso : styles.textoExito,
                    ]}
                  >
                    Precio normal:{" "}
                    {formatearMoneda(venta.precio_esperado_momento)} c/u ·{" "}
                    {diferencia < 0
                      ? `Bajaste ${formatearMoneda(Math.abs(diferencia))} en total`
                      : `Cobraste ${formatearMoneda(diferencia)} extra`}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      )}

      <CalendarioModal
        visible={calendarioVisible}
        fechaSeleccionada={fechaSeleccionada}
        fechaMaxima={hoy}
        onSeleccionar={(fecha) => {
          setFechaSeleccionada(fecha);
          setCalendarioVisible(false);
        }}
        onCerrar={() => setCalendarioVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  contenido: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  selectorFechaCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 8,
  },
  botonFlecha: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  botonFlechaDeshabilitado: {
    opacity: 0.4,
  },
  centroFecha: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 4,
    borderRadius: 10,
  },
  centroFechaPresionado: {
    backgroundColor: COLORS.background,
  },
  filaFechaTitulo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  textoFechaPrincipal: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
  },
  textoFechaCodigo: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  botonVolverHoy: {
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    marginTop: -4,
  },
  textoVolverHoy: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  tarjetaGanancia: {
    backgroundColor: "#F0FDF4",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#BBF7D0",
    padding: 16,
    alignItems: "center",
    gap: 4,
  },
  tarjetaGananciaPeligro: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  gananciaLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  gananciaValor: {
    fontSize: 30,
    fontWeight: "800",
  },
  gananciaSubtexto: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  metricasRow: {
    flexDirection: "row",
    gap: 8,
  },
  metricaCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  metricaLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: "center",
  },
  metricaValor: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 4,
  },
  seccionHeader: {
    marginTop: 8,
    gap: 10,
  },
  seccionHeaderSimple: {
    marginTop: 8,
    gap: 2,
  },
  seccionTituloBox: {
    gap: 2,
  },
  seccionTitulo: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
  },
  seccionSubtitulo: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  segmentado: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    gap: 4,
  },
  segmentoBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  segmentoBtnActivo: {
    backgroundColor: COLORS.primary,
  },
  segmentoTexto: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  segmentoTextoActivo: {
    color: "#FFFFFF",
  },
  listaCards: {
    gap: 10,
  },
  tarjetaItem: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
  },
  filaSuperiorItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  nombreItem: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },
  badgeVariacion: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeAviso: {
    backgroundColor: "#FEF3C7",
  },
  badgeExito: {
    backgroundColor: "#DCFCE7",
  },
  badgeNeutro: {
    backgroundColor: COLORS.background,
  },
  textoBadge: {
    fontSize: 12,
    fontWeight: "700",
  },
  detalleSecundario: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  filaDetalleGrid: {
    flexDirection: "row",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  detalleCol: {
    flex: 1,
  },
  detalleLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  detalleValor: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 2,
  },
  ventaTituloBox: {
    flex: 1,
    gap: 2,
  },
  ventaMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  ventaMontosBox: {
    alignItems: "flex-end",
    gap: 2,
  },
  ventaTotal: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },
  ventaGanancia: {
    fontSize: 12,
    fontWeight: "600",
  },
  notaVariacionVenta: {
    fontSize: 12,
    fontWeight: "600",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  vacioCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 8,
  },
  vacioTexto: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
  },
  textoExito: {
    color: COLORS.success,
  },
  textoPeligro: {
    color: COLORS.danger,
  },
  textoAviso: {
    color: COLORS.warning,
  },
  textoNeutro: {
    color: COLORS.textMuted,
  },
});