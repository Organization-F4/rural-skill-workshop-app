// Shared building blocks for the new look: gradient screen, glass cards,
// text, pressable with spring, fade-up entrance, chips, switch, segmented control.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { FONTS, useTheme } from '../theme/ThemeContext';

export const NATIVE = Platform.OS !== 'web'; // useNativeDriver is not supported on web

// ---------- text ----------
export function T({ style, weight = 'regular', size = 14, color, children, ...rest }) {
  const { colors } = useTheme();
  return (
    <Text
      {...rest}
      style={[{ fontFamily: FONTS[weight], fontSize: size, color: color || colors.text }, style]}
    >
      {children}
    </Text>
  );
}

// ---------- background + layout ----------
export function Background({ children }) {
  const { colors } = useTheme();
  return (
    <LinearGradient colors={[colors.bgTop, colors.bgBottom]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
      <StatusBar style={colors.dark ? 'light' : 'dark'} />
      {/* two soft blobs give the glass cards something to sit on; their own clipped layer
          keeps them from making the page scroll sideways on web */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
        <View style={[styles.blob, { top: -80, right: -60, backgroundColor: colors.turmeric, opacity: colors.dark ? 0.08 : 0.16 }]} />
        <View style={[styles.blob, { bottom: 80, left: -110, backgroundColor: colors.leaf, opacity: colors.dark ? 0.1 : 0.14 }]} />
      </View>
      {children}
    </LinearGradient>
  );
}

// Scrollable screen with safe-area padding, fade-in on mount and room for the floating tab bar
export function Screen({ children, scroll = true, tabBarSpace = true, refreshControl, contentStyle }) {
  const insets = useSafeAreaInsets();
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }).start();
  }, [fade]);
  const pad = { paddingTop: insets.top + 12, paddingBottom: (tabBarSpace ? 110 : 24) + insets.bottom };
  return (
    <Background>
      <Animated.View style={{ flex: 1, opacity: fade }}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={[styles.content, pad, contentStyle]}
            showsVerticalScrollIndicator={false}
            refreshControl={refreshControl}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.content, pad, { flex: 1 }, contentStyle]}>{children}</View>
        )}
      </Animated.View>
    </Background>
  );
}

// ---------- glass card ----------
export function Glass({ style, strong, children, ...rest }) {
  const { colors } = useTheme();
  return (
    <View
      {...rest}
      style={[
        styles.glass,
        { backgroundColor: strong ? colors.glassStrong : colors.glass, borderColor: colors.border, shadowColor: colors.shadow },
        style,
      ]}
    >
      {children}
    </View>
  );
}

// ---------- press with spring scale ----------
export function PressScale({ onPress, style, children, disabled, scaleTo = 0.96, accessibilityLabel, onLongPress }) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v) => Animated.spring(scale, { toValue: v, useNativeDriver: NATIVE, speed: 40, bounciness: 6 }).start();
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      onPressIn={() => to(scaleTo)}
      onPressOut={() => to(1)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Animated.View style={[style, { transform: [{ scale }] }, disabled && { opacity: 0.5 }]}>{children}</Animated.View>
    </Pressable>
  );
}

// ---------- fade + slide up entrance (stagger with delay) ----------
export function FadeUp({ delay = 0, children, style }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start();
  }, [v, delay]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [18, 0] });
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

// ---------- round icon button ----------
export function IconButton({ icon, onPress, dot, size = 42, accessibilityLabel, active }) {
  const { colors } = useTheme();
  return (
    <PressScale onPress={onPress} accessibilityLabel={accessibilityLabel} scaleTo={0.9}>
      <View style={[styles.iconBtn, { width: size, height: size, borderRadius: size / 2, backgroundColor: active ? colors.ink : colors.glassStrong, borderColor: colors.border }]}>
        <Ionicons name={icon} size={size * 0.45} color={active ? colors.onInk : colors.text} />
        {dot ? <View style={[styles.dot, { backgroundColor: colors.terracotta, borderColor: colors.glassStrong }]} /> : null}
      </View>
    </PressScale>
  );
}

