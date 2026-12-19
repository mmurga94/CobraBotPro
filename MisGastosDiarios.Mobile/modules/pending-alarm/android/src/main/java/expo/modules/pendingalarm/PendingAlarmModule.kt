package expo.modules.pendingalarm

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Alarma de consumos pendientes en Android. El servidor decide cuándo suena (hay pendientes, ya es la hora y no la
 * apagaron hoy) y manda una push de datos; la tarea de fondo de la app (features/notifications/pendingActions.ts)
 * llama a `ring`.
 */
class PendingAlarmModule : Module() {
  private val context
    get() = requireNotNull(appContext.reactContext) { "La app todavía no tiene contexto" }

  override fun definition() = ModuleDefinition {
    Name("PendingAlarm")

    Function("ring") { title: String, body: String, offUrl: String, offToken: String ->
      PendingAlarmNotifier.ring(context, title, body, offUrl, offToken)
    }

    Function("stop") {
      PendingAlarmNotifier.stop(context)
    }

    Function("hasReviewRequest") {
      PendingAlarmNotifier.hasReviewRequest(context)
    }

    Function("consumeReviewRequest") {
      PendingAlarmNotifier.consumeReviewRequest(context)
    }

    // Desde Android 14 la pantalla de alarma con el teléfono bloqueado necesita que el usuario la permita.
    Function("canUseFullScreenIntent") {
      Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE ||
        PendingAlarmNotifier.notificationManager(context).canUseFullScreenIntent()
    }

    // Opcional: con el teléfono en uso, la pantalla de alarma solo se abre con "Mostrar sobre otras apps".
    Function("canDrawOverlays") {
      PendingAlarmNotifier.canDrawOverlays(context)
    }

    Function("openOverlaySettings") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        context.startActivity(
          Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${context.packageName}"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
      }
    }

    Function("openFullScreenIntentSettings") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        context.startActivity(
          Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:${context.packageName}"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
      }
    }
  }
}
