# MisGastosDiarios.Mobile

App mobile de gestión de gastos personales. Es la versión mobile de CobraBotPro: implementa el módulo de gastos y "Me deben" (deudores, sus deudas y los pagos que te hacen) — no incluye el bot de IA de cobranzas.

## Scope: Features implementados

| Feature | Estado |
|---------|--------|
| Gastos (CRUD, filtros por fecha, agrupado por categoría, buscador por descripción) | ✅ |
| Importar gastos desde foto (OCR via API) | ✅ |
| Consumos automáticos desde los correos del banco (Outlook: conectando la cuenta; Gmail: reenviándolos a su dirección de Cerdito) | ✅ |
| Push notifications de consumos detectados | ✅ |
| Alarma de consumos pendientes: desde la hora que elige y hasta la medianoche, si quedan consumos sin registrar, suena cada 10 minutos (aunque el teléfono esté en silencio) hasta que los registre o toque "Apagar por hoy" | ✅ |
| Analista IA de gastos (chat: cómo mejorar, dónde recortar, metas de ahorro; aplica a los presupuestos lo que recomienda si se lo pides; hasta 100 preguntas por mes) | ✅ |
| Permiso para la IA: aviso antes de mandar datos a OpenAI por primera vez; se quita desde Configuración | ✅ |
| Analizar: resumen del período (contra el anterior al mismo día, proyección de cierre, insights), tendencias de 6/12 meses, hábitos (finde vs semana, día de la semana, calendario, cada cuánto —"interdiario"—, quincenas, lo que se repite, pagos fijos) y detalle por categoría. Los números los calcula el backend | ✅ |
| "¿Puedo gastar?": consulta rápida, responde sí / con tope / no y hasta cuánto | ✅ |
| Ahorro total (ahorro inicial + ingresos − gastos de cada mes) y metas de ahorro; el analista los ve | ✅ |
| "Me deben": deudores, sus deudas (cuentas por cobrar) y los pagos que te hacen (repartidos solos o a una deuda); un consumo del correo se anota como deuda con "Me lo deben", repartido entre tu parte y varias personas, con plantillas de reparto | ✅ |
| Presupuestos: por categoría, super categoría o fondo compartido; fijos o variables, con tope semanal opcional, avisos al 80% y al 100%, "usar mi promedio", mover entre partidas en un mes y "Te queda" en Gastos | ✅ |
| Plantillas de gastos frecuentes | ✅ |
| Ingresos (sin categorías: se sugieren los que se repiten, como el sueldo) | ✅ |
| Categorías de gastos | ✅ |
| Super Categorías (agrupan categorías) | ✅ |
| Tags de gastos | ✅ |
| Medios de pago (opcional por gasto; los de los correos del banco se crean solos, Efectivo siempre está; totales en Analizar, filtro en Gastos, en plantillas y en el Analista IA) | ✅ |
| Moneda local y conversión | ✅ |
| Autenticación (Supabase) | ✅ |

## Features NO implementados (pertenecen a CobraBotPro.Web)

- AI Agent / Bot de cobranzas (el Analista IA de gastos sí es de la app mobile)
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
    _layout.tsx             # Tab navigator (Gastos, Presupuestos, Agregar, Analizar, Menú) + monta los modales de alta
    index.tsx               # Tab "Gastos" - lista de gastos (con la tarjeta "Te queda" de los presupuestos)
    budgets.tsx             # Tab "Presupuestos" (ver "Presupuestos")
    two.tsx                 # Tab "Analizar": Resumen · Tendencias · Hábitos (vistas en features/analysis)
    add.tsx                 # Stub <View/>: el tab "Agregar" no navega, abre el modal Importar
    menu.tsx                # Stub <View/>: el tab "Menú" no navega, abre el DrawerMenu
  _layout.tsx               # Root layout, auth guard, Stack navigator
  categories.tsx            # Pantalla de categorías y super categorías
  analyst.tsx               # Analista IA: chat sobre los gastos del usuario (`?question=` deja la pregunta escrita)
  category-analysis.tsx     # Detalle de `?key=cat:<id>|super:<id>|none`: 6 o 12 meses, mes a mes, hábitos, dónde
  incomes.tsx               # Ingresos del mes, con gastos y "te queda"
  payment-methods.tsx       # Medios de pago: renombrar o corregir el tipo de los detectados, agregar otros
  email-sync.tsx            # "Sincronizar correo" (menú): tarjetas de Outlook (conectar) y de Gmail (cómo va el
                            #   reenvío, botón a sus pasos)
  email-forwarding.tsx      # "Conectar con Gmail": mandarse los pasos por correo, confirmación de Gmail y estado
  settings.tsx              # Configuración (menú): alarma de pendientes, permiso de la IA, política de privacidad y
                            #   eliminar cuenta
  +native-intent.tsx        # Ignora el deep link de regreso del permiso de Outlook (lo atiende openAuthSessionAsync)
  goals.tsx                 # "Ahorro y metas": ahorro total arriba y las metas con su progreso
  debtors.tsx               # "Me deben": cuánto te deben en total, lo vencido y cada deudor
  debtor.tsx                # Detalle de un deudor (`?id=`): saldo, sus deudas (pendientes / pagadas) y sus pagos
  can-i-spend.tsx           # "¿Puedo gastar?": consulta rápida al analista
  pending.tsx               # Revisión de consumos detectados en el correo (mismo mazo de cards)
  login.tsx                 # Pantalla de login
features/
  expenses/
    api/                    # Clientes HTTP (expensesApi, categoriesApi, tagsApi...)
    components/             # CreateExpenseModal, EditExpenseModal, ImportFromPhotoModal,
                            #   ExpenseCardDeck (mazo tipo Tinder, compartido con /pending),
                            #   ExpenseCardFields (card compartido: descripción, detalle, monto con la moneda
                            #   al lado, categoría, medio de pago; en el mazo la categoría con la que llegó
                            #   el gasto va primera), ConfirmDialog (modal compartido)
    hooks/                  # useExpenses, useCreateExpense, useExpenseCategories, useExpenseTags, etc.
    expensesStore.ts        # Notificador "los gastos cambiaron" (refresco entre pantallas)
    types.ts                # Tipos TypeScript de expenses
  auth/
    AuthContext.tsx          # Context de autenticación con Supabase
    LoginScreen.tsx
  settings/
    api/settingsApi.ts
    hooks/useUserSettings.ts
  emailForwarding/          # Dirección de reenvío: api, useEmailForwarding (consulta seguido con la pantalla abierta)
                            #   y sendSetupSteps (la dirección y el enlace a la guía web, por correo, con Resend);
                            #   ForwardingCard: la tarjeta de "Sincronizar correo"
  outlook/                  # Conexión OAuth con Outlook: api, useOutlookConnection (permiso con openAuthSessionAsync)
                            #   y OutlookCard (conectar, conectado, perdió el acceso)
  analyst/                  # Analista IA: api, useAnalystChat (conversación fuera de la pantalla y guardada en el teléfono), burbujas
  aiConsent/                # Permiso para la IA: aiConsent (backend + pendiente local), useAiConsent (ensure + la hoja)
  analysis/                 # Tab Analizar: solo muestra lo que calcula el backend. useExpenseAnalysis (GET
                            #   /expense-analysis), useAnalysisRequest (comparación del Resumen y detalle de
                            #   categoría), types.ts (el JSON), vistas y gráficos; utils/ solo formatea
  incomes/                  # Ingresos: api, useIncomes, incomesStore, sugerencias desde el historial
  goals/                    # Metas de ahorro: api, useSavingsGoals, goalsStore, GoalCard, GoalFormModal
  budgets/                  # Presupuestos: budgetsApi, hooks (useBudgets del mes, useBudgetStatus, useBudgetAverages,
                            #   useBudgetTransfers), BudgetCards (también del onboarding), BudgetFormModal (categoría o
                            #   fondo compartido), BudgetGroupModal (super categoría), TransferModal, BudgetLeftCard ("Te
                            #   queda") y utils (buildBudgetGroups, budgetDisplay)
  debts/                    # "Me deben": debtsApi (deudores, cuentas por cobrar y pagos), useDebtsData, debtsStore,
                            #   cards (deudor, deuda, pago) y modales (deudor, deuda —con pasarla a otro deudor
                            #   (MoveDebtView) y eliminarla—, registrar pago, y
                            #   ConsumptionDebtModal: "Me lo deben" de un consumo del correo, repartido entre varios y
                            #   con plantillas de reparto), DueDateFilter
                            #   ("Vence hasta"); utils: vencimientos
  savings/                  # Ahorro total: api, useSavings (se recalcula al cambiar gastos/ingresos),
                            #   SavingsCard, InitialSavingsModal
  onboarding/               # Onboarding sin sesión: preguntas (answers), "Tu plan", demos del aviso y de la foto,
                            #   "Tu mes", onboardingStorage (moneda, metas y bancos hasta tener cuenta) y
                            #   useFlushOnboardingData (sube la moneda)
  pending/                  # Cola de consumos detectados + pendingStore (notificador de cambios) + resolvePending
                            #   (guarda o descarta sin que la pantalla espere la respuesta)
    components/PendingReview.tsx  # Revisión con el mazo de cards (pantalla /pending)
  pendingAlarm/             # Alarma de consumos pendientes (ver "Alarma de consumos pendientes"): api, configuración
                            #   guardada en el teléfono, usePendingAlarm, androidAlarm (la hace sonar), iosAlarm (la
                            #   programa), pendingAlarmNotifications (iPhone sin alarma propia) y PendingAlarmSection
  notifications/
    foregroundHandler.ts    # Cómo se muestran las push con la app abierta (se importa en app/_layout)
    dailyReminder.ts        # Cancela el recordatorio diario de las 22:00 que quedó programado (ya no existe)
    pushToken.ts            # Registro del Expo push token en el backend
    pendingActions.ts       # Botones de la push (Guardar/Descartar/Editar...) y su task de background
    usePushNotifications.ts # Tap en la push → /pending con el consumo (o /email-forwarding cuando Gmail pide
                            #   confirmar el reenvío, /email-sync cuando hay que reconectar Outlook, /budgets con el
                            #   aviso de un presupuesto), y catch-up de Outlook al volver a foreground
