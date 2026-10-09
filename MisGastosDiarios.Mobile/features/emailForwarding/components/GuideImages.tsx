import { useState } from 'react'
import { Image, ImageSourcePropType, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export type GuideImage = {
  caption: string
  source: ImageSourcePropType
  /** Ancho / alto de la imagen. */
  aspectRatio: number
}

/** Capturas de un paso, plegadas: la pantalla no se alarga para quien ya sabe hacerlo. */
export function GuideImages({ images }: { images: GuideImage[] }) {
  const [open, setOpen] = useState(false)

  return (
    <View>
      <TouchableOpacity onPress={() => setOpen(o => !o)} style={styles.toggle} activeOpacity={0.7}>
        <Ionicons name={open ? 'chevron-up' : 'images-outline'} size={14} color="#a78bfa" />
        <Text style={styles.toggleText}>{open ? 'Ocultar imágenes' : 'Ver imágenes'}</Text>
      </TouchableOpacity>
      {open && images.map(({ caption, source, aspectRatio }) => (
        <View key={caption} style={styles.item}>
          <Text style={styles.caption}>{caption}</Text>
          {/* El alto lo da el marco: una imagen local sin alto explícito toma el de su archivo. */}
          <View style={[styles.frame, { aspectRatio }]}>
            <Image source={source} style={styles.image} />
          </View>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, alignSelf: 'flex-start' },
  toggleText: { color: '#a78bfa', fontSize: 13, fontWeight: '600' },
  item: { marginTop: 12 },
  caption: { color: '#d1d5db', fontSize: 13, lineHeight: 18, marginBottom: 6 },
  frame: { borderRadius: 8, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
})
