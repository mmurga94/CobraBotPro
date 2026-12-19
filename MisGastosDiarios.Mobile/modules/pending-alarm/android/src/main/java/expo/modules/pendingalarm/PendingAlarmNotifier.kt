package expo.modules.pendingalarm

import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings

/**
 * La notificación que suena como alarma:
 * - canal con el sonido de alarma y uso de alarma: suena en silencio y en No molestar (las alarmas pasan);
 * - FLAG_INSISTENT: el sonido se repite hasta que la tocan o pasa RING_MILLIS (el servidor vuelve a sonar a los 10 min);
 * - con el teléfono bloqueado abre la pantalla de alarma (PendingAlarmActivity); en uso, Android solo la muestra arriba
 *   con sus botones, salvo que el usuario haya dado "Mostrar sobre otras apps": ahí la pantalla se abre encima de lo
 *   que esté usando, como la alarma del reloj.
 */
object PendingAlarmNotifier {
  const val RING_MILLIS = 60_000L

  const val EXTRA_TITLE = "title"
  const val EXTRA_BODY = "body"
  const val EXTRA_OFF_URL = "offUrl"
  const val EXTRA_OFF_TOKEN = "offToken"

  private const val CHANNEL_ID = "pending-alarm"
  private const val NOTIFICATION_ID = 7120
  private const val GREEN = 0xFF16A34A.toInt()
  private val VIBRATION = longArrayOf(0, 800, 600, 800)

  private const val PREFS = "expo.modules.pendingalarm"
  private const val REVIEW_REQUESTED_AT = "reviewRequestedAt"
  // "Revisar" abre la app al instante: una marca más vieja que esto no es de este toque.
  private const val REVIEW_VALID_MILLIS = 5 * 60_000L

  private const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

  fun ring(context: Context, title: String, body: String, offUrl: String, offToken: String) {
    val manager = notificationManager(context)
    val extras = Bundle().apply {
      putString(EXTRA_TITLE, title)
      putString(EXTRA_BODY, body)
      putString(EXTRA_OFF_URL, offUrl)
      putString(EXTRA_OFF_TOKEN, offToken)
    }

    val alarmIntent = Intent(context, PendingAlarmActivity::class.java)
      .putExtras(extras)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION)
    val alarmScreen = PendingIntent.getActivity(context, 0, alarmIntent, FLAGS)
    val review = PendingIntent.getActivity(context, 1, PendingAlarmActivity.reviewIntent(context), FLAGS)
    val off = PendingIntent.getBroadcast(
      context, 2,
      Intent(context, PendingAlarmOffReceiver::class.java).putExtras(extras),
      FLAGS,
    )

    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      ensureChannel(manager)
      Notification.Builder(context, CHANNEL_ID).setTimeoutAfter(RING_MILLIS)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(context)
        .setPriority(Notification.PRIORITY_MAX)
        .setSound(alarmSound(), alarmAudio())
        .setVibrate(VIBRATION)
    }

    val notification = builder
      .setSmallIcon(smallIcon(context))
      .setColor(GREEN)
      .setContentTitle(title)
      .setContentText(body)
      .setCategory(Notification.CATEGORY_ALARM)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setContentIntent(review)
      .setFullScreenIntent(alarmScreen, true)
      .setAutoCancel(true)
      .addAction(Notification.Action.Builder(null as Icon?, "Apagar por hoy", off).build())
      .addAction(Notification.Action.Builder(null as Icon?, "Revisar", review).build())
      .build()

    // Antes de Android 8 no hay setTimeoutAfter: ahí suena una vez, para que no siga sin fin.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      notification.flags = notification.flags or Notification.FLAG_INSISTENT
    }

    manager.notify(NOTIFICATION_ID, notification)

    // Con el teléfono en uso Android no abre la pantalla completa (desde Android 10 una app en segundo plano no puede
    // tapar lo que se está usando). Con "Mostrar sobre otras apps" sí puede: se abre igual. Bloqueado no hace falta,
    // la abre la notificación.
    if (isInUse(context) && canDrawOverlays(context)) {
      try {
        context.startActivity(alarmIntent)
      } catch (e: Exception) {
        // Si el sistema no la deja abrir, queda la notificación de arriba, que igual suena.
      }
    }
  }

  /** "Mostrar sobre otras apps": la alarma puede abrir su pantalla con el teléfono en uso. */
  fun canDrawOverlays(context: Context): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(context)

  /** Pantalla encendida y desbloqueada: alguien lo está usando. */
  private fun isInUse(context: Context): Boolean {
    val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
    val keyguard = context.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
    return power.isInteractive && !keyguard.isKeyguardLocked
  }

  /** Deja de sonar y cierra la pantalla de alarma. */
  fun stop(context: Context) {
    notificationManager(context).cancel(NOTIFICATION_ID)
    PendingAlarmActivity.closeShowing()
  }

  fun markReviewRequested(context: Context) {
    prefs(context).edit().putLong(REVIEW_REQUESTED_AT, System.currentTimeMillis()).apply()
  }

  fun hasReviewRequest(context: Context): Boolean {
    val at = prefs(context).getLong(REVIEW_REQUESTED_AT, 0)
    return at > 0 && System.currentTimeMillis() - at < REVIEW_VALID_MILLIS
  }

  fun consumeReviewRequest(context: Context): Boolean {
    val recent = hasReviewRequest(context)
    prefs(context).edit().remove(REVIEW_REQUESTED_AT).apply()
    return recent
  }

  fun notificationManager(context: Context) =
    context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  private fun ensureChannel(manager: NotificationManager) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || manager.getNotificationChannel(CHANNEL_ID) != null) return
    manager.createNotificationChannel(
      NotificationChannel(CHANNEL_ID, "Alarma de consumos pendientes", NotificationManager.IMPORTANCE_HIGH).apply {
        description = "Suena desde la hora que elegiste si tienes consumos sin registrar"
        setSound(alarmSound(), alarmAudio())
        enableVibration(true)
        vibrationPattern = VIBRATION
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      }
    )
  }

  private fun alarmSound(): Uri =
    RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
      ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

  // Uso de alarma: va por el volumen de alarma, que el modo silencio no apaga, y No molestar deja pasar las alarmas.
  private fun alarmAudio(): AudioAttributes =
    AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()

  // El mismo ícono que las demás notificaciones de la app (expo-notifications usa notification_icon si existe).
  private fun smallIcon(context: Context): Int {
    val id = context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
    return if (id != 0) id else context.applicationInfo.icon
  }
}
