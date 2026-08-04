import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme/colors';

/**
 * Atmosfera synthwave del body de la web: resplandor naranja arriba a la
 * izquierda, cyan arriba a la derecha y rosa subiendo desde el horizonte.
 * Los radial-gradient del CSS se aproximan con degradados lineales suaves.
 */
export default function ScreenBg({ children }) {
  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['rgba(255, 106, 0, 0.16)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.75, y: 0.55 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <LinearGradient
        colors={['rgba(0, 240, 255, 0.12)', 'transparent']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.25, y: 0.5 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <LinearGradient
        colors={['transparent', 'rgba(255, 46, 159, 0.18)']}
        start={{ x: 0.5, y: 0.55 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgDark,
  },
});
