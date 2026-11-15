import { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from './src/theme/colors';
import { useResponsive } from './src/theme/responsive';
import LoginScreen from './src/screens/auth/LoginScreen';
import RegisterScreen from './src/screens/auth/RegisterScreen';
import RecoverScreen from './src/screens/auth/RecoverScreen';
import CatalogScreen from './src/screens/catalog/CatalogScreen';
import CartScreen from './src/screens/cart/CartScreen';
import OrdersScreen from './src/screens/orders/OrdersScreen';
import ProfileScreen from './src/screens/profile/ProfileScreen';
import ChangePasswordScreen from './src/screens/profile/ChangePasswordScreen';
import UsersScreen from './src/screens/admin/UsersScreen';
import UserDetailScreen from './src/screens/admin/UserDetailScreen';
import ProductsScreen from './src/screens/admin/ProductsScreen';
import ProductFormScreen from './src/screens/admin/ProductFormScreen';
import DashboardScreen from './src/screens/admin/DashboardScreen';
import PosScreen from './src/screens/staff/PosScreen';
import PickupsScreen from './src/screens/staff/PickupsScreen';
import LoadingState from './src/components/LoadingState';
import { getSession, clearSession } from './src/services/storageService';
import { getCart, saveCart, clearCart } from './src/services/storageService';
import { getMe } from './src/services/userService';
import { getProductos } from './src/services/productService';

// Avance 2 — Navegación con React Navigation (Stack + Tabs).
// Sin sesión: AuthStack (Login | Register | Recover).
// Con sesión: tabs según rol — CLIENTE (Catálogo/Pedidos/Perfil),
// STAFF (Caja/Recojos/Perfil) y ADMIN (Caja/Recojos/Catálogo/Pedidos/Perfil).
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Catalog: 'storefront',
  Orders: 'receipt-long',
  Profile: 'person-outline',
  Pos: 'point-of-sale',
  Pickups: 'inventory-2',
  Dashboard: 'dashboard',
  Users: 'group',
};

