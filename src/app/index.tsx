import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSQLiteContext } from "expo-sqlite";

export default function Index() {
  const db = useSQLiteContext();
  const [tablas, setTablas] = useState<string[]>([]);

  useEffect(() => {
    async function verificarTablas() {
      const filas = await db.getAllAsync<{ name: string }>(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
      );
      setTablas(filas.map((fila) => fila.name));
    }

    verificarTablas();
  }, [db]);

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Control de Negocio</Text>
      <Text>Tablas SQLite activas: {tablas.join(", ") || "Cargando..."}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
  },
  titulo: {
    fontSize: 20,
    fontWeight: "bold",
  },
});