// Glass list row: coloured icon circle, title, subtitle, and a chevron, value or custom right side.
import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { Glass, PressScale, T } from './kit';

export default function ActionRow({ icon, iconColor, title, subtitle, value, right, onPress, plainIcon, danger }) {
  const { colors } = useTheme();
  const body = (
    <Glass strong style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 13, marginBottom: 10, borderRadius: 20 }}>
      {icon ? (
        plainIcon ? (
          <Ionicons name={icon} size={20} color={danger ? colors.danger : colors.text} style={{ width: 34, textAlign: 'center', marginRight: 8 }} />
        ) : (
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: iconColor || colors.ink, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
            <Ionicons name={icon} size={18} color="#fff" />
          </View>
        )
      ) : null}
      <View style={{ flex: 1 }}>
        <T weight="semibold" size={15} color={danger ? colors.danger : colors.text}>{title}</T>
        {subtitle ? <T size={12} color={colors.subtext} style={{ marginTop: 2 }}>{subtitle}</T> : null}
      </View>
      {value ? <T size={13} color={colors.subtext} style={{ marginRight: 6 }}>{value}</T> : null}
      {right !== undefined ? right : onPress ? <Ionicons name="chevron-forward" size={18} color={colors.subtext} /> : null}
    </Glass>
  );
  return onPress ? <PressScale onPress={onPress} scaleTo={0.98} accessibilityLabel={title}>{body}</PressScale> : body;
}
