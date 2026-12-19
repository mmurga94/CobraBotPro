import ExpoModulesCore
#if canImport(AlarmKit)
import ActivityKit
import AlarmKit
import AppIntents
import SwiftUI
#endif

// Alarma de consumos pendientes en el iPhone (AlarmKit, iOS 26): suena aunque esté en silencio o en un modo de
// concentración, como la del reloj. La programa la app (features/pendingAlarm/iosAlarm.ts); el iPhone no puede
// preguntar al servidor antes de sonar.
//
// Botones de la alarma:
// - "Revisar": abre Cerdito (ReviewPendingExpensesIntent) y deja la marca que lee la app para ir a /pending.
// - "Apagar por hoy": el botón de detener. Deja la hora en que se apagó: ese día la app no la vuelve a programar.

private let reviewRequestedAtKey = "PendingAlarm.reviewRequestedAt"
private let turnedOffAtKey = "PendingAlarm.turnedOffAt"
// "Revisar" abre la app al instante: una marca más vieja que esto no es de este toque.
private let reviewValidSeconds: TimeInterval = 5 * 60
private let reviewRequested = Notification.Name("PendingAlarm.reviewRequested")

public class PendingAlarmModule: Module {
  private var observer: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("PendingAlarm")

    // "Revisar" con la app ya abierta (en segundo plano): la app vuelve al frente y se entera por acá.
    Events("onReviewRequested")

    OnStartObserving {
      self.observer = NotificationCenter.default.addObserver(forName: reviewRequested, object: nil, queue: .main) { [weak self] _ in
        self?.sendEvent("onReviewRequested")
      }
    }

    OnStopObserving {
      if let observer = self.observer {
        NotificationCenter.default.removeObserver(observer)
      }
      self.observer = nil
    }

    // "unsupported" (iPhone sin iOS 26), "notDetermined", "denied" o "authorized".
    AsyncFunction("alarmAuthorization") { () async -> String in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        return await PendingAlarmKit.authorization()
      }
      #endif
      return "unsupported"
    }

    AsyncFunction("requestAlarmAuthorization") { () async -> String in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        return await PendingAlarmKit.requestAuthorization()
      }
      #endif
      return "unsupported"
    }

    // Todos los días de la semana indicados (1 = domingo … 7 = sábado), a la hora local del teléfono.
    AsyncFunction("scheduleDailyAlarm") { (id: String, hour: Int, minute: Int, weekdays: [Int], title: String) async throws in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        let time = Alarm.Schedule.Relative.Time(hour: hour, minute: minute)
        let days = weekdays.compactMap(PendingAlarmKit.weekday)
        try await PendingAlarmKit.schedule(
          id: id,
          schedule: .relative(Alarm.Schedule.Relative(time: time, repeats: .weekly(days))),
          title: title
        )
      }
      #endif
    }

    // Una sola vez, en ese momento.
    AsyncFunction("scheduleAlarmAt") { (id: String, epochSeconds: Double, title: String) async throws in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        try await PendingAlarmKit.schedule(
          id: id,
          schedule: .fixed(Date(timeIntervalSince1970: epochSeconds)),
          title: title
        )
      }
      #endif
    }

    AsyncFunction("cancelAlarm") { (id: String) in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        PendingAlarmKit.cancel(id: id)
      }
      #endif
    }

    Function("hasReviewRequest") { () -> Bool in
      reviewRequestIsRecent()
    }

    // Tocaron "Revisar" recién: lo devuelve una sola vez.
    Function("consumeReviewRequest") { () -> Bool in
      let recent = reviewRequestIsRecent()
      UserDefaults.standard.removeObject(forKey: reviewRequestedAtKey)
      return recent
    }

    // Cuándo tocaron "Apagar por hoy" la última vez (segundos desde 1970), o null.
    Function("lastTurnedOffAt") { () -> Double? in
      let at = UserDefaults.standard.double(forKey: turnedOffAtKey)
      return at > 0 ? at : nil
    }
  }
}

