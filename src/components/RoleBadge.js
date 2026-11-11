import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

// Etiqueta de rol: ADMIN naranja, CLIENTE azul petróleo.
export default function RoleBadge({ rol }) {
  const isAdmin = rol === 'ADMIN';
  return (
    <View style={[styles.badge, isAdmin ? styles.admin : styles.client]}>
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
  client: { backgroundColor: colors.primary },
  txt: { color: '#fff', fontSize: 11, fontWeight: '700' },
});
