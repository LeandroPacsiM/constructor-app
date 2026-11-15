# El Constructor · App móvil (Avance 3)

App Android (Expo / React Native) de la ferretería El Constructor: catálogo,
carrito, pedidos con codigo de recojo, caja y recojos STAFF, perfil, administración
(usuarios, productos, pedidos) y dashboard con reportes. Consume la API `el-constructor-api`.
Funciona en celular y en navegador (web responsive).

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
npx expo export --platform web --output-dir .expo-check-web
npx expo export --platform android --output-dir .expo-check
# borrar .expo-check y .expo-check-web después
```

## Credenciales de demostración

| Usuario            | Clave    | Rol     |
| ------------------ | -------- | ------- |
| cliente@test.com   | 123456   | CLIENTE |
| staff@test.com     | 123456   | STAFF   |
| admin@test.com     | admin123 | ADMIN   |

## Qué puede hacer cada rol

**Invitado (sin sesión):** entra directo al Catálogo, arma su carrito y solo al
confirmar se pide ingresar o crear cuenta. El carrito de invitado se conserva y
se fusiona con el del usuario al ingresar.

**Cliente:** registro, login, recuperar clave, catálogo con búsqueda y
categorías, carrito persistente, crear pedidos online (con codigo de recojo de
6 caracteres), historial con estadísticas y filtros, perfil (nombre, foto),
cambio de clave, cierre de sesión.

**Staff:** tabs Caja y Recojos. Caja: busca productos, arma el ticket y cobra
(venta de mostrador, nace ENTREGADO). Recojos: online pendientes + ventas de
mostrador (filtro PENDIENTE/ENTREGADO) y entrega con el codigo del cliente.
Sin carrito, sin productos/usuarios/reportes.

**Admin:** tabs Catálogo (= gestión: ver publicados e
inhabilitados, crear, editar, stock, descontinuar/restaurar), Dashboard,
Reportes (ventas totales / por vendedor / solo online + PDF) y Perfil (con
fila Usuarios, cambiar clave, preferencias y cerrar sesión); sin Caja, sin
Recojos, sin pedidos y sin comprar.

## Seguridad y datos

- Token JWT en `expo-secure-store`; sesión validada al arrancar contra
  `GET /usuarios/me`; 401 → vuelve al login.
- Pantallas admin envueltas en `AdminGuard` y pantallas de tienda en `StaffGuard`
  (visual); el backend revalida cada permiso (403 real).
- `USE_MOCK_FALLBACK = false` en `src/config.js`: los mocks de `src/data/`
  solo sirven sin API si se activa. Para la entrega queda en `false`.

## Estructura

```text
App.js                  # sesión, carrito persistente, Stack + Tabs por rol
src/
  screens/auth/         # Login, Register, Recover
  screens/catalog/      # Catálogo
  screens/cart/         # Carrito (CLIENTE/ADMIN)
  screens/orders/       # Mis pedidos (codigo de recojo + filtros)
  screens/profile/      # Perfil + Cambiar clave
  screens/staff/        # PosScreen (caja), ReceiptModal, PickupsScreen (recojos)
  screens/admin/        # Dashboard, Reports (ventas + PDF), Users, UserDetail,
                        # Products (= catálogo ADMIN), ProductForm
  components/           # AppButton, AppInput, AppPasswordInput, AdminGuard, StaffGuard,
                        # ConfirmDialog, StatCard, UserCard, RoleBadge, PageContainer, ...
  services/             # api, auth, user, product, order (tienda/online/recojo), report, storage
  data/                 # mocks (solo respaldo)
  theme/colors.js       # paleta y espaciados
  theme/responsive.js   # breakpoints web (900/1180) + columnas
```

## Demo sugerida (5 minutos)

1. Abrir la app sin cuenta → catálogo → buscar + filtrar → agregar al carrito.
2. Al confirmar pide ingresar: login con cliente@test.com → el carrito se
   conserva → confirmar pedido → guarda el codigo de recojo → Pedidos lo muestra.
3. Pedidos: stats, buscar por número, filtrar por estado.
4. Perfil: editar nombre, cambiar clave, cerrar sesión (pide confirmar).
5. Login staff → Caja: agregar productos, cobrar (comprobante en pantalla).
6. Recojos: filtrar PENDIENTE/ENTREGADO, buscar por codigo y entregar.
7. Login admin → Catálogo (= gestión: crear/editar/descontinuar, ver
   inhabilitados; ojo arriba a la izquierda = Vista cliente) → Dashboard →
   Reportes (total / vendedor / online + PDF) → Perfil → Usuarios (asignar STAFF).
