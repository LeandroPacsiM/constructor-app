import { useCallback, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { colors, spacing, radius } from '../../theme/colors';
import {
  getResumen,
  getTopProductos,
  getVentasPorDia,
} from '../../services/reportService';
import { getProductos } from '../../services/productService';
import LoadingState from '../../components/LoadingState';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import AdminGuard from '../../components/AdminGuard';
import StatCard from '../../components/StatCard';

function soles(n) {
  return `S/ ${Number(n || 0).toFixed(2)}`;
}

function shortDate(iso) {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit' });
}

// Dashboard del administrador: cifras, top de vendidos, ventas por día
// y productos con stock bajo. Solo lectura (endpoints /reportes).
export default function DashboardScreen({ user, onSessionExpired }) {
  const navigation = useNavigation();
  const [resumen, setResumen] = useState(null);
  const [top, setTop] = useState([]);
  const [dias, setDias] = useState([]);
  const [stockBajo, setStockBajo] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const mounted = useRef(false);
  const isAdmin = user?.rol === 'ADMIN';

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [r, t, v, p] = await Promise.all([
        getResumen(),
        getTopProductos(5),
        getVentasPorDia(7),
        getProductos({ inactivos: true }),
      ]);
      if (!mounted.current) return;
      setResumen(r.resumen);
      setTop(t.items);
      setDias(v.items);
      setStockBajo(
        p.items.filter((prod) => prod.activo !== false && prod.stock < 20),
      );
    } catch (e) {
      if (!mounted.current) return;
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || 'No se pudo cargar el dashboard.');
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

  const maxTop = Math.max(1, ...top.map((t) => t.cantidad));
  const maxDia = Math.max(1, ...dias.map((d) => d.ingresos));

  return (
    <AdminGuard user={user} title="Dashboard">
      <View style={styles.page}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={12}
            style={styles.iconBtn}
          >
            <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>Dashboard</Text>
          <View style={styles.iconBtn} />
        </View>

        {loading ? (
          <LoadingState message="Cargando dashboard…" />
        ) : !!error && !resumen ? (
          <ErrorState title="Ocurrió un problema" message={error} onRetry={load} />
        ) : (
          <ScrollView contentContainerStyle={styles.body}>
            {!!error && <Text style={styles.error}>{error}</Text>}

            <Text style={styles.sectionTitle}>Negocio</Text>
            <View style={styles.grid}>
              <StatCard icon="group" value={resumen?.usuariosTotal} label="Usuarios" />
              <StatCard
                icon="inventory-2"
                value={`${resumen?.productosActivos}/${resumen?.productosTotal}`}
                label="Productos activos"
              />
              <StatCard icon="receipt-long" value={resumen?.pedidosTotal} label="Pedidos" />
              <StatCard
                icon="pending-actions"
                value={resumen?.pedidosPendientes}
                label="Pendientes"
              />
              <StatCard icon="payments" value={soles(resumen?.ventasTotal)} label="Ventas" />
              <StatCard
                icon="insights"
                value={soles(resumen?.ticketPromedio)}
                label="Ticket promedio"
              />
            </View>

            <Text style={styles.sectionTitle}>Más vendidos</Text>
            {top.length === 0 ? (
              <EmptyState icon="leaderboard" message="Aún no hay ventas registradas." />
            ) : (
              top.map((t) => (
                <View key={t.productoId} style={styles.topRow}>
                  <View style={styles.topInfo}>
                    <Text style={styles.topName} numberOfLines={1}>
                      {t.nombre}
                    </Text>
                    <Text style={styles.topMeta}>
                      {t.cantidad} u · {soles(t.ingresos)}
                    </Text>
                  </View>
                  <View style={styles.barBg}>
                    <View
                      style={[styles.barFill, { flex: t.cantidad / maxTop || 0.02 }]}
                    />
                    <View style={{ flex: 1 - t.cantidad / maxTop }} />
                  </View>
                </View>
              ))
            )}

            <Text style={styles.sectionTitle}>Ventas últimos 7 días</Text>
            <View style={styles.chart}>
              {dias.map((d) => (
                <View key={d.fecha} style={styles.col}>
                  <Text style={styles.colVal}>{d.pedidos}</Text>
                  <View style={styles.colTrack}>
                    <View style={{ flex: 1 - d.ingresos / maxDia }} />
                    <View
                      style={[
                        styles.colFill,
                        { flex: d.ingresos / maxDia || (d.pedidos > 0 ? 0.05 : 0) },
                      ]}
                    />
                  </View>
                  <Text style={styles.colDay}>{shortDate(d.fecha)}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.sectionTitle}>
              Stock bajo ({stockBajo.length})
            </Text>
            {stockBajo.length === 0 ? (
              <Text style={styles.okStock}>Todo el stock está en niveles sanos.</Text>
            ) : (
              stockBajo.map((p) => (
                <View key={p.id} style={styles.stockRow}>
                  <MaterialIcons name="warning-amber" size={20} color={colors.accent} />
                  <Text style={styles.stockName} numberOfLines={1}>
                    {p.nombre}
                  </Text>
                  <Text style={styles.stockQty}>Solo {p.stock}</Text>
                </View>
              ))
            )}
          </ScrollView>
        )}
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
  body: { paddingBottom: spacing.xl },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  error: {
    color: colors.accent,
    fontSize: 13,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  topRow: { marginBottom: spacing.sm },
  topInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  topName: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
  topMeta: { fontSize: 13, color: colors.textMuted, marginLeft: spacing.sm },
  barBg: { flexDirection: 'row', height: 8 },
  barFill: { backgroundColor: colors.primary, borderRadius: 4 },
  chart: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  col: { alignItems: 'center', gap: 4 },
  colVal: { fontSize: 12, fontWeight: '700', color: colors.text },
  colTrack: { height: 80, width: 18, flexDirection: 'column' },
  colFill: { backgroundColor: colors.primary, borderRadius: 4 },
  colDay: { fontSize: 11, color: colors.textMuted },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  stockName: { flex: 1, fontSize: 14, color: colors.text },
  stockQty: { fontSize: 13, fontWeight: '700', color: colors.accent },
  okStock: { fontSize: 14, color: colors.textMuted },
});
