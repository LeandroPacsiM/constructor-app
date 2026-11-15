import { useCallback, useRef, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { colors, spacing, radius } from "../../theme/colors";
import { CONTENT_MAX_WIDTH, useResponsive } from "../../theme/responsive";
import { getProductos } from "../../services/productService";
import {
  buscarRecojo,
  entregarRecojo,
  getPedidosOnline,
  setPedidoEstado,
} from "../../services/orderService";
import StaffGuard from "../../components/StaffGuard";
import LoadingState from "../../components/LoadingState";
import ErrorState from "../../components/ErrorState";
import EmptyState from "../../components/EmptyState";
import ConfirmDialog from "../../components/ConfirmDialog";

const FILTROS = [
  "Todos",
  "PENDIENTE",
  "CONFIRMADO",
  "EN_PREPARACION",
  "LISTO_PARA_RECOGER",
  "ENTREGADO",
  "CANCELADO",
];

// Único avance manual permitido a STAFF; ENTREGADO solo con el código.
const SIGUIENTE = {
  PENDIENTE: "CONFIRMADO",
  CONFIRMADO: "EN_PREPARACION",
  EN_PREPARACION: "LISTO_PARA_RECOGER",
};

function formatFecha(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" });
}

function productName(id, names) {
  return names?.get(id) ?? `Producto #${id}`;
}

function badgeStyle(estado) {
  if (estado === "ENTREGADO") return styles.badgeDone;
  if (estado === "LISTO_PARA_RECOGER") return styles.badgeReady;
  if (estado === "CANCELADO") return styles.badgeOff;
  return styles.badgeOpen;
}

// Recojos (STAFF/ADMIN): pedidos online para preparar y entrega con el
// código único que muestra el cliente.
export default function PickupsScreen({ user, onSessionExpired }) {
  const { isDesktop } = useResponsive();
  const [items, setItems] = useState([]);
  const [names, setNames] = useState(new Map());
  const [estado, setEstado] = useState("Todos");
  const [codigo, setCodigo] = useState("");
  const [found, setFound] = useState(null);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [confirm, setConfirm] = useState(null); // { tipo, id, estado }
  const mounted = useRef(false);

  async function load() {
    setError("");
    try {
      const [res, prods] = await Promise.all([getPedidosOnline(), getProductos({})]);
      if (!mounted.current) return;
      setItems(res.items);
      setNames(new Map(prods.items.map((p) => [p.id, p.nombre])));
    } catch (e) {
      if (!mounted.current) return;
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || "No se pudo cargar los pedidos online.");
    } finally {
      if (mounted.current) setLoading(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      mounted.current = true;
      load();
      return () => {
        mounted.current = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- recarga al enfocar
    }, []),
  );

  const filtered =
    estado === "Todos" ? items : items.filter((o) => o.estado === estado);

  async function onBuscar() {
    const code = codigo.trim().toUpperCase();
    setOk("");
    setError("");
    if (!code) {
      setFound(null);
      setError("Escribe el código que muestra el cliente.");
      return;
    }
    setSearching(true);
    try {
      const res = await buscarRecojo(code);
      if (!mounted.current) return;
      setFound(res.pedido);
      setCodigo(code);
    } catch (e) {
      if (!mounted.current) return;
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setFound(null);
      setError(e.message || "No se encontró el pedido.");
    } finally {
      if (mounted.current) setSearching(false);
    }
  }

  async function applyConfirm() {
    if (!confirm || busy) return;
    setBusy(true);
    setError("");
    setOk("");
    try {
      const res =
        confirm.tipo === "entrega"
          ? await entregarRecojo(confirm.codigo)
          : await setPedidoEstado(confirm.id, confirm.estado);
      if (!mounted.current) return;
      const pedido = res.pedido;
      setItems((prev) => prev.map((o) => (o.id === pedido.id ? pedido : o)));
      if (found && found.id === pedido.id) setFound(pedido);
      if (confirm.tipo === "entrega") {
        setOk(`Pedido #${pedido.id} entregado. Código ${pedido.codigoRecojo}.`);
        setCodigo("");
      } else {
        setOk(`Pedido #${pedido.id} → ${pedido.estado}.`);
      }
      setConfirm(null);
    } catch (e) {
      if (!mounted.current) return;
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || "No se pudo completar la acción.");
      setConfirm(null);
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  function renderCodePanel() {
    const yaEntregado = found?.estado === "ENTREGADO";
    const cancelado = found?.estado === "CANCELADO";
    return (
      <View style={[styles.panel, isDesktop && styles.panelDesktop]}>
        <Text style={styles.panelTitle}>Entregar por código</Text>
        <Text style={styles.panelHint}>
          Pide al cliente el código de 6 caracteres de su pedido online.
        </Text>
        <View style={styles.searchRow}>
          <TextInput
            style={styles.codeInput}
            placeholder="A7K2Q9"
            placeholderTextColor={colors.placeholder}
            value={codigo}
            onChangeText={(v) => setCodigo(v.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={12}
            returnKeyType="search"
            onSubmitEditing={onBuscar}
          />
          <TouchableOpacity
            style={[styles.searchBtn, searching && styles.btnOff]}
            onPress={onBuscar}
            disabled={searching}
            activeOpacity={0.85}
          >
            <MaterialIcons name="search" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {found ? (
          <View style={styles.found}>
            <View style={styles.foundTop}>
              <Text style={styles.foundId}>Pedido #{found.id}</Text>
              <View style={[styles.badge, badgeStyle(found.estado)]}>
                <Text style={styles.badgeTxt}>{found.estado}</Text>
              </View>
            </View>
            <Text style={styles.codeFound}>{found.codigoRecojo}</Text>
            <Text style={styles.cliente}>
              {found.cliente || found.clienteNombre || "Consumidor final"}
            </Text>
            {found.documento && <Text style={styles.cliente}>{found.documento}</Text>}
            {found.items.map((it, i) => (
              <Text key={`f-${found.id}-${i}`} style={styles.itemLine}>
                {it.cantidad} × {productName(it.productoId, names)}
              </Text>
            ))}
            <Text style={styles.total}>Total: S/ {Number(found.total).toFixed(2)}</Text>

            {yaEntregado || cancelado ? (
              <Text style={styles.foundNote}>
                {yaEntregado ? "Este pedido ya fue entregado." : "Este pedido está cancelado."}
              </Text>
            ) : (
              <TouchableOpacity
                style={styles.deliverBtn}
                onPress={() =>
                  setConfirm({ tipo: "entrega", codigo: found.codigoRecojo })
                }
                activeOpacity={0.85}
              >
                <MaterialIcons name="inventory" size={18} color="#fff" />
                <Text style={styles.deliverTxt}>Entregar pedido</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <Text style={styles.panelEmpty}>
            Busca un código para ver el pedido y confirmar la entrega.
          </Text>
        )}
      </View>
    );
  }

  function renderItem({ item }) {
    const siguiente = SIGUIENTE[item.estado];
    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <Text style={styles.orderId}>Pedido #{item.id}</Text>
          <View style={[styles.badge, badgeStyle(item.estado)]}>
            <Text style={styles.badgeTxt}>{item.estado}</Text>
          </View>
        </View>
        <Text style={styles.cliente}>
          {item.cliente || item.clienteNombre || "Consumidor final"} ·{" "}
          {formatFecha(item.fecha)}
        </Text>
        <Text style={styles.codeLine}>
          Código: <Text style={styles.codeInline}>{item.codigoRecojo || "—"}</Text>
        </Text>
        {item.items.map((it, i) => (
          <Text key={`${item.id}-${i}`} style={styles.itemLine}>
            {it.cantidad} × {productName(it.productoId, names)}
          </Text>
        ))}
        <Text style={styles.total}>Total: S/ {Number(item.total).toFixed(2)}</Text>

        {siguiente && (
          <TouchableOpacity
            style={styles.nextBtn}
            onPress={() => setConfirm({ tipo: "estado", id: item.id, estado: siguiente })}
            activeOpacity={0.85}
          >
            <Text style={styles.nextTxt}>Pasar a {siguiente}</Text>
            <MaterialIcons name="arrow-forward" size={16} color={colors.primary} />
          </TouchableOpacity>
        )}
        {item.estado === "LISTO_PARA_RECOGER" && (
          <Text style={styles.hint}>Esperando que el cliente recoja con su código.</Text>
        )}
      </View>
    );
  }

  const firstLoad = loading && items.length === 0;

  return (
    <StaffGuard user={user} title="Recojos">
      <View style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Recojos</Text>
            <Text style={styles.subtitle}>
              {user?.nombre} · {user?.rol}
            </Text>
          </View>
          <MaterialIcons name="inventory" size={28} color={colors.primary} />
        </View>

        {!!ok && <Text style={styles.ok}>{ok}</Text>}
        {!!error && <Text style={styles.error}>{error}</Text>}

        {firstLoad ? (
          <LoadingState message="Cargando pedidos online…" />
        ) : !!error && items.length === 0 ? (
          <ErrorState
            title="Ocurrió un problema"
            message={error}
            onRetry={() => {
              setLoading(true);
              load();
            }}
          />
        ) : (
          <View style={isDesktop ? styles.columns : styles.single}>
            <View style={styles.colLeft}>
              {!isDesktop && renderCodePanel()}

              <Text style={styles.filterLabel}>Estado</Text>
              <View style={styles.chipsWrap}>
                {FILTROS.map((s) => (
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

              <FlatList
                data={filtered}
                keyExtractor={(o) => String(o.id)}
                renderItem={renderItem}
                contentContainerStyle={styles.list}
                ListEmptyComponent={
                  <EmptyState icon="inventory" message="No hay pedidos online con ese estado." />
                }
              />
            </View>

            {isDesktop && <View style={styles.colRight}>{renderCodePanel()}</View>}
          </View>
        )}

        <ConfirmDialog
          visible={!!confirm}
          title={
            confirm?.tipo === "entrega"
              ? "Entregar pedido"
              : `Pedido #${confirm?.id} → ${confirm?.estado}`
          }
          message={
            confirm?.tipo === "entrega"
              ? `Confirma que el cliente recogió el pedido con el código ${confirm?.codigo}.`
              : "Se registrará el nuevo estado del pedido online."
          }
          confirmLabel={confirm?.tipo === "entrega" ? "Entregar" : "Confirmar"}
          busy={busy}
          onConfirm={applyConfirm}
          onCancel={() => !busy && setConfirm(null)}
        />
      </View>
    </StaffGuard>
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
  title: { fontSize: 22, fontWeight: "700", color: colors.primary },
  subtitle: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  single: { flex: 1 },
  columns: { flex: 1, flexDirection: "row", gap: spacing.lg },
  colLeft: { flex: 1, minWidth: 0 },
  colRight: { width: 360, maxWidth: "42%" },
  panel: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    marginBottom: spacing.sm,
  },
  panelDesktop: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: 0,
  },
  panelTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  panelHint: { fontSize: 12, color: colors.textMuted, marginTop: 2, marginBottom: spacing.sm },
  panelEmpty: { fontSize: 12, color: colors.placeholder, marginTop: spacing.md },
  searchRow: { flexDirection: "row", gap: spacing.sm },
  codeInput: {
    flex: 1,
    height: 46,
    backgroundColor: colors.inputBg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    fontSize: 17,
    letterSpacing: 2,
    fontWeight: "700",
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchBtn: {
    width: 46,
    height: 46,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  btnOff: { opacity: 0.6 },
  found: {
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  foundTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  foundId: { fontSize: 15, fontWeight: "700", color: colors.text },
  codeFound: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: 3,
    color: colors.accent,
    marginTop: spacing.sm,
  },
  foundNote: { fontSize: 12, color: colors.textMuted, marginTop: spacing.md },
  deliverBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    marginTop: spacing.md,
  },
  deliverTxt: { color: "#fff", fontSize: 15, fontWeight: "600" },
  filterLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textMuted,
    marginBottom: 4,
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
    gap: spacing.sm,
  },
  orderId: { fontSize: 16, fontWeight: "700", color: colors.text },
  badge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeOpen: { backgroundColor: colors.textMuted },
  badgeReady: { backgroundColor: colors.accent },
  badgeDone: { backgroundColor: colors.primary },
  badgeOff: { backgroundColor: colors.placeholder },
  badgeTxt: { fontSize: 11, fontWeight: "700", color: "#fff" },
  cliente: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  codeLine: { fontSize: 13, color: colors.text, marginTop: 6 },
  codeInline: { fontWeight: "700", letterSpacing: 2, color: colors.accent },
  itemLine: { fontSize: 14, color: colors.text, marginTop: 2 },
  total: { fontSize: 15, fontWeight: "700", color: colors.accent, marginTop: 6 },
  nextBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.lg,
    height: 40,
    marginTop: spacing.md,
  },
  nextTxt: { fontSize: 13, fontWeight: "600", color: colors.primary },
  hint: { fontSize: 12, color: colors.placeholder, marginTop: spacing.sm },
  ok: { color: colors.primary, fontSize: 13, fontWeight: "600", marginBottom: spacing.sm },
  error: { color: colors.accent, fontSize: 13, marginBottom: spacing.sm },
});
