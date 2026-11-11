import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { colors, spacing } from '../../theme/colors';
import {
  createProduct,
  setProductActive,
  updateProduct,
} from '../../services/productService';
import AdminGuard from '../../components/AdminGuard';
import ConfirmDialog from '../../components/ConfirmDialog';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';

// Formulario de producto (solo ADMIN): crear sin params, editar con
// route.params.product. Valida antes de llamar a la API y confirma
// el cambio de estado (descontinuar/restaurar).
export default function ProductFormScreen({ user, onSessionExpired }) {
  const navigation = useNavigation();
  const route = useRoute();
  const editing = route.params?.product ?? null;

  const [nombre, setNombre] = useState(editing?.nombre ?? '');
  const [precio, setPrecio] = useState(
    editing == null ? '' : String(editing.precio),
  );
  const [stock, setStock] = useState(
    editing == null ? '' : String(editing.stock),
  );
  const [categoria, setCategoria] = useState(editing?.categoria ?? '');
  const [imagen, setImagen] = useState(editing?.imagen ?? '');
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmEstado, setConfirmEstado] = useState(false);
  const [error, setError] = useState('');

  const active = editing?.activo !== false;

  function validate() {
    if (!nombre.trim()) return 'El nombre es obligatorio.';
    const price = Number(precio);
    if (!Number.isFinite(price) || price <= 0) {
      return 'El precio debe ser un número mayor a 0.';
    }
    const qty = Number(stock);
    if (!Number.isInteger(qty) || qty < 0) {
      return 'El stock debe ser un entero mayor o igual a 0.';
    }
    if (!categoria.trim()) return 'La categoría es obligatoria.';
    return '';
  }

  async function onGuardar() {
    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }
    if (saving) return;
    setError('');
    setSaving(true);
    try {
      const body = { nombre, precio, stock, categoria, imagen };
      if (editing) {
        await updateProduct(editing.id, body);
      } else {
        await createProduct(body);
      }
      navigation.goBack();
    } catch (e) {
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || 'No se pudo guardar el producto.');
    } finally {
      setSaving(false);
    }
  }

  async function applyEstado() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await setProductActive(editing.id, !active);
      setConfirmEstado(false);
      navigation.goBack();
    } catch (e) {
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || 'No se pudo cambiar el estado.');
      setConfirmEstado(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminGuard user={user} title={editing ? 'Editar producto' : 'Nuevo producto'}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={12}
            style={styles.iconBtn}
          >
            <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>
            {editing ? 'Editar producto' : 'Nuevo producto'}
          </Text>
          <View style={styles.iconBtn} />
        </View>

        <ScrollView
          contentContainerStyle={styles.form}
          keyboardShouldPersistTaps="handled"
        >
          <AppInput
            label="Nombre"
            placeholder="Cemento Andino 42.5kg"
            value={nombre}
            onChangeText={setNombre}
          />

          <View style={styles.row}>
            <View style={styles.half}>
              <AppInput
                label="Precio (S/)"
                placeholder="28.50"
                value={precio}
                onChangeText={setPrecio}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.half}>
              <AppInput
                label="Stock"
                placeholder="100"
                value={stock}
                onChangeText={setStock}
                keyboardType="number-pad"
              />
            </View>
          </View>

          <AppInput
            label="Categoría"
            placeholder="Cemento, Fierro, Pintura…"
            value={categoria}
            onChangeText={setCategoria}
          />

          <AppInput
            label="URL de imagen (opcional)"
            placeholder="https://…"
            value={imagen}
            onChangeText={setImagen}
            autoCapitalize="none"
            keyboardType="url"
          />

          {!!error && <Text style={styles.error}>{error}</Text>}

          <AppButton
            title={editing ? 'Guardar cambios' : 'Crear producto'}
            loadingTitle="Guardando…"
            loading={saving}
            onPress={onGuardar}
          />

          {!!editing && (
            <AppButton
              title={active ? 'Descontinuar producto' : 'Restaurar producto'}
              loading={busy}
              variant={active ? 'danger' : 'primary'}
              onPress={() => setConfirmEstado(true)}
            />
          )}
        </ScrollView>

        <ConfirmDialog
          visible={confirmEstado}
          title={active ? 'Descontinuar producto' : 'Restaurar producto'}
          message={
            active
              ? `${editing?.nombre} saldrá del catálogo pero se conserva el historial.`
              : `${editing?.nombre} volverá a aparecer en el catálogo.`
          }
          confirmLabel={active ? 'Descontinuar' : 'Restaurar'}
          destructive={active}
          busy={busy}
          onConfirm={applyEstado}
          onCancel={() => !busy && setConfirmEstado(false)}
        />
      </KeyboardAvoidingView>
    </AdminGuard>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: 48,
  },
  iconBtn: { width: 40, alignItems: 'flex-start', paddingVertical: spacing.sm },
  title: { fontSize: 20, fontWeight: '700', color: colors.primary },
  form: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  error: { color: colors.accent, fontSize: 13, marginTop: spacing.sm },
});