// ---------- chips / pills ----------
export function Chip({ label, icon, active, onPress }) {
  const { colors } = useTheme();
  return (
    <PressScale onPress={onPress} scaleTo={0.92} accessibilityLabel={label}>
      <View style={[styles.chip, { backgroundColor: active ? colors.ink : colors.glassStrong, borderColor: colors.border }]}>
        {icon ? <Ionicons name={icon} size={14} color={active ? colors.onInk : colors.text} style={{ marginRight: 5 }} /> : null}
        <T weight="medium" size={13} color={active ? colors.onInk : colors.text}>{label}</T>
      </View>
    </PressScale>
  );
}

export function Pill({ label, icon, light, color }) {
  const { colors } = useTheme();
  const bg = light ? 'rgba(255,255,255,0.88)' : color || colors.ink;
  const fg = light ? '#1C2B33' : colors.onInk;
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      {icon ? <Ionicons name={icon} size={12} color={fg} style={{ marginRight: 4 }} /> : null}
      <T weight="semibold" size={11} color={fg}>{label}</T>
    </View>
  );
}

export function SectionHead({ title, action, onAction }) {
  const { colors } = useTheme();
  return (
    <View style={styles.sectionHead}>
      <T weight="semibold" size={17}>{title}</T>
      {action ? (
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button">
          <T size={13} color={colors.subtext}>{action}</T>
        </Pressable>
      ) : null}
    </View>
  );
}

// ---------- avatar with initials ----------
export function Avatar({ name = '?', size = 42, onPress }) {
  const { colors } = useTheme();
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';
  const body = (
    <LinearGradient colors={[colors.turmeric, colors.terracotta]} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.border }}>
      <T weight="bold" size={size * 0.38} color="#fff">{initials}</T>
    </LinearGradient>
  );
  return onPress ? <PressScale onPress={onPress} scaleTo={0.9} accessibilityLabel="Profile">{body}</PressScale> : body;
}

// ---------- animated switch ----------
export function Switch({ value, onChange, accessibilityLabel }) {
  const { colors } = useTheme();
  const v = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: value ? 1 : 0, useNativeDriver: false, speed: 20, bounciness: 8 }).start();
  }, [value, v]);
  const left = v.interpolate({ inputRange: [0, 1], outputRange: [3, 23] });
  const bg = v.interpolate({ inputRange: [0, 1], outputRange: [colors.track, colors.ink] });
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={accessibilityLabel} hitSlop={8}>
      <Animated.View style={[styles.switch, { backgroundColor: bg }]}>
        <Animated.View style={[styles.knob, { left }]} />
      </Animated.View>
    </Pressable>
  );
}

// ---------- segmented control with sliding thumb ----------
export function Segmented({ options, value, onChange }) {
  const { colors } = useTheme();
  const [w, setW] = React.useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const x = useRef(new Animated.Value(idx)).current;
  useEffect(() => {
    Animated.spring(x, { toValue: idx, useNativeDriver: NATIVE, speed: 18, bounciness: 6 }).start();
  }, [idx, x]);
  const segW = w / options.length;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width - 8)} style={[styles.segment, { backgroundColor: colors.track }]}>
      {w > 0 && (
        <Animated.View style={[styles.segThumb, { width: segW, backgroundColor: colors.ink, transform: [{ translateX: Animated.multiply(x, segW) }] }]} />
      )}
      {options.map((o) => (
        <Pressable key={o.value} style={styles.segItem} onPress={() => onChange(o.value)} accessibilityRole="button" accessibilityState={{ selected: o.value === value }}>
          <T weight="medium" size={13} color={o.value === value ? colors.onInk : colors.text}>{o.label}</T>
        </Pressable>
      ))}
    </View>
  );
}

// ---------- inputs + buttons ----------
export function Field({ icon, style, ...rest }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.field, { backgroundColor: colors.input, borderColor: colors.border }, style]}>
      {icon ? <Ionicons name={icon} size={18} color={colors.subtext} style={{ marginRight: 10 }} /> : null}
      <TextInput
        placeholderTextColor={colors.faint}
        style={[styles.fieldInput, { color: colors.text, fontFamily: FONTS.regular }, rest.multiline && { minHeight: 90, textAlignVertical: 'top' }]}
        {...rest}
      />
    </View>
  );
}

