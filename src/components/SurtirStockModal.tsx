import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { COLORS } from "@/constants/colors";
import type { Producto } from "@/types/models";

interface SurtirStockModalProps {
  visible: boolean;
  producto: Producto | null;
  onCerrar: () => void;
  onConfirmar: (cantidadExtra: number) => Promise<void>;
}

const ATAJOS = [1, 5, 10];

export function SurtirStockModal({
  visible,
  producto,
  onCerrar,
  onConfirmar,
}: SurtirStockModalProps) {
  const [cantidadTexto, setCantidadTexto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (visible) {
      setCantidadTexto("");
      setError(null);
      setGuardando(false);
    }
  }, [visible, producto]);

  const cantidadLimpia = cantidadTexto.trim();
  const cantidadValida =
    /^\d+$/.test(cantidadLimpia) && Number(cantidadLimpia) > 0
      ? Number(cantidadLimpia)
      : null;

  function sumarAtajo(extra: number) {
    const actual = /^\d+$/.test(cantidadTexto.trim())
      ? Number(cantidadTexto.trim())
      : 0;
    setCantidadTexto(String(actual + extra));
    setError(null);
  }

  async function manejarConfirmar() {
    setError(null);

    if (cantidadValida === null) {
      setError("Ingresa una cantidad entera mayor a 0.");
      return;
    }

    try {
      setGuardando(true);
      await onConfirmar(cantidadValida);
    } catch (err) {
      const mensaje =
        err instanceof Error ? err.message : "No se pudo actualizar el stock.";
      setError(mensaje);
    } finally {
      setGuardando(false);
    }
  }

  if (!producto) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCerrar}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.card}>
          <Text style={styles.titulo}>Surtir inventario</Text>
          <Text style={styles.nombreProducto}>{producto.nombre}</Text>
          <Text style={styles.stockActual}>
            Stock actual: <Text style={styles.negrita}>{producto.stock_actual}</Text> piezas
          </Text>

          <Text style={styles.label}>¿Cuántas piezas vas a agregar?</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej. 10"
            placeholderTextColor={COLORS.textMuted}
            value={cantidadTexto}
            onChangeText={setCantidadTexto}
            keyboardType="number-pad"
          />

          <View style={styles.filaAtajos}>
            {ATAJOS.map((valor) => (
              <Pressable
                key={valor}
                style={styles.botonAtajo}
                onPress={() => sumarAtajo(valor)}
              >
                <Text style={styles.textoAtajo}>+{valor}</Text>
              </Pressable>
            ))}
          </View>

          {cantidadValida !== null && (
            <View style={styles.previewBox}>
              <Text style={styles.previewTexto}>
                Nuevo stock total:{" "}
                <Text style={styles.previewTotal}>
                  {producto.stock_actual + cantidadValida} piezas
                </Text>
              </Text>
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
                {guardando ? "Guardando..." : "Sumar stock"}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
  },
  titulo: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.text,
  },
  nombreProducto: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.primary,
    marginTop: 4,
  },
  stockActual: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  negrita: {
    fontWeight: "700",
    color: COLORS.text,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.text,
    marginTop: 14,
    marginBottom: 6,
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
  filaAtajos: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  botonAtajo: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    alignItems: "center",
  },
  textoAtajo: {
    color: COLORS.primary,
    fontWeight: "700",
    fontSize: 14,
  },
  previewBox: {
    marginTop: 12,
    padding: 10,
    borderRadius: 8,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  previewTexto: {
    fontSize: 13,
    color: COLORS.text,
  },
  previewTotal: {
    fontWeight: "700",
    color: COLORS.success,
  },
  error: {
    marginTop: 10,
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: "500",
  },
  acciones: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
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
    fontSize: 14,
  },
  textoBotonSecundario: {
    color: COLORS.text,
    fontWeight: "600",
    fontSize: 14,
  },
});