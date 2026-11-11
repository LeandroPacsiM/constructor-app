import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { colors, spacing, radius } from "../theme/colors";

// Pantalla de error de API 

export default function ErrorState({
  title = "Ocurrió un problema",
  message,
  onRetry,
}) {
  return (
    <View style={styles.box}>
      <MaterialIcons name="cloud-off" size={64} color={colors.accent} />
      <Text style={styles.title}>{title}</Text>
      {!!message && <Text style={styles.subtitle}>{message}</Text>}
      {!!onRetry && (
        <TouchableOpacity
          style={styles.retryBtn}
          onPress={onRetry}
          activeOpacity={0.85}
        >
          <Text style={styles.retryTxt}>Reintentar</Text>
        </TouchableOpacity>
      )}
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
  title: {
    marginTop: spacing.md,
    fontSize: 17,
    fontWeight: "700",
    color: colors.text,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 13,
    color: colors.textMuted,
    textAlign: "center",
  },
  retryBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: radius.lg,
  },
  retryTxt: { 
    color: "#fff", 
    fontWeight: "700", 
    fontSize: 14 },
});