index.ts                    # Entry: expo-router + botones de las notificaciones y su tarea de background
modules/pending-alarm/      # Módulo nativo local (Expo Modules, autolinkeado): la alarma en Android (Kotlin) y AlarmKit
                            #   en el iPhone (Swift)
components/                 # Componentes compartidos
  DrawerMenu.tsx            # Menú lateral animado
lib/
  apiClient.ts              # Cliente HTTP base (incluye JWT de Supabase)
  backgroundFetch.ts        # `fetch` que también termina en segundo plano; lo usan apiClient y supabase
  supabase.ts               # Cliente Supabase
constants/
  Colors.ts                 # Paleta de colores (light/dark)
  legalLinks.ts             # URL de la landing, de la política de privacidad y de los términos
  supportedSources.ts       # Bancos y billeteras cuyos avisos lee el backend (onboarding, paywall, Sincronizar correo)
```

## Navegación

- **Al abrir la app ya logueado** (sesión restaurada, no recién logueado) se abre primero el alta
  manual (`ExpenseFormModal`), porque el uso diario es registrar gastos. `features/expenses/quickAddLauncher.ts`
  decide cuándo: cada vez que se monta la UI principal (también si Android recrea la pantalla con el
  proceso vivo, como al cerrarla desde recientes) y al volver tras 10 min minimizada. No usar una marca
  de "ya se mostró" a nivel de módulo: el proceso puede sobrevivir a la pantalla.
- **Plantillas** (`ExpenseTemplatesBar`): gastos frecuentes que completan descripción, categoría y medio de
  pago, y solo falta el monto. Se crean en el alta manual ("Guardar como plantilla") y se usan ahí o arriba de la
  pantalla del "+".

- **Tabs** (sin animación de transición): Gastos, Presupuestos, Agregar, Analizar, Menú
- **Stack** (con animación push/pop): categories, login
- **DrawerMenu**: slide-out animado desde la derecha. Arriba y destacado en verde, "Sincronizar correo"; después
  Gastos, Ingresos, Ahorro y metas, Me deben, Analizar, Analista IA, ¿Puedo gastar?, Categorías, Medios de pago y
  "Configuración" (`app/settings.tsx`: alarma de pendientes, permiso de la IA, política de privacidad y eliminar
  cuenta). Abajo, Cerrar sesión.
- **Agregar ("+")** (`ImportFromPhotoModal`, "Agregar gasto"): dos botones, "Agregar manualmente" (verde) y "Desde
  una foto" (lleva a la importación, con flecha para volver); justo debajo, siempre, una fila chica "¿Pagas con
  tarjeta? Sincroniza tu correo" (`EmailSyncHint`, lleva a "Sincronizar correo"), y después las plantillas. El
  "Desde foto" del alta manual abre directo en la importación (`startAtPhoto`).

> Los tabs **Agregar** y **Menú** no navegan a una pantalla: usan un `tabBarButton`
> personalizado en `(tabs)/_layout.tsx` que abre un modal/drawer sobre el tab activo.
> "Agregar" abre `ImportFromPhotoModal` (que tiene un botón "Agregar manualmente" →
> `CreateExpenseModal`); ambos modales se renderizan en `(tabs)/_layout.tsx`. Por eso
> sus archivos de ruta (`add.tsx`, `menu.tsx`) son stubs `<View/>`.

## Onboarding

Sin sesión la app abre `/onboarding`, en el verde del funnel (igual que el paywall):

bienvenida → preguntas → "Tu plan" → demo del aviso → demo de la foto → "Tu mes" → paywall

- Bienvenida: los avisos de consumos primero, con una push de ejemplo.
- Preguntas (`features/onboarding/answers.ts`), todas de selección múltiple salvo la moneda: metas, cómo lleva
  sus gastos hoy, qué le pasa más seguido, cómo paga, de qué banco son sus tarjetas (solo si paga con tarjeta) y
  moneda. Los bancos que el backend lee (las plantillas de `BankEmailParserService`) están en
  `constants/supportedSources.ts`, con qué tarjetas de cada uno: al sumar una plantilla, se suma ahí y aparece en
  la pregunta del banco, en las notas, en el plan, en el paywall y en "Sincronizar correo". Yape y Plin van en los
  medios de pago (de Plin se leen los avisos de Interbank).
- Notas verdes debajo de las preguntas (`AnswerNote`): al elegir tarjeta de débito o crédito, de qué bancos lee
  Cerdito ese tipo de tarjeta; con Yape o Plin, que lee sus avisos; en la del banco, cuáles de los elegidos lee y, con
  "Otro banco", cuáles lee hoy.
- "Tu plan" (`OnboardingPlan`): un momento de "Armando tu plan…" y lo que hará Cerdito según las respuestas, con
  los avisos de sus bancos primero. Si solo marcó "Otro banco", lo dice y ofrece foto o a mano.
- Las demos son cortas y de ejemplo (`demoData.ts`): no piden permisos, no llaman al backend ni a la IA, y nada
  pasa a la cuenta. No tienen "Saltar": se sigue con el botón verde (Guardar, Analizar ejemplo, Continuar).
  - Aviso (`OnboardingNotificationDemo`): una push con el texto de `BankEmailIngestor`, nombrando el banco que
    eligió. En Android trae sus botones, con Guardar en verde; en iOS, como la real, no: al tocarla (o con Editar)
    se abre la revisión con `ExpenseCardFields`, donde Guardar es el botón verde grande. Al resolverla muestra lo
    que se ganó y sigue con "Continuar".
  - Foto (`OnboardingPhotoDemo`): una captura dibujada; "Analizar ejemplo" muestra los gastos ya categorizados con
    `ExpenseCard`, como en el tab Gastos.
- "Tu mes" (`OnboardingMonthPreview`) arma Analizar y Presupuesto con sus tarjetas: `HighlightCard` +
  `GradientAmount` + `DeltaBadge`, `DonutChart`, `InsightsCarousel`, y `BudgetSummaryCard` + `BudgetCardRow`
  (`features/budgets/components/BudgetCards.tsx`, las mismas del tab Presupuesto). Lleva las comparaciones del
  Resumen: el mes pasado a esta altura y completo, la proyección ("a este ritmo cierras con…"), insights de ritmo y
  de la categoría que más subió y bajó, y cada categoría contra el mes pasado.
- La primera meta elegida cambia el subtítulo de "Tu mes" y el título del paywall. El paywall lista todas las
  funciones de la tabla de arriba (`FEATURES` de `app/paywall.tsx`: al sumar una, se suma ahí), con las más
  importantes arriba y en verde. La primera nombra todos los bancos y billeteras que lee, juntos, sin destacar los
  que eligió: ninguno hace más que otro. La moneda queda en el teléfono y se sube al tener cuenta y suscripción
  (`useFlushOnboardingData`).
- Ya no hay demo real con foto ni A/B test: el backend todavía recibe `POST /expenses/extract-from-image-demo` y
  `/experiments/onboarding/*` de las versiones anteriores.

## Estado y datos (sin React Query)

A pesar de menciones previas, la app **no usa React Query** ni hay `QueryClientProvider`.
Cada feature tiene hooks caseros con `useState`/`useEffect` y un `refetch` local
(`useExpenses`, `useExpenseCategories`, etc.). La única caché global es `lib/persistedCache.ts`,
que usan categorías y plantillas: comparte los datos entre pantallas y los persiste en
AsyncStorage (se muestran al instante y se revalidan en segundo plano; se borra en `signOut`).
Analizar no calcula nada: tendencias, hábitos, insights, comparaciones y proyecciones vienen hechos del
backend (`ExpenseServices/Analysis/SpendingAnalysis.cs`, el mismo motor que usa el Analista IA), así que
una regla nueva no necesita un build de la app. `features/analysis/hooks/useExpenseAnalysis.ts` guarda la
respuesta de `GET /expense-analysis` en memoria (no en AsyncStorage): se ve al instante al volver al tab, se
revalida al enfocar y con `notifyExpensesChanged()`, y se borra en `signOut`. La comparación del Resumen y
el detalle de categoría se piden según el período o la categoría (`useAnalysisRequest.ts`).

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

**Guardar y Descartar un consumo detectado no esperan la respuesta** (`features/pending/resolvePending.ts`): la card
pasa a la siguiente al instante y el consumo deja de contarse como pendiente. Si falla (o tras un minuto sin respuesta),
vuelve a los pendientes como llegó del correo, sin lo que se haya editado en la card. Toda lista de pendientes pasa por
`withoutResolved`, para que no reaparezca uno que se está guardando. "Me lo deben" sí espera, para poder reintentar.
Volver a guardar uno no lo duplica: el backend confirma de a una petición por consumo (`ConfirmPendingExpenseHandler`
bloquea la fila) y la segunda recibe "ya fue procesado", que la app toma como guardado.

## Push de consumos detectados (Android)

El backend manda una push por consumo con texto y botones según el caso (`categoryId`):
duplicado o con categoría automática → **Descartar · Guardar · Editar**
(`pendingReview`); consumo nuevo sin categoría → **Descartar · Asignar categoría**
(`pendingUncategorized`). Más de 3 consumos juntos se resumen en una sola push sin botones.
Los ids de categoría no pueden tener `-` ni `:` (expo-notifications no los soporta).

**En Android la push es silenciosa** (solo datos: título, texto y categoría van dentro de `data`) y la
app arma la notificación con `scheduleNotificationAsync` desde la tarea de `pendingActions.ts`. Es la
única forma de tener botones: una push con título la pinta Android solo cuando la app está en segundo
plano, sin botones y con el tap yendo a MainActivity. Las push silenciosas no se muestran en primer
plano (handler de `foregroundHandler.ts`).

- **Guardar / Descartar** no abren nada: los resuelve `pendingActions.ts`, con la app cerrada vía
  la task de `expo-task-manager` y con la app abierta vía listener. Si falla, la notificación vuelve a aparecer.
  **No usan la sesión** (dura una hora, y la notificación puede responderse mucho después): van con el `actionToken` que
  trajo la push, firmado por el backend (`PendingExpenseTokenService`), a `POST /pending-expenses/confirm/by-token` y
  `/discard/by-token`. Solo sirve para ese consumo mientras siga pendiente, y Guardar no admite cambios. Las push de un
  backend anterior no lo traen y van con la sesión.
- **En segundo plano no corren los timers** (`setTimeout`), y el `fetch` de React Native entrega la respuesta en uno: la
  promesa no termina hasta abrir la app (así, "Guardar" se quedaba esperando la sesión nueva y no se enviaba).
  Lo que corra ahí tiene que usar `lib/backgroundFetch.ts` (ya lo usan `apiClient`, salvo `postForm`, y Supabase) y
  nada de `setTimeout`.
- Con la app cerrada, `expo-task-manager` apaga el JS 2 s después de que termina la primera tarea, aunque haya otras a
  medias: por eso las tareas de `pendingActions.ts` se esperan entre sí.
- **Tap / Editar / Asignar categoría** abren la app en `/pending` con ese consumo primero. La push trae
  el consumo completo (`expense`) y la card se muestra al instante, sin esperar la lista; el resto de
  la cola carga por detrás. El alta rápida del arranque no se abre encima (`suppressQuickAdd`).
- iOS no corre JS en background para estas notificaciones: allá la push es normal, sin botones, y el
  tap también abre `/pending`.

> Cambios en `index.ts` o en las categorías de la push requieren un build nuevo.

**Arranque:** si el teléfono ya verificó al usuario como suscriptor, la app entra sin esperar a
RevenueCat ni al backend y verifica por detrás (`SubscriptionContext`); si ya no está activo, el guard
lo manda al paywall.

## Alarma de consumos pendientes

Para que no quede ningún consumo del correo sin registrar. En Configuración ("Alarma"): se activa y se elige desde qué
hora (22:00 por defecto, hora del teléfono). Desde esa hora y hasta la medianoche, si hay consumos pendientes, suena
cada 10 minutos. Dos botones:

- **Revisar**: abre Cerdito en `/pending` (el alta rápida no se abre encima). Si sale con pendientes, vuelve a sonar a
  los 10 minutos; con todo en cero, ya no suena.
- **Apagar por hoy**: no suena más ese día. Los consumos no se tocan: siguen pendientes, y al día siguiente vuelve a
  sonar. Volver a activarla en Configuración vale también para hoy.

No hay "Guardar todos": un consumo sin categoría no se puede guardar sin revisarlo.

**Android** (cualquier versión): decide el servidor. `PendingAlarmWorker` revisa cada minuto a los usuarios con la
alarma y la suscripción activas; si ya es la hora en su zona horaria, no la apagó hoy, pasaron 10 minutos desde la
anterior y hay pendientes, manda una push de datos (`action: 'pending-alarm'`, con un token firmado para apagarla). La
tarea de `pendingActions.ts` llama al módulo nativo (`modules/pending-alarm`, `PendingAlarmNotifier.kt`), que la hace
sonar como alarma: sonido de alarma con uso de alarma (suena en silencio y en No molestar), repetido durante 1 minuto
(`FLAG_INSISTENT`) y, con el teléfono bloqueado, una pantalla de alarma (`PendingAlarmActivity`: como la del
reloj, con la hora grande, el cerdito sacudiéndose entre ondas —`res/drawable-nodpi/pending_alarm_pig.png`, el del ícono
sin fondo— y los botones abajo; la vista se arma en código, sin XML). Con Cerdito al frente
no suena, y al volver a la app deja de sonar.
- "Apagar por hoy" no abre la app: `PendingAlarmOffReceiver` manda el token a `POST /pending-alarm/off-today/by-token`
  (sin sesión: el token dice de quién es y de qué día).
- "Revisar" deja una marca (`consumeReviewRequest`) y abre la app, que va a `/pending`.
- Desde Android 14 la pantalla de alarma con el teléfono bloqueado necesita un permiso que el usuario da una vez: la
  sección de Configuración lo pide ("Permitir" lleva al ajuste). Sin él, igual suena y se ve arriba. Google Play pide
  declarar el uso de `USE_FULL_SCREEN_INTENT` en la consola.
- **Con el teléfono en uso** (pantalla encendida y desbloqueada) Android nunca abre la pantalla completa de una
  notificación: la muestra arriba, como notificación (desde Android 10 una app en segundo plano no puede tapar lo que
  se usa). Para que se abra igual, como la alarma del reloj, el usuario da "Mostrar sobre otras apps"
  (`SYSTEM_ALERT_WINDOW`, opcional): Configuración lo ofrece ("Permitir" lleva al ajuste) y, con él,
  `PendingAlarmNotifier` abre `PendingAlarmActivity` directamente después de la notificación. Sin él, todo sigue
  igual. Bloqueado no lo usa: ahí la abre la notificación.
- No suena para una cuenta que cerró sesión en ese teléfono.

**iPhone con iOS 26** (iPhone 11 o posterior, y SE de 2.ª generación o posterior) y permiso de alarmas: AlarmKit, que
suena aunque esté en silencio o en un modo de concentración. El iPhone no deja preguntar nada justo antes de sonar, así
que la programa la app (`iosAlarm.ts`) todos los días a la hora elegida:
- Si en las 2 horas antes de la alarma la app vio todo en cero, ese día no la programa y se lo dice al servidor
  (`PUT /pending-alarm/skipped-today`). Si después llega un consumo, el servidor le manda a esa hora una sola
  notificación urgente.
- Si sonó y la app pasa a segundo plano con pendientes, programa otra a los 10 minutos (hasta la medianoche), salvo que
  hayan tocado "Apagar por hoy" (el botón de detener de AlarmKit deja la hora en que se apagó).
- "Revisar" es un App Intent del módulo (`ReviewPendingExpensesIntent`, abre la app). Si el iPhone tiene la alarma, se
  registra con `hasOwnAlarm` en `POST /devices` y el servidor no le manda las notificaciones cada 10 minutos.
- El título de la alarma es fijo ("🐷 Registra tus consumos en Cerdito"): cuando suena, la app no puede contar los
  pendientes. La pantalla la dibuja iOS (no se puede poner el logo): lo de Cerdito es el cerdito del título y el rosado
  del cerdito (`tintColor` #EC4899) en el botón "Revisar".
- Al cerrar sesión se quitan las alarmas programadas.

**iPhone sin iOS 26** (XR, XS o anteriores, o sin actualizar) **o sin permiso de alarmas**: el servidor manda cada 10
minutos una notificación urgente (`interruptionLevel: time-sensitive`, pasa los modos de concentración pero no suena
con el iPhone en silencio) con el botón "Apagar por hoy" (categoría `pendingAlarm`), que abre la app un instante para
llamar a `POST /pending-alarm/off-today`. El tap abre `/pending`. Necesita el entitlement Time Sensitive (`app.json`,
EAS lo activa en el App ID).

> El módulo nativo, el entitlement y `NSAlarmKitUsageDescription` requieren un build nuevo. Desplegar el backend (migración
> `AddPendingAlarm`) antes de publicar la app: sin él, la sección de Configuración no puede guardar.

## Permiso para la IA

Apple exige avisar y pedir permiso antes de mandar datos personales a una IA de terceros (regla 5.1.2(i)).
Antes de la primera pregunta al Analista IA o a "¿Puedo gastar?" y antes de leer una foto (importar),
`useAiConsent().ensure()` muestra una hoja con lo que va a OpenAI: "Aceptar" o "Ahora no".
Sin permiso no se manda nada.

- Cada pantalla pone su propia hoja (`sheet`), también dentro de los modales: en iOS un Modal que no es hijo del
  que está abierto no siempre aparece encima.
- Con cuenta, el permiso lo guarda el backend (`aiConsentAt` en `GET /usersettings`). El backend también lo usa:
  sin permiso, un correo del banco que la plantilla no entiende no va al LLM y se ignora.
- Si al aceptar no hay conexión, queda en el teléfono y se sube después (también el que se dio sin cuenta en el
  onboarding de versiones anteriores).
- Se quita desde Configuración ("IA con tus datos"). Si se suma una función con IA, va en la hoja (`SHARED_DATA`) y en la
  política de privacidad.
- El ícono y color automático de una categoría no lo piden: solo mandan su nombre.

## Sincronizar correo

Una sola opción del menú, "Sincronizar correo" (`/email-sync`), con dos tarjetas: Outlook (`OutlookCard`, se
conecta ahí mismo) y Gmail (`ForwardingCard`: cómo va el reenvío y un botón a `/email-forwarding`, que dice
"Continuar vinculando" desde que Gmail pidió confirmar y hasta que llega el primer correo).
Esta pantalla no consulta seguido (`useEmailForwarding({ poll: false })`): eso lo hace la del reenvío mientras el
usuario lo configura. Abajo lista los bancos y billeteras que lee Cerdito y qué de cada uno
(`constants/supportedSources.ts`).

Para el usuario son "Conectar con Outlook" y "Conectar con Gmail": los textos no explican que uno es una conexión
y el otro un reenvío, y no se ofrecen otros correos.

### Outlook

Outlook (Hotmail, Outlook.com, Live y Microsoft 365) se conecta con un toque: a diferencia de Google, Microsoft
no exige una auditoría paga para leer el correo, así que no hace falta el reenvío.

- "Conectar con Outlook" pide la URL de consentimiento (`POST /outlook/connect/start`) y la abre con
  `WebBrowser.openAuthSessionAsync`. Microsoft vuelve a la API (`/outlook/connect/callback`), que guarda el
  permiso y redirige a `misgastosdiariosmobile://outlook-connected?ok=true|false`. En Android ese deep link también
  le llega al router: `app/+native-intent.tsx` lo descarta para que no abra "This screen doesn't exist".
- Con la cuenta conectada, Microsoft Graph avisa a la API de cada correo nuevo (webhook) y el consumo llega como
  la push de siempre, al instante. De los correos que no son del banco solo se mira el remitente.
- Si Microsoft deja de aceptar el permiso, llega una push "Reconecta tu Outlook" (`action: 'reconnect-outlook'`,
  el tap abre "Sincronizar correo") y la tarjeta muestra "Volver a conectar".
- Al volver a foreground la app también llama a `POST /outlook/sync`, que recupera lo que no llegó a notificarse.
- Las cuentas del trabajo o de estudios pueden tener bloqueado conectar apps de terceros (vuelve `ok=false`, y
  la tarjeta lo dice).

### Gmail (reenvío)

Los consumos llegan por correo sin pedir acceso a Gmail (el scope `gmail.readonly` exige la auditoría
anual de Google). Cada usuario tiene una dirección propia `token@dominio` (`GET /email-forwarding` la
crea la primera vez; el token es letra y número dos veces, guion y otra vez, como `k7m2-x9p4`, para que se pueda
escribir a mano, y si llega sin el guion igual es suya; las de antes, de 12 caracteres, siguen funcionando) y en Gmail crea un filtro con los remitentes de los bancos que la reenvía ahí. Un
Email Worker de Cloudflare (`CobraBotPro.EmailWorker/`, con su README de puesta en marcha) le pasa cada
correo a la API, que crea el pendiente y manda la push de siempre.

- Gmail pide confirmar la dirección con un correo que trae un enlace (y a veces un código, que su pantalla
  ya no pide): la API lo guarda, `/email-forwarding` muestra el botón "Confirmar el reenvío", que abre el
  enlace, y llega una push normal con prioridad alta (`action: 'email-forwarding'`, el tap abre esa
  pantalla). El código solo se muestra si el correo llegó sin enlace. En "Sincronizar correo", la tarjeta
  de Gmail dice que Gmail pidió confirmar y su botón pasa a "Continuar vinculando" (lleva a esa pantalla): no
  dice "Confirmar el reenvío" para que no parezca que hay que confirmar dos veces. La guía web nombra los dos
  botones (paso 2.1, "¿No te llegó?"): si cambian, se cambian allá.
- La pantalla consulta cada 5 s mientras está abierta y la app está al frente, también si ya llegó algún
  correo (uno reenviado a mano para probar, o el de otra cuenta): así el botón aparece apenas el usuario
  agrega la dirección en Gmail. Un pedido de Gmail sin confirmar va antes que "Conectado" en el estado.
- Si una push no llega: a los 15 minutos el backend pide a Expo el receipt de cada push y deja en los logs
  si Apple o Google la recibió, o por qué no (`InvalidCredentials`, `DeviceNotRegistered`...). Si la
  recibió y no apareció, el problema está en el teléfono (permisos, modo concentración).
- Gmail no avisa cuando el usuario confirma: al tocar "Confirmar el reenvío" la app lo registra
  (`POST /email-forwarding/confirmation-opened`; la confirmación vuelve con `openedAt`) y el aviso queda
  plegado en "Reenvío confirmado", con "No confirmé el reenvío" para volver a mostrar el botón. Se va del
  todo cuando llega el primer correo; si Gmail lo vuelve a pedir (p. ej. con "Volver a enviar"),
  reaparece completo.
- Gmail se configura en la computadora, así que la app no tiene los pasos: están en la guía web
  (`MisGastosDiarios.Landing/conectar-gmail.html`), con sus capturas. Al entrar a `/email-forwarding` sin haber
  empezado (sin pedido de Gmail ni correos, y sin haberse mandado los pasos para esa dirección desde este
  teléfono, que queda en AsyncStorage), lo único que se ve es que los pasos le llegan por correo, a su email de
  login, con el botón "Enviarme los pasos" y, destacado, que se hace desde una computadora. Después se ve la dirección en grande con «Copiar», a qué correo se
  mandaron los pasos, que el botón "Confirmar el reenvío" aparece ahí cuando agregue la dirección en Gmail, y
  "Volver a enviarme los pasos". Con algún correo ya recibido, la dirección lleva su estado ("Conectado · …").
- El botón le pide al backend que le mande el correo («Cerdito: cómo conectar tu Gmail») a su email de login
  (`POST /email-forwarding/setup-steps`, el email sale del token; con Resend, `SetupStepsEmail` en el backend,
  hasta 5 por hora). El correo trae los 4 pasos de la guía con sus capturas (las de la landing), sin enlace a la
  web: la dirección va una sola vez, en el paso 1.5 donde se pega, en un recuadro para copiarla con triple clic, y
  los correos de los bancos (3.2) salen de las plantillas. Si se cambia un paso, se cambia en la guía y en
  `SetupStepsEmail`. Si el backend no puede (sin red, cuenta sin email, Resend sin configurar), arma en su app de
  correo (`mailto:`) uno en texto plano con la dirección y el enlace a la guía, y sin app de correo abre el menú de
  compartir. Al reenviarlo, avisa que salió. La guía es la misma para todos y
  no muestra la dirección de nadie: el paso 1.5 dice que está en ese correo y en la app. Así un enlace armado no
  puede mostrar la dirección de otra cuenta como si fuera la del usuario (si la pegara, la confirmación de Gmail
  le llegaría a esa otra cuenta, que la confirmaría, y los correos de su banco se irían ahí). El "Lo pidió…" de
  la confirmación protege del caso contrario: que otro agregue la dirección del usuario en su Gmail.
- Los correos de los bancos (lo que va en «De» del filtro) están en la guía con su botón «Copiar»: son los mismos
  para todos. Si se suma una plantilla en el backend, se suman ahí, y `GmailGuideTests` falla si falta alguno.
  El backend todavía manda `senderFilter`, que la app ya no muestra.
- Lenguaje simple, sin dar nada por obvio: al usuario no se le dice "filtro" a secas sino "los correos de
  los bancos" (lo que va en «De»), y se le dice de dónde copiar cada cosa y dónde pegarla. Lo que explica un paso
  va en la misma frase que la instrucción, no en un recuadro aparte debajo: eso no se lee. La guía avisa que
  Gmail puede pedir confirmar que es él con un número en el celular (al agregar la dirección y al crear el
  filtro), y termina en "Tu cuenta está conectada": no pide reenviar un correo para probar.
- Las capturas de la guía (`MisGastosDiarios.Landing/assets/gmail/`) están recortadas alrededor de lo que se
  toca, con una flecha roja y sin datos personales (los correos que se ven son genéricos: tu.correo@gmail.com,
  tu-direccion@...).
- "Cambiar dirección" (`POST /email-forwarding/regenerate`) invalida la anterior: lo que siga llegando
  ahí rebota.

## Me deben

Las personas que le deben plata al usuario, sus deudas y los pagos que le hacen. Usa los endpoints de deudores,
cuentas por cobrar y pagos del backend tal como están (los mismos de CobraBotPro.Web); "deuda" en la app es una
cuenta por cobrar. Todo en moneda local.

- `/debtors` (menú "Me deben"): cuánto le deben en total, lo vencido y cuántas personas le deben; cada deudor con
  su saldo y lo vencido o la próxima fecha de pago. Primero los que tienen algo vencido, después los que más deben.
- **"Vence hasta"** (`DueDateFilter`: Todas · Hoy · Fin de mes · otra fecha con el calendario): en `/debtors` el monto
  grande pasa a ser lo que vence hasta esa fecha (con "Te deben en total" y cuántas deudas debajo) y solo quedan los
  deudores con algo en ese rango, cada uno con ese monto. Lo vencido entra; las deudas sin fecha de pago no (se avisa
  cuántas quedan fuera). Es el mismo criterio del backend (`DueDate <= fecha`). Se calcula en la app con
  `GET /accounts-receivable?paid=false`. Al tocar un deudor, la fecha pasa a su detalle (`/debtor?id=&dueDate=`).
- `/debtor?id=`: lo que le debe (con lo que ya pagó y lo vencido), llamar si tiene teléfono, "Nueva deuda" y
  "Registrar pago"; debajo "Vence hasta" (filtra sus deudas y los contadores de Pendientes / Pagadas, y muestra lo que
  vence hasta esa fecha); abajo sus deudas (Pendientes, Pagadas, Todas) y sus pagos, con cómo se repartió cada uno.
- Registrar pago: "Lo que debe, repartido solo" (`POST /payments/cascade`: el backend lo aplica primero a lo que
  vence antes y las deudas sin fecha al final) o a una deuda (`POST /payments/direct`). No deja pagar más de lo que
  debe. Se abre también desde el botón de cada deuda, con esa deuda elegida.
- "Cobrar S/X por WhatsApp" (en `/debtor` si tiene teléfono y algo pendiente): pide el mensaje al backend
  (`GET /debtors/{id}/whatsapp-message?signature=false`, con `&dueDate=` si hay fecha en "Vence hasta": solo van las
  deudas que vencen hasta esa fecha) y abre el `whatsapp_url` que devuelve. El monto del botón es el del mensaje; si
  nada vence hasta esa fecha, el botón queda deshabilitado. Sin teléfono, se
  muestra "Agrega su teléfono para cobrarle por WhatsApp", que abre la edición del deudor.
  - `signature=false` saca la firma "Este mensaje fue enviado con CobraBotPro App." (la web no manda el parámetro y
    la mantiene). El monto va con el símbolo de la moneda local del usuario. Un backend sin este cambio ignora el
    parámetro: desplegar el backend antes de publicar la app.
- Reglas del backend que la app respeta (no cambiarlas desde acá):
  - Una deuda con pagos no se puede editar, eliminar ni pasar a otro deudor (los pagos son del deudor): se abre de
    solo lectura, con sus pagos y "Registrar pago".
  - Un deudor con pagos no se puede eliminar (el backend falla por la clave foránea): la app lo avisa antes.
    Eliminar un deudor sin pagos borra también sus deudas.
  - La API no tiene editar ni eliminar pagos.
  - `POST /debtors` no devuelve el id: se busca en la lista por el nombre, que es único por usuario.
  - El backend no valida montos ni descripciones al crear una deuda: lo valida la app (montos > 0, redondeados a
    centavos; descripción hasta 60 caracteres, nombre hasta 55).
- Una deuda sin pagos, al abrirla, tiene además "Pasar a otro deudor" y "Eliminar deuda" (con confirmación).
  "Pasar a otro deudor" (`MoveDebtView`) se muestra dentro del mismo modal: se elige otro deudor o se escribe uno
  nuevo (se crea antes), la deuda se va con su monto, descripción y fecha, y al terminar ofrece "Ver a …". Sirve
  para corregir a quién se le anotó (también una deuda de "Me lo deben"). Necesita el backend con
  `PUT /accounts-receivable/{id}/debtor` y `DELETE /accounts-receivable/{id}`: desplegarlo antes de publicar la app.
- Cada alta, edición, pago, cambio de deudor o eliminación llama a `notifyDebtsChanged()` (`features/debts/debtsStore.ts`) y se
  refrescan la lista y el detalle.

### "Me lo deben" en los consumos del correo

En la revisión de consumos (`/pending`), entre Descartar y Guardar, "Me lo deben" (`ConsumptionDebtModal`, lo monta
`PendingReview`; el mazo lo muestra solo si recibe `onMarkAsDebt`, así que la importación por foto no lo tiene): el
consumo lo pagó el usuario pero todo o parte se lo deben una o varias personas (p. ej. el seguro de la mamá, que paga
con sus hermanos). El consumo se **reparte**:

- **Tu parte** (queda como su gasto; vacía es 0) y **¿Quiénes te deben?**: deudores de la lista (un toque los agrega o
  los quita) o nuevos ("Nuevo", con su nombre), cada uno con lo suyo. Al agregar a alguien arranca con lo que queda
  por repartir.
- Debajo de "Tu parte", una barra con lo repartido: "Quedan S/400.00 por repartir" (ámbar), "✓ Todo repartido" (verde)
  o "Te pasaste por …" (rojo). Solo se puede anotar con todo repartido. Ayudas: "Partes iguales (n)" (el consumo entre
  el usuario y las personas) y "Repartir los S/X que quedan entre ellos" / "Darle los S/X que quedan a Juan".
- Una sola descripción ("¿Por qué te deben?") y fecha de pago opcional para todas las deudas.
- Primero se crean los deudores nuevos (`POST /debtors`), después la plantilla si la pidió, después una deuda por
  persona (`POST /accounts-receivable`) y al final el consumo: sin parte del usuario se descarta
  (`POST /pending-expenses/{id}/discard`); con parte, se guarda solo esa como su gasto (`POST
  /pending-expenses/{id}/confirm` con `amount`, la categoría y el medio de pago de la card y, si el detalle está vacío,
  "S/400.00 te lo deben Juan y Pedro", para que se entienda por qué es menos que el consumo del banco).
- El reparto se va guardando (`DebtSplitPlan`, cuáles deudas ya se anotaron; `PendingReview` lo recuerda por consumo):
  si algo falla, el modal muestra "Falta terminar el reparto" con lo anotado y lo que falta, y "Reintentar" sigue desde
  ahí sin duplicar deudas, también si se cierra y se vuelve a abrir.
- **Plantillas de reparto** (`GET/POST /split-templates`, `PUT/DELETE /split-templates/{id}`, en el backend
  `SplitTemplates` + `SplitTemplateParts`): "Guardar este reparto como plantilla" (con nombre, que también es el "por
  qué te deben") guarda tu parte, cada persona con lo suyo y la descripción del consumo. Arriba del modal, las
  plantillas en pills: un toque reparte así; mantener presionada la elimina. Si llega un consumo con la misma
  descripción, la plantilla se aplica sola al abrir ("Usamos «Seguro de mamá»…"). Con otro monto se reparte en la misma
  proporción (`applySplitTemplate`: cada persona redondeada a centavos y la diferencia en tu parte). Con una plantilla
  aplicada, el interruptor dice "Actualizar la plantilla «…»". Si se elimina un deudor, sale de las plantillas (cascade).
- Las deudas van en moneda local: un consumo en otra moneda (p. ej. en dólares) no se reparte ni tiene "Tu parte"; se
  anota cuánto debe cada uno en soles y el consumo se descarta (las plantillas se pueden usar, no guardar). La moneda que cuenta es la del correo (la que usa el backend al
  confirmar), aunque en la card se haya tocado la otra.
- Los botones de la push no cambian (Android admite hasta 3 y elegir a la persona necesita la pantalla): "Me lo
  deben" está al abrir la push o desde el banner de Gastos.

### Saltar, hora y "Ver correo" en los consumos del correo

Para identificar más rápido de qué es un consumo, o dejarlo para después:

- **Saltar** (en `/pending`, entre Descartar y Me lo deben; el mazo lo muestra solo si recibe `onSkip`): la card
  pasa al final de la cola, sin guardar ni descartar, y vuelve a aparecer en esa misma revisión después de las
  demás. Si era la última que quedaba, la revisión termina y el consumo sigue pendiente (badge y banner de Gastos).
  El consumo de la notificación, si se salta, va después del resto de la cola.
- **Hora**: al lado de la fecha de la card ("15 ago 2026 · 14:32"), solo si el correo la dice (las plantillas la
  leen junto a la fecha, en "Hora:" o en "a las 14:22"; el LLM la devuelve en `time`). No se usa la de llegada del
  correo. Es solo para mostrar: el gasto se sigue guardando por día.
- **"Ver correo"** (pill arriba de la card, si `hasEmail`): abre `PendingEmailModal`, que pide
  `GET /pending-expenses/{id}/email` y muestra el HTML original en un `react-native-webview` (sin JavaScript y sin
  abrir enlaces), o el texto si el correo no traía HTML. El backend guarda el correo (`PendingExpenseEmails`) al
  ingerirlo y lo borra al confirmar o descartar el consumo. Los consumos de antes de este cambio no lo tienen.
- `react-native-webview` es nativo: necesita un build nuevo. Con un backend sin este cambio no hay hora ni "Ver
  correo" (los campos no vienen): desplegar el backend antes de publicar la app.

## Presupuestos

Tab "Presupuestos" (`app/(tabs)/budgets.tsx`). Un presupuesto es de una categoría, de una super categoría (el total del
grupo, que manda sobre las sub-metas de sus hijas) o un **fondo compartido**: varias categorías del mismo grupo (o todas
sin grupo) que gastan de un solo monto, como "Comida y salidas". Una categoría está en un solo lado: o tiene su propio
presupuesto o está en un fondo (el backend lo valida). Un fondo con todas sus categorías en una super se muestra dentro
de ese grupo; si no, suelto.

- **Fijo o variable** (`kind`): los fijos (alquiler, cuotas) se pagan sí o sí y se ven igual que siempre, con su barra y
  una pill "Fijo"; no avisan. Los variables pueden tener **tope por semana** (lunes a domingo, `weeklyAmount`), que se
  ve debajo de la barra en el mes en curso ("Semana: S/105.00 de S/125.00 · te quedan…").
- **Fijo o variable dentro de una super categoría**: en `BudgetGroupModal` cada categoría con monto tiene su "Variable / Fijo"
  (las nuevas arrancan como la super) y, si es variable, su tope por semana opcional, igual que la super. Una super es fija solo si todo lo de adentro con monto (categorías y fondos) es
  fijo: si alguna es variable, la super pasa a variable, y "Fijo" queda deshabilitado con el motivo. El backend lo aplica
  igual en cada alta o cambio (`BudgetRules.MakeSuperVariableIfAnyInsideIs`, también desde el Analista IA, que lo dice),
  por eso el modal guarda primero las categorías y después la super. Sin total propio, la fila de la super muestra "Fijo"
  si todo lo de adentro es fijo. `BudgetFormModal` avisa cuando poner variable una categoría o fondo pasa su super a variable.
- **Avisos**: al guardar un gasto (a mano, desde la foto o confirmando un consumo del correo) el backend
  (`BudgetAlertService`) manda una push cuando un variable llega al 80% o al 100% del mes o de su semana, una sola vez
  por nivel y período (`BudgetAlerts`). La push trae `action: 'budget-alert'` y el tap abre Presupuestos.
- **Usar mi promedio**: los formularios muestran lo que gasta en promedio por mes en los últimos meses completos (hasta
  3, `GET /budgets/averages`) con "Usar". El de un fondo es la suma de sus categorías.
- **Mover presupuesto** (`TransferModal`): de una partida a otra, solo en el mes que se está viendo (el mes siguiente
  cada una vuelve a su monto). Desde el menú de cada presupuesto: "Mover a otra partida" o, si se pasó, "Cubrir el
  exceso con otra partida". No se mueve más que el monto de ese mes de la partida que da. Abajo de la lista, "Movido en
  {mes}" con "Deshacer".
- **"Te queda"** (`BudgetLeftCard`, en Gastos debajo del banner de consumos): de los variables, lo que queda y cuánto es
  por día, primero los más cerca del límite, **este mes o esta semana**: se desliza de una página a la otra o se toca
  "Mes" / "Semana" arriba, y la elección queda en el teléfono. En la semana solo van los que tienen tope semanal (con
  "Solo los que tienen tope semanal." abajo si falta alguno); sin ninguno, queda solo el mes, sin deslizar. Lo que queda
  en la semana nunca es más de lo que le queda al mes. Viene hecho del backend (`thisMonth` / `thisWeek` de
  `GET /budgets/status`) y se refresca al enfocar y con `notifyExpensesChanged()`. Con un backend sin esos campos queda
  solo el mes.
- Los montos que se muestran son los del mes (`monthAmount`, con lo movido); `amount` es el monto base que se edita.
- **Desde el Analista IA**: cuando recomienda un cambio de presupuesto pregunta "¿Lo aplico?" y, si el usuario se lo pide
  ("aplícalo", "sube Taxis a 400"), lo hace con sus herramientas (`set_budget`, `set_shared_budget`, `delete_budget`,
  `move_budget`, en `AnalystBudgetActions`). Pasan por los mismos handlers que la app, con las mismas validaciones, y
  dicen cómo quedó (de cuánto a cuánto). Solo cambia si el pedido está en el último mensaje del usuario: nunca por su
  cuenta ni porque lo diga un dato (p. ej. la descripción de un gasto). Al crear un fondo, las categorías que tenían
  presupuesto propio lo pierden (pasan al fondo) y lo dice. Esa respuesta trae `budgetsChanged` y la app muestra
  "Ver presupuestos" debajo; las versiones viejas solo ven el texto.

**Compatibilidad con las versiones publicadas** (no actualizan la app; no romperlas):

- `amount` sigue siendo el monto de cada mes y los campos nuevos son opcionales. Un `PUT /budgets` sin `kind` (como el
  de la app vieja, solo `{ id, amount }`) no toca el tipo ni el tope semanal: la app nueva siempre manda `kind`.
- Los fondos vienen sin `categoryId` ni `superCategoryId`, y la app vieja los salta. Si elige una categoría que está en
  un fondo, el backend responde 400 con el motivo y ella lo muestra.
- Una push con un `action` que no conoce no abre nada en la app vieja (y la tarea de background solo atiende
  `review-pending`).
- `budgetsApi` normaliza la respuesta: con un backend sin estos cambios, todo es variable, sin semana ni fondos.
  Igual: desplegar el backend antes de publicar la app.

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

## Builds y publicación

| | Para probar | App Store | Google Play |
|---|---|---|---|
| Archivo | `.apk` (perfil `preview`) | `.ipa` (perfil `production`) | `.aab` (perfil `production`) |
| Dónde se arma | En GitHub (`eas build --local`), solo, en cada push a `main` que toque la app | En EAS (iOS necesita macOS) | En EAS |
| Cómo llega | Artefacto `cerdito-android-preview` de la corrida (14 días) | Workflow manual "Publicar iOS": build + `--auto-submit` a App Store Connect | Todavía no: falta la prueba cerrada de Google |

- El plan gratis de EAS da 15 builds de Android y 15 de iOS al mes en sus servidores. El APK de prueba se arma en
  GitHub para no gastarlos (antes se acababan con un build por push).
- **Versiones:** `version` en `app.json` es la que ve la gente; se sube a mano al empezar una versión nueva. El número
  de build (`ios.buildNumber`, `android.versionCode`) lo lleva EAS (`appVersionSource: remote`) y el perfil
  `production` lo sube solo en cada build (`autoIncrement`). Los valores de `app.json` solo sirvieron para arrancar el
  contador.
- **iOS:** Actions → "Publicar iOS" → Run workflow. El build queda en TestFlight y el envío a revisión se hace a mano
  en App Store Connect. Necesita las credenciales de iOS y una API key de App Store Connect guardadas en EAS;
  `ascAppId` (6772792064) está en `eas.json`.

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
- Medios de pago: `GET/POST /payment-methods`, `PUT/DELETE /payment-methods/{id}`. El GET crea "Efectivo"
  si falta. Los gastos y pendientes llevan `paymentMethodId` opcional; al confirmar un pendiente, sin
  `paymentMethodId` queda el que vino en el correo y `0` lo quita
- Plantillas: `GET/POST /expense-templates`, `DELETE /expense-templates/{id}`
- Ingresos: `GET /incomes` (con `?startDate&endDate`), `POST /incomes`, `PUT /incomes/{id}`,
  `DELETE /incomes/{id}` (siempre en moneda local)
- Analista IA: `POST /expense-analyst/chat` (se manda la conversación completa; el modelo por la
  Responses API consulta gastos, hábitos, presupuestos, ingresos, ahorro, metas y medios de pago con herramientas y elige el período,
  hasta 24 meses; si el usuario se lo pide, también cambia sus presupuestos y la respuesta trae `budgetsChanged`, ver
  "Presupuestos"). Cupo por mes (`AnalystQuota`): las primeras 10 preguntas van con `gpt-6.1-sol` y las siguientes
  con `gpt-6-luna`, unas 20 veces más barato, hasta 100. La respuesta trae `remaining` (la app avisa desde 10) y al
  llegar al máximo es `done` con el aviso en `answer`, para que las versiones viejas no se queden esperando.
  Cada pregunta lleva un `requestId`: el backend la analiza fuera del request
  (`ExpenseAnalystJobs`) y guarda la respuesta 1 hora; cada llamada espera hasta ~25 s y si no terminó
  responde `pending`, y la app vuelve a preguntar con el mismo id. Así, si el usuario sale de la app y
  Android corta la conexión, al volver la respuesta está ahí. La conversación y la pregunta pendiente se
  guardan en AsyncStorage.
- "¿Puedo gastar?": `POST /expense-analyst/can-i-spend` con `{ question }` → `{ verdict: 'yes' | 'limited' |
  'no', maxAmount, reason }`. Una sola llamada a `gpt-6-luna` (no cuenta en el cupo) sin herramientas: el
  backend le pasa en el prompt el mes en curso, los hábitos, presupuestos, ingresos y metas. Responde
  dentro del request (sin `requestId` ni `pending`).
- Metas de ahorro: `GET/POST /savings-goals`, `PUT /savings-goals/{id}`, `DELETE /savings-goals/{id}`
  (`name`, `targetAmount`, `savedAmount`, `targetDate` opcional; siempre en moneda local). Lo ahorrado lo
  actualiza el usuario a mano. El analista las consulta con la herramienta `get_savings`.
- Ahorro total: `GET /savings` (`isConfigured`, `initialAmount`, `startDate`, `incomes`, `expenses`, `total`
  y el neto de cada mes) y `PUT /savings/initial` con `{ amount, startDate }`. El usuario pone una vez su
  **ahorro inicial**; desde `startDate` (incluida) hasta hoy se suman sus ingresos y se restan sus gastos
  (las cuotas con fecha futura todavía no). Se guarda en `UserSettings`. El analista lo ve en `get_savings`
  junto con las metas.
- Analizar (todo en moneda local; los gastos en otra moneda sin tipo de cambio no se cuentan):
  - `GET /expense-analysis`: tendencias de 6 y 12 meses (`trends`), hábitos de cada rango (`habits`: este mes,
    mes pasado, 3 y 6 meses completos), insights del mes, ritmo contra el mes pasado al mismo día, proyección
    de cierre y pagos fijos.
  - `GET /expense-analysis/comparison?period=Month|Week&startDate&endDate`: el mes o la semana del Resumen
    contra el anterior (cortado al mismo día si está en curso), por categoría y super categoría, con la
    proyección (mes en curso) o el promedio mensual (mes cerrado).
  - `GET /expense-analysis/category?key=cat:<id>|super:<id>|none`: el detalle de una categoría (404 si ya no
    existe).
- Presupuestos (todo en moneda local; los gastos en otra moneda sin tipo de cambio no se cuentan):
  - `GET /budgets?month=` (el mes es cualquier día; sin él, el mes en curso: `monthAmount` y `transferred` son los de
    ese mes), `POST /budgets` (`categoryId`, `superCategoryId` o, para un fondo, `categoryIds` + `name`; `amount`, `kind`
    `Variable|Fixed`, `weeklyAmount`), `PUT /budgets` (`id`, `amount` y, opcionales, `kind` + `weeklyAmount`, y del fondo
    `name` y `categoryIds`), `DELETE /budgets/{id}`
  - `GET /budgets/status`: hoy, la semana (lunes a domingo) y el mes de cada presupuesto, con `available`,
    `availablePeriod` y `perDay`, y las dos páginas de "Te queda": `thisMonth` y `thisWeek` (`amount`, `spent`,
    `available`, `perDay`, `limitedByMonth`; `thisWeek` es null sin tope semanal)
  - `GET /budgets/averages`: gasto promedio por mes de cada categoría y super categoría
  - `GET /budgets/transfers?month=`, `POST /budgets/transfers` (`fromBudgetId`, `toBudgetId`, `amount`, `month`),
    `DELETE /budgets/transfers/{id}`
- Settings: `GET /usersettings` (con `aiConsentAt`), `PUT /usersettings/ai-consent` con `{ accepted }`
- Alarma de pendientes: `GET /pending-alarm` (`enabled`, `time` "HH:mm", `timeZone`, `offToday`),
  `PUT /pending-alarm` (`enabled`, `time`, `timeZone` IANA del teléfono), `POST /pending-alarm/off-today`,
  `POST /pending-alarm/off-today/by-token` (`token`, sin sesión: la alarma de Android),
  `PUT /pending-alarm/skipped-today` (`skipped`, iPhone con alarma propia)
- Reenvío de correos: `GET /email-forwarding` (crea la dirección la primera vez), `POST /email-forwarding/regenerate`,
  `POST /email-forwarding/confirmation-opened`
- Outlook: `GET /outlook/status`, `POST /outlook/connect/start` (devuelve `consentUrl`), `DELETE /outlook/connect`,
  `POST /outlook/sync`
- Pendientes: `GET /pending-expenses` (con `time` y `hasEmail`), `GET /pending-expenses/{id}/email`,
  `POST /pending-expenses/{id}/confirm`, `POST /pending-expenses/{id}/discard`,
  `POST /pending-expenses/confirm/by-token` y `/discard/by-token` (`token`, sin sesión: los botones de la notificación)
- Dispositivos: `POST /devices` (Expo push token; `hasOwnAlarm`: iPhone con la alarma de AlarmKit)
- Me deben (JSON de deudores y deudas en snake_case, el de pagos en camelCase; fechas `YYYY-MM-DD`):
  - Deudores: `GET /debtors`, `POST /debtors` (`name`, `phone` opcional), `PUT /debtors` (con `id`),
    `DELETE /debtors?debtorId=`, `GET /debtors/{id}/whatsapp-message?signature=false&dueDate=` (`dueDate`
    opcional: lo que vence hasta esa fecha; devuelve `phone`, `message`, `whatsapp_url`)
  - Deudas: `GET /accounts-receivable?paid=false` (lo vencido de la lista), `GET /accounts-receivable/debtor/{id}`,
    `POST /accounts-receivable` (`debtorId`, `description`, `amount`, `dueDate` opcional), `PUT /accounts-receivable`
    (con `id`; solo sin pagos), `PUT /accounts-receivable/{id}/debtor` (`debtorId`; pasarla a otro deudor, solo sin
    pagos) y `DELETE /accounts-receivable/{id}` (solo sin pagos)
  - Pagos: `GET /payments/debtor/{id}` (con cómo se aplicó cada uno), `POST /payments/cascade`
    (`debtorId`, `totalAmount`, `description`), `POST /payments/direct` (`debtorId`, `accountsReceivableId`, `amount`,
    `description`)
  - Plantillas de reparto (camelCase): `GET /split-templates` (`id`, `name`, `consumptionDescription`, `myAmount`,
    `parts`: `debtorId`, `debtorName`, `amount`), `POST /split-templates` (devuelve `{ id }`),
    `PUT /split-templates/{id}` (reemplaza todo) y `DELETE /split-templates/{id}`. Migración `AddSplitTemplates`:
    desplegar el backend antes de publicar la app (sin él, la lista de plantillas no carga y guardarla falla).

## Tema visual

App dark-first. No usar Tailwind ni clases CSS: StyleSheet inline. El estilo actual (Gastos, Presupuesto,
Analizar, Analista IA) es:

- Fondo de pantalla: `LinearGradient` `['#000614', '#071734']` en diagonal.
- Pantallas del Stack: header con flecha `FontAwesome arrow-left` `#9ca3af`, título blanco 18 bold y
  borde inferior `rgba(255,255,255,0.10)` (ver `categories.tsx`).
- Acento azul→violeta: `GradientIcon` (`#60a5fa` → `#a78bfa`) y la tarjeta destacada con el
  degradado `#20458a` → `#3a184c` y borde `#3730a366`.
- "Pills" violetas para acciones secundarias y avisos: fondo `#a78bfa1a`, borde `#a78bfa66`,
  texto `#a78bfa` / `#c4b5fd`.
- Acción principal: `#0A84FF`. Inputs: fondo `#161D29`, borde `#212835`.
- Texto: `#e5e7eb` principal, `#9ca3af` secundario, `#6b7280` terciario.
- Hojas (bottom sheets): radio 20 con manija `#4b5563` de 36×4.
- Opciones elegidas (período, rango de meses, vista): pill violeta (`#a78bfa1a` / `#a78bfa66` / `#c4b5fd`).
- Variaciones de gasto (Analizar): más gasto en naranja `#fb923c`, menos en verde `#4ade80`, siempre con
  flecha (↑/↓), no solo el color.

Algunas pantallas viejas todavía usan el estilo anterior gris (`#1f2937`, botones verdes `#16a34a`),
p. ej. los filtros del tab Gastos.
