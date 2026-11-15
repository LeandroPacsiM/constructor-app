import { StyleSheet, Text, TextInput } from 'react-native';
import { colors, spacing, radius } from '../theme/colors';

// Campo de formulario con etiqueta: mismo alto y bordes en toda la app.
export default function AppInput({ label, style, ...props }) {
  return (
    <>
      {!!label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={[styles.input, style]}
        placeholderTextColor={colors.placeholder}
        autoCorrect={false}
        {...props}
      />
    </>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 4,
    marginTop: spacing.md,
  },
  input: {
    height: 48,
    backgroundColor: colors.inputBg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
