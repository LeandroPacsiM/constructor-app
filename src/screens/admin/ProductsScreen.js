import { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { colors, spacing, radius } from '../../theme/colors';
import { getProductos, rehostImagen } from '../../services/productService';
import LoadingState from '../../components/LoadingState';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import AdminGuard from '../../components/AdminGuard';

// Catálogo del ADMIN (= gestión de productos unificada): listado completo
// (incluye descontinuados), búsqueda, filtro por categoría, crear y editar.
const CATEGORY_ICONS = {
  Cemento: 'layers',
  Fierro: 'build',
  Ladrillos: 'inventory-2',
  Pintura: 'format-paint',
  'Tuberías': 'plumbing',
  Herramientas: 'handyman',
};

export default function ProductsScreen({ user, onSessionExpired }) {
  const navigation = useNavigation();
  const [q, setQ] = useState('');
  const [categoria, setCategoria] = useState('Todos');
  const [items, setItems] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [imgFail, setImgFail] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const mounted = useRef(false);
  const isAdmin = user?.rol === 'ADMIN';

  const categorias = useMemo(
    () => ['Todos', ...new Set(allItems.map((p) => p.categoria).filter(Boolean))],
    [allItems],
  );

  async function load() {
    setLoading(true);
    setError('');
    try {
      const res = await getProductos({ inactivos: true });
      if (!mounted.current) return;
      setAllItems(res.items);
      applyFilters(res.items, q, categoria);
    } catch (e) {
      if (!mounted.current) return;
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || 'No se pudo cargar los productos.');
    } finally {
      if (mounted.current) setLoading(false);
    }
  }

  function applyFilters(source, query, cat) {
    const needle = String(query ?? '').trim().toLowerCase();
    setItems(
      source.filter(
        (p) =>
          (cat === 'Todos' || p.categoria === cat) &&
          (!needle || p.nombre.toLowerCase().includes(needle)),
      ),
    );
  }

  useFocusEffect(
    useCallback(() => {
      mounted.current = true;
      if (isAdmin) {
        // Recarga al volver del formulario para ver cambios al instante.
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

  function onBuscar(text) {
    setQ(text);
    applyFilters(allItems, text, categoria);
  }

  function onPickCategoria(cat) {
    setCategoria(cat);
    applyFilters(allItems, q, cat);
  }

  function renderItem({ item }) {
    const off = item.activo === false;
    const showImg = item.imagen && !imgFail[item.id];
    return (
      <TouchableOpacity
        style={[styles.card, off && styles.cardOff]}
        onPress={() => navigation.navigate('ProductForm', { product: item })}
        activeOpacity={0.8}
      >
        <View style={styles.thumb}>
          {showImg ? (
            <Image
              source={{ uri: rehostImagen(item.imagen) }}
              style={styles.thumbImg}
              resizeMode="cover"
              onError={() => setImgFail((prev) => (prev[item.id] ? prev : { ...prev, [item.id]: true }))}
            />
          ) : (
            <MaterialIcons
              name={CATEGORY_ICONS[item.categoria] || 'inventory-2'}
              size={26}
              color={colors.primary}
            />
          )}
        </View>
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={2}>
            {item.nombre}
          </Text>
          <Text style={styles.meta}>
            {item.categoria} · Stock: {item.stock}
          </Text>
          <Text style={styles.price}>S/ {Number(item.precio).toFixed(2)}</Text>
          {off && (
            <View style={styles.offBadge}>
              <Text style={styles.offTxt}>Descontinuado</Text>
            </View>
          )}
        </View>
        <MaterialIcons name="chevron-right" size={22} color={colors.placeholder} />
      </TouchableOpacity>
    );
  }

  return (
    <AdminGuard user={user} title="Catálogo">
      <View style={styles.page}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.navigate("CatalogPreview")}
            hitSlop={12}
            style={styles.iconBtn}
          >
            <MaterialIcons name="visibility" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>Catálogo</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('ProductForm', {})}
            hitSlop={12}
            style={styles.iconBtnRight}
          >
            <MaterialIcons name="add" size={26} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.searchInput}
          placeholder="Buscar producto…"
          autoCorrect={false}
          placeholderTextColor={colors.placeholder}
          value={q}
          onChangeText={onBuscar}
          returnKeyType="search"
        />

        <Text style={styles.filterLabel}>Categoría</Text>
        <View style={styles.chipsWrap}>
          {categorias.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, categoria === cat && styles.chipOn]}
              onPress={() => onPickCategoria(cat)}
              activeOpacity={0.8}
            >
              <Text style={[styles.chipTxt, categoria === cat && styles.chipTxtOn]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <LoadingState message="Cargando productos…" />
        ) : !!error ? (
          <ErrorState title="Ocurrió un problema" message={error} onRetry={load} />
        ) : (
          <FlatList
            data={items}
            keyExtractor={(p) => String(p.id)}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <EmptyState icon="inventory-2" message="No hay productos con ese criterio." />
            }
          />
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
  iconBtnRight: { width: 40, alignItems: 'flex-end', paddingVertical: spacing.sm },
  title: { fontSize: 20, fontWeight: '700', color: colors.primary },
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
  chipTxt: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  chipTxtOn: { color: '#fff' },
  filterLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    marginBottom: 4,
  },
  list: { gap: spacing.md, paddingBottom: spacing.xl, paddingTop: spacing.sm },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  cardOff: { opacity: 0.75 },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImg: { width: 56, height: 56 },
  info: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.textMuted },
  price: { fontSize: 15, fontWeight: '700', color: colors.accent, marginTop: 2 },
  offBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.placeholder,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 4,
  },
  offTxt: { color: '#fff', fontSize: 11, fontWeight: '700' },
});
