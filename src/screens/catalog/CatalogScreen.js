import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { colors, spacing, radius } from "../../theme/colors";
import { CONTENT_MAX_WIDTH, useResponsive } from "../../theme/responsive";
import { getProductos } from "../../services/productService";
import LoadingState from "../../components/LoadingState";
import ErrorState from "../../components/ErrorState";

const CATEGORY_ICONS = {
  Cemento: "layers",
  Fierro: "build",
  Ladrillos: "inventory-2",
  Pintura: "format-paint",
  Tuberías: "plumbing",
  Herramientas: "handyman",
};

export default function CatalogScreen({
  user,
  onAddToCart,
  cartCount = 0,
  onSessionExpired,
  preview = false,
}) {
  const navigation = useNavigation();
  const { columns } = useResponsive();
  const [q, setQ] = useState("");
  const [categoria, setCategoria] = useState("Todos");
  const [items, setItems] = useState([]);
  const [allItems, setAllItems] = useState([]); 
  const [imgFail, setImgFail] = useState({}); 
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reqId = useRef(0); 
  const mounted = useRef(false);

  const categorias = useMemo(
    () => [
      "Todos",
      ...new Set(allItems.map((p) => p.categoria).filter(Boolean)),
    ],
    [allItems],
  );

  async function load(nextQ = q, nextCat = categoria, full = false) {
    const id = ++reqId.current;
    setLoading(true);
    setError("");
    try {
      const res = await getProductos({
        q: nextQ,
        categoria: nextCat === "Todos" ? "" : nextCat,
      });
      if (!mounted.current || id !== reqId.current) return; 
      setItems(res.items);
      if (full) setAllItems(res.items);
      setSource(res.source);
    } catch (e) {
      if (!mounted.current || id !== reqId.current) return;
     
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || "No se pudo cargar el catálogo.");
    } finally {
      if (mounted.current && id === reqId.current) setLoading(false);
    }
  }

  useEffect(() => {
    mounted.current = true;
    // Carga inicial async fuera del render para evitar pantalla vacía con la API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load("", "Todos", true);
    return () => {
      mounted.current = false;
    };
    
  // eslint-disable-next-line react-hooks/exhaustive-deps -- carga única al montar
  }, []);

  function onBuscar() {
    load(q, categoria);
  }

  function onPickCategoria(cat) {
    setCategoria(cat);
    load(q, cat);
  }

  function onImgError(id) {
    setImgFail((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }

  function renderItem({ item }) {
    const low = item.stock < 20;
    const showImg = item.imagen && !imgFail[item.id];
    return (
      <View style={[styles.card, columns > 1 && styles.cardGrid]}>
        <View style={styles.thumb}>
          {showImg ? (
            <Image
              source={{
                uri: item.imagen,
              }}
              style={styles.thumbImg}
              resizeMode="cover"
              onError={() => onImgError(item.id)}
            />
          ) : (
            <MaterialIcons
              name={CATEGORY_ICONS[item.categoria] || "inventory-2"}
              size={28}
              color={colors.primary}
            />
          )}
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardName} numberOfLines={2}>
            {item.nombre}
          </Text>
          <Text style={styles.cardCat}>{item.categoria}</Text>
          <View style={styles.cardRow}>
            <Text style={styles.price}>
              S/ {Number(item.precio).toFixed(2)}
            </Text>
            <Text style={[styles.stock, low && styles.stockLow]}>
              {low ? `¡Solo ${item.stock}!` : `Stock: ${item.stock}`}
            </Text>
          </View>
          {!preview && (
            <TouchableOpacity
              style={[styles.addBtn, item.stock === 0 && styles.btnDisabled]}
              onPress={() => onAddToCart?.(item.id)}
              disabled={item.stock === 0}
              activeOpacity={0.85}
            >
              <MaterialIcons name="add-shopping-cart" size={16} color="#fff" />
              <Text style={styles.addTxt}>
                {item.stock === 0 ? "Sin stock" : "Agregar"}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  const firstLoad = loading && items.length === 0;

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        {preview ? (
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={12}
            style={styles.iconWrap}
          >
            <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
        ) : (
          <View>
            <Text style={styles.brand}>El Constructor</Text>
            <Text style={styles.welcome}>
              {user
                ? `Hola, ${user.nombre} · ${user.rol}`
                : 'Bienvenido · explora sin cuenta'}
            </Text>
          </View>
        )}
        {preview ? (
          <Text style={styles.previewTitle}>Vista cliente</Text>
        ) : (
          <View style={styles.headerBtns}>
            <TouchableOpacity
              onPress={() => navigation.navigate("Cart")}
              hitSlop={12}
              style={styles.iconWrap}
              testID="cart-button"
            >
              <MaterialIcons
                name="shopping-cart"
                size={22}
                color={colors.primary}
              />
              {cartCount > 0 && (
                <View style={styles.countBadge}>
                  <Text style={styles.countTxt}>
                    {cartCount > 99 ? "99+" : cartCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            {!!user && (
              <TouchableOpacity
                onPress={() => navigation.navigate("Orders")}
                hitSlop={12}
                style={styles.logoutBtn}
              >
                <MaterialIcons
                  name="receipt-long"
                  size={22}
                  color={colors.primary}
                />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => navigation.navigate("Profile")}
              hitSlop={12}
              style={styles.logoutBtn}
            >
              <MaterialIcons
                name="person-outline"
                size={22}
                color={colors.primary}
              />
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar cemento, fierro…"
          autoCorrect={false}
          placeholderTextColor={colors.placeholder}
          value={q}
          onChangeText={setQ}
          onSubmitEditing={onBuscar}
          returnKeyType="search"
          testID="search-input"
        />
        <TouchableOpacity
          style={styles.searchBtn}
          onPress={onBuscar}
          activeOpacity={0.85}
          testID="search-button"
        >
          <MaterialIcons name="search" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chips}
      >
        {categorias.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[styles.chip, categoria === cat && styles.chipActive]}
            onPress={() => onPickCategoria(cat)}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.chipTxt,
                categoria === cat && styles.chipTxtActive,
              ]}
            >
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {firstLoad ? (
        <LoadingState message="Cargando catálogo…" />
      ) : !!error && items.length === 0 ? (
        <ErrorState
          title="Ocurrió un problema"
          message={error}
          onRetry={onBuscar}
        />
      ) : (
        <FlatList
          key={`catalog-${columns}`}
          data={items}
          numColumns={columns}
          columnWrapperStyle={columns > 1 ? styles.listRow : undefined}
          style={styles.listScroll}
          keyExtractor={(p, i) => (p?.id != null ? String(p.id) : `row-${i}`)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          initialNumToRender={10}
          windowSize={5}
          ListEmptyComponent={
            <Text style={styles.empty}>Sin resultados para tu búsqueda.</Text>
          }
          ListFooterComponent={
            <>
              {loading && (
                <ActivityIndicator color={colors.primary} style={styles.more} />
              )}
              {!!source && (
                <Text style={styles.source}>Datos vía {source}</Text>
              )}
            </>
          }
        />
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
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  brand: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.primary,
  },
  welcome: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  previewTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: "700",
    color: colors.primary,
    textAlign: "center",
  },
  logoutBtn: { padding: spacing.sm },
  iconWrap: { padding: spacing.sm },
  countBadge: {
    position: "absolute",
    top: 2,
    right: 0,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  countTxt: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
  },
  headerBtns: {
    flexDirection: "row",
    alignItems: "center",
  },
  searchRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: spacing.sm,
  },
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
  chipsScroll: {
    flexGrow: 0,
    height: 52,
  },
  chips: {
    gap: 8,
    paddingRight: spacing.xl,
    alignItems: "center",
    height: 52,
  },
  chip: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipTxt: {
    fontSize: 13,
    lineHeight: 16,
    includeFontPadding: false,
    textAlignVertical: "center",
    color: colors.textMuted,
  },
  chipTxtActive: { color: "#fff" },
  list: {
    gap: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  listRow: { gap: spacing.md },
  listScroll: { flex: 1 },
  cardGrid: { flex: 1 },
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
    shadowOffset: {
      width: 0,
      height: 2,
    },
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
  thumbImg: { width: 56, height: 56 },
  cardBody: {
    flex: 1,
    justifyContent: "center",
  },
  cardName: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    minHeight: 38,
  },
  cardCat: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  price: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.accent,
  },
  stock: {
    fontSize: 12,
    color: colors.textMuted,
  },
  stockLow: {
    color: colors.accent,
    fontWeight: "700",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 8,
    marginTop: spacing.sm,
  },
  addTxt: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  btnDisabled: { opacity: 0.6 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  error: {
    color: colors.accent,
    fontSize: 14,
    textAlign: "center",
  },
  retryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
  },
  retryTxt: {
    color: "#fff",
    fontWeight: "600",
  },
  empty: {
    textAlign: "center",
    color: colors.textMuted,
    marginTop: spacing.xl,
  },
  more: { marginTop: spacing.md },
  source: {
    textAlign: "center",
    color: colors.placeholder,
    fontSize: 11,
    marginTop: spacing.md,
  },
});
