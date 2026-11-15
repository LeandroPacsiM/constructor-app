import { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { colors, spacing, radius } from "../../theme/colors";
import { getProductos } from "../../services/productService";
import { crearPedido } from "../../services/orderService";
import LoadingState from "../../components/LoadingState";
import ErrorState from "../../components/ErrorState";
import AppButton from "../../components/AppButton";


export default function CartScreen({
  user,
  cart,
  onUpdateQty,
  onRemove,
  onCheckout,
  onSessionExpired,
}) {
  const navigation = useNavigation();
  const [products, setProducts] = useState(new Map());
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [created, setCreated] = useState(null); // pedido recién creado
  const [error, setError] = useState("");
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    // Carga inicial async fuera del render para evitar pantalla vacía con la API.
    loadCatalog();
    return () => {
      mounted.current = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- carga única al montar
  }, []);

  async function loadCatalog() {
    setLoading(true);
    setError("");
    try {
      const res = await getProductos({});
      if (!mounted.current) return;
      setProducts(new Map(res.items.map((p) => [p.id, p])));
      setSource(res.source);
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

  const lines = cart
    .map((ci) => ({ ...ci, product: products.get(ci.productoId) }))
    .filter((l) => l.product);
  const missing = cart.length - lines.length;
  const total = lines.reduce((s, l) => s + l.product.precio * l.cantidad, 0);

  async function onConfirm() {
    // Invitado: el pedido exige cuenta; se pide login y el carrito se conserva.
    if (!user) {
      navigation.navigate('Login');
      return;
    }
    if (placing || lines.length === 0) return;
    setPlacing(true);
    setError("");
    try {
      const res = await crearPedido({
        userId: user?.id,
        items: lines.map((l) => ({
          productoId: l.productoId,
          cantidad: l.cantidad,
        })),
      });
      if (!mounted.current) return;
      setSource(res.source);
      // El carrito se vacía al cerrar el comprobante (ver el modal).
      setCreated(res.pedido);
    } catch (e) {
      if (!mounted.current) return;
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || "No se pudo crear el pedido.");
    } finally {
      if (mounted.current) setPlacing(false);
    }
  }

  function closeCreated() {
    if (placing) return;
    setCreated(null);
    onCheckout();
    navigation.navigate("MainTabs", { screen: "Orders" });
  }

  function renderItem({ item }) {
    const { product } = item;
    const maxed = item.cantidad >= product.stock;
    return (
      <View style={styles.card}>
        <View style={styles.thumb}>
          {product.imagen ? (
            <Image
              source={{ uri: product.imagen }}
              style={styles.thumbImg}
              resizeMode="cover"
            />
          ) : (
            <MaterialIcons
              name="inventory-2"
              size={26}
              color={colors.primary}
            />
          )}
        </View>
        <View style={styles.body}>
          <Text style={styles.name} numberOfLines={2}>
            {product.nombre}
          </Text>
          <Text style={styles.unit}>
            S/ {Number(product.precio).toFixed(2)} c/u
          </Text>
          <View style={styles.row}>
            <View style={styles.stepper}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => onUpdateQty(item.productoId, -1)}
                hitSlop={8}
              >
                <MaterialIcons name="remove" size={18} color={colors.primary} />
              </TouchableOpacity>
              <Text style={styles.qty}>{item.cantidad}</Text>
              <TouchableOpacity
                style={[styles.stepBtn, maxed && styles.stepDisabled]}
                onPress={() => onUpdateQty(item.productoId, 1)}
                disabled={maxed}
                hitSlop={8}
              >
                <MaterialIcons
                  name="add"
                  size={18}
                  color={maxed ? colors.placeholder : colors.primary}
                />
              </TouchableOpacity>
            </View>
            <Text style={styles.lineTotal}>
              S/ {(product.precio * item.cantidad).toFixed(2)}
            </Text>
          </View>
          {maxed && (
            <Text style={styles.stockNote}>Stock máximo: {product.stock}</Text>
          )}
        </View>
        <TouchableOpacity
          onPress={() => onRemove(item.productoId)}
          hitSlop={10}
          style={styles.trash}
        >
          <MaterialIcons
            name="delete-outline"
            size={22}
            color={colors.accent}
          />
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={12}
          style={styles.iconBtn}
        >
          <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Carrito</Text>
        <View style={styles.iconBtn} />
      </View>

      {!!error && lines.length > 0 && <Text style={styles.error}>{error}</Text>}

      {loading ? (
        <LoadingState message="Cargando tu carrito…" />
      ) : cart.length === 0 ? (
        <View style={styles.center}>
          <MaterialIcons
            name="shopping-cart"
            size={48}
            color={colors.placeholder}
          />
          <Text style={styles.empty}>Tu carrito está vacío.</Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.primaryTxt}>Ver catálogo</Text>
          </TouchableOpacity>
        </View>
      ) : !!error && lines.length === 0 ? (
        <ErrorState
          title="Ocurrió un problema"
          message={error}
          onRetry={loadCatalog}
        />
      ) : (
        <>
          <FlatList
            data={lines}
            keyExtractor={(l) => String(l.productoId)}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            ListFooterComponent={
              !!source && <Text style={styles.source}>Datos vía {source}</Text>
            }
          />
          {missing > 0 && (
            <Text style={styles.warn}>
              {missing} producto(s) ya no están disponibles y no se incluirán.
            </Text>
          )}
          <View style={styles.footer}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.total}>S/ {total.toFixed(2)}</Text>
            </View>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                (placing || lines.length === 0) && styles.btnDisabled,
              ]}
              onPress={onConfirm}
              disabled={placing || lines.length === 0}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryTxt}>
                {!user
                  ? 'Ingresar para comprar'
                  : placing
                    ? 'Creando pedido…'
                    : 'Confirmar pedido'}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      <Modal
        visible={!!created}
        transparent
        animationType="fade"
        onRequestClose={closeCreated}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <MaterialIcons name="check-circle" size={40} color={colors.primary} />
            <Text style={styles.modalTitle}>Pedido creado</Text>
            <Text style={styles.modalSub}>
              Pedido #{created?.id} · S/ {Number(created?.total || 0).toFixed(2)}
            </Text>
            {!!created?.codigoRecojo ? (
              <>
                <Text style={styles.modalLabel}>Código de recojo</Text>
                <Text style={styles.modalCode}>{created.codigoRecojo}</Text>
                <Text style={styles.modalHint}>
                  Guárdalo o muéstralo en tienda cuando recojas tu pedido.
                </Text>
              </>
            ) : (
              <Text style={styles.modalHint}>
                Revisa el detalle en Mis pedidos.
              </Text>
            )}
            <AppButton title="Ver mis pedidos" onPress={closeCreated} />
          </View>
        </View>
      </Modal>
    </View>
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  iconBtn: { width: 40, alignItems: "flex-start", paddingVertical: spacing.sm },
  title: { fontSize: 20, fontWeight: "700", color: colors.primary },
  error: { color: colors.accent, fontSize: 13, marginBottom: spacing.sm },
  warn: {
    color: colors.accent,
    fontSize: 12,
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  empty: { color: colors.textMuted, fontSize: 15 },
  list: { gap: spacing.md, paddingBottom: spacing.md },
  card: {
    flexDirection: "row",
    gap: spacing.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    elevation: 2,
    shadowColor: colors.cardShadow,
    shadowOpacity: 1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.inputBg,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  thumbImg: {
    width: 56,
    height: 56,
  },
  body: {
    flex: 1,
    justifyContent: "center",
  },
  name: { 
    fontSize: 14, 
    fontWeight: "600", 
    color: colors.text 
  },
  unit: { 
    fontSize: 12, 
    color: colors.textMuted, 
    marginTop: 2 
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  stepper: { 
    flexDirection: "row", 
    alignItems: "center", 
    gap: 10 
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.inputBg,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepDisabled: { 
    opacity: 0.5 
  },
  qty: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
    minWidth: 20,
    textAlign: "center",
  },
  lineTotal: { 
    fontSize: 15, 
    fontWeight: "700", 
    color: colors.accent 
  },
  stockNote: { 
    fontSize: 11, 
    color: colors.accent, 
    marginTop: 4 
  },
  trash: { 
    padding: 4, 
    alignSelf: "flex-start" 
  },
  footer: {
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  totalLabel: { fontSize: 16, color: colors.textMuted },
  total: { fontSize: 20, fontWeight: "700", color: colors.accent },
  primaryBtn: {
    height: 48,
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  btnDisabled: { opacity: 0.6 },
  primaryTxt: { color: "#fff", fontSize: 16, fontWeight: "600" },
  source: {
    textAlign: "center",
    color: colors.placeholder,
    fontSize: 11,
    marginTop: spacing.md,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    marginTop: spacing.sm,
  },
  modalSub: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  modalLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    color: colors.textMuted,
    textTransform: "uppercase",
    marginTop: spacing.lg,
  },
  modalCode: {
    fontSize: 32,
    fontWeight: "700",
    letterSpacing: 6,
    color: colors.primary,
    marginTop: 4,
  },
  modalHint: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: spacing.sm,
  },
});
