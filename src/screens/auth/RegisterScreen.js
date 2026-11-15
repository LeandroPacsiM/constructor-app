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
import { register } from "../../services/authService";
import AppButton from "../../components/AppButton";
import AppInput from "../../components/AppInput";
import AppPasswordInput from "../../components/AppPasswordInput";


export default function RegisterScreen({ onRegistered }) {
  const navigation = useNavigation();
  const [nombre, setNombre] = useState("");
  const [documento, setDocumento] = useState("");
  const [clave, setClave] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onCrear() {
    if (!nombre.trim() || !documento.trim() || !clave) {
      setError("Completa nombre, correo o DNI y contraseña.");
      return;
    }
    if (clave.length < 4) {
      setError("La contraseña debe tener al menos 4 caracteres.");
      return;
    }
    if (clave !== confirmar) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await register({ nombre, documento, clave });
      onRegistered?.();
      navigation.navigate("Login");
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
            <MaterialIcons name="handyman" size={32} color={colors.primary} />
          </View>
          <Text style={styles.brand}>El Constructor</Text>
          <Text style={styles.subtitle}>Ferretería · Crear cuenta</Text>
        </View>

        <AppInput
          label="Nombre completo"
          placeholder="Juan Pérez"
          value={nombre}
          onChangeText={setNombre}
        />

        <AppInput
          label="Correo o DNI"
          placeholder="usuario@gmail.com"
          autoCapitalize="none"
          keyboardType="email-address"
          value={documento}
          onChangeText={setDocumento}
        />

        <AppPasswordInput
          label="Contraseña"
          placeholder="mínimo 4 caracteres"
          value={clave}
          onChangeText={setClave}
        />

        <AppPasswordInput
          label="Confirmar contraseña"
          placeholder="repite tu contraseña"
          value={confirmar}
          onChangeText={setConfirmar}
          onSubmitEditing={onCrear}
        />

        {!!error && <Text style={styles.error}>{error}</Text>}

        <AppButton
          title="Crear cuenta"
          loadingTitle="Creando…"
          loading={loading}
          onPress={onCrear}
        />

        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backLink}
          activeOpacity={0.7}
        >
          <Text style={styles.linkMuted}>
            ¿Ya tienes cuenta? <Text style={styles.linkAccent}>Ingresar</Text>
          </Text>
        </TouchableOpacity>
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
});
