import { useCallback, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { colors, spacing, radius } from '../../theme/colors';
import {
  changeUserRole,
  getUserById,
  setUserActive,
} from '../../services/userService';
import LoadingState from '../../components/LoadingState';
import ErrorState from '../../components/ErrorState';
import ConfirmDialog from '../../components/ConfirmDialog';
import AdminGuard from '../../components/AdminGuard';
import RoleBadge from '../../components/RoleBadge';

// Detalle de usuario (solo ADMIN): ver datos, cambiar rol y activar o
// desactivar (borrado lógico). Nadie opera sobre su propia cuenta.
export default function UserDetailScreen({ user: current, onSessionExpired }) {
  const navigation = useNavigation();
  const route = useRoute();
  const userId = route.params?.userId;
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // {kind:'rol'|'estado', value}
  const mounted = useRef(false);
  const isAdmin = current?.rol === 'ADMIN';
  const isSelf = detail && current && detail.id === current.id;
  const active = detail?.activo !== false;

  async function load() {
    setLoading(true);
    setError('');
    try {
      const res = await getUserById(userId);
      if (!mounted.current) return;
      setDetail(res.user);
    } catch (e) {
      if (!mounted.current) return;
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || 'No se pudo cargar el usuario.');
    } finally {
      if (mounted.current) setLoading(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      mounted.current = true;
      if (isAdmin) {
        load();
      } else {
        setLoading(false);
      }
      return () => {
        mounted.current = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- carga al enfocar
    }, [isAdmin, userId]),
  );

  async function applyConfirm() {
    if (!confirm || busy) return;
    setBusy(true);
    setError('');
    try {
      const res =
        confirm.kind === 'rol'
          ? await changeUserRole(detail.id, confirm.value)
          : await setUserActive(detail.id, confirm.value);
      if (!mounted.current) return;
      setDetail(res.user);
      setConfirm(null);
    } catch (e) {
      if (!mounted.current) return;
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message);
      setConfirm(null);
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  function confirmTitle() {
    if (!confirm) return '';
    if (confirm.kind === 'rol') {
      return confirm.value === 'ADMIN'
        ? 'Hacer administrador'
        : 'Quitar administración';
    }
    return confirm.value ? 'Restaurar usuario' : 'Desactivar usuario';
  }

  function confirmMessage() {
    if (!confirm) return '';
    if (confirm.kind === 'rol') {
      return confirm.value === 'ADMIN'
        ? `${detail?.nombre} podrá gestionar usuarios, productos y pedidos.`
        : `${detail?.nombre} pasará a ser cliente.`;
    }
    return confirm.value
      ? `${detail?.nombre} podrá volver a iniciar sesión.`
      : `${detail?.nombre} ya no podrá iniciar sesión. Sus pedidos se conservan.`;
  }

  return (
    <AdminGuard user={current} title="Usuario">
    <View style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={12}
          style={styles.iconBtn}
        >
          <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Usuario</Text>
        <View style={styles.iconBtn} />
      </View>

      {loading ? (
        <LoadingState message="Cargando usuario…" />
      ) : !!error && !detail ? (
        <ErrorState
          title="Ocurrió un problema"
          message={error}
          onRetry={load}
        />
      ) : (
        <>
          <View style={styles.card}>
            <View style={styles.avatar}>
              <Text style={styles.avatarTxt}>
                {String(detail?.nombre || '?').trim().charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text style={styles.name}>{detail?.nombre}</Text>
            <Text style={styles.doc}>{detail?.documento}</Text>
            <View style={styles.badges}>
              <RoleBadge rol={detail?.rol} />
              <View
                style={[
                  styles.stateBadge,
                  active ? styles.stateOn : styles.stateOff,
                ]}
              >
                <Text style={styles.stateTxt}>
                  {active ? 'Activo' : 'Inactivo'}
                </Text>
              </View>
            </View>
          </View>

          {!!error && <Text style={styles.error}>{error}</Text>}
          {isSelf && (
            <Text style={styles.note}>
              Es tu propia cuenta: el rol y el estado no se pueden cambiar aquí.
            </Text>
          )}

          <Text style={styles.sectionTitle}>Rol</Text>
          <View style={styles.rowBtns}>
            {['CLIENTE', 'STAFF', 'ADMIN'].map((r) => (
              <TouchableOpacity
                key={r}
                style={[
                  styles.pick,
                  detail?.rol === r && styles.pickOn,
                  isSelf && styles.btnDisabled,
                ]}
                onPress={() =>
                  detail?.rol !== r && setConfirm({ kind: 'rol', value: r })
                }
                disabled={isSelf || busy}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.pickTxt,
                    detail?.rol === r && styles.pickTxtOn,
                  ]}
                >
                  {r === 'CLIENTE'
                    ? 'Cliente'
                    : r === 'STAFF'
                      ? 'Staff'
                      : 'Administrador'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Estado</Text>
          <TouchableOpacity
            style={[
              styles.stateBtn,
              active ? styles.deactivateBtn : styles.activateBtn,
              isSelf && styles.btnDisabled,
            ]}
            onPress={() =>
              setConfirm({ kind: 'estado', value: !active })
            }
            disabled={isSelf || busy}
            activeOpacity={0.85}
          >
            <MaterialIcons
              name={active ? 'block' : 'check-circle'}
              size={20}
              color="#fff"
            />
            <Text style={styles.stateBtnTxt}>
              {active ? 'Desactivar usuario' : 'Restaurar usuario'}
            </Text>
          </TouchableOpacity>
        </>
      )}

      <ConfirmDialog
        visible={!!confirm}
        title={confirmTitle()}
        message={confirmMessage()}
        confirmLabel={confirm?.kind === 'estado' && !confirm?.value ? 'Desactivar' : 'Confirmar'}
        destructive={confirm?.kind === 'estado' && !confirm?.value}
        busy={busy}
        onConfirm={applyConfirm}
        onCancel={() => !busy && setConfirm(null)}
      />
    </View>
    </AdminGuard>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: 48,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  iconBtn: { width: 40, alignItems: 'flex-start', paddingVertical: spacing.sm },
  title: { fontSize: 20, fontWeight: '700', color: colors.primary },
  card: {
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    marginBottom: spacing.md,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  avatarTxt: { color: '#fff', fontSize: 26, fontWeight: '700' },
  name: { fontSize: 18, fontWeight: '700', color: colors.text },
  doc: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  badges: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  stateBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 },
  stateOn: { backgroundColor: colors.primary },
  stateOff: { backgroundColor: colors.placeholder },
  stateTxt: { color: '#fff', fontSize: 11, fontWeight: '700' },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  rowBtns: { flexDirection: 'row', gap: spacing.md },
  pick: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pickTxt: { fontSize: 15, fontWeight: '600', color: colors.textMuted },
  pickTxtOn: { color: '#fff' },
  stateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: radius.lg,
  },
  deactivateBtn: { backgroundColor: colors.accent },
  activateBtn: { backgroundColor: colors.primary },
  btnDisabled: { opacity: 0.5 },
  error: {
    color: colors.accent,
    fontSize: 13,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  note: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
});
