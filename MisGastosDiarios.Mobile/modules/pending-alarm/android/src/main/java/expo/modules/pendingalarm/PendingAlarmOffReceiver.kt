package expo.modules.pendingalarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import android.widget.Toast
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URI
import kotlin.concurrent.thread

/**
 * "Apagar por hoy", sin abrir la app: deja de sonar y le avisa al servidor con el token que trajo la alarma (dice de
 * quién es y de qué día), para que no vuelva a sonar hasta mañana. Los consumos siguen pendientes.
 */
class PendingAlarmOffReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    PendingAlarmNotifier.stop(context)
    Toast.makeText(context, "Listo, hoy ya no vuelve a sonar.", Toast.LENGTH_SHORT).show()

    val url = intent.getStringExtra(PendingAlarmNotifier.EXTRA_OFF_URL) ?: return
    val token = intent.getStringExtra(PendingAlarmNotifier.EXTRA_OFF_TOKEN) ?: return
    val result = goAsync()
    thread {
      try {
        post(url, JSONObject().put("token", token).toString())
      } catch (e: Exception) {
        // Sin conexión: el servidor la vuelve a sonar en 10 minutos y se puede apagar de nuevo.
        Log.w("PendingAlarm", "No se pudo apagar la alarma por hoy", e)
      } finally {
        result.finish()
      }
    }
  }

  private fun post(url: String, json: String) {
    val connection = URI(url).toURL().openConnection() as HttpURLConnection
    try {
      connection.requestMethod = "POST"
      connection.connectTimeout = 10_000
      connection.readTimeout = 10_000
      connection.doOutput = true
      connection.setRequestProperty("Content-Type", "application/json")
      connection.outputStream.use { it.write(json.toByteArray()) }
      if (connection.responseCode !in 200..299) {
        Log.w("PendingAlarm", "El servidor no apagó la alarma: HTTP ${connection.responseCode}")
      }
    } finally {
      connection.disconnect()
    }
  }
}
