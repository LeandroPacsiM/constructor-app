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
import { login } from "../../services/authService";
import { setRemember as saveRememberPref } from "../../services/storageService";
import AppButton from "../../components/AppButton";
import AppInput from "../../components/AppInput";
import AppPasswordInput from "../../components/AppPasswordInput";


export default function LoginScreen({ onLogin, notice }) {
  const navigation = useNavigation();
  const [documento, setDocumento] = useState("");
  const [clave, setClave] = useState("");
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onIngresar() {
    if (!documento.trim() || !clave) {
      setError("Ingresa tu correo o DNI y tu contraseña.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await login(documento, clave);
      await saveRememberPref(remember);
      onLogin?.(res.user);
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
          <Text style={styles.subtitle}>Ferretería · Ingreso</Text>
        </View>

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
          placeholder="contraseña"
          value={clave}
          onChangeText={setClave}
          onSubmitEditing={onIngresar}
        />

        {!!notice && !error && <Text style={styles.notice}>{notice}</Text>}
        {!!error && <Text style={styles.error}>{error}</Text>}

        <TouchableOpacity
          style={styles.rememberRow}
          onPress={() => setRemember((v) => !v)}
          activeOpacity={0.7}
        >
          <MaterialIcons
            name={remember ? "check-box" : "check-box-outline-blank"}
            size={22}
            color={colors.primary}
          />
          <Text style={styles.rememberTxt}>Mantener sesión iniciada</Text>
        </TouchableOpacity>

        <AppButton
          title="Ingresar"
          loadingTitle="Ingresando…"
          loading={loading}
          onPress={onIngresar}
        />

        <View style={styles.links}>
          <TouchableOpacity
            onPress={() => navigation.navigate("Register")}
            activeOpacity={0.7}
          >
            <Text style={styles.linkMuted}>
              ¿No tienes cuenta?{" "}
              <Text style={styles.linkAccent}>Crear cuenta</Text>
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate("Recover")}
            activeOpacity={0.7}
          >
            <Text style={styles.linkMuted}>
              ¿Olvidaste tu clave?{" "}
              <Text style={styles.linkAccent}>Recuperar</Text>
            </Text>
          </TouchableOpacity>
        </View>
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
  logoWrap: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  logo: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: colors.inputBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  brand: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.primary,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  error: {
    color: colors.accent,
    fontSize: 13,
    marginTop: spacing.sm,
  },
  rememberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: spacing.md,
  },
  rememberTxt: {
    fontSize: 13,
    color: colors.textMuted,
  },
  notice: {
    color: colors.primary,
    fontSize: 13,
    marginTop: spacing.sm,
    fontWeight: "600",
  },
  links: {
    marginTop: spacing.md,
    gap: 6,
  },
  linkMuted: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: "center",
  },
  linkAccent: {
    color: colors.accent,
    fontWeight: "600",
  },
});
