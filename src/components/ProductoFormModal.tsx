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
import type { NuevoProductoInput, Producto } from "@/types/models";
import {
  centavosATextoInput,
  formatearMoneda,
  pesosACentavos,
} from "@/utils/format";

interface ProductoFormModalProps {
  visible: boolean;
  productoEditar: Producto | null;
  onCerrar: () => void;
  onGuardar: (datos: NuevoProductoInput) => Promise<void>;
}

export function ProductoFormModal({
  visible,
  productoEditar,
  onCerrar,
  onGuardar,
}: ProductoFormModalProps) {
  const [nombre, setNombre] = useState("");
  const [stockTexto, setStockTexto] = useState("0");
  const [costoTexto, setCostoTexto] = useState("");
  const [esperadoTexto, setEsperadoTexto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const esEdicion = productoEditar !== null;

  useEffect(() => {
    if (!visible) {
      return;
    }

    if (productoEditar) {
      setNombre(productoEditar.nombre);
      setStockTexto(String(productoEditar.stock_actual));
      setCostoTexto(centavosATextoInput(productoEditar.precio_costo));
      setEsperadoTexto(centavosATextoInput(productoEditar.precio_esperado));
    } else {
      setNombre("");
      setStockTexto("0");
      setCostoTexto("");
      setEsperadoTexto("");
    }
    setError(null);
    setGuardando(false);
  }, [visible, productoEditar]);

  const costoPreview = pesosACentavos(costoTexto);
  const esperadoPreview = pesosACentavos(esperadoTexto);
  const gananciaPreview =
    costoPreview !== null && esperadoPreview !== null
      ? esperadoPreview - costoPreview
      : null;

  async function manejarGuardar() {
    setError(null);

    const nombreLimpio = nombre.trim();
    if (nombreLimpio.length === 0) {
      setError("Escribe el nombre del producto.");
      return;
    }

    const stockLimpio = stockTexto.trim();
    if (!/^\d+$/.test(stockLimpio)) {
      setError("El stock debe ser un número entero (0 o mayor).");
      return;
    }
    const stockNumero = Number(stockLimpio);

    const precioCosto = pesosACentavos(costoTexto);
    if (precioCosto === null) {
      setError("Ingresa cuánto te cuesta cada pieza (ej. 15.50).");
      return;
    }

    const precioEsperado = pesosACentavos(esperadoTexto);
    if (precioEsperado === null) {
      setError("Ingresa en cuánto lo vendes normalmente (ej. 25.00).");
      return;
    }

    try {
      setGuardando(true);
      await onGuardar({
        nombre: nombreLimpio,
        stock_actual: stockNumero,
        precio_costo: precioCosto,
        precio_esperado: precioEsperado,
      });
    } catch (err) {
      const mensaje =
        err instanceof Error ? err.message : "No se pudo guardar el producto.";
      setError(mensaje);
    } finally {
      setGuardando(false);
    }
  }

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
          <Text style={styles.titulo}>
            {esEdicion ? "Editar producto" : "Nuevo producto"}
          </Text>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.label}>Nombre del producto</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. Agua 1L, Cuaderno, Audífonos"
              placeholderTextColor={COLORS.textMuted}
              value={nombre}
              onChangeText={setNombre}
              autoCapitalize="sentences"
            />

            <Text style={styles.label}>
              {esEdicion ? "Stock actual (piezas)" : "Stock inicial (piezas)"}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="0"
              placeholderTextColor={COLORS.textMuted}
              value={stockTexto}
              onChangeText={setStockTexto}
              keyboardType="number-pad"
            />

            <Text style={styles.label}>¿Cuánto te cuesta? ($)</Text>
            <Text style={styles.ayuda}>
              Lo que pagas por cada pieza (tu inversión).
            </Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={COLORS.textMuted}
              value={costoTexto}
              onChangeText={setCostoTexto}
              keyboardType="decimal-pad"
            />

            <Text style={styles.label}>¿En cuánto lo vendes? ($)</Text>
            <Text style={styles.ayuda}>
              Precio normal al cliente (puedes ajustarlo al vender).
            </Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={COLORS.textMuted}
              value={esperadoTexto}
              onChangeText={setEsperadoTexto}
              keyboardType="decimal-pad"
            />

            {gananciaPreview !== null && (
              <View
                style={[
                  styles.previewBox,
                  gananciaPreview < 0 && styles.previewBoxAlerta,
                ]}
              >
                <Text style={styles.previewLabel}>Ganas por pieza:</Text>
                <Text
                  style={[
                    styles.previewValor,
                    gananciaPreview < 0
                      ? styles.textoPeligro
                      : styles.textoExito,
                  ]}
                >
                  {formatearMoneda(gananciaPreview)}
                </Text>
                {gananciaPreview < 0 && (
                  <Text style={styles.previewNota}>
                    Aviso: lo estás vendiendo más barato de lo que te cuesta.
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
                  void manejarGuardar();
                }}
                disabled={guardando}
              >
                <Text style={styles.textoBotonPrimario}>
                  {guardando
                    ? "Guardando..."
                    : esEdicion
                      ? "Guardar cambios"
                      : "Agregar"}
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
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 4,
    marginTop: 12,
  },
  ayuda: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: COLORS.background,
  },
  previewBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  previewBoxAlerta: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  previewLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  previewValor: {
    fontSize: 17,
    fontWeight: "700",
    marginTop: 2,
  },
  previewNota: {
    fontSize: 12,
    color: COLORS.danger,
    marginTop: 4,
  },
  textoExito: {
    color: COLORS.success,
  },
  textoPeligro: {
    color: COLORS.danger,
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
    marginTop: 20,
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