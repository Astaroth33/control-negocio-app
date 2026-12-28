import { StyleSheet, Text, View } from "react-native";
import { COLORS } from "@/constants/colors";

export default function InventarioScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Inventario</Text>
      <Text style={styles.subtitulo}>
        Aquí darás de alta productos, consultarás existencias y surtirás stock.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 8,
  },
  titulo: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.text,
  },
  subtitulo: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: "center",
  },
});