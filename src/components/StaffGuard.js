import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, spacing } from '../theme/colors';
import ErrorState from './ErrorState';

// Envuelve pantallas de STAFF/ADMIN (caja y recojos). Un CLIENTE ve
// "Sin permiso" en vez del contenido; el backend igual responde 403.
export default function StaffGuard({ user, title, children }) {
  const navigation = useNavigation();
  const permitido = user?.rol === 'STAFF' || user?.rol === 'ADMIN';
  if (permitido) return children;
  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={12}
          style={styles.iconBtn}
        >
          <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.iconBtn} />
      </View>
      <ErrorState
        title="Sin permiso"
        message="Solo el personal de tienda puede usar esta sección."
      />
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
    marginBottom: spacing.md,
  },
  iconBtn: { width: 40, alignItems: 'flex-start', paddingVertical: spacing.sm },
  title: { fontSize: 20, fontWeight: '700', color: colors.primary },
});
