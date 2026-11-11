import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../theme/colors';

// Campo de contraseña con mostrar/ocultar propio (cada campo alterna solo).
export default function AppPasswordInput({ label, style, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <>
      {!!label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.row, style]}>
        <TextInput
          style={styles.input}
          placeholderTextColor={colors.placeholder}
          secureTextEntry={!show}
          {...props}
        />
        <TouchableOpacity
          onPress={() => setShow((v) => !v)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        >
          <MaterialIcons
            name={show ? 'visibility-off' : 'visibility'}
            size={22}
            color={colors.primary}
          />
        </TouchableOpacity>
      </View>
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
  row: {
    height: 48,
    backgroundColor: colors.inputBg,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: 8,
  },
  input: { flex: 1, fontSize: 16, color: colors.text },
});
