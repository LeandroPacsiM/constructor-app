import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

// Etiqueta de rol: ADMIN naranja, STAFF verde, CLIENTE azul petróleo.
export default function RoleBadge({ rol }) {
  const badge =
    rol === 'ADMIN'
      ? styles.admin
      : rol === 'STAFF'
        ? styles.staff
        : styles.client;
  return (
    <View style={[styles.badge, badge]}>
      <Text style={styles.txt}>{rol}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  admin: { backgroundColor: colors.accent },
  staff: { backgroundColor: '#2E7D5B' },
  client: { backgroundColor: colors.primary },
  txt: { color: '#fff', fontSize: 11, fontWeight: '700' },
});
