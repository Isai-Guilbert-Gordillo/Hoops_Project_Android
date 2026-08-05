import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme/colors';

// Equivalentes a .status-live / .status-open / .status-ended / .badge-* de la web:
// fondo al 10%, texto y borde del mismo color.
const TONES = {
  live: colors.cyan,
  open: colors.orange,
  ended: colors.textMuted,
  gold: colors.gold,
  pink: colors.pink,
  danger: colors.danger,
  green: colors.live,
};

function withAlpha(hex, alpha) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function Badge({ label, tone = 'open', dot = false, pill = false, style }) {
  const color = TONES[tone] || colors.orange;

  return (
    <View style={[
      styles.badge,
      pill && styles.pill,
      { borderColor: color, backgroundColor: withAlpha(color, 0.1) },
      style,
    ]}>
      {dot && <View style={[styles.dot, { backgroundColor: color }]} />}
      <Text style={[styles.text, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
  },
  // Forma de pildora, para superficies donde el badge flota sobre una tarjeta
  // en vez de alinearse con texto.
  pill: {
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  text: {
    fontFamily: fonts.bodyBold,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
