// Circular progress that draws itself in, with an icon in the middle.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function ProgressRing({ progress = 0, size = 52, stroke = 6, color, icon, delay = 0 }) {
  const { colors } = useTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(v, { toValue: p, duration: 1100, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [p, delay, v]);

  const offset = v.interpolate({ inputRange: [0, 1], outputRange: [c, 0] });
  const tint = color || colors.turmeric;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.track} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2} cy={size / 2} r={r}
          stroke={tint} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={`${c} ${c}`} strokeDashoffset={offset}
        />
      </Svg>
      <View style={{ width: size - stroke * 3.2, height: size - stroke * 3.2, borderRadius: size, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
        {icon ? <Ionicons name={icon} size={size * 0.3} color="#fff" /> : null}
      </View>
    </View>
  );
}
