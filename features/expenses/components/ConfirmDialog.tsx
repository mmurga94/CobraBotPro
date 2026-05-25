import { Ionicons } from '@expo/vector-icons'
import { ReactNode } from 'react'
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native'

type IoniconName = keyof typeof Ionicons.glyphMap
type ConfirmVariant = 'primary' | 'danger' | 'warning'

interface Props {
  visible: boolean
  onClose: () => void
  icon?: IoniconName
  iconSize?: number
  title?: string
  message?: string
  variant?: ConfirmVariant
  /** Texto del botón principal. Si se omite onConfirm, es un único botón (modo info). */
  confirmLabel: string
  onConfirm?: () => void
  cancelLabel?: string
  /** Cuerpo personalizado que reemplaza icono/título/mensaje (p. ej. comparación de duplicados). */
  body?: ReactNode
}

const ICON_COLOR: Record<ConfirmVariant, string> = {
  primary: '#a78bfa',
  danger: '#fca5a5',
  warning: '#fbbf24',
}

export function ConfirmDialog({
  visible,
  onClose,
  icon,
  iconSize = 30,
  title,
  message,
  variant = 'primary',
  confirmLabel,
  onConfirm,
  cancelLabel = 'Cancelar',
  body,
}: Props) {
  const iconWrapVariant =
    variant === 'danger' ? confirmStyles.confirmIconWrapDanger
    : variant === 'warning' ? confirmStyles.confirmIconWrapWarning
    : null
  const confirmBtnVariant =
    variant === 'danger' ? confirmStyles.confirmBtnDanger
    : variant === 'warning' ? confirmStyles.confirmBtnWarning
    : confirmStyles.confirmBtnPrimary
  const confirmBtnTextVariant =
    variant === 'danger' ? confirmStyles.confirmBtnDangerText
    : variant === 'warning' ? confirmStyles.confirmBtnWarningText
    : confirmStyles.confirmBtnPrimaryText

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={confirmStyles.confirmBackdrop}>
        <View style={confirmStyles.confirmCard}>
          {body ?? (
            <>
              {icon && (
                <View style={[confirmStyles.confirmIconWrap, iconWrapVariant]}>
                  <Ionicons name={icon} size={iconSize} color={ICON_COLOR[variant]} />
                </View>
              )}
              {title && <Text style={confirmStyles.confirmTitle}>{title}</Text>}
              {message && <Text style={confirmStyles.confirmMessage}>{message}</Text>}
            </>
          )}

          {onConfirm ? (
            <View style={confirmStyles.confirmActions}>
              <TouchableOpacity
                style={[confirmStyles.confirmBtn, confirmStyles.confirmBtnGhost]}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Text style={confirmStyles.confirmBtnGhostText}>{cancelLabel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[confirmStyles.confirmBtn, confirmBtnVariant]}
                onPress={onConfirm}
                activeOpacity={0.7}
              >
                <Text style={confirmBtnTextVariant}>{confirmLabel}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[confirmStyles.confirmBtn, confirmStyles.confirmBtnPrimary, { width: '100%' }]}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={confirmStyles.confirmBtnPrimaryText}>{confirmLabel}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  )
}

export const confirmStyles = StyleSheet.create({
  confirmBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#0a111d',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#a78bfa',
    padding: 20,
    alignItems: 'center',
    shadowColor: '#a78bfa',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  confirmIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#a78bfa1a',
    borderWidth: 1,
    borderColor: '#a78bfa66',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  confirmTitle: {
    color: '#e5e7eb',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
  },
  confirmMessage: {
    color: '#94a3b8',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  confirmBtnGhost: {
    backgroundColor: 'transparent',
    borderColor: '#212835',
  },
  confirmBtnGhostText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
  },
  confirmBtnPrimary: {
    backgroundColor: '#a78bfa1a',
    borderColor: '#a78bfa',
  },
  confirmBtnPrimaryText: {
    color: '#a78bfa',
    fontSize: 13,
    fontWeight: '700',
  },
  confirmIconWrapDanger: {
    backgroundColor: '#ef44441a',
    borderColor: '#ef444466',
  },
  confirmBtnDanger: {
    backgroundColor: '#ef44441a',
    borderColor: '#ef4444',
  },
  confirmBtnDangerText: {
    color: '#fca5a5',
    fontSize: 13,
    fontWeight: '700',
  },
  confirmIconWrapWarning: {
    backgroundColor: '#fbbf241a',
    borderColor: '#fbbf2466',
  },
  confirmBtnWarning: {
    backgroundColor: '#fbbf241a',
    borderColor: '#fbbf24',
  },
  confirmBtnWarningText: {
    color: '#fbbf24',
    fontSize: 13,
    fontWeight: '700',
  },
})
