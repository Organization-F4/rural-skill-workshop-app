// BarChart: bars grow in, tap a bar to select it (value bubble on top).
// ScrubLine: smooth line + area; drag a finger across it to read values.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, View } from 'react-native';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop, Line, Circle } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { T } from './kit';

function Bar({ value, max, height, label, selected, onPress, delay, display }) {
  const { colors } = useTheme();
  const h = useRef(new Animated.Value(0)).current;
  const target = Math.max(28, (value / (max || 1)) * (height - 34));
  useEffect(() => {
    Animated.timing(h, { toValue: target, duration: 700, delay, easing: Easing.out(Easing.back(1.2)), useNativeDriver: false }).start();
  }, [target, delay, h]);
  return (
    <Pressable onPress={onPress} style={{ flex: 1, alignItems: 'center' }} accessibilityRole="button" accessibilityLabel={`${label}: ${display}`}>
      <View style={{ height, justifyContent: 'flex-end', alignItems: 'center', width: '100%' }}>
        {selected ? (
          <View style={{ backgroundColor: colors.ink, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 9, marginBottom: 6 }}>
            <T weight="semibold" size={10} color={colors.onInk}>{display}</T>
          </View>
        ) : null}
        <Animated.View
          style={{
            width: '72%', maxWidth: 42, height: h, borderRadius: 21,
            backgroundColor: selected ? colors.ink : colors.glassStrong,
            borderWidth: 1, borderColor: selected ? colors.ink : colors.border,
          }}
        />
      </View>
      <T size={11} weight={selected ? 'semibold' : 'regular'} color={selected ? colors.text : colors.subtext} style={{ marginTop: 8 }} numberOfLines={1}>{label}</T>
    </Pressable>
  );
}

export function BarChart({ data, height = 170, format = (v) => String(v), animKey }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const best = data.reduce((bi, d, i) => (d.value > data[bi].value ? i : bi), 0);
  const [sel, setSel] = useState(best);
  useEffect(() => setSel(best), [animKey, best]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
      {data.map((d, i) => (
        <Bar
          key={`${animKey}-${i}`}
          value={d.value} max={max} height={height} label={d.label} display={format(d.value)}
          selected={i === sel} onPress={() => setSel(i)} delay={i * 60}
        />
      ))}
    </View>
  );
}

// Catmull-Rom spline through the points, as cubic beziers
const smoothPath = (pts) => {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
};

export function ScrubLine({ values, labels = [], height = 130, color, onScrub, format = (v) => String(v) }) {
  const { colors } = useTheme();
  const tint = color || colors.terracotta;
  const [w, setW] = useState(0);
  const [idx, setIdx] = useState(values.length - 1);
  const reveal = useRef(new Animated.Value(0)).current;
  const gid = useRef(`area${Math.random().toString(36).slice(2, 8)}`).current; // unique per chart (web SVG ids are global)

  useEffect(() => {
    setIdx(values.length - 1);
    reveal.setValue(0);
    Animated.timing(reveal, { toValue: 1, duration: 1000, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [values, reveal]);

  const pts = useMemo(() => {
    if (!w || values.length === 0) return [];
    const max = Math.max(1, ...values);
    const min = Math.min(0, ...values);
    const step = values.length > 1 ? w / (values.length - 1) : 0;
    return values.map((v, i) => ({ x: i * step, y: 12 + (1 - (v - min) / (max - min || 1)) * (height - 24) }));
  }, [w, values, height]);

  const pick = (x) => {
    if (!pts.length) return;
    const step = pts.length > 1 ? w / (pts.length - 1) : 1;
    const i = Math.max(0, Math.min(pts.length - 1, Math.round(x / step)));
    setIdx(i);
    onScrub?.(i);
  };

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderTerminationRequest: (_, g) => Math.abs(g.dy) > Math.abs(g.dx) * 1.5, // let the page scroll vertically
    onPanResponderGrant: (e) => pick(e.nativeEvent.locationX),
    onPanResponderMove: (e) => pick(e.nativeEvent.locationX),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [pts, w]);

  const line = smoothPath(pts);
  const area = pts.length ? `${line} L ${pts[pts.length - 1].x} ${height} L 0 ${height} Z` : '';
  const cur = pts[idx];
  const revealW = reveal.interpolate({ inputRange: [0, 1], outputRange: [0, w || 1] });

  return (
    <View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }} {...pan.panHandlers}>
        <Animated.View style={{ width: revealW, height, overflow: 'hidden' }} pointerEvents="none">
          {w > 0 && (
            <Svg width={w} height={height}>
              <Defs>
                <SvgGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={tint} stopOpacity="0.32" />
                  <Stop offset="1" stopColor={tint} stopOpacity="0" />
                </SvgGradient>
              </Defs>
              <Path d={area} fill={`url(#${gid})`} />
              <Path d={line} stroke={tint} strokeWidth={2.5} fill="none" strokeLinecap="round" />
            </Svg>
          )}
        </Animated.View>
        {cur ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
            <Svg width={w} height={height}>
              <Line x1={cur.x} y1={cur.y} x2={cur.x} y2={height} stroke={colors.text} strokeOpacity={0.35} strokeWidth={1.2} />
              <Circle cx={cur.x} cy={cur.y} r={6} fill={colors.glassStrong} stroke={colors.text} strokeWidth={2} />
            </Svg>
            <View style={{ position: 'absolute', left: Math.min(Math.max(cur.x - 40, 0), Math.max(w - 80, 0)), top: Math.max(cur.y - 36, 0), width: 80, alignItems: 'center' }}>
              <View style={{ backgroundColor: colors.ink, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 3 }}>
                <T weight="semibold" size={10} color={colors.onInk}>{format(values[idx])}</T>
              </View>
            </View>
          </View>
        ) : null}
      </View>
      {labels[idx] ? <T size={11} color={colors.subtext} style={{ marginTop: 6 }}>{labels[idx]}</T> : null}
    </View>
  );
}