export function Button({ title, onPress, icon, variant = 'ink', loading, disabled, style }) {
  const { colors } = useTheme();
  const map = {
    ink: { bg: colors.ink, fg: colors.onInk },
    accent: { bg: colors.turmeric, fg: '#1C2B33' },
    ghost: { bg: colors.glassStrong, fg: colors.text },
    danger: { bg: 'transparent', fg: colors.danger, border: colors.danger },
  }[variant];
  return (
    <PressScale onPress={onPress} disabled={disabled || loading} style={style} accessibilityLabel={title}>
      <View style={[styles.button, { backgroundColor: map.bg, borderColor: map.border || 'transparent' }]}>
        {loading ? (
          <Spinner color={map.fg} />
        ) : (
          <>
            {icon ? <Ionicons name={icon} size={18} color={map.fg} style={{ marginRight: 8 }} /> : null}
            <T weight="semibold" size={15} color={map.fg}>{title}</T>
          </>
        )}
      </View>
    </PressScale>
  );
}

// Rotating ring spinner (matches the rotate keyframe style)
export function Spinner({ color, size = 20 }) {
  const { colors } = useTheme();
  const r = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(r, { toValue: 1, duration: 800, easing: Easing.linear, useNativeDriver: NATIVE }));
    loop.start();
    return () => loop.stop();
  }, [r]);
  const rotate = r.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View
      style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2.5, borderColor: color || colors.ink, borderTopColor: 'transparent', transform: [{ rotate }] }}
    />
  );
}

export function Loading() {
  return (
    <View style={{ paddingVertical: 50, alignItems: 'center' }}>
      <Spinner size={30} />
    </View>
  );
}

export function EmptyState({ icon = 'leaf-outline', title, text, action, onAction }) {
  const { colors } = useTheme();
  return (
    <FadeUp>
      <Glass style={{ padding: 24, alignItems: 'center' }}>
        <View style={[styles.emptyIcon, { backgroundColor: colors.track }]}>
          <Ionicons name={icon} size={28} color={colors.subtext} />
        </View>
        <T weight="semibold" size={16} style={{ textAlign: 'center' }}>{title}</T>
        {text ? <T size={13} color={colors.subtext} style={{ textAlign: 'center', marginTop: 6, lineHeight: 19 }}>{text}</T> : null}
        {action ? <Button title={action} onPress={onAction} style={{ marginTop: 16, alignSelf: 'stretch' }} /> : null}
      </Glass>
    </FadeUp>
  );
}

// Header row for inner screens: glass back button + centred title + optional right button
export function TopBar({ title, onBack, right }) {
  return (
    <View style={styles.topBar}>
      {onBack ? <IconButton icon="chevron-back" onPress={onBack} accessibilityLabel="Back" /> : <View style={{ width: 42 }} />}
      <T weight="semibold" size={18} numberOfLines={1} style={{ flex: 1, textAlign: 'center', marginHorizontal: 8 }}>{title}</T>
      {right || <View style={{ width: 42 }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 18, maxWidth: 520, width: '100%', alignSelf: 'center' },
  blob: { position: 'absolute', width: 300, height: 300, borderRadius: 150 },
  glass: {
    borderRadius: 24, borderWidth: 1,
    shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 18, elevation: 2,
  },
  iconBtn: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  dot: { position: 'absolute', top: 9, right: 10, width: 9, height: 9, borderRadius: 5, borderWidth: 1.5 },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, borderWidth: 1, marginRight: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 12, alignSelf: 'flex-start' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 12 },
  switch: { width: 46, height: 26, borderRadius: 13, justifyContent: 'center' },
  knob: { position: 'absolute', width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff', elevation: 2 },
  segment: { flexDirection: 'row', borderRadius: 18, padding: 4 },
  segThumb: { position: 'absolute', top: 4, left: 4, bottom: 4, borderRadius: 14 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 9 },
  field: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, borderWidth: 1, paddingHorizontal: 16 },
  fieldInput: { flex: 1, paddingVertical: Platform.OS === 'web' ? 14 : 12, fontSize: 15, ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : null) },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 15, borderRadius: 22, borderWidth: 1.5 },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  topBar: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
});
