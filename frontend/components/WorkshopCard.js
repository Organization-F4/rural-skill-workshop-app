// List card: skill art thumbnail, category line, title, date + place, and a right-side button.
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, skillStyle } from '../theme/ThemeContext';
import { Glass, PressScale, T, NATIVE } from './kit';
import SkillArt from './SkillArt';
import { shortDate, whenLabel } from '../utils/stats';

// Bookmark that "pops" when toggled
export function SaveButton({ saved, onToggle }) {
  const { colors } = useTheme();
  const s = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    s.setValue(0.6);
    Animated.spring(s, { toValue: 1, useNativeDriver: NATIVE, speed: 14, bounciness: 16 }).start();
  }, [saved, s]);
  return (
    <Pressable onPress={onToggle} hitSlop={10} accessibilityRole="button" accessibilityLabel={saved ? 'Saved se hatao' : 'Save karo'} accessibilityState={{ selected: saved }}>
      <Animated.View style={{ width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: saved ? colors.ink : colors.glassStrong, borderWidth: 1, borderColor: colors.border, transform: [{ scale: s }] }}>
        <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={17} color={saved ? colors.onInk : colors.text} />
      </Animated.View>
    </Pressable>
  );
}

export default function WorkshopCard({ workshop: w, onPress, right, meta, progress, faded }) {
  const { colors } = useTheme();
  const s = skillStyle(w.skillType);
  return (
    <PressScale onPress={onPress} scaleTo={0.98} accessibilityLabel={w.title}>
      <Glass strong style={{ flexDirection: 'row', alignItems: 'center', padding: 8, marginBottom: 12, borderRadius: 24, opacity: faded ? 0.7 : 1 }}>
        <SkillArt skill={w.skillType} style={{ width: 84, height: 92 }} iconSize={64} radius={18} />
        <View style={{ flex: 1, marginLeft: 12, marginRight: 6 }}>
          <T size={10} weight="semibold" color={s.color} style={{ letterSpacing: 0.8 }} numberOfLines={1}>
            {s.label.toUpperCase()} · {meta || whenLabel(w.date).toUpperCase()}
          </T>
          <T weight="semibold" size={16} numberOfLines={2} style={{ marginTop: 3 }}>{w.title}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
            <Ionicons name="time-outline" size={13} color={colors.subtext} />
            <T size={12} color={colors.subtext} style={{ marginLeft: 3, marginRight: 10 }}>{shortDate(w.date)}</T>
            <Ionicons name="location-outline" size={13} color={colors.subtext} />
            <T size={12} color={colors.subtext} style={{ marginLeft: 3, flexShrink: 1 }} numberOfLines={1}>{w.location}</T>
          </View>
          {progress !== undefined ? (
            <View style={{ height: 5, borderRadius: 3, backgroundColor: colors.track, marginTop: 8, overflow: 'hidden' }}>
              <View style={{ width: `${Math.min(100, Math.round(progress * 100))}%`, height: 5, backgroundColor: s.color, borderRadius: 3 }} />
            </View>
          ) : null}
        </View>
        {right}
      </Glass>
    </PressScale>
  );
}
