import { useCallback, useEffect, useState } from 'react'
import { Alert, AppState, Linking, Platform, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { FontAwesome } from '@expo/vector-icons'
import { useFocusEffect } from 'expo-router'
import { registerPushToken } from '@/features/notifications/pushToken'
import { AlarmAuthorization, PendingAlarm } from '@/modules/pending-alarm'
import { PendingAlarmSettings } from '../api/pendingAlarmApi'
import { getPendingAlarmSettings, refreshPendingAlarmSettings, updatePendingAlarmSettings } from '../pendingAlarmSettings'

const DEFAULT_TIME = '22:00'

function timeToDate(time: string): Date {
  const [hour, minute] = time.split(':').map(Number)
  const date = new Date()
  date.setHours(hour, minute, 0, 0)
  return date
}

function dateToTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

/**
 * "Alarma de pendientes" en Configuración: desde la hora elegida y hasta la medianoche, si hay consumos sin registrar,
 * suena cada 10 minutos hasta que los registre o toque "Apagar por hoy" (ver features/pendingAlarm).
 */
export function PendingAlarmSection() {
  const [settings, setSettings] = useState<PendingAlarmSettings | null>(null)
  const [pickerTime, setPickerTime] = useState<Date | null>(null)
  // iPhone: si puede sonar como alarma (iOS 26 y permiso). Android: si puede mostrarse con el teléfono bloqueado.
  const [iosAuthorization, setIosAuthorization] = useState<AlarmAuthorization | null>(null)
  const [fullScreenAllowed, setFullScreenAllowed] = useState(true)
  // Android: si puede abrir la pantalla de alarma también con el teléfono en uso ("Mostrar sobre otras apps").
  const [overlayAllowed, setOverlayAllowed] = useState(true)

  const checkPermissions = useCallback(() => {
    if (!PendingAlarm) return
    if (Platform.OS === 'ios') void PendingAlarm.alarmAuthorization().then(setIosAuthorization)
    else {
      setFullScreenAllowed(PendingAlarm.canUseFullScreenIntent())
      setOverlayAllowed(PendingAlarm.canDrawOverlays())
    }
  }, [])

  useFocusEffect(useCallback(() => {
    void getPendingAlarmSettings().then(cached => cached && setSettings(cached))
    void refreshPendingAlarmSettings().then(setSettings, () => {})
    checkPermissions()
  }, [checkPermissions]))

  // Vuelve de los ajustes del teléfono (permiso de alarmas, de pantalla completa o de mostrarse sobre otras apps).
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') checkPermissions()
    })
    return () => subscription.remove()
  }, [checkPermissions])

  // Un build de la app sin el módulo nativo no puede sonar.
  if (!PendingAlarm) return null

  const enabled = settings?.enabled ?? false
  const time = settings?.time ?? DEFAULT_TIME

  async function save(change: { enabled: boolean; time: string }) {
    const previous = settings
    setSettings({ timeZone: '', offToday: false, ...previous, ...change })
    try {
      setSettings(await updatePendingAlarmSettings(change))
    } catch {
      setSettings(previous)
      Alert.alert('Error', 'No se pudo guardar la alarma. Revisa tu conexión e inténtalo de nuevo.')
    }
  }

  async function handleToggle(value: boolean) {
    if (!value) {
      await save({ enabled: false, time })
      return
    }

    if (Platform.OS === 'ios') {
      let authorization = await PendingAlarm!.alarmAuthorization()
      if (authorization === 'notDetermined') authorization = await PendingAlarm!.requestAlarmAuthorization()
      setIosAuthorization(authorization)
    }
    await save({ enabled: true, time })
    // Pide el permiso de notificaciones si falta y le dice al servidor si este iPhone suena por su cuenta.
    void registerPushToken()
  }

  function handleTimeChange(event: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === 'ios') {
      if (selected) setPickerTime(selected)
      return
    }
    setPickerTime(null)
    if (event.type === 'set' && selected) void save({ enabled, time: dateToTime(selected) })
  }

  function confirmIosTime() {
    if (pickerTime) void save({ enabled, time: dateToTime(pickerTime) })
    setPickerTime(null)
  }

  const iosWithoutAlarm = Platform.OS === 'ios' && iosAuthorization !== null && iosAuthorization !== 'authorized'

  return (
    <>
      <Text style={styles.sectionTitle}>Alarma</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <FontAwesome name="bell" size={17} color="#9ca3af" style={styles.rowIcon} />
          <View style={styles.rowTexts}>
            <Text style={styles.rowLabel}>Alarma de consumos pendientes</Text>
            <Text style={styles.rowSub}>Suena hasta que los registres</Text>
          </View>
          <Switch
            value={enabled}
            onValueChange={handleToggle}
            trackColor={{ false: '#374151', true: '#16a34a' }}
            thumbColor="#ffffff"
          />
        </View>

        {enabled && (
          <>
            <TouchableOpacity
              style={[styles.row, styles.rowDivider]}
              onPress={() => setPickerTime(timeToDate(time))}
              activeOpacity={0.7}
            >
              <FontAwesome name="clock-o" size={18} color="#9ca3af" style={styles.rowIcon} />
              <Text style={[styles.rowLabel, styles.rowTexts]}>Desde las</Text>
              <View style={styles.timePill}>
                <Text style={styles.timePillText}>{time}</Text>
              </View>
            </TouchableOpacity>

            {pickerTime && (
              <View style={styles.picker}>
                <DateTimePicker
                  value={pickerTime}
                  mode="time"
                  is24Hour
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  themeVariant="dark"
                  textColor="#ffffff"
                  onChange={handleTimeChange}
                />
                {Platform.OS === 'ios' && (
                  <TouchableOpacity onPress={confirmIosTime} style={styles.pickerDone}>
                    <Text style={styles.pickerDoneText}>Listo</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            <Text style={styles.explanation}>
              Desde esa hora y hasta la medianoche, si tienes consumos sin registrar, suena cada 10 minutos
              {iosWithoutAlarm ? '' : ', aunque el teléfono esté en silencio'}. «Revisar» te lleva a tus consumos y
              «Apagar por hoy» la silencia hasta mañana: tus consumos siguen pendientes.
            </Text>

            {settings?.offToday && (
              <Text style={styles.explanation}>Hoy ya la apagaste: vuelve a sonar mañana.</Text>
            )}

            {Platform.OS === 'android' && !fullScreenAllowed && (
              <View style={styles.notice}>
                <Text style={styles.noticeText}>
                  Para que la alarma aparezca con el teléfono bloqueado, permite que Cerdito muestre notificaciones
                  de pantalla completa.
                </Text>
                <TouchableOpacity onPress={() => PendingAlarm!.openFullScreenIntentSettings()} style={styles.noticeBtn}>
                  <Text style={styles.noticeBtnText}>Permitir</Text>
                </TouchableOpacity>
              </View>
            )}

            {Platform.OS === 'android' && !overlayAllowed && (
              <View style={styles.notice}>
                <Text style={styles.noticeText}>
                  Mientras usas el teléfono, Android muestra la alarma arriba, como una notificación. Para que ocupe
                  toda la pantalla también ahí, como la alarma del reloj, permite que Cerdito se muestre sobre otras
                  apps.
                </Text>
                <TouchableOpacity onPress={() => PendingAlarm!.openOverlaySettings()} style={styles.noticeBtn}>
                  <Text style={styles.noticeBtnText}>Permitir</Text>
                </TouchableOpacity>
              </View>
            )}

            {iosAuthorization === 'unsupported' && (
              <View style={styles.notice}>
                <Text style={styles.noticeText}>
                  Para sonar como alarma, tu iPhone necesita iOS 26 o posterior. Mientras, te llega una notificación
                  urgente cada 10 minutos: pasa los modos de concentración, pero no suena con el iPhone en silencio.
                </Text>
              </View>
            )}

            {iosAuthorization === 'denied' && (
              <View style={styles.notice}>
                <Text style={styles.noticeText}>
                  Sin permiso para las alarmas te llega una notificación urgente cada 10 minutos, que no suena con el
                  iPhone en silencio. Para que suene como alarma, actívalas en Ajustes › Cerdito.
                </Text>
                <TouchableOpacity onPress={() => void Linking.openSettings()} style={styles.noticeBtn}>
                  <Text style={styles.noticeBtnText}>Abrir Ajustes</Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        )}
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  sectionTitle: { color: '#9ca3af', fontSize: 13, fontWeight: '600', marginTop: 8, marginBottom: 8, marginLeft: 2 },
  card: {
    marginBottom: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.04)',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 14, paddingHorizontal: 14 },
  rowDivider: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
  rowIcon: { width: 24 },
  rowTexts: { flex: 1 },
  rowLabel: { color: '#e5e7eb', fontSize: 15 },
  rowSub: { color: '#6b7280', fontSize: 12, marginTop: 2 },
  timePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  timePillText: { color: '#c4b5fd', fontSize: 15, fontWeight: '600' },
  picker: { paddingHorizontal: 14, paddingBottom: 8 },
  pickerDone: { alignSelf: 'flex-end', paddingVertical: 6, paddingHorizontal: 12 },
  pickerDoneText: { color: '#0A84FF', fontSize: 15, fontWeight: '600' },
  explanation: { color: '#9ca3af', fontSize: 13, lineHeight: 18, paddingHorizontal: 14, paddingBottom: 12 },
  notice: {
    marginHorizontal: 14,
    marginBottom: 14,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
    gap: 8,
  },
  noticeText: { color: '#c4b5fd', fontSize: 13, lineHeight: 18 },
  noticeBtn: { alignSelf: 'flex-start' },
  noticeBtnText: { color: '#a78bfa', fontSize: 14, fontWeight: '700' },
})
