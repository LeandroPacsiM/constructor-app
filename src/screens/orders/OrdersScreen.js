import { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { colors, spacing, radius } from "../../theme/colors";
import { CONTENT_MAX_WIDTH } from "../../theme/responsive";
import { getPedidos } from "../../services/orderService";
import { getProductos } from "../../services/productService";
import { mockProducts } from "../../data/mockProducts";
import LoadingState from "../../components/LoadingState";
import ErrorState from "../../components/ErrorState";
import StatCard from "../../components/StatCard";


function productName(id, names) {
  if (names?.has(id)) return names.get(id);
  const p = mockProducts.find((m) => m.id === id);
  return p ? p.nombre : `Producto #${id}`;
}

function formatFecha(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("es-PE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}


export default function OrdersScreen({ user, onSessionExpired }) {
  const [items, setItems] = useState([]);
  const [names, setNames] = useState(new Map()); 
  const [source, setSource] = useState("");
  const [q, setQ] = useState("");
  const [filtro, setFiltro] = useState("Todos");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const mounted = useRef(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [res, prods] = await Promise.all([
        getPedidos(user?.id),
        getProductos({}),
      ]);
      if (!mounted.current) return;
      setItems(res.items);
      setNames(new Map(prods.items.map((p) => [p.id, p.nombre])));
      setSource(res.source);
    } catch (e) {
      if (!mounted.current) return;
     
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || "No se pudo cargar tus pedidos.");
    } finally {
      if (mounted.current) setLoading(false);
    }
  }

  useEffect(() => {
    mounted.current = true;
    // Carga inicial async fuera del render para evitar pantalla vacía con la API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    return () => {
      mounted.current = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- carga única al montar
  }, []);

  const estados = useMemo(
    () => ["Todos", ...new Set(items.map((o) => o.estado).filter(Boolean))],
    [items],
  );

  const filtered = useMemo(() => {
    const needle = q.trim();
    return items.filter(
      (o) =>
        (filtro === "Todos" || o.estado === filtro) &&
        (!needle || String(o.id).includes(needle)),
    );
  }, [items, q, filtro]);

  const stats = useMemo(() => {
    const gastado = items.reduce((s, o) => s + Number(o.total || 0), 0);
    const pendientes = items.filter((o) => o.estado === "PENDIENTE").length;
    return { total: items.length, gastado, pendientes };
  }, [items]);

  function renderItem({ item }) {
    const badge =
      item.estado === "PENDIENTE" || item.estado === "LISTO_PARA_RECOGER"
        ? styles.badgePending
        : item.estado === "ENTREGADO"
          ? styles.badgeDone
          : styles.badgeOther;
    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <Text style={styles.orderId}>Pedido #{item.id}</Text>
          <View style={[styles.badge, badge]}>
            <Text style={styles.badgeTxt}>{item.estado}</Text>
          </View>
        </View>
        <Text style={styles.fecha}>
          {formatFecha(item.fecha)} ·{" "}
          {item.canal === "TIENDA" ? "Tienda" : "Online"}
        </Text>
        {item.canal === "TIENDA" && item.vendedor && (
          <Text style={styles.fecha}>Atendido por {item.vendedor}</Text>
        )}
        {item.items.map((it, i) => (
          <Text key={`${item.id}-${i}`} style={styles.itemLine}>
            {it.cantidad} × {productName(it.productoId, names)}
          </Text>
        ))}
        <Text style={styles.total}>
          Total: S/ {Number(item.total).toFixed(2)}
        </Text>
        {!!item.codigoRecojo && (
          <View style={styles.codeBox}>
            <Text style={styles.codeLabel}>Código de recojo</Text>
            <Text style={styles.codeValue}>{item.codigoRecojo}</Text>
            <Text style={styles.codeHint}>
              Muéstralo en tienda para recibir tu pedido.
            </Text>
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <View style={styles.iconBtn} />
        <Text style={styles.title}>Mis Pedidos</Text>
        <View style={styles.iconBtn} />
      </View>

      {loading ? (
        <LoadingState message="Cargando tus pedidos…" />
      ) : !!error ? (
        <ErrorState
          title="Ocurrió un problema"
          message={error}
          onRetry={load}
        />
      ) : (
        <>
          <View style={styles.statsRow}>
            <StatCard
              icon="receipt-long"
              value={stats.total}
              label="Pedidos"
              style={styles.stat}
            />
            <StatCard
              icon="payments"
              value={`S/ ${stats.gastado.toFixed(2)}`}
              label="Gastado"
              style={styles.stat}
            />
            <StatCard
              icon="pending-actions"
              value={stats.pendientes}
              label="Pendientes"
              style={styles.stat}
            />
          </View>

          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por número de pedido…"
            autoCorrect={false}
            placeholderTextColor={colors.placeholder}
            value={q}
            onChangeText={setQ}
            keyboardType="number-pad"
            returnKeyType="search"
          />

          <Text style={styles.filterLabel}>Estado</Text>
          <View style={styles.chipsWrap}>
            {estados.map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.chip, filtro === s && styles.chipOn]}
                onPress={() => setFiltro(s)}
                activeOpacity={0.8}
              >
                <Text style={[styles.chipTxt, filtro === s && styles.chipTxtOn]}>
                  {s}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(o) => String(o.id)}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <Text style={styles.empty}>
                {items.length === 0
                  ? "Aún no tienes pedidos."
                  : "Ningún pedido coincide con el filtro."}
              </Text>
            }
            ListFooterComponent={
              !!source && <Text style={styles.source}>Datos vía {source}</Text>
            }
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: 48,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  iconBtn: { width: 40, alignItems: "flex-start", paddingVertical: spacing.sm },
  title: { fontSize: 20, fontWeight: "700", color: colors.primary },
  statsRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.sm },
  stat: { minWidth: 0 },
  searchInput: {
    height: 48,
    backgroundColor: colors.inputBg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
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
  chipTxt: { fontSize: 12, fontWeight: "600", color: colors.textMuted },
  chipTxtOn: { color: "#fff" },
  filterLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textMuted,
    marginBottom: 4,
  },
  list: { gap: spacing.md, paddingBottom: spacing.xl },
  card: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  orderId: { fontSize: 16, fontWeight: "700", color: colors.text },
  badge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgePending: { backgroundColor: colors.accent },
  badgeDone: { backgroundColor: colors.primary },
  badgeOther: { backgroundColor: colors.textMuted },
  badgeTxt: { fontSize: 11, fontWeight: "700", color: "#fff" },
  fecha: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: 6,
  },
  itemLine: { fontSize: 14, color: colors.text, marginTop: 2 },
  total: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.accent,
    marginTop: 8,
  },
  codeBox: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  codeLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    color: colors.textMuted,
    textTransform: "uppercase",
  },
  codeValue: {
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: 4,
    color: colors.primary,
    marginTop: 4,
  },
  codeHint: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
    textAlign: "center",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  error: { color: colors.accent, fontSize: 14, textAlign: "center" },
  retryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
  },
  retryTxt: { color: "#fff", fontWeight: "600" },
  empty: {
    textAlign: "center",
    color: colors.textMuted,
    marginTop: spacing.xl,
  },
  source: {
    textAlign: "center",
    color: colors.placeholder,
    fontSize: 11,
    marginTop: spacing.md,
  },
});
