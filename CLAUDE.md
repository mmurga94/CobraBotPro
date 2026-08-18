# MisGastosDiarios.Mobile

App mobile de gestión de gastos personales. Es la versión mobile de CobraBotPro, pero **solo implementa el módulo de gastos** — no incluye deudores, cuentas por cobrar, pagos, ni el bot de IA.

## Scope: Features implementados

| Feature | Estado |
|---------|--------|
| Gastos (CRUD, filtros por fecha, agrupado por categoría) | ✅ |
| Importar gastos desde foto (OCR via API) | ✅ |
| Consumos automáticos desde el correo del banco (Gmail) | ✅ |
| Push notifications de consumos detectados | ✅ |
| Categorías de gastos | ✅ |
| Super Categorías (agrupan categorías) | ✅ |
| Tags de gastos | ✅ |
| Moneda local y conversión | ✅ |
| Autenticación (Supabase) | ✅ |

## Features NO implementados (pertenecen a CobraBotPro.Web)

- Deudores
- Cuentas por Cobrar
- Pagos (cascade / direct)
- AI Agent / Bot
- Suscripciones

No agregar estos features a la app mobile.

## Stack tecnológico

| Capa | Tecnología |
|------|-----------|
| Framework | React Native 0.81 + Expo SDK 54 |
| Navegación | Expo Router v6 (file-based) |
| Autenticación | Supabase Auth |
| Datos del servidor | Hooks caseros (`useState`/`useEffect`) — **no** hay React Query (ver "Estado y datos") |
| HTTP | Fetch via `lib/apiClient.ts` |
| Estilos | React Native StyleSheet (sin Tailwind) |

## Arquitectura

Sigue **Screaming Architecture** igual que la web, organizado por features de negocio.

```
app/                        # Expo Router pages (file-based routing)
  (tabs)/
    _layout.tsx             # Tab navigator (Gastos, Analizar, Agregar, Menú) + monta los modales de alta
    index.tsx               # Tab "Gastos" - lista de gastos
    two.tsx                 # Tab "Analizar" - análisis por categoría
    add.tsx                 # Stub <View/>: el tab "Agregar" no navega, abre el modal Importar
    menu.tsx                # Stub <View/>: el tab "Menú" no navega, abre el DrawerMenu
  _layout.tsx               # Root layout, auth guard, Stack navigator
  categories.tsx            # Pantalla de categorías y super categorías
  pending.tsx               # Revisión de consumos detectados en el correo (mismo mazo de cards)
  login.tsx                 # Pantalla de login
features/
  expenses/
    api/                    # Clientes HTTP (expensesApi, categoriesApi, tagsApi...)
    components/             # CreateExpenseModal, EditExpenseModal, ImportFromPhotoModal,
                            #   ExpenseCardDeck (mazo tipo Tinder, compartido con /pending),
                            #   ExpenseCardFields (card compartido), ConfirmDialog (modal compartido)
    hooks/                  # useExpenses, useCreateExpense, useExpenseCategories, useExpenseTags, etc.
    expensesStore.ts        # Notificador "los gastos cambiaron" (refresco entre pantallas)
    types.ts                # Tipos TypeScript de expenses
  auth/
    AuthContext.tsx          # Context de autenticación con Supabase
    LoginScreen.tsx
  settings/
    api/settingsApi.ts
    hooks/useUserSettings.ts
  gmail/                    # Conectar/desconectar la cuenta de Gmail del banco (OAuth vía backend)
  pending/                  # Cola de consumos detectados + pendingStore (notificador de cambios)
  notifications/
    dailyReminder.ts        # Notificación LOCAL diaria de las 22:00
    pushToken.ts            # Registro del Expo push token en el backend
    usePushNotifications.ts # Tap en la push → /pending, y catch-up al volver a foreground
components/                 # Componentes compartidos
  DrawerMenu.tsx            # Menú lateral animado
lib/
  apiClient.ts              # Cliente HTTP base (incluye JWT de Supabase)
  supabase.ts               # Cliente Supabase
constants/
  Colors.ts                 # Paleta de colores (light/dark)
```

