# El Constructor · App móvil (Avance 3)

App Android (Expo / React Native) de la ferretería El Constructor: catálogo,
carrito, pedidos, perfil, administración (usuarios, productos, pedidos) y
dashboard con reportes. Consume la API `el-constructor-api`.

## Requisitos

- Node.js LTS + `pnpm`
- Android Studio con un emulador (probado en AVD `Pixel_Pro_XL`), o Expo Go
  en un celular de la misma red WiFi que la PC
- La API corriendo y accesible (ver `../el-constructor-api/README.md`)

## Configuración

La app habla con la API por IP LAN. Si cambias de red WiFi, actualiza:

- `src/config.js` → `API_URL` con la IPv4 actual de tu PC
  (`Get-NetIPAddress -AddressFamily IPv4` en PowerShell)

## Instalación y ejecución

```bash
pnpm install
npx expo install --fix   # alinea nativas al SDK (solo si doctor lo pide)
npx expo start --android # abre en el emulador (instala Expo Go solo)
```

Verificación (las tres deben pasar):

```bash
npx expo-doctor
npx expo lint
npx expo export --platform android --output-dir .expo-check
# borrar .expo-check después
```

## Credenciales de demostración

| Usuario            | Clave    | Rol     |
| ------------------ | -------- | ------- |
| cliente@test.com   | 123456   | CLIENTE |
| admin@test.com     | admin123 | ADMIN   |

## Qué puede hacer cada rol

**Cliente:** registro, login, recuperar clave, catálogo con búsqueda y
categorías, carrito persistente, crear pedidos, historial con estadísticas y
filtros, perfil (nombre, foto), cambio de clave, cierre de sesión.

**Admin:** todo lo del cliente más sección **Administración** en el perfil:
Dashboard (cifras, top vendidos, ventas 7 días, stock bajo), gestión de
usuarios (roles, activar/desactivar), gestión de productos (alta, edición,
descontinuar/restaurar) y gestión de pedidos (ver todos, cambiar estado).

## Seguridad y datos

- Token JWT en `expo-secure-store`; sesión validada al arrancar contra
  `GET /usuarios/me`; 401 → vuelve al login.
- Pantallas admin envueltas en `AdminGuard` (visual); el backend revalida
  cada permiso (403 real).
- `USE_MOCK_FALLBACK = false` en `src/config.js`: los mocks de `src/data/`
  solo sirven sin API si se activa. Para la entrega queda en `false`.

## Estructura

```text
App.js                  # sesión, carrito persistente, Stack + Tabs
src/
  screens/auth/         # Login, Register, Recover
  screens/catalog/      # Catálogo
  screens/cart/         # Carrito
  screens/orders/       # Mis pedidos (stats + filtros)
  screens/profile/      # Perfil + Cambiar clave
  screens/admin/        # Dashboard, Users, UserDetail, Products,
                        # ProductForm, OrdersAdmin
  components/           # AppButton, AppInput, AppPasswordInput, AdminGuard,
                        # ConfirmDialog, StatCard, UserCard, RoleBadge, ...
  services/             # api, auth, user, product, order, report, storage
  data/                 # mocks (solo respaldo)
  theme/colors.js       # paleta y espaciados
```

## Demo sugerida (5 minutos)

1. Login cliente → catálogo → buscar + filtrar → agregar al carrito.
2. Cerrar y reabrir la app: el carrito persiste → confirmar pedido.
3. Pedidos: stats, buscar por número, filtrar por estado.
4. Perfil: editar nombre, cambiar clave, cerrar sesión (pide confirmar).
5. Login admin → Dashboard → Gestión de usuarios → Gestión de
   productos (crear/editar/descontinuar) → Gestión de pedidos
   (avanzar estado) → ver reflejado en el Dashboard.
