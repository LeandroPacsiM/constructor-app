import { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { colors, spacing, radius } from '../../theme/colors';
import { listUsers } from '../../services/userService';
import LoadingState from '../../components/LoadingState';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import AdminGuard from '../../components/AdminGuard';
import UserCard from '../../components/UserCard';

// Gestión de usuarios (solo ADMIN): listado con búsqueda por nombre o
// documento, filtro por rol y filtro por estado (activos/inactivos).
export default function UsersScreen({ user, onSessionExpired }) {
  const navigation = useNavigation();
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [rol, setRol] = useState('Todos');
  const [estado, setEstado] = useState('Todos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const mounted = useRef(false);
  const isAdmin = user?.rol === 'ADMIN';

  async function load() {
    setLoading(true);
    setError('');
    try {
      const res = await listUsers();
      if (!mounted.current) return;
      setItems(res.items);
    } catch (e) {
      if (!mounted.current) return;
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || 'No se pudo cargar los usuarios.');
    } finally {
      if (mounted.current) setLoading(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      mounted.current = true;
      if (isAdmin) {
        // Recarga al volver del detalle para ver rol/estado actualizados.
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

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return items.filter((u) => {
      if (rol !== 'Todos' && u.rol !== rol) return false;
      if (estado === 'Activos' && u.activo === false) return false;
      if (estado === 'Inactivos' && u.activo !== false) return false;
      if (!query) return true;
      return (
        String(u.nombre || '').toLowerCase().includes(query) ||
        String(u.documento || '').toLowerCase().includes(query)
      );
    });
  }, [items, q, rol, estado]);

  function openDetail(userId) {
    navigation.navigate('UserDetail', { userId });
  }

  return (
    <AdminGuard user={user} title="Usuarios">
    <View style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={12}
          style={styles.iconBtn}
        >
          <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Usuarios</Text>
        <View style={styles.iconBtn} />
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por nombre o documento…"
          autoCorrect={false}
          placeholderTextColor={colors.placeholder}
          value={q}
          onChangeText={setQ}
          autoCapitalize="none"
          returnKeyType="search"
        />
      </View>

      <Text style={styles.filterLabel}>Rol</Text>
      <View style={styles.chipsRow}>
        {['Todos', 'CLIENTE', 'STAFF', 'ADMIN'].map((r) => (
          <TouchableOpacity
            key={r}
            style={[styles.chip, rol === r && styles.chipOn]}
            onPress={() => setRol(r)}
            activeOpacity={0.8}
          >
            <Text style={[styles.chipTxt, rol === r && styles.chipTxtOn]}>
              {r === 'Todos'
                ? 'Todos'
                : r === 'CLIENTE'
                  ? 'Clientes'
                  : r === 'STAFF'
                    ? 'Staff'
                    : 'Admins'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.filterLabel}>Estado</Text>
      <View style={styles.chipsRow}>
        {['Todos', 'Activos', 'Inactivos'].map((s) => (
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
      <Text style={styles.count}>
        {filtered.length} de {items.length} usuarios
      </Text>

      {loading ? (
        <LoadingState message="Cargando usuarios…" />
      ) : !!error ? (
        <ErrorState
          title="Ocurrió un problema"
          message={error}
          onRetry={load}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(u) => String(u.id)}
          renderItem={({ item }) => (
            <UserCard user={item} onPress={() => openDetail(item.id)} />
          )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              icon="group-off"
              message="No hay usuarios con ese criterio."
            />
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
  title: { fontSize: 20, fontWeight: '700', color: colors.primary },
  searchRow: { marginBottom: spacing.sm },
  searchInput: {
    height: 48,
    backgroundColor: colors.inputBg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  filterLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    marginBottom: 4,
  },
  count: { fontSize: 12, color: colors.textMuted, marginBottom: spacing.sm },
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
  list: { gap: spacing.md, paddingBottom: spacing.xl, paddingTop: spacing.sm },
});
