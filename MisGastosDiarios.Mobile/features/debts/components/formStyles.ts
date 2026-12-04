import { StyleSheet } from 'react-native'

/** Lo común de los modales de deudor, deuda y pago (el mismo formato que los de ingresos y metas). */
export const formStyles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0a111d' },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTexts: { flex: 1, gap: 2 },
  title: { color: '#ffffff', fontSize: 20, fontWeight: '700' },
  subtitle: { color: '#9ca3af', fontSize: 13 },
  closeBtn: { padding: 4, marginLeft: 12 },
  closeBtnText: { color: '#9ca3af', fontSize: 18 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 40 },

  fieldError: { color: '#f87171', fontSize: 12, marginTop: 2 },
  hint: { color: '#6b7280', fontSize: 12, lineHeight: 17, marginTop: 12, textAlign: 'center' },
  errorText: { color: '#f87171', fontSize: 13, marginTop: 12, textAlign: 'center' },

  submitBtn: {
    backgroundColor: '#0A84FF',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  submitBtnGreen: { backgroundColor: '#16a34a' },
  submitBtnDisabled: { backgroundColor: '#374151' },
  submitBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    marginTop: 8,
  },
  deleteBtnText: { color: '#f87171', fontSize: 14, fontWeight: '600' },

  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  addDateChip: { alignSelf: 'flex-start' },
  clearDateBtn: { paddingVertical: 4 },
  clearDateText: { color: '#9ca3af', fontSize: 12, fontWeight: '600' },
})
