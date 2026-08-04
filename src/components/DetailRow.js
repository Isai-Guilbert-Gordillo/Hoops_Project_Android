import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme/colors';

export default function DetailRow({ label, value, style }) {
  return (
    <View style={[styles.detailRow, style]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 7,
    gap: 12,
  },
  detailLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.textDim,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailValue: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: colors.textMain,
    flexShrink: 1,
    textAlign: 'right',
  },
});
