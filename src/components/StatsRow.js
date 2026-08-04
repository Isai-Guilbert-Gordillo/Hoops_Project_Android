import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme/colors';

/**
 * Fila de cifras sin marco: el dato manda, no el contenedor. Sustituye a las
 * fichas con borde y degradado (patron de dashboard web).
 * items: [{ value, label, tone }]
 */
export default function StatsRow({ items, style }) {
  return (
    <View style={[styles.row, style]}>
      {items.map((item, i) => {
        const color = colors[item.tone] || colors.textMain;
        // La pixel solo tiene ASCII; texto libre cae a Outfit.
        const safeForPixel = /^[\x20-\x7E]*$/.test(String(item.value ?? ''));
        return (
          <View key={item.label} style={[styles.cell, i > 0 && styles.divider]}>
            <Text
              style={[safeForPixel ? styles.value : styles.valueText, { color }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {item.value}
            </Text>
            <Text style={styles.label} numberOfLines={1}>{item.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  divider: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: 'rgba(255,255,255,0.12)',
  },
  value: {
    fontFamily: fonts.arcade,
    fontSize: 17,
  },
  valueText: {
    fontFamily: fonts.bodyBold,
    fontSize: 21,
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
});
