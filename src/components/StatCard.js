import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../theme/colors';

// Tarjeta con una cifra destacada para el dashboard y reportes.
export default function StatCard({ icon, value, label, style }) {
  return (
    <View style={[styles.card, style]}>
      <MaterialIcons name={icon} size={24} color={colors.primary} />
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.label} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 4,
  },
  value: { fontSize: 20, fontWeight: '700', color: colors.text },
  label: { fontSize: 12, color: colors.textMuted },
});
