import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { colors, spacing } from "../../theme/colors";
import { changePassword } from "../../services/authService";
import AppButton from "../../components/AppButton";
import AppPasswordInput from "../../components/AppPasswordInput";

export default function ChangePasswordScreen({ onSessionExpired }) {
  const navigation = useNavigation();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function onGuardar() {
    if (!actual || !nueva) {
      setError("Ingresa tu clave actual y la nueva.");
      return;
    }
    if (nueva.trim().length < 4) {
      setError("La nueva clave debe tener al menos 4 caracteres.");
      return;
    }
    if (nueva !== confirmar) {
      setError("La confirmación no coincide.");
      return;
    }
    if (nueva.trim() === actual.trim()) {
      setError("La nueva clave debe ser diferente a la actual.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await changePassword({
        actual: actual.trim(),
        nueva: nueva.trim(),
      });
      setDone(res.message);
    } catch (e) {
      if (
        e.status === 401 &&
        !/actual/i.test(e.message || "") &&
        onSessionExpired
      ) {
        onSessionExpired();
        return;
      }
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={12}
            style={styles.iconBtn}
          >
            <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>Cambiar clave</Text>
          <View style={styles.iconBtn} />
        </View>

        {done ? (
          <View style={styles.center}>
            <MaterialIcons name="check-circle" size={56} color={colors.primary} />
            <Text style={styles.done}>{done}</Text>
            <AppButton title="Volver al perfil" onPress={() => navigation.goBack()} />
          </View>
        ) : (
          <>
            <AppPasswordInput
              label="Clave actual"
              placeholder="tu clave actual"
              value={actual}
              onChangeText={setActual}
            />

            <AppPasswordInput
              label="Nueva clave"
              placeholder="mínimo 4 caracteres"
              value={nueva}
              onChangeText={setNueva}
            />

            <AppPasswordInput
              label="Confirmar nueva clave"
              placeholder="repite la nueva clave"
              value={confirmar}
              onChangeText={setConfirmar}
              onSubmitEditing={onGuardar}
            />

            {!!error && <Text style={styles.error}>{error}</Text>}

            <AppButton
              title="Guardar nueva clave"
              loadingTitle="Guardando…"
              loading={loading}
              onPress={onGuardar}
            />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  page: {
    flexGrow: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: 48,
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.lg,
  },
  iconBtn: { width: 40, alignItems: "flex-start", paddingVertical: spacing.sm },
  title: { fontSize: 20, fontWeight: "700", color: colors.primary },
  error: { color: colors.accent, fontSize: 13, marginTop: spacing.sm },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  done: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: "600",
    textAlign: "center",
  },
});
