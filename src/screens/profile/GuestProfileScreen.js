import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, spacing, radius } from '../../theme/colors';
import AppButton from '../../components/AppButton';

// Pestaña Perfil cuando no hay sesión: invita a explorar sin cuenta y a
// ingresar solo al comprar. No sustituye el login (sigue en LoginScreen).
export default function GuestProfileScreen({ notice }) {
  const navigation = useNavigation();
  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <View style={styles.iconBtn} />
        <Text style={styles.title}>Mi Perfil</Text>
        <View style={styles.iconBtn} />
      </View>

      <View style={styles.card}>
        <MaterialIcons name="person-outline" size={40} color={colors.primary} />
        <Text style={styles.heading}>Explora sin cuenta</Text>
        <Text style={styles.body}>
          Mira el catálogo libremente. Solo necesitas ingresar o crear tu cuenta
          cuando decidas comprar.
        </Text>
      </View>

      {!!notice && <Text style={styles.notice}>{notice}</Text>}

      <AppButton title="Ingresar" onPress={() => navigation.navigate('Login')} />
      <TouchableOpacity
        style={styles.registerBtn}
        onPress={() => navigation.navigate('Register')}
        activeOpacity={0.7}
      >
        <Text style={styles.registerTxt}>
          ¿No tienes cuenta? <Text style={styles.registerAccent}>Crear cuenta</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: 48,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  iconBtn: { width: 40 },
  title: { fontSize: 20, fontWeight: '700', color: colors.primary },
  card: {
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    marginBottom: spacing.sm,
  },
  heading: { fontSize: 17, fontWeight: '700', color: colors.text },
  body: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  notice: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  registerBtn: { marginTop: spacing.md, paddingVertical: spacing.sm },
  registerTxt: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  registerAccent: { color: colors.accent, fontWeight: '600' },
});
