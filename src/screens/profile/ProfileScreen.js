import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { colors, spacing, radius } from "../../theme/colors";
import { CONTENT_MAX_WIDTH } from "../../theme/responsive";
import { updatePerfil, uploadFoto } from "../../services/userService";
import { rehostImagen } from "../../services/productService";
import {
  getRemember,
  setRemember as saveRememberPref,
} from "../../services/storageService";
import ConfirmDialog from "../../components/ConfirmDialog";


export default function ProfileScreen({ user, onLogout, onUserChanged }) {
  const navigation = useNavigation();
  const [editing, setEditing] = useState(false);
  const [nombre, setNombre] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [remember, setRemember] = useState(true);
  const [localPhoto, setLocalPhoto] = useState(null); 
  const [focusTick, setFocusTick] = useState(0); 
  const [error, setError] = useState("");
  const [confirmLogout, setConfirmLogout] = useState(false);
  const initial = String(user?.nombre || "?")
    .trim()
    .charAt(0)
    .toUpperCase();
  const isAdmin = user?.rol === "ADMIN";

  useEffect(() => {
    getRemember().then(setRemember);
  }, []);

 
  useFocusEffect(
    useCallback(() => {
      setFocusTick((t) => t + 1);
      setLocalPhoto(null);
    }, []),
  );

  async function onToggleRemember(v) {
    setRemember(v);
    await saveRememberPref(v);
  }
  
  const fotoRemota = rehostImagen(user?.foto);
  const fotoUri =
    localPhoto ||
    (fotoRemota ? `${fotoRemota}?t=${user.fotoTs ?? 0}-${focusTick}` : null);

  async function onSaveNombre() {
    if (!nombre.trim()) {
      setError("El nombre no puede estar vacío.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const res = await updatePerfil({ nombre });
      onUserChanged?.({ ...res.user, fotoTs: user?.fotoTs });
      setEditing(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function onPickPhoto() {
    setError("");
    let ImagePicker;
    try {
      ImagePicker = require("expo-image-picker");
    } catch {
      setError(
        "Galería no disponible en esta instalación. Reinstala Expo Go y reabre la app.",
      );
      return;
    }
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setError("Permite el acceso a tus fotos para subir la imagen.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (result.canceled) return;
      setUploading(true);
      try {
        const res = await uploadFoto(result.assets[0].uri, result.assets[0]);
        setLocalPhoto(result.assets[0].uri); 
        onUserChanged?.(res.user);
      } catch (e) {
        setError(e.message);
      } finally {
        setUploading(false);
      }
    } catch {
      setError(
        "No se pudo abrir la galería. Reinicia la app con caché limpia (expo start --clear).",
      );
    }
  }

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <View style={styles.iconBtn} />
        <Text style={styles.title}>Mi Perfil</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
      >

      <View style={styles.card}>
        <TouchableOpacity
          onPress={onPickPhoto}
          activeOpacity={0.8}
          disabled={uploading}
        >
          <View style={styles.avatar}>
            {fotoUri ? (
              <Image source={{ uri: fotoUri }} style={styles.avatarImg} />
            ) : (
              <Text style={styles.avatarTxt}>{initial}</Text>
            )}
            <View style={styles.camBadge}>
              {uploading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <MaterialIcons name="photo-camera" size={14} color="#fff" />
              )}
            </View>
          </View>
        </TouchableOpacity>
        <View style={styles.info}>
          {editing ? (
            <View style={styles.editRow}>
              <TextInput
                style={styles.editInput}
                value={nombre}
                onChangeText={setNombre}
                placeholder="Nombre completo"
                placeholderTextColor={colors.placeholder}
                autoFocus
                onSubmitEditing={onSaveNombre}
              />
              <TouchableOpacity
                onPress={onSaveNombre}
                hitSlop={10}
                disabled={saving}
              >
                <MaterialIcons name="check" size={22} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setEditing(false);
                  setError("");
                }}
                hitSlop={10}
              >
                <MaterialIcons
                  name="close"
                  size={22}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.nameRow}>
              <Text style={styles.name}>{user?.nombre}</Text>
              <TouchableOpacity
                onPress={() => {
                  setNombre(user?.nombre || "");
                  setEditing(true);
                  setError("");
                }}
                hitSlop={10}
              >
                <MaterialIcons name="edit" size={18} color={colors.primary} />
              </TouchableOpacity>
            </View>
          )}
          <Text style={styles.doc}>{user?.documento}</Text>
          <View
            style={[
              styles.roleBadge,
              isAdmin ? styles.roleAdmin : styles.roleClient,
            ]}
          >
            <Text style={styles.roleTxt}>{user?.rol}</Text>
          </View>
        </View>
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity
        style={styles.menuRow}
        onPress={() => navigation.navigate("Orders")}
        activeOpacity={0.7}
      >
        <MaterialIcons name="receipt-long" size={22} color={colors.primary} />
        <Text style={styles.menuTxt}>Mis pedidos</Text>
        <MaterialIcons
          name="chevron-right"
          size={22}
          color={colors.textMuted}
        />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.menuRow}
        onPress={() => navigation.navigate("ChangePassword")}
        activeOpacity={0.7}
      >
        <MaterialIcons name="lock-outline" size={22} color={colors.primary} />
        <Text style={styles.menuTxt}>Cambiar clave</Text>
        <MaterialIcons
          name="chevron-right"
          size={22}
          color={colors.textMuted}
        />
      </TouchableOpacity>

      {isAdmin && (
        <>
          <Text style={styles.sectionTitle}>Administración</Text>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => navigation.navigate("Dashboard")}
            activeOpacity={0.7}
          >
            <MaterialIcons name="dashboard" size={22} color={colors.primary} />
            <Text style={styles.menuTxt}>Dashboard</Text>
            <MaterialIcons
              name="chevron-right"
              size={22}
              color={colors.textMuted}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => navigation.navigate("Users")}
            activeOpacity={0.7}
          >
            <MaterialIcons name="group" size={22} color={colors.primary} />
            <Text style={styles.menuTxt}>Gestión de usuarios</Text>
            <MaterialIcons
              name="chevron-right"
              size={22}
              color={colors.textMuted}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => navigation.navigate("Products")}
            activeOpacity={0.7}
          >
            <MaterialIcons name="inventory-2" size={22} color={colors.primary} />
            <Text style={styles.menuTxt}>Gestión de productos</Text>
            <MaterialIcons
              name="chevron-right"
              size={22}
              color={colors.textMuted}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => navigation.navigate("OrdersAdmin")}
            activeOpacity={0.7}
          >
            <MaterialIcons
              name="receipt-long"
              size={22}
              color={colors.primary}
            />
            <Text style={styles.menuTxt}>Gestión de pedidos</Text>
            <MaterialIcons
              name="chevron-right"
              size={22}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        </>
      )}

      <Text style={styles.sectionTitle}>Preferencias</Text>
      <View style={styles.menuRow}>
        <MaterialIcons name="phonelink-lock" size={22} color={colors.primary} />
        <Text style={styles.menuTxt}>Mantener sesión iniciada</Text>
        <Switch
          value={remember}
          onValueChange={onToggleRemember}
          trackColor={{ false: colors.placeholder, true: colors.primary }}
          thumbColor="#fff"
        />
      </View>

      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={() => setConfirmLogout(true)}
        activeOpacity={0.85}
      >
        <MaterialIcons name="logout" size={18} color="#fff" />
        <Text style={styles.logoutTxt}>Cerrar sesión</Text>
      </TouchableOpacity>

      </ScrollView>

      <ConfirmDialog
        visible={confirmLogout}
        title="Cerrar sesión"
        message="¿Seguro que quieres salir de tu cuenta?"
        confirmLabel="Salir"
        onConfirm={() => {
          setConfirmLogout(false);
          onLogout();
        }}
        onCancel={() => setConfirmLogout(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: 48,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.lg,
  },
  iconBtn: { width: 40, alignItems: "flex-start", paddingVertical: spacing.sm },
  title: { fontSize: 20, fontWeight: "700", color: colors.primary },
  body: { paddingBottom: spacing.xl },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    elevation: 2,
    shadowColor: colors.cardShadow,
    shadowOpacity: 1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImg: { width: 60, height: 60 },
  avatarTxt: { color: "#fff", fontSize: 24, fontWeight: "700" },
  camBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  info: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  name: { fontSize: 17, fontWeight: "700", color: colors.text, flexShrink: 1 },
  editRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  editInput: {
    flex: 1,
    height: 40,
    backgroundColor: colors.inputBg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    fontSize: 15,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  doc: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  roleBadge: {
    alignSelf: "flex-start",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 6,
  },
  roleClient: { backgroundColor: colors.primary },
  roleAdmin: { backgroundColor: colors.accent },
  roleTxt: { color: "#fff", fontSize: 11, fontWeight: "700" },
  error: {
    color: colors.accent,
    fontSize: 13,
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  menuTxt: { flex: 1, fontSize: 15, color: colors.text },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textMuted,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    marginTop: spacing.md,
  },
  logoutTxt: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
