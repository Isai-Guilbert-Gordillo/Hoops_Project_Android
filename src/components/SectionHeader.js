import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '../theme/colors';

/**
 * Encabezado de lista nativo: etiqueta discreta + accion de texto al final,
 * en lugar del titulo de seccion con barra lateral que usa la web.
 * `icon` (nombre de Ionicons) da un ancla visual a secciones que compiten por
 * la atencion en una pantalla larga; sin el, el encabezado queda igual que antes.
 */
export default function SectionHeader({ title, icon, actionLabel, onAction }) {
  return (
    <View style={styles.row}>
      <View style={styles.titleGroup}>
        {!!icon && <Ionicons name={icon} size={16} color={colors.orange} />}
        <Text style={styles.title}>{title}</Text>
      </View>

      {!!actionLabel && (
        <Pressable onPress={onAction} hitSlop={12} style={styles.actionGroup}>
          <Text style={styles.action}>{actionLabel}</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.cyan} />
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
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  title: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.orange,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  action: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: colors.cyan,
  },
});
