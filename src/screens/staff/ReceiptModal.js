import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../theme/colors';
import AppButton from '../../components/AppButton';

function formatFecha(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso || '';
  return d.toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Comprobante en pantalla de la venta de tienda (el PDF llega en la fase 6).
export default function ReceiptModal({ visible, sale, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.top}>
            <MaterialIcons name="check-circle" size={36} color={colors.primary} />
            <Text style={styles.title}>Venta registrada</Text>
            <Text style={styles.subtitle}>El Constructor · Caja</Text>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
            <View style={styles.row}>
              <Text style={styles.label}>Folio</Text>
              <Text style={styles.value}>#{sale?.id}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Fecha</Text>
              <Text style={styles.value}>{formatFecha(sale?.fecha)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Vendedor</Text>
              <Text style={styles.value}>{sale?.vendedor || '—'}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Cliente</Text>
              <Text style={styles.value}>{sale?.clienteNombre || 'Consumidor final'}</Text>
            </View>

            <View style={styles.divider} />

            {(sale?.lines || []).map((l, i) => (
              <View key={`${l.productoId}-${i}`} style={styles.line}>
                <Text style={styles.lineName}>
                  {l.cantidad} × {l.nombre}
                </Text>
                <Text style={styles.linePrice}>
                  S/ {(l.precio * l.cantidad).toFixed(2)}
                </Text>
              </View>
            ))}

            <View style={styles.divider} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total pagado</Text>
              <Text style={styles.total}>S/ {Number(sale?.total || 0).toFixed(2)}</Text>
            </View>
          </ScrollView>

          <AppButton title="Nueva venta" onPress={onClose} />
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityRole="button">
            <Text style={styles.closeTxt}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.xl,
  },
  top: { alignItems: 'center', marginBottom: spacing.md },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, marginTop: spacing.sm },
  subtitle: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  body: { flexGrow: 0 },
  bodyContent: { paddingBottom: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, gap: spacing.md },
  label: { fontSize: 13, color: colors.textMuted },
  value: { fontSize: 13, color: colors.text, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
  line: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, gap: spacing.md },
  lineName: { fontSize: 13, color: colors.text, flex: 1 },
  linePrice: { fontSize: 13, color: colors.text, fontWeight: '600' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
  total: { fontSize: 20, fontWeight: '700', color: colors.accent },
  closeBtn: { alignItems: 'center', paddingVertical: spacing.sm },
  closeTxt: { fontSize: 13, color: colors.textMuted },
});
