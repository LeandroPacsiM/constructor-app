import { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { colors, spacing, radius } from '../../theme/colors';
import { ESTADOS_PEDIDO, getAllPedidos, setPedidoEstado } from '../../services/orderService';
import { getProductos } from '../../services/productService';
import LoadingState from '../../components/LoadingState';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import AdminGuard from '../../components/AdminGuard';
import ConfirmDialog from '../../components/ConfirmDialog';

function formatFecha(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

function productName(id, names) {
  return names?.get(id) ?? `Producto #${id}`;
}

// Gestión de pedidos (solo ADMIN): todos los pedidos con filtro por estado.
// Toca un pedido para expandirlo y cambiar su estado con confirmación.
export default function OrdersAdminScreen({ user, onSessionExpired }) {
  const navigation = useNavigation();
  const [items, setItems] = useState([]);
  const [names, setNames] = useState(new Map());
  const [estado, setEstado] = useState('Todos');
  const [canal, setCanal] = useState('Todos');
  const [expanded, setExpanded] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // {id, estado}
  const mounted = useRef(false);
  const isAdmin = user?.rol === 'ADMIN';

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [res, prods] = await Promise.all([getAllPedidos(), getProductos({})]);
      if (!mounted.current) return;
      setItems(res.items);
      setNames(new Map(prods.items.map((p) => [p.id, p.nombre])));
    } catch (e) {
      if (!mounted.current) return;
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || 'No se pudo cargar los pedidos.');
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
    }, [isAdmin]),
  );

  const filtered = items.filter(
    (o) =>
      (estado === 'Todos' || o.estado === estado) &&
      (canal === 'Todos' || o.canal === canal),
  );

  async function applyEstado() {
    if (!confirm || busy) return;
    setBusy(true);
    try {
      const res = await setPedidoEstado(confirm.id, confirm.estado);
      if (!mounted.current) return;
      setItems((prev) => prev.map((o) => (o.id === res.pedido.id ? res.pedido : o)));
      setConfirm(null);
    } catch (e) {
      if (!mounted.current) return;
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || 'No se pudo cambiar el estado.');
      setConfirm(null);
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  function renderItem({ item }) {
    const open = expanded === item.id;
    return (
      <View style={styles.card}>
        <TouchableOpacity
          onPress={() => setExpanded(open ? null : item.id)}
          activeOpacity={0.8}
        >
          <View style={styles.cardTop}>
            <Text style={styles.orderId}>Pedido #{item.id}</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeTxt}>{item.estado}</Text>
            </View>
          </View>
          <Text style={styles.cliente}>
            {item.cliente ?? `Cliente #${item.userId}`} · {formatFecha(item.fecha)}
          </Text>
          <Text style={styles.cliente}>
            {item.canal === 'TIENDA'
              ? `Tienda · Vendedor: ${item.vendedor || '—'}`
              : 'Online'}
          </Text>
          {!!item.codigoRecojo && (
            <Text style={styles.code}>Código de recojo: {item.codigoRecojo}</Text>
          )}
          <Text style={styles.total}>Total: S/ {Number(item.total).toFixed(2)}</Text>
          <Text style={styles.hint}>
            {open ? 'Toca para ocultar el detalle' : 'Toca para ver el detalle'}
          </Text>
        </TouchableOpacity>

        {open && (
          <View style={styles.detail}>
            {item.items.map((it, i) => (
              <Text key={`${item.id}-${i}`} style={styles.itemLine}>
                {it.cantidad} × {productName(it.productoId, names)} — S/{' '}
                {Number(it.precio).toFixed(2)}
              </Text>
            ))}
            <Text style={styles.sectionTitle}>Cambiar estado</Text>
            <View style={styles.estadosWrap}>
              {ESTADOS_PEDIDO.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[styles.estado, item.estado === s && styles.estadoOn]}
                  onPress={() =>
                    item.estado !== s && setConfirm({ id: item.id, estado: s })
                  }
                  disabled={busy}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.estadoTxt,
                      item.estado === s && styles.estadoTxtOn,
                    ]}
                  >
                    {s}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  }

  return (
    <AdminGuard user={user} title="Pedidos">
      <View style={styles.page}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={12}
            style={styles.iconBtn}
          >
            <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>Pedidos</Text>
          <View style={styles.iconBtn} />
        </View>

        <Text style={styles.filterLabel}>Canal</Text>
        <View style={styles.chipsWrap}>
          {['Todos', 'ONLINE', 'TIENDA'].map((c) => (
            <TouchableOpacity
              key={c}
              style={[styles.chip, canal === c && styles.chipOn]}
              onPress={() => setCanal(c)}
              activeOpacity={0.8}
            >
              <Text style={[styles.chipTxt, canal === c && styles.chipTxtOn]}>
                {c === 'Todos' ? 'Todos' : c === 'ONLINE' ? 'Online' : 'Tienda'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.filterLabel}>Estado</Text>
        <View style={styles.chipsWrap}>
          {['Todos', ...ESTADOS_PEDIDO].map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.chip, estado === s && styles.chipOn]}
              onPress={() => setEstado(s)}
              activeOpacity={0.8}
            >
              <Text style={[styles.chipTxt, estado === s && styles.chipTxtOn]}>
                {s}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <LoadingState message="Cargando pedidos…" />
        ) : !!error && items.length === 0 ? (
          <ErrorState title="Ocurrió un problema" message={error} onRetry={load} />
        ) : (
          <>
            {!!error && <Text style={styles.error}>{error}</Text>}
            <FlatList
              data={filtered}
              keyExtractor={(o) => String(o.id)}
              renderItem={renderItem}
              contentContainerStyle={styles.list}
              ListEmptyComponent={
                <EmptyState icon="receipt-long" message="No hay pedidos con ese estado." />
              }
            />
          </>
        )}

        <ConfirmDialog
          visible={!!confirm}
          title={`Pedido #${confirm?.id} → ${confirm?.estado}`}
          message="Se registrará el nuevo estado del pedido."
          busy={busy}
          onConfirm={applyEstado}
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
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTxt: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  chipTxtOn: { color: '#fff' },
  filterLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    marginBottom: 4,
  },
  list: { gap: spacing.md, paddingBottom: spacing.xl, paddingTop: spacing.sm },
  card: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  orderId: { fontSize: 16, fontWeight: '700', color: colors.text },
  badge: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeTxt: { fontSize: 11, fontWeight: '700', color: '#fff' },
  cliente: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  code: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.primary,
    marginTop: 4,
  },
  total: { fontSize: 15, fontWeight: '700', color: colors.accent, marginTop: 4 },
  hint: { fontSize: 12, color: colors.placeholder, marginTop: 4 },
  detail: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  itemLine: { fontSize: 14, color: colors.text, marginTop: 2 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  estadosWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  estado: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  estadoOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  estadoTxt: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  estadoTxtOn: { color: '#fff' },
  error: {
    color: colors.accent,
    fontSize: 13,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
});
