import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { colors, spacing, radius } from '../theme/colors';



export default function AppButton({
  title,
  loadingTitle,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  style,
}) {
  const off = loading || disabled;
  return (
    <TouchableOpacity
      style={[
        styles.btn,
        variant === 'danger' ? styles.danger : styles.primary,
        off && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={off}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy: loading }}
    >
      <Text style={styles.txt}>
        {loading && loadingTitle ? loadingTitle : title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    height: 48,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  primary: { backgroundColor: colors.primary },
  danger: { backgroundColor: colors.accent },
  disabled: { opacity: 0.6 },
  txt: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
