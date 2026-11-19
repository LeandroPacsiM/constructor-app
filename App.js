import { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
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
import GuestProfileScreen from './src/screens/profile/GuestProfileScreen';
import ChangePasswordScreen from './src/screens/profile/ChangePasswordScreen';
import UsersScreen from './src/screens/admin/UsersScreen';
import UserDetailScreen from './src/screens/admin/UserDetailScreen';
import ProductsScreen from './src/screens/admin/ProductsScreen';
import ProductFormScreen from './src/screens/admin/ProductFormScreen';
import DashboardScreen from './src/screens/admin/DashboardScreen';
import ReportsScreen from './src/screens/admin/ReportsScreen';
import PosScreen from './src/screens/staff/PosScreen';
import PickupsScreen from './src/screens/staff/PickupsScreen';
import LoadingState from './src/components/LoadingState';
import { getSession, clearSession } from './src/services/storageService';
import { getCart, saveCart, clearCart } from './src/services/storageService';
import { getMe } from './src/services/userService';
import { getProductos } from './src/services/productService';




const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const navigationRef = createNavigationContainerRef();

const TAB_ICONS = {
  Catalog: 'storefront',
  Orders: 'receipt-long',
  Profile: 'person-outline',
  Pos: 'point-of-sale',
  Pickups: 'inventory-2',
  Dashboard: 'dashboard',
  Reports: 'assessment',
};

function MainTabs({ user, cartCount, addToCart, onLogout, onUserChanged, onSessionExpired, notice }) {
  const isStaff = user?.rol === 'STAFF';
  const isAdmin = user?.rol === 'ADMIN';
  const isClient = user?.rol === 'CLIENTE';
  const isGuest = !user;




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
      {isClient && (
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
      {isGuest && (
        <Tab.Screen name="Catalog" options={{ title: 'Catálogo' }}>
          {() => (
            <CatalogScreen
              user={null}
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
        <Tab.Screen name="Reports" options={{ title: 'Reportes' }}>
          {() => (
            <ReportsScreen user={user} onSessionExpired={onSessionExpired} />
          )}
        </Tab.Screen>
      )}
      {isClient && (
        <Tab.Screen name="Orders" options={{ title: 'Pedidos' }}>
          {() => <OrdersScreen user={user} onSessionExpired={onSessionExpired} />}
        </Tab.Screen>
      )}
      <Tab.Screen name="Profile" options={{ title: 'Perfil' }}>
        {() =>
          user ? (
            <ProfileScreen user={user} onLogout={onLogout} onUserChanged={onUserChanged} />
          ) : (
            <GuestProfileScreen notice={notice} />
          )
        }
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [notice, setNotice] = useState('');
  const [ready, setReady] = useState(false);

  const cartReady = useRef(false);

  const pendingLogin = useRef(false);

  const cartRef = useRef([]);
  cartRef.current = cart;




  async function restoreCart(u) {
    if (cartReady.current) return;
    try {
      const stored = await getCart();
      const useStored =
        stored &&
        (stored.userId === 'guest' || (u && stored.userId === u.id)) &&
        stored.lines.length > 0;
      const combined = [...cartRef.current, ...(useStored ? stored.lines : [])];
      if (combined.length > 0) {
        const res = await getProductos({});
        const byId = new Map(res.items.map((p) => [p.id, p]));
        const merged = new Map();
        for (const line of combined) {
          const product = byId.get(line.productoId);
          if (!product || product.activo === false) continue;
          const qty = Math.min(Math.max(1, line.cantidad | 0), product.stock);
          if (qty <= 0) continue;
          merged.set(
            line.productoId,
            Math.min((merged.get(line.productoId) || 0) + qty, product.stock),
          );
        }
        const valid = [...merged.entries()]
          .map(([productoId, cantidad]) => ({ productoId, cantidad }))
          .filter((l) => l.cantidad > 0);
        if (valid.length > 0) setCart(valid);
      }
    } catch {

    } finally {
      cartReady.current = true;
    }
  }

  useEffect(() => {
    let alive = true;
    async function init() {
      try {
        const { token, user: saved } = await getSession();
        if (!alive) return;
        if (!token || !saved) {

          await restoreCart(null);
          return;
        }
        try {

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
            pendingLogin.current = true;
          } else {
            setUser(saved);
            restoreCart(saved);
          }
        }
      } finally {
        if (alive) setReady(true);
      }
    }


    init();
    return () => {
      alive = false;
    };

  }, []);


  useEffect(() => {
    if (ready && pendingLogin.current && navigationRef.isReady()) {
      pendingLogin.current = false;
      navigationRef.navigate('Login');
    }
  }, [ready]);

  async function onLogout() {
    await clearSession();
    await clearCart();
    cartReady.current = false;
    setUser(null);
    setCart([]);
    setNotice('');
  }



  async function handleSessionExpired() {
    await clearSession();
    await clearCart();
    cartReady.current = false;
    setUser(null);
    setCart([]);
    setNotice('Sesión expirada. Ingresa de nuevo.');
    if (navigationRef.isReady()) navigationRef.navigate('Login');
  }

  function handleLogin(u) {
    setUser(u);
    setNotice('');
    restoreCart(u);

    if (navigationRef.isReady() && navigationRef.getCurrentRoute()?.name === 'Login') {
      navigationRef.goBack();
    }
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


  function handleCheckout() {
    setCart([]);
    clearCart();
  }



  useEffect(() => {
    if (!cartReady.current) return;
    saveCart(user ? user.id : 'guest', cart);

  }, [cart, user]);

  const cartCount = cart.reduce((s, i) => s + i.cantidad, 0);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root}>
      {!ready ? (
        <LoadingState message="Cargando El Constructor…" />
      ) : (
        <NavigationContainer ref={navigationRef}>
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
                  notice={notice}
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
            <Stack.Screen name="ChangePassword">
              {() => <ChangePasswordScreen onSessionExpired={handleSessionExpired} />}
            </Stack.Screen>
            <Stack.Screen name="Users">
              {() => (
                <UsersScreen user={user} onSessionExpired={handleSessionExpired} />
              )}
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
        </NavigationContainer>
      )}
      <StatusBar style="dark" />
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
});