function MainTabs({ user, cartCount, addToCart, onLogout, onUserChanged, onSessionExpired }) {
  const isStaff = user?.rol === 'STAFF';
  const isAdmin = user?.rol === 'ADMIN';
  const isClient = user?.rol === 'CLIENTE';
  // CLIENTE: Catálogo/Carrito/Pedidos/Perfil. STAFF: Caja/Recojos/Perfil.
  // ADMIN: Catálogo (= gestión de productos unificada) + Dashboard +
  // Usuarios + Perfil. Sin Caja, sin Recojos, sin pedidos y sin comprar.
  const { isDesktop } = useResponsive();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarPosition: isDesktop ? 'left' : 'bottom',
        tabBarLabelPosition: isDesktop ? 'beside-icon' : 'below-icon',
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: ({ color, size }) => (
          <MaterialIcons name={TAB_ICONS[route.name]} size={size} color={color} />
        ),
      })}
    >
      {isStaff && (
        <Tab.Screen name="Pos" options={{ title: 'Caja' }}>
          {() => <PosScreen user={user} onSessionExpired={onSessionExpired} />}
        </Tab.Screen>
      )}
      {isStaff && (
        <Tab.Screen name="Pickups" options={{ title: 'Recojos' }}>
          {() => <PickupsScreen user={user} onSessionExpired={onSessionExpired} />}
        </Tab.Screen>
      )}
      {!isStaff && !isAdmin && (
        <Tab.Screen name="Catalog" options={{ title: 'Catálogo' }}>
          {() => (
            <CatalogScreen
              user={user}
              onAddToCart={addToCart}
              cartCount={cartCount}
              onSessionExpired={onSessionExpired}
            />
          )}
        </Tab.Screen>
      )}
      {isAdmin && (
        <Tab.Screen name="Catalog" options={{ title: 'Catálogo' }}>
          {() => (
            <ProductsScreen user={user} onSessionExpired={onSessionExpired} />
          )}
        </Tab.Screen>
      )}
      {isAdmin && (
        <Tab.Screen name="Dashboard" options={{ title: 'Dashboard' }}>
          {() => (
            <DashboardScreen user={user} onSessionExpired={onSessionExpired} />
          )}
        </Tab.Screen>
      )}
      {isAdmin && (
        <Tab.Screen name="Users" options={{ title: 'Usuarios' }}>
          {() => (
            <UsersScreen user={user} onSessionExpired={onSessionExpired} />
          )}
        </Tab.Screen>
      )}
      {isClient && (
        <Tab.Screen name="Orders" options={{ title: 'Pedidos' }}>
          {() => <OrdersScreen user={user} onSessionExpired={onSessionExpired} />}
        </Tab.Screen>
      )}
      <Tab.Screen name="Profile" options={{ title: 'Perfil' }}>
        {() => (
          <ProfileScreen user={user} onLogout={onLogout} onUserChanged={onUserChanged} />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]); // [{productoId, cantidad}]
  const [notice, setNotice] = useState('');
  const [ready, setReady] = useState(false);
  // Evita que el guardado pise el carrito guardado antes de restaurarlo.
  const cartReady = useRef(false);

  // Restaura el carrito del usuario validándolo contra el catálogo actual:
  // saca descontinuados y topa cantidades al stock vigente.
  async function restoreCart(u) {
    if (!u || cartReady.current) return;
    try {
      const stored = await getCart();
      if (stored && stored.userId === u.id && stored.lines.length > 0) {
        const res = await getProductos({});
        const byId = new Map(res.items.map((p) => [p.id, p]));
        const valid = [];
        for (const line of stored.lines) {
          const product = byId.get(line.productoId);
          if (!product || product.activo === false) continue;
          const qty = Math.min(Math.max(1, line.cantidad | 0), product.stock);
          if (qty > 0) valid.push({ productoId: line.productoId, cantidad: qty });
        }
        if (valid.length > 0) setCart(valid);
      }
    } catch {
      // Sin red se empieza vacío; lo guardado se mantiene para la próxima.
    } finally {
      cartReady.current = true;
    }
  }

  useEffect(() => {
    let alive = true;
    async function init() {
      try {
        const { token, user: saved } = await getSession();
        if (!alive || !token || !saved) return;
        try {
          // Valida el token y refresca rol/estado desde el servidor.
          const me = await getMe();
          if (!alive) return;
          setUser(me.user);
          restoreCart(me.user);
        } catch (e) {
          if (!alive) return;
          if (e.status === 401) {
            await clearSession();
            setCart([]);
            setNotice('Sesión expirada. Ingresa de nuevo.');
          } else {
            setUser(saved); // sin red: entra con la sesión guardada
            restoreCart(saved);
          }
        }
      } finally {
        if (alive) setReady(true);
      }
    }
    // La validación inicial actualiza estado de forma asíncrona.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    init();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al arrancar
  }, []);

  async function onLogout() {
    await clearSession();
    await clearCart();
    cartReady.current = false;
    setUser(null);
    setCart([]);
    setNotice('');
  }

  // 401 en ruta protegida: la sesión ya se limpió en api.js, vuelve al login.
  async function handleSessionExpired() {
    await clearSession();
    await clearCart();
    cartReady.current = false;
    setUser(null);
    setCart([]);
    setNotice('Sesión expirada. Ingresa de nuevo.');
  }

  function handleLogin(u) {
    setUser(u);
    setNotice('');
    restoreCart(u);
  }

  function handleUserChanged(u) {
    setUser(u);
  }

  function addToCart(productoId) {
    setCart((prev) => {
      const found = prev.find((i) => i.productoId === productoId);
      if (found) {
        return prev.map((i) =>
          i.productoId === productoId ? { ...i, cantidad: i.cantidad + 1 } : i,
        );
      }
      return [...prev, { productoId, cantidad: 1 }];
    });
  }

  function updateQty(productoId, delta) {
    setCart((prev) =>
      prev
        .map((i) =>
          i.productoId === productoId ? { ...i, cantidad: i.cantidad + delta } : i,
        )
        .filter((i) => i.cantidad > 0),
    );
  }

  function removeFromCart(productoId) {
    setCart((prev) => prev.filter((i) => i.productoId !== productoId));
  }

  // Pedido creado: vacía el carrito (el Carrito navega a Pedidos).
  function handleCheckout() {
    setCart([]);
    clearCart();
  }

  // Guarda el carrito en cada cambio (solo tras la restauración inicial).
  useEffect(() => {
    if (!user || !cartReady.current) return;
    saveCart(user.id, cart);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- guardado local
  }, [cart, user]);

  const cartCount = cart.reduce((s, i) => s + i.cantidad, 0);

  return (
    <SafeAreaView style={styles.root}>
      {!ready ? (
        <LoadingState message="Cargando El Constructor…" />
      ) : (
        <NavigationContainer>
          {user ? (
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="MainTabs">
                {() => (
                  <MainTabs
                    user={user}
                    cartCount={cartCount}
                    addToCart={addToCart}
                    onLogout={onLogout}
                    onUserChanged={handleUserChanged}
                    onSessionExpired={handleSessionExpired}
                  />
                )}
              </Stack.Screen>
              <Stack.Screen name="Cart">
                {() => (
                  <CartScreen
                    user={user}
                    cart={cart}
                    onUpdateQty={updateQty}
                    onRemove={removeFromCart}
                    onCheckout={handleCheckout}
                    onSessionExpired={handleSessionExpired}
                  />
                )}
              </Stack.Screen>
              <Stack.Screen name="ChangePassword">
                {() => <ChangePasswordScreen onSessionExpired={handleSessionExpired} />}
              </Stack.Screen>
              <Stack.Screen name="UserDetail">
                {() => (
                  <UserDetailScreen user={user} onSessionExpired={handleSessionExpired} />
                )}
              </Stack.Screen>
              <Stack.Screen name="CatalogPreview">
                {() => (
                  <CatalogScreen
                    user={user}
                    preview
                    onSessionExpired={handleSessionExpired}
                  />
                )}
              </Stack.Screen>
              <Stack.Screen name="ProductForm">
                {() => (
                  <ProductFormScreen user={user} onSessionExpired={handleSessionExpired} />
                )}
              </Stack.Screen>
            </Stack.Navigator>
          ) : (
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="Login">
                {() => <LoginScreen onLogin={handleLogin} notice={notice} />}
              </Stack.Screen>
              <Stack.Screen name="Register">
                {() => (
                  <RegisterScreen
                    onRegistered={() => setNotice('Cuenta creada. Ingresa con tu documento y clave.')}
                  />
                )}
              </Stack.Screen>
              <Stack.Screen name="Recover">{() => <RecoverScreen />}</Stack.Screen>
            </Stack.Navigator>
          )}
        </NavigationContainer>
      )}
      <StatusBar style="dark" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
});
