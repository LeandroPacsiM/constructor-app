import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { colors, spacing } from "../theme/colors";

// Pantalla de carga

export default function LoadingState({ message = "Cargando…" }) {
  return (
    <View style={styles.box}>
      <View style={styles.logo}>
        <MaterialIcons name="handyman" size={40} color={colors.primary} />
      </View>
      <Text style={styles.text}>{message}</Text>
      <ActivityIndicator
        size="large"
        color={colors.primary}
        style={styles.spin}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.inputBg,
    alignItems: "center",
    justifyContent: "center",
  },
  text: { 
    marginTop: spacing.md, 
    fontSize: 15, 
    color: colors.textMuted 
  },
  spin: { 
    marginTop: spacing.md 
  },
});
