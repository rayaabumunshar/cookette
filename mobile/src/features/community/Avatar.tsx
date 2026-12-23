import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../../theme';
import { AVATAR_COLOURS, initialOf, pick } from './look';

/** A round "profile picture" made from the person's first letter (accounts have no photos). */
export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  return (
    <View
      style={[styles.ring, { width: size + 6, height: size + 6, borderRadius: (size + 6) / 2 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View
        style={[
          styles.circle,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: pick(name, AVATAR_COLOURS),
          },
        ]}
      >
        <Text style={[styles.letter, { fontSize: size * 0.45 }]}>{initialOf(name)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.pink,
  },
  circle: { alignItems: 'center', justifyContent: 'center' },
  letter: { color: colors.surface, fontWeight: '700' },
});
