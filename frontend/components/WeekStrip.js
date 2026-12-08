// Next 7 days. Days that have workshops are filled; tap a day to filter by it.
import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Glass, T } from './kit';
import { sameDay } from '../utils/stats';

const DAY = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export default function WeekStrip({ dates = [], selected, onSelect, title = 'Next 7 days' }) {
  const { colors } = useTheme();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, i) => new Date(today.getTime() + i * 86400000));
  const busy = days.map((d) => dates.filter((x) => sameDay(x, d)).length);
  const busyDays = busy.filter(Boolean).length;

  return (
    <Glass style={{ padding: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
        <T weight="semibold" size={14}>{title}</T>
        <T size={12} color={colors.subtext}>{busyDays} of 7 days busy</T>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {days.map((d, i) => {
          const isSel = selected && sameDay(selected, d);
          const has = busy[i] > 0;
          const bg = isSel ? colors.turmeric : has ? colors.ink : colors.glassStrong;
          const fg = isSel ? '#1C2B33' : has ? colors.onInk : colors.text;
          return (
            <Pressable
              key={i}
              onPress={() => onSelect?.(isSel ? null : d)}
              style={{ alignItems: 'center', flex: 1 }}
              accessibilityRole="button"
              accessibilityLabel={`${d.toDateString()}, ${busy[i]} workshops`}
              accessibilityState={{ selected: !!isSel }}
            >
              <T size={11} color={colors.subtext}>{i === 0 ? 'Today' : DAY[d.getDay()]}</T>
              <View style={{ width: 34, height: 34, borderRadius: 17, marginTop: 6, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border }}>
                <T weight="semibold" size={13} color={fg}>{d.getDate()}</T>
              </View>
              <View style={{ height: 6, marginTop: 4, flexDirection: 'row', gap: 2 }}>
                {Array.from({ length: Math.min(busy[i], 3) }).map((_, k) => (
                  <View key={k} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: colors.terracotta }} />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Glass>
  );
}
