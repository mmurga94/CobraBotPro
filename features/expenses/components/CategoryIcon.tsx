import { Ionicons } from '@expo/vector-icons';
import { View, ViewStyle } from 'react-native';
import { DEFAULT_CATEGORY_ICON, IoniconName } from '../constants/categoryIcons';

type Props = {
  icon?: string | null;
  color: string;
  size?: number;
  style?: ViewStyle;
};

export function CategoryIcon({ icon, color, size = 32, style }: Props) {
  const iconName = (icon || DEFAULT_CATEGORY_ICON) as IoniconName;

  return (
    <View
      style={[
        {
          backgroundColor: color + '33',
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Ionicons name={iconName} size={Math.round(size * 0.6)} color={color} />
    </View>
  );
}
