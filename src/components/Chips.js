import React from 'react';
import { ScrollView, Pressable, Text, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme/colors';

/**
 * Filter chips de Material 3: sin relleno cuando estan inactivos (solo
 * contorno), y con relleno tonal de la marca + palomita al seleccionar.
 * El area tactil llega a 48dp con hitSlop sin engordar el chip.
 *
 * Si `value` es un array el chip pasa a seleccion multiple y `onChange`
 * recibe el array ya alternado.
 */
export default function Chips({ options, value, onChange, style, showCheck = true }) {
  const multi = Array.isArray(value);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.rowContent}
      style={[styles.row, style]}
    >
      {options.map((opt) => {
        const active = multi ? value.includes(opt.key) : opt.key === value;
        return (
          <Pressable
            key={opt.key}
            onPress={() =>
              onChange(
                multi
                  ? (active ? value.filter((v) => v !== opt.key) : [...value, opt.key])
                  : opt.key
              )
            }
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            android_ripple={{ color: 'rgba(255, 106, 0, 0.18)' }}
            hitSlop={{ top: 8, bottom: 8 }}
            style={[styles.chip, active && styles.chipActive]}
          >
            {active && showCheck && <Text style={styles.check}>✓</Text>}
            <Text style={[styles.text, active && styles.textActive]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    marginBottom: 18,
  },
  rowContent: {
    gap: 8,
    paddingRight: 8,
    paddingVertical: 1,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    backgroundColor: 'transparent',
    overflow: 'hidden', // recorta el ripple al radio
  },
  chipActive: {
    borderColor: colors.orange,
    backgroundColor: 'rgba(255, 106, 0, 0.16)',
  },
  check: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.orange,
  },
  text: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: colors.textMuted,
    letterSpacing: 0.3,
  },
  textActive: {
    fontFamily: fonts.bodyBold,
    color: colors.orange,
  },
});
