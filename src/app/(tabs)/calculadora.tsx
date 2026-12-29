import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { COLORS } from "@/constants/colors";
import {
  calcularPreciosSugeridos,
  formatearPorcentaje,
  textoAPorcentaje,
} from "@/utils/calculadora";
import { formatearMoneda, pesosACentavos } from "@/utils/format";

const ATAJOS_PORCENTAJE = [20, 30, 40, 50] as const;

export default function CalculadoraScreen() {
  const [costoTexto, setCostoTexto] = useState("");
  const [porcentajeTexto, setPorcentajeTexto] = useState("30");

  const costoCentavos = useMemo(
    () => pesosACentavos(costoTexto),
    [costoTexto]
  );
  const porcentaje = useMemo(
    () => textoAPorcentaje(porcentajeTexto),
    [porcentajeTexto]
  );

  const costoValido = costoCentavos !== null && costoCentavos > 0;
  const hayTexto =
    costoTexto.trim().length > 0 || porcentajeTexto.trim().length > 0;

  const resultado = useMemo(() => {
    if (!costoValido || costoCentavos === null || porcentaje === null) {
      return null;
    }
    return calcularPreciosSugeridos(costoCentavos, porcentaje);
  }, [costoValido, costoCentavos, porcentaje]);

  const mensajeValidacion = useMemo(() => {
    if (costoTexto.trim().length > 0) {
      if (costoCentavos === null) {
        return "Escribe un costo válido (ej. 100 o 45.50).";
      }
      if (costoCentavos === 0) {
        return "El costo debe ser mayor a $0.00 para calcular un precio.";
      }
    }

    if (porcentajeTexto.trim().length > 0 && porcentaje === null) {
      return "Escribe un porcentaje válido mayor a 0 (ej. 30 o 25.5).";
    }

    return null;
  }, [costoTexto, costoCentavos, porcentajeTexto, porcentaje]);

  function limpiarCampos() {
    setCostoTexto("");
    setPorcentajeTexto("30");
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Tarjeta de entrada de datos */}
        <View style={styles.formCard}>
          <View style={styles.encabezadoForm}>
            <Text style={styles.tituloForm}>Calcula tu precio de venta</Text>
            {hayTexto && (
              <Pressable style={styles.botonLimpiar} onPress={limpiarCampos}>
                <Ionicons
                  name="refresh-outline"
                  size={15}
                  color={COLORS.primary}
                />
                <Text style={styles.textoLimpiar}>Limpiar</Text>
              </Pressable>
            )}
          </View>

          <Text style={styles.label}>¿Cuánto te cuesta el producto? ($)</Text>
          <Text style={styles.ayuda}>
            Lo que pagas por cada pieza (tu inversión).
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Ej. 100.00"
            placeholderTextColor={COLORS.textMuted}
            value={costoTexto}
            onChangeText={setCostoTexto}
            keyboardType="decimal-pad"
          />

          <Text style={styles.label}>¿Qué porcentaje quieres ganar? (%)</Text>
          <Text style={styles.ayuda}>
            Elige un atajo o escribe el porcentaje que buscas.
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Ej. 30"
            placeholderTextColor={COLORS.textMuted}
            value={porcentajeTexto}
            onChangeText={setPorcentajeTexto}
            keyboardType="decimal-pad"
          />

          <View style={styles.filaAtajos}>
            {ATAJOS_PORCENTAJE.map((valor) => {
              const seleccionado = porcentajeTexto.trim() === String(valor);
              return (
                <Pressable
                  key={valor}
                  style={[
                    styles.botonAtajo,
                    seleccionado && styles.botonAtajoActivo,
                  ]}
                  onPress={() => setPorcentajeTexto(String(valor))}
                >
                  <Text
                    style={[
                      styles.textoAtajo,
                      seleccionado && styles.textoAtajoActivo,
                    ]}
                  >
                    {valor}%
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {mensajeValidacion !== null && (
            <Text style={styles.error}>{mensajeValidacion}</Text>
          )}
        </View>

        {/* Resultados comparativos */}
        {resultado !== null && porcentaje !== null ? (
          <>
            {/* Opción 1: Markup (sobre el costo) */}
            <View style={[styles.resultadoCard, styles.resultadoCardDestacada]}>
              <View style={styles.filaTituloResultado}>
                <View style={styles.iconoTituloBox}>
                  <Ionicons
                    name="trending-up-outline"
                    size={18}
                    color={COLORS.primary}
                  />
                  <Text style={styles.tituloResultado}>
                    Sobre lo que te cuesta
                  </Text>
                </View>

                <View style={styles.badgeRecomendado}>
                  <Text style={styles.textoBadgeRecomendado}>Más común</Text>
                </View>
              </View>

              <Text style={styles.subtituloMetodo}>
                Markup · Le sumas el {formatearPorcentaje(porcentaje)}{" "}
                directamente a tu costo.
              </Text>

              <View style={styles.filaMontos}>
                <View style={styles.colMonto}>
                  <Text style={styles.montoLabel}>Precio sugerido</Text>
                  <Text style={styles.precioGrande}>
                    {formatearMoneda(resultado.markup.precioSugeridoCentavos)}
                  </Text>
                </View>

                <View style={styles.colMontoDerecha}>
                  <Text style={styles.montoLabel}>Ganas por pieza</Text>
                  <Text style={styles.gananciaGrande}>
                    {formatearMoneda(resultado.markup.gananciaCentavos)}
                  </Text>
                </View>
              </View>

              <Text style={styles.notaEquivalencia}>
                Equivale a un margen real del{" "}
                <Text style={styles.negrita}>
                  {formatearPorcentaje(resultado.markup.porcentajeEquivalente)}
                </Text>{" "}
                sobre lo que paga el cliente.
              </Text>
            </View>

            {/* Opción 2: Margen sobre el precio de venta */}
            <View style={styles.resultadoCard}>
              <View style={styles.filaTituloResultado}>
                <View style={styles.iconoTituloBox}>
                  <Ionicons
                    name="pie-chart-outline"
                    size={18}
                    color={COLORS.text}
                  />
                  <Text style={styles.tituloResultado}>
                    Margen sobre la venta
                  </Text>
                </View>

                <View style={styles.badgeSecundario}>
                  <Text style={styles.textoBadgeSecundario}>
                    Utilidad bruta
                  </Text>
                </View>
              </View>

              {resultado.margen !== null ? (
                <>
                  <Text style={styles.subtituloMetodo}>
                    El {formatearPorcentaje(porcentaje)} del dinero que paga el
                    cliente es tu ganancia.
                  </Text>

                  <View style={styles.filaMontos}>
                    <View style={styles.colMonto}>
                      <Text style={styles.montoLabel}>Precio sugerido</Text>
                      <Text style={styles.precioGrande}>
                        {formatearMoneda(
                          resultado.margen.precioSugeridoCentavos
                        )}
                      </Text>
                    </View>

                    <View style={styles.colMontoDerecha}>
                      <Text style={styles.montoLabel}>Ganas por pieza</Text>
                      <Text style={styles.gananciaGrande}>
                        {formatearMoneda(resultado.margen.gananciaCentavos)}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.notaEquivalencia}>
                    Equivale a sumarle un{" "}
                    <Text style={styles.negrita}>
                      {formatearPorcentaje(
                        resultado.margen.porcentajeEquivalente
                      )}
                    </Text>{" "}
                    extra a lo que te costó.
                  </Text>
                </>
              ) : (
                <View style={styles.avisoLimiteBox}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={20}
                    color={COLORS.warning}
                  />
                  <Text style={styles.textoAvisoLimite}>
                    El margen sobre la venta siempre debe ser menor a 100%,
                    porque una parte del precio que paga el cliente cubre lo que
                    te costó el producto. Para ganancias de 100% o más, usa la
                    opción de arriba (sobre lo que te cuesta).
                  </Text>
                </View>
              )}
            </View>
          </>
        ) : (
          <View style={styles.vacioCard}>
            <Ionicons
              name="calculator-outline"
              size={36}
              color={COLORS.textMuted}
            />
            <Text style={styles.vacioTitulo}>
              Ingresa cuánto te cuesta el producto
            </Text>
            <Text style={styles.vacioSubtitulo}>
              Verás al instante dos formas de calcular tu precio de venta para
              compararlas (por ejemplo, si te cuesta $100 y quieres 30%: $130.00
              sobre costo vs. $142.86 en margen sobre la venta).
            </Text>
          </View>
        )}

        {/* Guía rápida de apoyo */}
        <View style={styles.guiaCard}>
          <View style={styles.guiaHeader}>
            <Ionicons
              name="information-circle-outline"
              size={18}
              color={COLORS.primary}
            />
            <Text style={styles.guiaTitulo}>¿Cuál te conviene usar?</Text>
          </View>

          <Text style={styles.guiaItem}>
            <Text style={styles.negrita}>• Sobre lo que te cuesta:</Text> es la
            más sencilla y rápida para el día a día si compras mercancía y
            quieres ganarle un porcentaje directo a tu inversión.
          </Text>

          <Text style={styles.guiaItem}>
            <Text style={styles.negrita}>• Margen sobre la venta:</Text> te deja
            un colchón más amplio; es ideal si sueles dar descuentos a clientes
            o quieres cubrir gastos extras del negocio.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  contenido: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  encabezadoForm: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  tituloForm: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
  },
  botonLimpiar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "#EFF6FF",
  },
  textoLimpiar: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.text,
    marginTop: 12,
    marginBottom: 3,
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
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  botonAtajoActivo: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  textoAtajo: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.text,
  },
  textoAtajoActivo: {
    color: "#FFFFFF",
  },
  error: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: "500",
    color: COLORS.danger,
  },
  resultadoCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 8,
  },
  resultadoCardDestacada: {
    borderColor: "#BFDBFE",
    backgroundColor: "#F8FAFF",
  },
  filaTituloResultado: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  iconoTituloBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  tituloResultado: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },
  badgeRecomendado: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  textoBadgeRecomendado: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.primary,
  },
  badgeSecundario: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  textoBadgeSecundario: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  subtituloMetodo: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  filaMontos: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingTop: 10,
    paddingBottom: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  colMonto: {
    flex: 1,
  },
  colMontoDerecha: {
    alignItems: "flex-end",
  },
  montoLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  precioGrande: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.text,
    marginTop: 2,
  },
  gananciaGrande: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.success,
    marginTop: 2,
  },
  notaEquivalencia: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  avisoLimiteBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 10,
    padding: 12,
    marginTop: 4,
  },
  textoAvisoLimite: {
    flex: 1,
    fontSize: 12,
    color: COLORS.warning,
    lineHeight: 18,
  },
  vacioCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 26,
    paddingHorizontal: 18,
    alignItems: "center",
    gap: 8,
  },
  vacioTitulo: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
    textAlign: "center",
  },
  vacioSubtitulo: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
    lineHeight: 19,
  },
  guiaCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
  },
  guiaHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  guiaTitulo: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
  },
  guiaItem: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  negrita: {
    fontWeight: "700",
    color: COLORS.text,
  },
});