private func reviewRequestIsRecent() -> Bool {
  let at = UserDefaults.standard.double(forKey: reviewRequestedAtKey)
  return at > 0 && Date().timeIntervalSince1970 - at < reviewValidSeconds
}

#if canImport(AlarmKit)
@available(iOS 26.0, *)
struct PendingAlarmMetadata: AlarmMetadata {}

@available(iOS 26.0, *)
enum PendingAlarmKit {
  static func authorization() async -> String {
    await MainActor.run { describe(AlarmManager.shared.authorizationState) }
  }

  static func requestAuthorization() async -> String {
    do {
      return describe(try await AlarmManager.shared.requestAuthorization())
    } catch {
      return "denied"
    }
  }

  static func schedule(id: String, schedule: Alarm.Schedule, title: String) async throws {
    guard let alarmId = UUID(uuidString: id) else { return }
    // Mismo id = la misma alarma: se reemplaza.
    cancel(alarmId)

    let alert = AlarmPresentation.Alert(
      title: LocalizedStringResource(stringLiteral: title),
      stopButton: AlarmButton(text: "Apagar por hoy", textColor: .white, systemImageName: "moon.zzz.fill"),
      secondaryButton: AlarmButton(text: "Revisar", textColor: .white, systemImageName: "checklist"),
      secondaryButtonBehavior: .custom
    )
    let attributes = AlarmAttributes<PendingAlarmMetadata>(
      presentation: AlarmPresentation(alert: alert),
      metadata: PendingAlarmMetadata(),
      // El rosado del cerdito (#EC4899): el botón "Revisar" y los acentos de la alarma.
      tintColor: Color(red: 0.925, green: 0.282, blue: 0.600)
    )
    let configuration = AlarmManager.AlarmConfiguration<PendingAlarmMetadata>(
      countdownDuration: nil,
      schedule: schedule,
      attributes: attributes,
      stopIntent: TurnOffPendingAlarmTodayIntent(),
      secondaryIntent: ReviewPendingExpensesIntent(),
      sound: .default
    )
    _ = try await AlarmManager.shared.schedule(id: alarmId, configuration: configuration)
  }

  static func cancel(id: String) {
    if let alarmId = UUID(uuidString: id) {
      cancel(alarmId)
    }
  }

  // AlarmKit da error al cancelar una alarma que no existe (ya sonó o nunca se programó).
  private static func cancel(_ alarmId: UUID) {
    guard let alarms = try? AlarmManager.shared.alarms, alarms.contains(where: { $0.id == alarmId }) else { return }
    try? AlarmManager.shared.cancel(id: alarmId)
  }

  static func weekday(_ day: Int) -> Locale.Weekday? {
    switch day {
    case 1: return .sunday
    case 2: return .monday
    case 3: return .tuesday
    case 4: return .wednesday
    case 5: return .thursday
    case 6: return .friday
    case 7: return .saturday
    default: return nil
    }
  }

  private static func describe(_ state: AlarmManager.AuthorizationState) -> String {
    switch state {
    case .authorized: return "authorized"
    case .denied: return "denied"
    case .notDetermined: return "notDetermined"
    @unknown default: return "notDetermined"
    }
  }
}

// Las dos corren dentro de la app (AlarmKit la levanta si estaba cerrada).

@available(iOS 26.0, *)
public struct ReviewPendingExpensesIntent: LiveActivityIntent {
  public static let title: LocalizedStringResource = "Revisar consumos pendientes"
  public static let isDiscoverable = false
  public static let openAppWhenRun = true

  public init() {}

  public func perform() async throws -> some IntentResult {
    UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: reviewRequestedAtKey)
    NotificationCenter.default.post(name: reviewRequested, object: nil)
    return .result()
  }
}

@available(iOS 26.0, *)
public struct TurnOffPendingAlarmTodayIntent: LiveActivityIntent {
  public static let title: LocalizedStringResource = "Apagar la alarma de pendientes por hoy"
  public static let isDiscoverable = false
  public static let openAppWhenRun = false

  public init() {}

  public func perform() async throws -> some IntentResult {
    UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: turnedOffAtKey)
    return .result()
  }
}
#endif
