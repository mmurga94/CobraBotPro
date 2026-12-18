package expo.modules.pendingalarm

import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import java.lang.ref.WeakReference

/**
 * La pantalla de alarma, encima de la pantalla bloqueada, con "Revisar" y "Apagar por hoy". Se cierra sola cuando
 * la notificación deja de sonar.
 *
 * También hace de paso para "Revisar" (desde la notificación o desde esta pantalla): deja la marca que lee la app
 * para abrir /pending, pide desbloquear si hace falta y abre Cerdito.
 */
class PendingAlarmActivity : Activity() {
  companion object {
    private const val ACTION_REVIEW = "expo.modules.pendingalarm.REVIEW"

    private var showing: WeakReference<PendingAlarmActivity>? = null

    fun reviewIntent(context: Context): Intent =
      Intent(context, PendingAlarmActivity::class.java)
        .setAction(ACTION_REVIEW)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

    fun closeShowing() {
      Handler(Looper.getMainLooper()).post { showing?.get()?.finish() }
    }
  }

  private val handler = Handler(Looper.getMainLooper())

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    showOverLockScreen()

    if (intent.action == ACTION_REVIEW) {
      review()
      return
    }

    // Si ya había una (sonó otra vez), queda la nueva.
    showing?.get()?.finish()
    showing = WeakReference(this)
    window.setBackgroundDrawable(ColorDrawable(Color.parseColor("#071734")))
    setContentView(content())
    handler.postDelayed({ finish() }, PendingAlarmNotifier.RING_MILLIS)
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    if (showing?.get() === this) showing = null
    super.onDestroy()
  }

  private fun showOverLockScreen() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
  }

  private fun review() {
    PendingAlarmNotifier.markReviewRequested(this)
    PendingAlarmNotifier.stop(this)

    val keyguard = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && keyguard.isKeyguardLocked) {
      keyguard.requestDismissKeyguard(this, object : KeyguardManager.KeyguardDismissCallback() {
        override fun onDismissSucceeded() = openApp()
        override fun onDismissCancelled() = finish()
        override fun onDismissError() = finish()
      })
    } else {
      openApp()
    }
  }

  private fun openApp() {
    packageManager.getLaunchIntentForPackage(packageName)?.let {
      startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    finish()
  }

  private fun turnOffToday() {
    sendBroadcast(Intent(this, PendingAlarmOffReceiver::class.java).putExtras(intent))
    finish()
  }

  private fun content(): View = LinearLayout(this).apply {
    orientation = LinearLayout.VERTICAL
    gravity = Gravity.CENTER
    setPadding(dp(32), dp(32), dp(32), dp(32))

    addView(text("Cerdito", 15f, "#9ca3af"))
    addView(text(intent.getStringExtra(PendingAlarmNotifier.EXTRA_TITLE) ?: "", 28f, "#ffffff", bold = true), spaced(12))
    addView(text(intent.getStringExtra(PendingAlarmNotifier.EXTRA_BODY) ?: "", 17f, "#e5e7eb"), spaced(12))
    addView(button("Revisar", "#0A84FF", "#ffffff") { review() }, spaced(48))
    addView(button("Apagar por hoy", "#1f2937", "#e5e7eb") { turnOffToday() }, spaced(12))
    addView(text("Tus consumos siguen pendientes hasta que los registres.", 13f, "#6b7280"), spaced(16))
  }

  private fun text(value: String, size: Float, color: String, bold: Boolean = false) = TextView(this).apply {
    text = value
    textSize = size
    gravity = Gravity.CENTER
    setTextColor(Color.parseColor(color))
    if (bold) typeface = Typeface.DEFAULT_BOLD
  }

  private fun button(label: String, fill: String, color: String, onClick: () -> Unit) = Button(this).apply {
    text = label
    isAllCaps = false
    textSize = 17f
    setTextColor(Color.parseColor(color))
    background = GradientDrawable().apply {
      cornerRadius = dp(14).toFloat()
      setColor(Color.parseColor(fill))
    }
    minHeight = dp(56)
    setOnClickListener { onClick() }
  }

  private fun spaced(top: Int) = LinearLayout.LayoutParams(
    LinearLayout.LayoutParams.MATCH_PARENT,
    LinearLayout.LayoutParams.WRAP_CONTENT,
  ).apply { topMargin = dp(top) }

  private fun dp(value: Int) =
    TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value.toFloat(), resources.displayMetrics).toInt()
}
