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
import {
  CONTENT_MAX_WIDTH,
  FORM_MAX_WIDTH,
  useResponsive,
} from "../../theme/responsive";
import { getProductos } from "../../services/productService";
import { crearVentaTienda } from "../../services/orderService";
import StaffGuard from "../../components/StaffGuard";
import LoadingState from "../../components/LoadingState";
import ErrorState from "../../components/ErrorState";
import EmptyState from "../../components/EmptyState";
import AppButton from "../../components/AppButton";
import AppInput from "../../components/AppInput";
import ReceiptModal from "./ReceiptModal";

// Caja (STAFF/ADMIN): busca productos, arma el ticket y cobra la venta de
// mostrador. El backend calcula el total y descuenta el stock.
export default function PosScreen({ user, onSessionExpired }) {
  const { isDesktop } = useResponsive();
  const [products, setProducts] = useState([]);
  const [q, setQ] = useState("");
  const [ticket, setTicket] = useState([]); // [{productoId, cantidad}]
  const [clienteNombre, setClienteNombre] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const mounted = useRef(false);

  const byId = new Map(products.map((p) => [p.id, p]));
  const lines = ticket
    .map((t) => ({ ...t, producto: byId.get(t.productoId) }))
    .filter((t) => t.producto);
  const total = lines.reduce((s, l) => s + l.producto.precio * l.cantidad, 0);

  async function loadProducts() {
    setError("");
    try {
      const res = await getProductos({});
      if (!mounted.current) return;
      setProducts(res.items);
    } catch (e) {
      if (!mounted.current) return;
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || "No se pudo cargar el catálogo.");
    } finally {
      if (mounted.current) setLoading(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      mounted.current = true;
      loadProducts();
      return () => {
        mounted.current = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- recarga al enfocar
    }, []),
  );

  const filtered = products.filter((p) => {
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    return (
      String(p.nombre).toLowerCase().includes(needle) ||
      String(p.categoria || "").toLowerCase().includes(needle)
    );
  });

  function addProduct(p) {
    if (p.stock <= 0) return;
    setTicket((prev) => {
      const found = prev.find((t) => t.productoId === p.id);
      if (found) {
        if (found.cantidad >= p.stock) return prev;
        return prev.map((t) =>
          t.productoId === p.id ? { ...t, cantidad: t.cantidad + 1 } : t,
        );
      }
      return [...prev, { productoId: p.id, cantidad: 1 }];
    });
  }

  function changeQty(productoId, delta) {
    setTicket((prev) =>
      prev
        .map((t) => {
          if (t.productoId !== productoId) return t;
          const stock = byId.get(productoId)?.stock ?? 0;
          const next = Math.min(Math.max(0, t.cantidad + delta), stock);
          return { ...t, cantidad: next };
        })
        .filter((t) => t.cantidad > 0),
    );
  }

  function removeLine(productoId) {
    setTicket((prev) => prev.filter((t) => t.productoId !== productoId));
  }

  async function cobrar() {
    if (busy || lines.length === 0) return;
    setBusy(true);
    setError("");
    try {
      const res = await crearVentaTienda({
        clienteNombre,
        items: lines.map((l) => ({ productoId: l.productoId, cantidad: l.cantidad })),
      });
      if (!mounted.current) return;
      setReceipt({
        id: res.pedido.id,
        fecha: res.pedido.fecha,
        vendedor: res.pedido.vendedor || user?.nombre || "",
        clienteNombre: res.pedido.clienteNombre,
        total: res.pedido.total,
        lines: lines.map((l) => ({
          productoId: l.productoId,
          nombre: l.producto.nombre,
          cantidad: l.cantidad,
          precio: l.producto.precio,
        })),
      });
      setTicket([]);
      setClienteNombre("");
      setLoading(true);
      loadProducts();
    } catch (e) {
      if (!mounted.current) return;
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || "No se pudo registrar la venta.");
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  function renderTicket() {
    return (
      <View style={[styles.ticket, isDesktop && styles.ticketDesktop]}>
        <Text style={styles.ticketTitle}>Ticket</Text>
        {lines.length === 0 ? (
          <Text style={styles.ticketEmpty}>
            Sin productos. Toca “Agregar” en el catálogo.
          </Text>
        ) : (
          lines.map((l) => (
            <View key={l.productoId} style={styles.ticketLine}>
              <View style={styles.ticketInfo}>
                <Text style={styles.ticketName} numberOfLines={2}>
                  {l.producto.nombre}
                </Text>
                <Text style={styles.ticketUnit}>
                  S/ {Number(l.producto.precio).toFixed(2)} c/u
                </Text>
              </View>
              <View style={styles.stepper}>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => changeQty(l.productoId, -1)}
                  hitSlop={8}
                >
                  <MaterialIcons name="remove" size={18} color={colors.primary} />
                </TouchableOpacity>
                <Text style={styles.qty}>{l.cantidad}</Text>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => changeQty(l.productoId, 1)}
                  hitSlop={8}
                >
                  <MaterialIcons name="add" size={18} color={colors.primary} />
                </TouchableOpacity>
              </View>
              <Text style={styles.lineTotal}>
                S/ {(l.producto.precio * l.cantidad).toFixed(2)}
              </Text>
              <TouchableOpacity onPress={() => removeLine(l.productoId)} hitSlop={8}>
                <MaterialIcons name="delete-outline" size={20} color={colors.accent} />
              </TouchableOpacity>
            </View>
          ))
        )}

        <AppInput
          label="Cliente (opcional)"
          placeholder="Nombre del cliente de mostrador"
          value={clienteNombre}
          onChangeText={setClienteNombre}
          maxLength={120}
        />

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.total}>S/ {total.toFixed(2)}</Text>
        </View>

        <AppButton
          title="Cobrar"
          loadingTitle="Registrando venta…"
          loading={busy}
          disabled={lines.length === 0}
          onPress={cobrar}
        />
      </View>
    );
  }

  function renderItem({ item }) {
    const inTicket = ticket.find((t) => t.productoId === item.id)?.cantidad ?? 0;
    return (
      <View style={styles.card}>
        <View style={styles.cardBody}>
          <Text style={styles.name} numberOfLines={2}>
            {item.nombre}
          </Text>
          <Text style={styles.meta}>
            {item.categoria} · Stock {item.stock}
          </Text>
          <Text style={styles.price}>S/ {Number(item.precio).toFixed(2)}</Text>
        </View>
        <TouchableOpacity
          style={[
            styles.addBtn,
            (item.stock <= 0 || inTicket >= item.stock) && styles.addBtnOff,
          ]}
          onPress={() => addProduct(item)}
          disabled={item.stock <= 0 || inTicket >= item.stock}
          activeOpacity={0.85}
        >
          <MaterialIcons
            name={inTicket > 0 ? "add-circle" : "add"}
            size={18}
            color="#fff"
          />
          <Text style={styles.addTxt}>
            {item.stock <= 0 ? "Sin stock" : inTicket > 0 ? `${inTicket}` : "Agregar"}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const firstLoad = loading && products.length === 0;

  return (
    <StaffGuard user={user} title="Caja">
      <View style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Caja</Text>
            <Text style={styles.subtitle}>
              {user?.nombre} · {user?.rol}
            </Text>
          </View>
          <MaterialIcons name="point-of-sale" size={28} color={colors.primary} />
        </View>

        {!!error && <Text style={styles.error}>{error}</Text>}

        {firstLoad ? (
          <LoadingState message="Cargando productos…" />
        ) : !!error && products.length === 0 ? (
          <ErrorState
            title="Ocurrió un problema"
            message={error}
            onRetry={() => {
              setLoading(true);
              loadProducts();
            }}
          />
        ) : (
          <View style={isDesktop ? styles.columns : styles.single}>
            <View style={styles.colLeft}>
              <View style={styles.searchRow}>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Buscar producto por nombre o categoría…"
                  placeholderTextColor={colors.placeholder}
                  autoCorrect={false}
                  value={q}
                  onChangeText={setQ}
                  returnKeyType="search"
                />
                <View style={styles.searchBtn}>
                  <MaterialIcons name="search" size={22} color="#fff" />
                </View>
              </View>

              <FlatList
                data={filtered}
                keyExtractor={(p) => String(p.id)}
                renderItem={renderItem}
                contentContainerStyle={styles.list}
                keyboardShouldPersistTaps="handled"
                ListEmptyComponent={
                  <EmptyState icon="search-off" message="Ningún producto coincide." />
                }
                ListFooterComponent={isDesktop ? null : renderTicket()}
              />
            </View>

            {isDesktop && <View style={styles.colRight}>{renderTicket()}</View>}
          </View>
        )}

        <ReceiptModal
          visible={!!receipt}
          sale={receipt}
          onClose={() => setReceipt(null)}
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
  colRight: { width: 340, maxWidth: "40%" },
  searchRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.sm },
  searchInput: {
    flex: 1,
    height: 46,
    backgroundColor: colors.inputBg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    fontSize: 15,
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
  list: { gap: spacing.sm, paddingBottom: spacing.xl },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  cardBody: { flex: 1 },
  name: { fontSize: 14, fontWeight: "600", color: colors.text },
  meta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  price: { fontSize: 14, fontWeight: "700", color: colors.accent, marginTop: 4 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    minWidth: 92,
    justifyContent: "center",
  },
  addBtnOff: { backgroundColor: colors.placeholder },
  addTxt: { color: "#fff", fontSize: 12, fontWeight: "700" },
  ticket: {
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  ticketDesktop: {
    marginTop: 0,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    width: "100%",
    maxWidth: FORM_MAX_WIDTH,
  },
  ticketTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing.sm,
  },
  ticketEmpty: { fontSize: 13, color: colors.textMuted, marginBottom: spacing.sm },
  ticketLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  ticketInfo: { flex: 1, minWidth: 0 },
  ticketName: { fontSize: 13, fontWeight: "600", color: colors.text },
  ticketUnit: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  stepBtn: { paddingHorizontal: 6, paddingVertical: 4 },
  qty: { minWidth: 22, textAlign: "center", fontSize: 13, fontWeight: "700", color: colors.text },
  lineTotal: { fontSize: 13, fontWeight: "700", color: colors.text, minWidth: 58, textAlign: "right" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.md,
  },
  totalLabel: { fontSize: 15, fontWeight: "700", color: colors.text },
  total: { fontSize: 22, fontWeight: "700", color: colors.accent },
  error: { color: colors.accent, fontSize: 13, marginBottom: spacing.sm },
});
