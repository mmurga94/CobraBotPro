import * as Notifications from 'expo-notifications'

// Se importa por su efecto, al cargar la app (app/_layout.tsx).
//
// Mostrar la notificación aunque la app esté en foreground. shouldSetBadge aplica a las push de consumos
// detectados, que traen badge. Las push silenciosas (sin título ni texto) no se muestran: son las de consumos
// en Android, y la app arma su propia notificación con botones (pendingActions.ts).
Notifications.setNotificationHandler({
  handleNotification: async notification => {
    const { title, body } = notification.request.content
    const visible = !!(title || body)
    return {
      shouldShowBanner: visible,
      shouldShowList: visible,
      shouldPlaySound: visible,
      shouldSetBadge: visible,
    }
  },
})
