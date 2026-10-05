// Agrega QuickReviewActivity: la revisión rápida de consumos que abre el tap en una push, como una
// ventana flotante encima de lo que el usuario esté usando (estilo Microsoft Authenticator). Al
// cerrarla, Android vuelve a la app anterior sin abrir Cerdito.
//
// - Activity transparente en su propia task (taskAffinity aparte + excludeFromRecents).
// - Declara la acción OPEN_APP_ACTION de expo-notifications: con ella, expo-notifications abre esta
//   Activity en vez de MainActivity al tocar una push (ExpoHandlingDelegate.openAppToForeground).
// - Renderiza el componente "quickReview" registrado en index.ts.
//
// No hay carpeta android/ en el repo (EAS la genera en cada build), por eso va como config plugin.

const fs = require('fs')
const path = require('path')
const { AndroidConfig, withAndroidManifest, withAndroidStyles, withDangerousMod } = require('expo/config-plugins')

const ACTIVITY_NAME = '.QuickReviewActivity'
const THEME_NAME = 'Theme.QuickReview'
const OPEN_APP_ACTION = 'expo.modules.notifications.OPEN_APP_ACTION'

const activitySource = pkg => `package ${pkg}

import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import expo.modules.ReactActivityDelegateWrapper

// Generado por plugins/withQuickReviewActivity.js: no editar a mano.
class QuickReviewActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // Igual que MainActivity: no restaurar el estado de las vistas.
    super.onCreate(null)
  }

  override fun getMainComponentName(): String = "quickReview"

  override fun createReactActivityDelegate(): ReactActivityDelegate =
    ReactActivityDelegateWrapper(
      this,
      BuildConfig.IS_NEW_ARCHITECTURE_ENABLED,
      object : DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled) {}
    )
}
`

const withActivitySource = config =>
  withDangerousMod(config, [
    'android',
    async config => {
      const pkg = config.android.package
      const dir = path.join(config.modRequest.platformProjectRoot, 'app/src/main/java', ...pkg.split('.'))
      fs.mkdirSync(dir, { recursive: true })
      fs.writeFileSync(path.join(dir, 'QuickReviewActivity.kt'), activitySource(pkg))
      return config
    },
  ])

const withActivityManifest = config =>
  withAndroidManifest(config, config => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults)
    application.activity = (application.activity ?? []).filter(a => a.$['android:name'] !== ACTIVITY_NAME)
    application.activity.push({
      $: {
        'android:name': ACTIVITY_NAME,
        'android:theme': `@style/${THEME_NAME}`,
        'android:exported': 'false',
        // Una sola instancia: otra push tocada con la revisión abierta llega por onNewIntent.
        'android:launchMode': 'singleTask',
        'android:taskAffinity': `${config.android.package}.quickreview`,
        'android:excludeFromRecents': 'true',
        'android:windowSoftInputMode': 'adjustResize',
        'android:configChanges': 'keyboard|keyboardHidden|orientation|screenSize|screenLayout|uiMode',
        // Sin screenOrientation: en Android 8.0 una Activity translúcida con orientación fija crashea.
      },
      'intent-filter': [
        {
          action: [{ $: { 'android:name': OPEN_APP_ACTION } }],
          category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
        },
      ],
    })
    return config
  })

const withActivityTheme = config =>
  withAndroidStyles(config, config => {
    const resources = config.modResults.resources
    resources.style = (resources.style ?? []).filter(s => s.$.name !== THEME_NAME)
    resources.style.push({
      // Hereda de AppTheme: ReactActivity es una AppCompatActivity y necesita un tema AppCompat.
      $: { name: THEME_NAME, parent: 'AppTheme' },
      item: [
        { $: { name: 'android:windowIsTranslucent' }, _: 'true' },
        { $: { name: 'android:windowBackground' }, _: '@android:color/transparent' },
        { $: { name: 'android:windowNoTitle' }, _: 'true' },
        { $: { name: 'android:windowAnimationStyle' }, _: '@android:style/Animation.Translucent' },
      ],
    })
    return config
  })

module.exports = config => withActivityTheme(withActivityManifest(withActivitySource(config)))
