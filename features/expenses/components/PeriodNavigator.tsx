import { Ionicons } from '@expo/vector-icons';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { Period, formatPeriodLabel } from '../utils/periodRange';

type Props = {
  period: Period;
  offset: number;
  onChange: (offset: number) => void;
  style?: StyleProp<ViewStyle>;
};

export function PeriodNavigator({ period, offset, onChange, style }: Props) {
  if (period === 'custom') return null;

  const canGoForward = offset < 0;
  const label = formatPeriodLabel(period, offset);

  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity
        style={styles.arrowBtn}
        onPress={() => onChange(offset - 1)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="chevron-back" size={20} color="#9ca3af" />
      </TouchableOpacity>

      <Text style={styles.label}>{label}</Text>

      <TouchableOpacity
        style={[styles.arrowBtn, !canGoForward && styles.arrowBtnDisabled]}
        onPress={() => canGoForward && onChange(offset + 1)}
        disabled={!canGoForward}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="chevron-forward" size={20} color={canGoForward ? '#9ca3af' : '#4b5563'} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 8,
    backgroundColor: 'transparent',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374151',
  },
  arrowBtn: {
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  arrowBtnDisabled: {
    opacity: 0.5,
  },
  label: {
    flex: 1,
    color: '#f9fafb',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    textTransform: 'capitalize',
  },
});
