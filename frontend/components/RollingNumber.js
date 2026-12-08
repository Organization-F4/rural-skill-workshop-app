// Odometer-style number: every digit is a 0-9 column that rolls to its place.
// Each column takes the width of the digit it shows, so "14" does not look like "1 4".
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { T, NATIVE } from './kit';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const widthCache = {}; // `${size}-${weight}` -> [w0..w9]

function Digit({ digit, height, size, weight, color, delay, width }) {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(y, {
      toValue: -digit * height,
      duration: 900,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE,
    }).start();
  }, [digit, height, delay, y]);
  return (
    <View style={{ height, width, overflow: 'hidden', alignItems: 'center' }}>
      <Animated.View style={{ transform: [{ translateY: y }], alignItems: 'center' }}>
        {DIGITS.map((d) => (
          <T key={d} weight={weight} size={size} color={color} style={{ height, lineHeight: height, textAlign: 'center' }}>{d}</T>
        ))}
      </Animated.View>
    </View>
  );
}

// Renders the ten digits off-screen once per font size to learn their widths
function useDigitWidths(size, weight) {
  const key = `${size}-${weight}`;
  const [widths, setWidths] = useState(widthCache[key] || null);
  const found = useRef({});
  const probe = widths ? null : (
    <View style={{ position: 'absolute', opacity: 0, flexDirection: 'row', left: 0, top: 0 }} pointerEvents="none">
      {DIGITS.map((d, i) => (
        <T
          key={d}
          weight={weight}
          size={size}
          onLayout={(e) => {
            found.current[i] = e.nativeEvent.layout.width;
            if (Object.keys(found.current).length === 10) {
              widthCache[key] = DIGITS.map((_, k) => Math.ceil(found.current[k]));
              setWidths(widthCache[key]);
            }
          }}
        >
          {d}
        </T>
      ))}
    </View>
  );
  return [widths, probe];
}

// value: number; decimals: how many decimals to show; group: add thousands commas
export default function RollingNumber({ value = 0, size = 26, weight = 'bold', color, decimals = 0, group = true, suffix, suffixSize, delay = 0 }) {
  const [widths, probe] = useDigitWidths(size, weight);
  const n = Number.isFinite(value) ? value : 0;
  let text = n.toFixed(decimals);
  if (group) {
    const [int, dec] = text.split('.');
    text = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (dec ? `.${dec}` : '');
  }
  const height = Math.round(size * 1.18);
  let digitIndex = 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end' }} accessible accessibilityLabel={`${text}${suffix ? ` ${suffix}` : ''}`}>
      {probe}
      {text.split('').map((ch, i) => {
        if (/\d/.test(ch)) {
          const d = digitIndex++;
          return (
            <Digit
              key={`${i}-${text.length}`}
              digit={Number(ch)} height={height} size={size} weight={weight} color={color}
              delay={delay + d * 70} width={widths ? widths[Number(ch)] : undefined}
            />
          );
        }
        return <T key={`${i}-${ch}`} weight={weight} size={size} color={color} style={{ height, lineHeight: height }}>{ch}</T>;
      })}
      {suffix ? (
        <T weight="medium" size={suffixSize || Math.round(size * 0.45)} color={color} style={{ marginLeft: 3, marginBottom: Math.round(size * 0.14) }}>{suffix}</T>
      ) : null}
    </View>
  );
}
