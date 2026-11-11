import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, spacing } from '../theme/colors';

// Estado vacío reutilizable para listados sin resultados.
export default function EmptyState({ icon = 'inbox', message }) {
  return (
    <View style={styles.center}>
      <MaterialIcons name={icon} size={48} color={colors.placeholder} />
      <Text style={styles.txt}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: spacing.md, marginTop: spacing.xl },
  txt: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
});
