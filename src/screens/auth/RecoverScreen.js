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
import { FORM_MAX_WIDTH } from "../../theme/responsive";
import { recoverClave } from "../../services/userService";
import AppButton from "../../components/AppButton";
import AppInput from "../../components/AppInput";
import AppPasswordInput from "../../components/AppPasswordInput";


export default function RecoverScreen() {
  const navigation = useNavigation();
  const goLogin = () => navigation.navigate("Login");
  const [documento, setDocumento] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function onRestablecer() {
    if (!documento.trim() || !nueva) {
      setError("Ingresa tu correo o DNI y la nueva clave.");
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
    setError("");
    setLoading(true);
    try {
      const res = await recoverClave({ documento, nueva: nueva.trim() });
      setDone(res.message);
    } catch (e) {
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
        <View style={styles.logoWrap}>
          <View style={styles.logo}>
            <MaterialIcons name="lock-reset" size={32} color={colors.primary} />
          </View>
          <Text style={styles.brand}>El Constructor</Text>
          <Text style={styles.subtitle}>Ferretería · Recuperar clave</Text>
        </View>

        {done ? (
          <View style={styles.center}>
            <MaterialIcons name="check-circle" size={56} color={colors.primary} />
            <Text style={styles.done}>{done}</Text>
            <AppButton title="Ir al ingreso" onPress={goLogin} />
          </View>
        ) : (
          <>
            <AppInput
              label="Correo o DNI"
              placeholder="usuario@gmail.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={documento}
              onChangeText={setDocumento}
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
              onSubmitEditing={onRestablecer}
            />

            {!!error && <Text style={styles.error}>{error}</Text>}

            <AppButton
              title="Restablecer clave"
              loadingTitle="Restableciendo…"
              loading={loading}
              onPress={onRestablecer}
            />

            <TouchableOpacity
              onPress={goLogin}
              style={styles.backLink}
              activeOpacity={0.7}
            >
              <Text style={styles.linkMuted}>
                Volver al <Text style={styles.linkAccent}>ingreso</Text>
              </Text>
            </TouchableOpacity>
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
    width: "100%",
    maxWidth: FORM_MAX_WIDTH,
    alignSelf: "center",
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: 64,
    paddingBottom: spacing.xl,
  },
  logoWrap: { alignItems: "center", marginBottom: spacing.xl },
  logo: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: colors.inputBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  brand: { fontSize: 22, fontWeight: "700", color: colors.primary },
  subtitle: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  error: { color: colors.accent, fontSize: 13, marginTop: spacing.sm },
  backLink: { marginTop: spacing.md },
  linkMuted: { fontSize: 13, color: colors.textMuted, textAlign: "center" },
  linkAccent: { color: colors.accent, fontWeight: "600" },
  center: { alignItems: "center", gap: spacing.md, marginTop: spacing.xl },
  done: {
    fontSize: 15,
    color: colors.primary,
    fontWeight: "600",
    textAlign: "center",
  },
});
