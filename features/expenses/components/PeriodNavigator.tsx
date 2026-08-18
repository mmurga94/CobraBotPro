import { Ionicons } from '@expo/vector-icons';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { Period, formatPeriodLabel } from '../utils/periodRange';

type Props = {
  period: Period;
  offset: number;
  onChange: (offset: number) => void;
  style?: StyleProp<ViewStyle>;
  /** Versión más pequeña: iconos y texto reducidos. */
  compact?: boolean;
};

export function PeriodNavigator({ period, offset, onChange, style, compact }: Props) {
  if (period === 'custom') return null;

  const canGoForward = offset < 0;
  const label = formatPeriodLabel(period, offset);
  const iconSize = compact ? 16 : 20;

  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity
        style={[styles.arrowBtn, compact && styles.arrowBtnCompact]}
        onPress={() => onChange(offset - 1)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="chevron-back" size={iconSize} color="#9ca3af" />
      </TouchableOpacity>

      <Text style={[styles.label, compact && styles.labelCompact]}>{label}</Text>

      <TouchableOpacity
        style={[styles.arrowBtn, compact && styles.arrowBtnCompact, !canGoForward && styles.arrowBtnDisabled]}
        onPress={() => canGoForward && onChange(offset + 1)}
        disabled={!canGoForward}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="chevron-forward" size={iconSize} color={canGoForward ? '#9ca3af' : '#4b5563'} />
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
  arrowBtnCompact: {
    paddingHorizontal: 8,
    paddingVertical: 2,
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
  labelCompact: {
    fontSize: 12,
  },
});
