// Illustrated banner for a skill type (used instead of photos):
// colour gradient, soft circles and a big faded icon.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { skillStyle } from '../theme/ThemeContext';

const shade = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (x) => Math.max(0, Math.min(255, x + amt));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
};

export default function SkillArt({ skill, style, iconSize = 120, children, radius = 22 }) {
  const s = skillStyle(skill);
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden' }, style]}>
      <LinearGradient colors={[shade(s.color, 40), s.color, shade(s.color, -55)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={[styles.circle, { width: iconSize * 1.6, height: iconSize * 1.6, borderRadius: iconSize, right: -iconSize * 0.35, top: -iconSize * 0.45 }]} />
      <View style={[styles.circle, { width: iconSize, height: iconSize, borderRadius: iconSize, left: -iconSize * 0.3, bottom: -iconSize * 0.45 }]} />
      <Ionicons name={s.icon} size={iconSize} color="rgba(255,255,255,0.28)" style={{ position: 'absolute', right: iconSize * 0.08, bottom: iconSize * 0.05, transform: [{ rotate: '-12deg' }] }} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.12)' },
});
