// Sheet that slides up from the bottom over a fading backdrop.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, View, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { NATIVE, T, Button } from './kit';

export default function BottomSheet({ visible, onClose, title, subtitle, children, closeLabel = 'Close' }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const v = useRef(new Animated.Value(0)).current;
  const H = Dimensions.get('window').height;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.spring(v, { toValue: 1, useNativeDriver: NATIVE, speed: 14, bounciness: 4 }).start();
    } else if (mounted) {
      Animated.timing(v, { toValue: 0, duration: 220, easing: Easing.in(Easing.quad), useNativeDriver: NATIVE })
        .start(() => setMounted(false));
    }
  }, [visible, mounted, v]);

  if (!mounted) return null;
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [H, 0] });

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,20,20,0.45)', opacity: v }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close sheet" />
      </Animated.View>
      <Animated.View style={[styles.sheet, { backgroundColor: colors.dark ? '#1B2427' : '#F5F2EA', paddingBottom: insets.bottom + 16, transform: [{ translateY }] }]}>
        <View style={[styles.handle, { backgroundColor: colors.track }]} />
        {title ? <T weight="bold" size={22}>{title}</T> : null}
        {subtitle ? <T size={13} color={colors.subtext} style={{ marginTop: 2, marginBottom: 14 }}>{subtitle}</T> : null}
        {children}
        <Button title={closeLabel} variant="ghost" onPress={onClose} style={{ marginTop: 14 }} />
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 20, paddingTop: 10,
    maxWidth: 560, width: '100%', alignSelf: 'center', maxHeight: '88%',
  },
  handle: { width: 42, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: 14 },
});
