import React from 'react';
import { Image, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts } from '../theme/colors';

/**
 * Circulo con degradado naranja->rosa y la inicial, igual que las fichas de
 * franquicia y las tablas de lideres en la web. Si hay imagen, la usa.
 */
export default function Avatar({ name, uri, size = 44, style }) {
  const radius = { width: size, height: size, borderRadius: size / 2 };

  if (uri) {
    return <Image source={{ uri }} style={[radius, style]} />;
  }

  const initial = (name || '?').trim().charAt(0).toUpperCase();

  return (
    <LinearGradient
      colors={[colors.orange, colors.pink]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[radius, styles.center, style]}
    >
      <Text style={[styles.initial, { fontSize: size * 0.42 }]}>{initial}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Outfit y no la pixel: la inicial sale del nombre y puede ser Á, É o Ñ.
  initial: {
    fontFamily: fonts.bodyBold,
    color: '#fff',
  },
});
