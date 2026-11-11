import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, spacing, radius } from '../theme/colors';

// Diálogo de confirmación para acciones delicadas (cambiar rol, desactivar).
export default function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirmar',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.box}>
          <Text style={styles.title}>{title}</Text>
          {!!message && <Text style={styles.message}>{message}</Text>}
          <View style={styles.row}>
            <TouchableOpacity
              style={[styles.btn, styles.cancelBtn]}
              onPress={onCancel}
              disabled={busy}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelTxt}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.btn,
                destructive ? styles.dangerBtn : styles.okBtn,
                busy && styles.btnDisabled,
              ]}
              onPress={onConfirm}
              disabled={busy}
              activeOpacity={0.85}
            >
              <Text style={styles.okTxt}>{busy ? 'Aplicando…' : confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  box: {
    width: '100%',
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  message: { fontSize: 14, color: colors.textMuted, marginTop: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: { borderWidth: 1, borderColor: colors.border },
  cancelTxt: { fontSize: 15, fontWeight: '600', color: colors.textMuted },
  okBtn: { backgroundColor: colors.primary },
  dangerBtn: { backgroundColor: colors.accent },
  btnDisabled: { opacity: 0.6 },
  okTxt: { fontSize: 15, fontWeight: '600', color: '#fff' },
});
