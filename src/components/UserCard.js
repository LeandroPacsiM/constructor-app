import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../theme/colors';
import RoleBadge from './RoleBadge';

// Fila de usuario para el listado admin: avatar inicial, nombre, documento,
// rol y estado. Toca para ver el detalle.
export default function UserCard({ user, onPress }) {
  const initial = String(user?.nombre || '?').trim().charAt(0).toUpperCase();
  const active = user?.activo !== false;
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.avatar, !active && styles.avatarOff]}>
        <Text style={styles.avatarTxt}>{initial}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {user?.nombre}
          {!active && ' (inactivo)'}
        </Text>
        <Text style={styles.doc} numberOfLines={1}>
          {user?.documento}
        </Text>
        <View style={styles.badges}>
          <RoleBadge rol={user?.rol} />
        </View>
      </View>
      <MaterialIcons name="chevron-right" size={22} color={colors.placeholder} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOff: { backgroundColor: colors.placeholder },
  avatarTxt: { color: '#fff', fontSize: 18, fontWeight: '700' },
  info: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  doc: { fontSize: 13, color: colors.textMuted },
  badges: { flexDirection: 'row', marginTop: 4 },
});
