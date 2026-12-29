import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { COLORS } from "@/constants/colors";
import type { Producto } from "@/types/models";
import {
  centavosATextoInput,
  formatearMoneda,
  pesosACentavos,
} from "@/utils/format";

interface RegistrarVentaModalProps {
  visible: boolean;
  producto: Producto | null;
  onCerrar: () => void;
  onConfirmar: (cantidad: number, precioVentaReal: number) => Promise<void>;
}

export function RegistrarVentaModal({
  visible,
  producto,
  onCerrar,
  onConfirmar,
}: RegistrarVentaModalProps) {
  const [cantidadTexto, setCantidadTexto] = useState("1");
  const [precioTexto, setPrecioTexto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!visible || !producto) {
      return;
    }
    setCantidadTexto("1");
    setPrecioTexto(centavosATextoInput(producto.precio_esperado));
    setError(null);
    setGuardando(false);
  }, [visible, producto]);

  if (!producto) {
    return null;
  }

  const stockMaximo = producto.stock_actual;
  const cantidadLimpia = cantidadTexto.trim();
  const cantidadNumerica = /^\d+$/.test(cantidadLimpia)
    ? Number(cantidadLimpia)
    : null;
  const cantidadValida =
    cantidadNumerica !== null &&
    cantidadNumerica >= 1 &&
    cantidadNumerica <= stockMaximo
      ? cantidadNumerica
      : null;

  const precioCentavos = pesosACentavos(precioTexto);
  const precioFueModificado =
    precioCentavos !== null && precioCentavos !== producto.precio_esperado;

  const totalCobrar =
    cantidadValida !== null && precioCentavos !== null
      ? precioCentavos * cantidadValida
      : null;

  const gananciaVenta =
    cantidadValida !== null && precioCentavos !== null
      ? (precioCentavos - producto.precio_costo) * cantidadValida
      : null;

  const diferenciaVsNormal =
    cantidadValida !== null && precioCentavos !== null
      ? (precioCentavos - producto.precio_esperado) * cantidadValida
      : null;

  function disminuirCantidad() {
    const actual = cantidadNumerica ?? 1;
    if (actual > 1) {
      setCantidadTexto(String(actual - 1));
      setError(null);
    }
  }

  function aumentarCantidad() {
    const actual = cantidadNumerica ?? 0;
    if (actual < stockMaximo) {
      setCantidadTexto(String(actual + 1));
      setError(null);
    }
  }

  function restaurarPrecioNormal() {
    if (!producto) {
      return;
    }
    setPrecioTexto(centavosATextoInput(producto.precio_esperado));
    setError(null);
  }

  async function manejarConfirmar() {
    setError(null);

    if (cantidadNumerica === null || cantidadNumerica < 1) {
      setError("La cantidad debe ser un número entero mayor a 0.");
      return;
    }
    if (cantidadNumerica > stockMaximo) {
      setError(`Solo tienes ${stockMaximo} piezas disponibles en inventario.`);
      return;
    }
    if (precioCentavos === null) {
      setError("Ingresa un precio de venta válido (ej. 25.00).");
      return;
    }

    try {
      setGuardando(true);
      await onConfirmar(cantidadNumerica, precioCentavos);
    } catch (err) {
      const mensaje =
        err instanceof Error ? err.message : "No se pudo registrar la venta.";
      setError(mensaje);
    } finally {
      setGuardando(false);
    }
  }

  const puedeRestar = !guardando && (cantidadNumerica ?? 1) > 1;
  const puedeSumar = !guardando && (cantidadNumerica ?? 0) < stockMaximo;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onCerrar}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.card}>
          <Text style={styles.titulo}>Registrar venta</Text>
          <Text style={styles.nombreProducto}>{producto.nombre}</Text>
          <Text style={styles.metaProducto}>
            Disponibles: <Text style={styles.negrita}>{stockMaximo} pzas</Text>{" "}
            · Te cuesta:{" "}
            <Text style={styles.negrita}>
              {formatearMoneda(producto.precio_costo)}
            </Text>
          </Text>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.label}>¿Cuántas piezas se lleva?</Text>
            <View style={styles.stepperRow}>
              <Pressable
                style={[
                  styles.stepperBtn,
                  !puedeRestar && styles.stepperBtnDeshabilitado,
                ]}
                onPress={disminuirCantidad}
                disabled={!puedeRestar}
              >
                <Text style={styles.stepperBtnTexto}>−</Text>
              </Pressable>

              <TextInput
                style={styles.stepperInput}
                value={cantidadTexto}
                onChangeText={(texto) => {
                  setCantidadTexto(texto);
                  setError(null);
                }}
                keyboardType="number-pad"
                selectTextOnFocus
              />

              <Pressable
                style={[
                  styles.stepperBtn,
                  !puedeSumar && styles.stepperBtnDeshabilitado,
                ]}
                onPress={aumentarCantidad}
                disabled={!puedeSumar}
              >
                <Text style={styles.stepperBtnTexto}>+</Text>
              </Pressable>
            </View>
            <Text style={styles.ayudaCentrada}>
              Toca − / + o escribe la cantidad (máximo {stockMaximo})
            </Text>

            <View style={styles.filaLabelPrecio}>
              <Text style={styles.label}>¿En cuánto lo vendes ahora? ($)</Text>
              {precioFueModificado && (
                <Pressable onPress={restaurarPrecioNormal}>
                  <Text style={styles.linkRestaurar}>Usar normal</Text>
                </Pressable>
              )}
            </View>
            <Text style={styles.ayuda}>
              Precio normal: {formatearMoneda(producto.precio_esperado)} por
              pieza (cámbialo aquí si haces descuento o ajuste).
            </Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={COLORS.textMuted}
              value={precioTexto}
              onChangeText={(texto) => {
                setPrecioTexto(texto);
                setError(null);
              }}
              keyboardType="decimal-pad"
              selectTextOnFocus
            />

            {totalCobrar !== null &&
              gananciaVenta !== null &&
              diferenciaVsNormal !== null && (
                <View
                  style={[
                    styles.resumenBox,
                    gananciaVenta < 0 && styles.resumenBoxAlerta,
                  ]}
                >
                  <View style={styles.resumenFila}>
                    <Text style={styles.resumenLabel}>Total a cobrar:</Text>
                    <Text style={styles.resumenTotal}>
                      {formatearMoneda(totalCobrar)}
                    </Text>
                  </View>

                  <View style={styles.resumenFila}>
                    <Text style={styles.resumenLabel}>Ganas en esta venta:</Text>
                    <Text
                      style={[
                        styles.resumenGanancia,
                        gananciaVenta < 0
                          ? styles.textoPeligro
                          : styles.textoExito,
                      ]}
                    >
                      {formatearMoneda(gananciaVenta)}
                    </Text>
                  </View>

                  {diferenciaVsNormal !== 0 && (
                    <Text
                      style={[
                        styles.resumenVariacion,
                        diferenciaVsNormal < 0
                          ? styles.textoAviso
                          : styles.textoExito,
                      ]}
                    >
                      {diferenciaVsNormal < 0
                        ? `Descuento vs. tu precio normal: ${formatearMoneda(diferenciaVsNormal)}`
                        : `Extra sobre tu precio normal: +${formatearMoneda(diferenciaVsNormal)}`}
                    </Text>
                  )}

                  {gananciaVenta < 0 && (
                    <Text style={styles.alertaPerdida}>
                      Aviso: estás vendiendo por debajo de lo que te cuesta.
                    </Text>
                  )}
                </View>
              )}

            {error !== null && <Text style={styles.error}>{error}</Text>}

            <View style={styles.acciones}>
              <Pressable
                style={[styles.boton, styles.botonSecundario]}
                onPress={onCerrar}
                disabled={guardando}
              >
                <Text style={styles.textoBotonSecundario}>Cancelar</Text>
              </Pressable>

              <Pressable
                style={[
                  styles.boton,
                  styles.botonPrimario,
                  guardando && styles.botonDeshabilitado,
                ]}
                onPress={() => {
                  void manejarConfirmar();
                }}
                disabled={guardando}
              >
                <Text style={styles.textoBotonPrimario}>
                  {guardando ? "Registrando..." : "Confirmar venta"}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    justifyContent: "flex-end",
  },
  card: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: "90%",
  },
  titulo: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.text,
  },
  nombreProducto: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.primary,
    marginTop: 4,
  },
  metaProducto: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
    marginBottom: 8,
  },
  negrita: {
    fontWeight: "700",
    color: COLORS.text,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.text,
    marginTop: 12,
    marginBottom: 6,
  },
  filaLabelPrecio: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  linkRestaurar: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
    marginBottom: 6,
  },
  ayuda: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 6,
  },
  ayudaCentrada: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: "center",
    marginTop: 6,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  stepperBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    alignItems: "center",
    justifyContent: "center",
  },
  stepperBtnDeshabilitado: {
    backgroundColor: COLORS.background,
    borderColor: COLORS.border,
    opacity: 0.45,
  },
  stepperBtnTexto: {
    fontSize: 24,
    fontWeight: "700",
    color: COLORS.primary,
    lineHeight: 26,
  },
  stepperInput: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.text,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: COLORS.text,
    backgroundColor: COLORS.background,
  },
  resumenBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    gap: 6,
  },
  resumenBoxAlerta: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  resumenFila: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  resumenLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  resumenTotal: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.text,
  },
  resumenGanancia: {
    fontSize: 15,
    fontWeight: "700",
  },
  resumenVariacion: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  alertaPerdida: {
    fontSize: 12,
    color: COLORS.danger,
    fontWeight: "600",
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
  error: {
    marginTop: 12,
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: "500",
  },
  acciones: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
    marginBottom: 6,
  },
  boton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  botonPrimario: {
    backgroundColor: COLORS.primary,
  },
  botonSecundario: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  botonDeshabilitado: {
    opacity: 0.6,
  },
  textoBotonPrimario: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15,
  },
  textoBotonSecundario: {
    color: COLORS.text,
    fontWeight: "600",
    fontSize: 15,
  },
});