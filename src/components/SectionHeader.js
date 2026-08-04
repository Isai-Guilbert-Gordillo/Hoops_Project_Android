import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme/colors';

/**
 * Encabezado de lista nativo: etiqueta discreta + accion de texto al final,
 * en lugar del titulo de seccion con barra lateral que usa la web.
 */
export default function SectionHeader({ title, actionLabel, onAction }) {
  return (
    <View style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      {!!actionLabel && (
        <Pressable onPress={onAction} hitSlop={12}>
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 4,
  },
  title: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.orange,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  action: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: colors.cyan,
  },
});