## Navegación

- **Tabs** (sin animación de transición): Gastos, Analizar, Agregar, Menú
- **Stack** (con animación push/pop): categories, login
- **DrawerMenu**: slide-out animado desde la derecha, accede a Gastos / Analizar / Categorías

> Los tabs **Agregar** y **Menú** no navegan a una pantalla: usan un `tabBarButton`
> personalizado en `(tabs)/_layout.tsx` que abre un modal/drawer sobre el tab activo.
> "Agregar" abre `ImportFromPhotoModal` (que tiene un botón "Agregar manualmente" →
> `CreateExpenseModal`); ambos modales se renderizan en `(tabs)/_layout.tsx`. Por eso
> sus archivos de ruta (`add.tsx`, `menu.tsx`) son stubs `<View/>`.

## Estado y datos (sin React Query)

A pesar de menciones previas, la app **no usa React Query** ni hay `QueryClientProvider`.
Cada feature tiene hooks caseros con `useState`/`useEffect` y un `refetch` local
(`useExpenses`, `useExpenseCategories`, etc.). No hay caché global que invalidar.

El refresco de datos ocurre por dos vías:

1. **Foco de navegación**: las pantallas llaman a `refetch()` dentro de `useFocusEffect`
   (p. ej. `(tabs)/index.tsx`), por lo que se actualizan al volver a la pantalla.
2. **Notificador `features/expenses/expensesStore.ts`**: `notifyExpensesChanged()` /
   `subscribeExpensesChanged()`. Como los modales de alta viven en el tab layout y se
   abren **sobre** el tab activo (sin navegar), el foco no cambia y `useFocusEffect` no
   dispara. Por eso `useExpenses` se suscribe al notificador y las mutaciones de alta
   (`useCreateExpense`, `ImportFromPhotoModal`) llaman a `notifyExpensesChanged()` tras
   guardar.

> Regla: cualquier mutación de gastos que pueda ejecutarse fuera de la pantalla visible
> debe llamar a `notifyExpensesChanged()` para que la lista (y Analizar) se actualicen.

`features/pending/pendingStore.ts` es el equivalente para la cola de consumos detectados:
`notifyPendingChanged()` refresca el badge del tab de Gastos y el banner de la lista.

## Comandos comunes

```bash
# Desde MisGastosDiarios.Mobile/

# Iniciar servidor de desarrollo
npx expo start

# Correr en iOS
npx expo run:ios

# Correr en Android
npx expo run:android
```

> Cambios en `app.json` o plugins nativos requieren `expo run:ios` / `expo run:android` (no solo `expo start`).

## Configuración

Crear `.env` en la raíz con:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
EXPO_PUBLIC_API_BASE_URL=https://your-api-url
```

## Backend

Comparte el mismo backend que CobraBotPro.Web (`CobraBotPro.API`). El `apiClient`
antepone `EXPO_PUBLIC_API_BASE_URL` (sin prefijo `/api`). Endpoints usados:

- Gastos: `GET /expenses` (con `?startDate&endDate`), `POST /expenses`,
  `POST /expenses/bulk`, `POST /expenses/extract-from-image`,
  `PUT /expenses/{id}`, `DELETE /expenses/{id}`
- Categorías: `GET/POST/PUT /expense-categories`, `DELETE /expense-categories/{id}`
- Super categorías: `GET/POST/PUT /expense-super-categories`, `DELETE /expense-super-categories/{id}`
- Tags: `GET /expense-tags`
- Settings: `GET /usersettings`
- Gmail: `GET /gmail/status`, `POST /gmail/connect/start`, `DELETE /gmail/connect`, `POST /gmail/sync`
- Pendientes: `GET /pending-expenses`, `POST /pending-expenses/{id}/confirm`,
  `POST /pending-expenses/{id}/discard`
- Dispositivos: `POST /devices` (Expo push token)

## Tema visual

App dark-first. Color base: `#111827` (gray-900). Todos los componentes usan StyleSheet inline con colores oscuros. No usar Tailwind ni clases CSS.
