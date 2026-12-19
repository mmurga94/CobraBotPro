package expo.modules.pendingalarm

import android.animation.ValueAnimator
import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.format.DateFormat
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.view.animation.DecelerateInterpolator
import android.view.animation.LinearInterpolator
import android.widget.Button
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextClock
import android.widget.TextView
import java.lang.ref.WeakReference
import java.util.Locale
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.sin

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
  private val animators = mutableListOf<ValueAnimator>()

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
    window.setBackgroundDrawable(background())
    setContentView(content())
    handler.postDelayed({ finish() }, PendingAlarmNotifier.RING_MILLIS)
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    animators.forEach { it.cancel() }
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

  // Como el reloj: la hora grande arriba, el cerdito sacudiéndose con ondas en el medio y los botones abajo.
  private fun content(): View = LinearLayout(this).apply {
    orientation = LinearLayout.VERTICAL
    gravity = Gravity.CENTER_HORIZONTAL
    val side = dp(28)
    setPadding(side, dp(32), side, dp(28))
    // Con edge-to-edge (Android 15+) la pantalla va debajo de las barras del sistema: se corre lo que tapan.
    setOnApplyWindowInsetsListener { view, insets ->
      val (top, bottom) = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        val bars = insets.getInsets(WindowInsets.Type.systemBars())
        bars.top to bars.bottom
      } else {
        @Suppress("DEPRECATION")
        insets.systemWindowInsetTop to insets.systemWindowInsetBottom
      }
      view.setPadding(side, dp(32) + top, side, dp(28) + bottom)
      insets
    }

    addView(clock(), wrap())
    addView(date(), wrap(4))
    addView(space(), weight())
    val pigSize = if (resources.configuration.screenHeightDp < 700) 180 else 240
    addView(pig(pigSize), LinearLayout.LayoutParams(dp(pigSize), dp(pigSize)))
    addView(space(), weight())
    addView(pill("Alarma de Cerdito"), wrap())
    addView(text(intent.getStringExtra(PendingAlarmNotifier.EXTRA_TITLE) ?: "", 26f, "#ffffff", bold = true), full(14))
    addView(text(intent.getStringExtra(PendingAlarmNotifier.EXTRA_BODY) ?: "", 16f, "#cbd5e1"), full(8))
    addView(space(), weight())
    addView(
      button("Revisar", "#ffffff", fill = intArrayOf(Color.parseColor("#3b82f6"), Color.parseColor("#8b5cf6"))) { review() },
      full(0),
    )
    addView(button("Apagar por hoy", "#e5e7eb", border = "#33ffffff") { turnOffToday() }, full(12))
    addView(text("Tus consumos siguen pendientes hasta que los registres.", 13f, "#6b7280"), full(16))
  }

  private fun background() = GradientDrawable(
    GradientDrawable.Orientation.TOP_BOTTOM,
    intArrayOf(Color.parseColor("#0b1f4a"), Color.parseColor("#071734"), Color.parseColor("#000614")),
  )

  private fun clock() = TextClock(this).apply {
    format24Hour = "HH:mm"
    format12Hour = "h:mm"
    textSize = 72f
    typeface = Typeface.create("sans-serif-light", Typeface.NORMAL)
    setTextColor(Color.WHITE)
    gravity = Gravity.CENTER
    includeFontPadding = false
  }

  private fun date() = TextClock(this).apply {
    val pattern = DateFormat.getBestDateTimePattern(Locale.getDefault(), "EEEEdMMMM")
    format24Hour = pattern
    format12Hour = pattern
    textSize = 16f
    setTextColor(Color.parseColor("#9ca3af"))
    gravity = Gravity.CENTER
  }

  // `size` es el lado en dp; todo lo de adentro está pensado para 240.
  private fun pig(size: Int) = FrameLayout(this).apply {
    clipChildren = false
    val centered = { side: Int -> FrameLayout.LayoutParams(dp(side * size / 240), dp(side * size / 240), Gravity.CENTER) }

    // El resplandor rosado detrás del cerdito.
    addView(View(context).apply {
      background = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        gradientType = GradientDrawable.RADIAL_GRADIENT
        gradientRadius = dp(120 * size / 240).toFloat()
        colors = intArrayOf(Color.parseColor("#66f472b6"), Color.parseColor("#22a78bfa"), Color.TRANSPARENT)
      }
    }, centered(240))

    // Dos ondas que salen del cerdito, desfasadas, como una alarma sonando.
    repeat(2) { i ->
      val ring = View(context).apply {
        background = GradientDrawable().apply {
          shape = GradientDrawable.OVAL
          setStroke(dp(2), Color.parseColor("#f9a8d4"))
        }
        alpha = 0f
      }
      addView(ring, centered(150))
      play(ValueAnimator.ofFloat(0f, 1f).apply {
        duration = 2000
        startDelay = i * 1000L
        repeatCount = ValueAnimator.INFINITE
        interpolator = DecelerateInterpolator()
        addUpdateListener {
          val t = it.animatedValue as Float
          ring.scaleX = 1f + t * 0.6f
          ring.scaleY = 1f + t * 0.6f
          ring.alpha = 0.7f * (1f - t)
        }
      })
    }

    // El fondo claro del cerdito y el cerdito, que se sacude cada tanto como un despertador.
    val face = FrameLayout(context).apply {
      background = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(Color.parseColor("#14ffffff"))
        setStroke(dp(1), Color.parseColor("#33f9a8d4"))
      }
      addView(ImageView(context).apply {
        setImageResource(R.drawable.pending_alarm_pig)
        scaleType = ImageView.ScaleType.FIT_CENTER
      }, centered(112))
    }
    addView(face, centered(150))
    play(ValueAnimator.ofFloat(0f, 1f).apply {
      duration = 1600
      repeatCount = ValueAnimator.INFINITE
      interpolator = LinearInterpolator()
      addUpdateListener {
        val t = it.animatedValue as Float
        val shake = if (t < 0.45f) {
          val k = t / 0.45f
          (sin(k * 6 * PI) * 9 * (1 - k)).toFloat()
        } else {
          0f
        }
        face.rotation = shake
        face.scaleX = 1f + abs(shake) / 300f
        face.scaleY = face.scaleX
      }
    })
  }

  private fun play(animator: ValueAnimator) {
    animators.add(animator)
    animator.start()
  }

  private fun pill(label: String) = TextView(this).apply {
    text = label
    textSize = 13f
    setTextColor(Color.parseColor("#c4b5fd"))
    typeface = Typeface.DEFAULT_BOLD
    setPadding(dp(14), dp(6), dp(14), dp(6))
    background = GradientDrawable().apply {
      cornerRadius = dp(999).toFloat()
      setColor(Color.parseColor("#1aa78bfa"))
      setStroke(dp(1), Color.parseColor("#66a78bfa"))
    }
  }

  private fun text(value: String, size: Float, color: String, bold: Boolean = false) = TextView(this).apply {
    text = value
    textSize = size
    gravity = Gravity.CENTER
    setTextColor(Color.parseColor(color))
    if (bold) typeface = Typeface.DEFAULT_BOLD
  }

  private fun button(
    label: String,
    color: String,
    fill: IntArray? = null,
    border: String? = null,
    onClick: () -> Unit,
  ) = Button(this).apply {
    text = label
    isAllCaps = false
    textSize = 17f
    typeface = Typeface.DEFAULT_BOLD
    setTextColor(Color.parseColor(color))
    stateListAnimator = null
    val shape = GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT, fill ?: intArrayOf(Color.TRANSPARENT, Color.TRANSPARENT)).apply {
      cornerRadius = dp(999).toFloat()
      if (border != null) setStroke(dp(1), Color.parseColor(border))
    }
    val mask = GradientDrawable().apply {
      cornerRadius = dp(999).toFloat()
      setColor(Color.WHITE)
    }
    background = RippleDrawable(ColorStateList.valueOf(Color.parseColor("#33ffffff")), shape, mask)
    minHeight = dp(58)
    setOnClickListener { onClick() }
  }

  private fun space() = View(this)

  private fun weight() = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f)

  private fun wrap(top: Int = 0) = LinearLayout.LayoutParams(
    LinearLayout.LayoutParams.WRAP_CONTENT,
    LinearLayout.LayoutParams.WRAP_CONTENT,
  ).apply { topMargin = dp(top) }

  private fun full(top: Int) = LinearLayout.LayoutParams(
    LinearLayout.LayoutParams.MATCH_PARENT,
    LinearLayout.LayoutParams.WRAP_CONTENT,
  ).apply { topMargin = dp(top) }

  private fun dp(value: Int) =
    TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value.toFloat(), resources.displayMetrics).toInt()
}
