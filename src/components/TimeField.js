import React, { useState } from 'react';
import { View, Text, Pressable, Modal, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '../theme/colors';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 15, 30, 45];

function pad(n) { return n < 10 ? `0${n}` : `${n}`; }

// "18:30" -> etiqueta de 12h, que es como se lee un rol de juegos aqui.
export function label12h(hhmm) {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm || '');
  if (!m) return hhmm || '';
  const h = Number(m[1]);
  const suffix = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${suffix}`;
}

/**
 * Selector de hora solo con toques: rejilla de horas + cuartos de hora.
 * Guarda "HH:mm", que es el formato que valida el backend al generar el rol.
 */
export default function TimeField({ label, value, onChange, style }) {
  const [open, setOpen] = useState(false);
  const [h, setH] = useState(() => Number(value?.slice(0, 2) ?? 18));
  const [m, setM] = useState(() => Number(value?.slice(3, 5) ?? 0));

  function openPicker() {
    setH(Number(value?.slice(0, 2) ?? 18));
    setM(Number(value?.slice(3, 5) ?? 0));
    setOpen(true);
  }

  function confirm(nextH = h, nextM = m) {
    onChange(`${pad(nextH)}:${pad(nextM)}`);
    setOpen(false);
  }

  return (
    <>
      <Pressable style={[styles.wrap, style]} onPress={openPicker}>
        {!!label && <Text style={styles.label}>{label}</Text>}
        <View style={styles.row}>
          <Text style={[styles.value, !value && styles.placeholder]}>
            {value ? label12h(value) : 'Selecciona hora'}
          </Text>
          <Ionicons name="time-outline" size={20} color={colors.textMuted} />
        </View>
      </Pressable>

      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.preview}>{label12h(`${pad(h)}:${pad(m)}`)}</Text>

            <Text style={styles.group}>Hora</Text>
            <View style={styles.grid}>
              {HOURS.map((x) => (
                <Pressable
                  key={x}
                  onPress={() => setH(x)}
                  style={[styles.cell, x === h && styles.cellActive]}
                >
                  <Text style={[styles.cellText, x === h && styles.cellTextActive]}>
                    {pad(x)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.group}>Minutos</Text>
            <View style={styles.minRow}>
              {MINUTES.map((x) => (
                <Pressable
                  key={x}
                  onPress={() => setM(x)}
                  style={[styles.minCell, x === m && styles.cellActive]}
                >
                  <Text style={[styles.cellText, x === m && styles.cellTextActive]}>
                    :{pad(x)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable style={styles.confirm} onPress={() => confirm()}>
              <Text style={styles.confirmText}>Listo</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 12,
    marginBottom: 18,
  },
  label: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  value: { fontFamily: fonts.body, fontSize: 16, color: colors.textMain },
  placeholder: { color: colors.textDim },

  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 24,
  },
  sheet: {
    backgroundColor: colors.cardBg2,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  preview: {
    fontFamily: fonts.arcade,
    fontSize: 16,
    color: colors.orange,
    textAlign: 'center',
    marginBottom: 14,
  },
  group: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    color: colors.textDim,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 14 },
  cell: {
    width: `${100 / 6}%`,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  minRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  minCell: {
    flex: 1,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  cellActive: { backgroundColor: colors.orange, borderColor: colors.orange },
  cellText: { fontFamily: fonts.body, fontSize: 14, color: colors.textMain },
  cellTextActive: { fontFamily: fonts.bodyBold, color: '#fff' },
  confirm: {
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,106,0,0.16)',
    borderWidth: 1,
    borderColor: colors.orange,
  },
  confirmText: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.orange,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
