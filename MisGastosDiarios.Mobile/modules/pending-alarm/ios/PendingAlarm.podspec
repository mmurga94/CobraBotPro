Pod::Spec.new do |s|
  s.name           = 'PendingAlarm'
  s.version        = '1.0.0'
  s.summary        = 'Alarma de consumos pendientes de Cerdito (AlarmKit)'
  s.description    = 'Programa la alarma diaria de consumos pendientes con AlarmKit (iOS 26) y sus botones Revisar y Apagar por hoy.'
  s.license        = 'UNLICENSED'
  s.author         = 'Cerdito'
  s.homepage       = 'https://github.com/mmurga94/cobrabotpro'
  s.platforms      = {
    :ios => '15.1'
  }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/mmurga94/cobrabotpro.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # AlarmKit es de iOS 26 y la app corre desde iOS 15.1: se enlazan débil para que en un iPhone sin ellas la app abra
  # igual (todo su uso está detrás de `#available(iOS 26.0, *)`).
  s.weak_frameworks = 'AlarmKit', 'ActivityKit', 'AppIntents'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = "**/*.{h,m,swift}"
end
