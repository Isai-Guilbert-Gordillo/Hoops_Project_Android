import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '../theme/colors';

// `icon` es un nombre de Ionicons (mismo vocabulario que tabs y menus).
export default function EmptyState({ icon = 'basketball-outline', message }) {
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={42} color={colors.textDim} />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 44,
    gap: 16,
  },
  message: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
});
