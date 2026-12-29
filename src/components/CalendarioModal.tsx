import { Ionicons } from "@expo/vector-icons";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS } from "@/constants/colors";
import {
  obtenerDiasConVentasEnRango,
  obtenerPrimeraFechaVenta,
} from "@/database/ventas";

interface CalendarioModalProps {
  visible: boolean;
  fechaSeleccionada: string;
  fechaMaxima: string;
  onSeleccionar: (fechaLocal: string) => void;
  onCerrar: () => void;
}

const NOMBRES_MESES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
] as const;

const DIAS_SEMANA = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"] as const;

function parsearAnioMes(fechaLocal: string): { anio: number; mes: number } {
  const [anio = 2000, mes = 1] = fechaLocal.split("-").map(Number);
  return { anio, mes };
}

function construirFechaLocal(anio: number, mes: number, dia: number): string {
  return `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

export function CalendarioModal({
  visible,
  fechaSeleccionada,
  fechaMaxima,
  onSeleccionar,
  onCerrar,
}: CalendarioModalProps) {
  const db = useSQLiteContext();
  const inicial = parsearAnioMes(fechaSeleccionada);

  const [anio, setAnio] = useState(inicial.anio);
  const [mes, setMes] = useState(inicial.mes);
  const [diasConVentas, setDiasConVentas] = useState<Set<string>>(new Set());
  const [primeraFechaVenta, setPrimeraFechaVenta] = useState<string | null>(
    null
  );

  // Al abrir el calendario, posiciona la vista en el mes de la fecha seleccionada
  useEffect(() => {
    if (!visible) {
      return;
    }
    const { anio: anioSel, mes: mesSel } = parsearAnioMes(fechaSeleccionada);
    setAnio(anioSel);
    setMes(mesSel);
  }, [visible, fechaSeleccionada]);

  // Carga los días con ventas del mes visible y la fecha de la primera venta
  useEffect(() => {
    if (!visible) {
      return;
    }

    let activo = true;

    async function cargarMarcas() {
      try {
        const totalDias = new Date(anio, mes, 0).getDate();
        const fechaInicio = construirFechaLocal(anio, mes, 1);
        const fechaFin = construirFechaLocal(anio, mes, totalDias);

        const [dias, primeraFecha] = await Promise.all([
          obtenerDiasConVentasEnRango(db, fechaInicio, fechaFin),
          obtenerPrimeraFechaVenta(db),
        ]);

        if (activo) {
          setDiasConVentas(new Set(dias));
          setPrimeraFechaVenta(primeraFecha);
        }
      } catch {
        // Si falla la carga de marcas visuales, el calendario sigue permitiendo elegir fecha
      }
    }

    void cargarMarcas();

    return () => {
      activo = false;
    };
  }, [visible, db, anio, mes]);

  const maxAnioMes = useMemo(() => parsearAnioMes(fechaMaxima), [fechaMaxima]);
  const puedeAvanzarMes =
    anio < maxAnioMes.anio ||
    (anio === maxAnioMes.anio && mes < maxAnioMes.mes);

  // Construye filas exactas de 7 columnas para evitar desalineaciones por redondeo en Android
  const semanas = useMemo(() => {
    const primerDiaSemana = new Date(anio, mes - 1, 1).getDay();
    const totalDias = new Date(anio, mes, 0).getDate();
    const celdas: (number | null)[] = [];

    for (let i = 0; i < primerDiaSemana; i += 1) {
      celdas.push(null);
    }
    for (let dia = 1; dia <= totalDias; dia += 1) {
      celdas.push(dia);
    }
    while (celdas.length % 7 !== 0) {
      celdas.push(null);
    }

    const filas: (number | null)[][] = [];
    for (let i = 0; i < celdas.length; i += 7) {
      filas.push(celdas.slice(i, i + 7));
    }
    return filas;
  }, [anio, mes]);

  function irMesAnterior() {
    if (mes === 1) {
      setAnio((a) => a - 1);
      setMes(12);
    } else {
      setMes((m) => m - 1);
    }
  }

  function irMesSiguiente() {
    if (!puedeAvanzarMes) {
      return;
    }
    if (mes === 12) {
      setAnio((a) => a + 1);
      setMes(1);
    } else {
      setMes((m) => m + 1);
    }
  }

  const nombreMes = NOMBRES_MESES[mes - 1] ?? "";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCerrar}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.encabezadoModal}>
            <Text style={styles.tituloModal}>Elegir fecha</Text>
            <Pressable
              onPress={onCerrar}
              hitSlop={8}
              accessibilityLabel="Cerrar calendario"
            >
              <Ionicons name="close" size={22} color={COLORS.textMuted} />
            </Pressable>
          </View>

          <View style={styles.navegacionMes}>
            <Pressable
              style={styles.botonMes}
              onPress={irMesAnterior}
              accessibilityLabel="Mes anterior"
            >
              <Ionicons name="chevron-back" size={20} color={COLORS.text} />
            </Pressable>

            <Text style={styles.textoMes}>
              {nombreMes} {anio}
            </Text>

            <Pressable
              style={[
                styles.botonMes,
                !puedeAvanzarMes && styles.botonMesDeshabilitado,
              ]}
              onPress={irMesSiguiente}
              disabled={!puedeAvanzarMes}
              accessibilityLabel="Mes siguiente"
            >
              <Ionicons
                name="chevron-forward"
                size={20}
                color={puedeAvanzarMes ? COLORS.text : COLORS.textMuted}
              />
            </Pressable>
          </View>

          <View style={styles.filaEncabezadoDias}>
            {DIAS_SEMANA.map((diaNombre) => (
              <Text key={diaNombre} style={styles.textoDiaSemana}>
                {diaNombre}
              </Text>
            ))}
          </View>

          <View style={styles.cuadricula}>
            {semanas.map((semana, idxSemana) => (
              <View key={idxSemana} style={styles.filaSemana}>
                {semana.map((dia, idxDia) => {
                  if (dia === null) {
                    return <View key={idxDia} style={styles.celdaVacia} />;
                  }

                  const fechaCelda = construirFechaLocal(anio, mes, dia);
                  const esFuturo = fechaCelda > fechaMaxima;
                  const esSeleccionado = fechaCelda === fechaSeleccionada;
                  const esHoy = fechaCelda === fechaMaxima;
                  const tieneVentas = diasConVentas.has(fechaCelda);

                  return (
                    <Pressable
                      key={idxDia}
                      style={[
                        styles.celdaDia,
                        esHoy && !esSeleccionado && styles.celdaHoy,
                        esSeleccionado && styles.celdaSeleccionada,
                        esFuturo && styles.celdaFutura,
                      ]}
                      onPress={() => onSeleccionar(fechaCelda)}
                      disabled={esFuturo}
                    >
                      <Text
                        style={[
                          styles.numeroDia,
                          esHoy && !esSeleccionado && styles.numeroHoy,
                          esSeleccionado && styles.numeroSeleccionado,
                          esFuturo && styles.numeroFuturo,
                        ]}
                      >
                        {dia}
                      </Text>

                      <View
                        style={[
                          styles.puntoVenta,
                          !tieneVentas && styles.puntoInvisible,
                          esSeleccionado && styles.puntoSobreSeleccion,
                        ]}
                      />
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          <View style={styles.leyenda}>
            <View style={styles.puntoLeyenda} />
            <Text style={styles.textoLeyenda}>Día con ventas registradas</Text>
          </View>

          <View style={styles.atajosRow}>
            {primeraFechaVenta !== null && (
              <Pressable
                style={styles.botonAtajo}
                onPress={() => onSeleccionar(primeraFechaVenta)}
              >
                <Ionicons
                  name="flag-outline"
                  size={15}
                  color={COLORS.primary}
                />
                <Text style={styles.textoAtajo}>Primera venta</Text>
              </Pressable>
            )}

            <Pressable
              style={styles.botonAtajo}
              onPress={() => onSeleccionar(fechaMaxima)}
            >
              <Ionicons name="today-outline" size={15} color={COLORS.primary} />
              <Text style={styles.textoAtajo}>Ir a hoy</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    justifyContent: "center",
    padding: 18,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },
  encabezadoModal: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tituloModal: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.text,
  },
  navegacionMes: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  botonMes: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  botonMesDeshabilitado: {
    opacity: 0.4,
  },
  textoMes: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },
  filaEncabezadoDias: {
    flexDirection: "row",
    marginTop: 4,
  },
  textoDiaSemana: {
    flex: 1,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  cuadricula: {
    gap: 4,
  },
  filaSemana: {
    flexDirection: "row",
    gap: 4,
  },
  celdaVacia: {
    flex: 1,
    height: 42,
  },
  celdaDia: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  celdaHoy: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: "#EFF6FF",
  },
  celdaSeleccionada: {
    backgroundColor: COLORS.primary,
  },
  celdaFutura: {
    opacity: 0.35,
  },
  numeroDia: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.text,
  },
  numeroHoy: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  numeroSeleccionado: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  numeroFuturo: {
    color: COLORS.textMuted,
  },
  puntoVenta: {
    width: 5,
    height: 5,
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  puntoInvisible: {
    backgroundColor: "transparent",
  },
  puntoSobreSeleccion: {
    backgroundColor: "#FFFFFF",
  },
  leyenda: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingTop: 4,
  },
  puntoLeyenda: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  textoLeyenda: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  atajosRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 2,
  },
  botonAtajo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  textoAtajo: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },
});