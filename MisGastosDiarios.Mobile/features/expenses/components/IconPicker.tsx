import { useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { IoniconName, searchIcons } from '../constants/categoryIcons';
import { CategoryIcon } from './CategoryIcon';

type Props = {
  visible: boolean;
  currentIcon: string;
  currentColor: string;
  onSelect: (icon: IoniconName) => void;
  onClose: () => void;
};

export function IconPicker({ visible, currentIcon, currentColor, onSelect, onClose }: Props) {
  const [query, setQuery] = useState('');

  const items = useMemo(() => searchIcons(query), [query]);

  function handleClose() {
    setQuery('');
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <Pressable style={styles.backdrop} onPress={handleClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.title}>Elegí un icono</Text>

          <View style={styles.searchRow}>
            <Ionicons name="search" size={16} color="#6b7280" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar icono..."
              placeholderTextColor="#6b7280"
              autoCorrect={false}
              autoCapitalize="none"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle" size={18} color="#6b7280" />
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.hint}>
            {query
              ? `${items.length} resultado${items.length === 1 ? '' : 's'}`
              : `Sugerencias · escribí para buscar entre ${Object.keys(Ionicons.glyphMap).length}+`}
          </Text>

          <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {items.length === 0 ? (
              <Text style={styles.empty}>No se encontraron iconos</Text>
            ) : (
              items.map((item) => {
                const isSelected = item.name === currentIcon;
                return (
                  <TouchableOpacity
                    key={item.name}
                    style={[styles.item, isSelected && styles.itemSelected]}
                    onPress={() => {
                      onSelect(item.name);
                      handleClose();
                    }}
                    activeOpacity={0.7}
                  >
                    <CategoryIcon icon={item.name} color={currentColor} size={44} />
                    <Text style={[styles.label, isSelected && styles.labelSelected]} numberOfLines={1}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>

          <TouchableOpacity style={styles.cancelBtn} onPress={handleClose} activeOpacity={0.7}>
            <Text style={styles.cancelText}>Cancelar</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#1f2937',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
    maxHeight: '85%',
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#4b5563',
    marginBottom: 12,
  },
  title: {
    color: '#f9fafb',
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    gap: 8,
  },
  searchIcon: {
    marginRight: 2,
  },
  searchInput: {
    flex: 1,
    color: '#f9fafb',
    fontSize: 15,
    paddingVertical: 0,
  },
  hint: {
    color: '#6b7280',
    fontSize: 12,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    gap: 8,
    paddingBottom: 16,
  },
  item: {
    width: '23%',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
    gap: 6,
  },
  itemSelected: {
    borderColor: '#4ade80',
    backgroundColor: '#052e1644',
  },
  label: {
    color: '#9ca3af',
    fontSize: 11,
    textAlign: 'center',
  },
  labelSelected: {
    color: '#4ade80',
  },
  empty: {
    color: '#6b7280',
    fontSize: 14,
    textAlign: 'center',
    width: '100%',
    paddingVertical: 32,
  },
  cancelBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#374151',
    borderRadius: 10,
  },
  cancelText: {
    color: '#d1d5db',
    fontSize: 15,
    fontWeight: '600',
  },
});
