// Floating pill tab bar: the active tab stretches open to show its name.
// The round + button beside it opens the Quick add sheet.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { NATIVE, T, PressScale } from './kit';
import QuickAdd from './QuickAdd';

const ICONS = {
  Home: 'home-outline',
  Workshops: 'clipboard-outline',
  Statistic: 'stats-chart-outline',
  Profile: 'person-outline',
};

function TabItem({ label, focused, onPress, onLongPress }) {
  const { colors } = useTheme();
  const [labelW, setLabelW] = useState(0);
  const v = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: focused ? 1 : 0, useNativeDriver: false, speed: 16, bounciness: 7 }).start();
  }, [focused, v]);
  const width = v.interpolate({ inputRange: [0, 1], outputRange: [46, 46 + labelW + 8] });
  const bg = v.interpolate({ inputRange: [0, 1], outputRange: ['rgba(0,0,0,0)', colors.ink] });
  const iconColor = focused ? colors.onInk : colors.text;

  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={label}>
      <Animated.View style={[styles.item, { width, backgroundColor: bg }]}>
        <Ionicons name={focused ? ICONS[label].replace('-outline', '') : ICONS[label]} size={20} color={iconColor} />
        <Animated.View style={{ opacity: v, marginLeft: 6 }}>
          <T weight="semibold" size={13} color={colors.onInk} numberOfLines={1}>{label}</T>
        </Animated.View>
      </Animated.View>
      {/* invisible copy, only used to measure the label width */}
      <View style={styles.measure} pointerEvents="none">
        <T weight="semibold" size={13} onLayout={(e) => setLabelW(Math.ceil(e.nativeEvent.layout.width))}>{label}</T>
      </View>
    </Pressable>
  );
}

export default function TabBar({ state, navigation }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(spin, { toValue: open ? 1 : 0, duration: 240, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }).start();
  }, [open, spin]);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '135deg'] });

  return (
    <>
      <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 14 }]}>
        <View style={[styles.bar, { backgroundColor: colors.glassStrong, borderColor: colors.border, shadowColor: colors.shadow }]}>
          {state.routes.map((route, i) => {
            const focused = state.index === i;
            const onPress = () => {
              const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !e.defaultPrevented) navigation.navigate(route.name);
            };
            return <TabItem key={route.key} label={route.name} focused={focused} onPress={onPress} onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })} />;
          })}
        </View>
        <PressScale onPress={() => setOpen(true)} scaleTo={0.88} accessibilityLabel="Quick add">
          <View style={[styles.fab, { backgroundColor: colors.turmeric, shadowColor: colors.turmeric }]}>
            <Animated.View style={{ transform: [{ rotate }] }}>
              <Ionicons name="add" size={30} color="#1C2B33" />
            </Animated.View>
          </View>
        </PressScale>
      </View>
      <QuickAdd visible={open} onClose={() => setOpen(false)} navigation={navigation} />
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10 },
  bar: {
    flexDirection: 'row', padding: 5, borderRadius: 30, borderWidth: 1, gap: 2,
    shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.16, shadowRadius: 20, elevation: 8,
  },
  item: { height: 46, borderRadius: 23, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', overflow: 'hidden', paddingLeft: 13 },
  measure: { position: 'absolute', opacity: 0, left: -9999 },
  fab: {
    width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center',
    shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.45, shadowRadius: 14, elevation: 8,
  },
});
