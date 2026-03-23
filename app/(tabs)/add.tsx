import { CreateExpenseModal } from '@/features/expenses/components/CreateExpenseModal'
import { ImportFromPhotoModal } from '@/features/expenses/components/ImportFromPhotoModal'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export default function AddScreen() {
  const insets = useSafeAreaInsets()
  const { localCurrency } = useUserSettings()
  const [showCreate, setShowCreate] = useState(false)
  const [showImport, setShowImport] = useState(false)

  return (
    <LinearGradient
      colors={['#111827', '#1f2937', '#000000']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={[styles.content, { paddingTop: insets.top + 32 }]}>
        <Text style={styles.title}>Agregar gasto</Text>

        <TouchableOpacity style={styles.btn} onPress={() => setShowCreate(true)} activeOpacity={0.8}>
          <Ionicons name="add-circle-outline" size={32} color="#4ade80" />
          <View style={styles.btnTextBlock}>
            <Text style={styles.btnText}>Nuevo gasto</Text>
            <Text style={styles.btnSub}>Ingresa un gasto manualmente</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#6b7280" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.btn} onPress={() => setShowImport(true)} activeOpacity={0.8}>
          <Ionicons name="camera-outline" size={32} color="#60a5fa" />
          <View style={styles.btnTextBlock}>
            <Text style={styles.btnText}>Importar gastos de foto</Text>
            <Text style={styles.btnSub}>Capturas de Movimientos BCP, BBVA, etc.</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#6b7280" />
        </TouchableOpacity>
      </View>

      <CreateExpenseModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        onSuccess={() => {}}
        localCurrency={localCurrency}
      />
      <ImportFromPhotoModal
        visible={showImport}
        onClose={() => setShowImport(false)}
        onSuccess={() => {}}
        localCurrency={localCurrency}
      />
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 20, gap: 16 },
  title: { color: '#ffffff', fontSize: 24, fontWeight: '700', marginBottom: 8 },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 14,
    padding: 20,
    gap: 16,
  },
  btnTextBlock: { flex: 1 },
  btnText: { color: '#f9fafb', fontSize: 17, fontWeight: '600' },
  btnSub: { color: '#6b7280', fontSize: 13, marginTop: 2 },
})
