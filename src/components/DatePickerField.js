import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, Modal, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '../theme/colors';
import { toISO, parseISO } from '../lib/schedule';

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const WEEK = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export default function DatePickerField({ label, value, onChange, placeholder }) {
  const [open, setOpen] = useState(false);
  const selected = parseISO(value);
  const today = new Date();
  const [cursor, setCursor] = useState(selected || today);

  const grid = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    // lunes = 0
    const lead = (first.getDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7) cells.push(null);
    return cells;
  }, [cursor]);

  function shiftMonth(delta) {
    setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1));
  }
  function pick(day) {
    const d = new Date(cursor.getFullYear(), cursor.getMonth(), day);
    onChange(toISO(d));
    setOpen(false);
  }

  const displayText = value || placeholder || 'Selecciona fecha';
  const isPlaceholder = !value;
  const isToday = (d) =>
    d && cursor.getFullYear() === today.getFullYear()
      && cursor.getMonth() === today.getMonth()
      && d === today.getDate();
  const isSelected = (d) =>
    d && selected
      && cursor.getFullYear() === selected.getFullYear()
      && cursor.getMonth() === selected.getMonth()
      && d === selected.getDate();

  return (
    <>
      <Pressable style={styles.wrap} onPress={() => setOpen(true)}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.row}>
          <Text style={[styles.value, isPlaceholder && styles.placeholder]}>
            {displayText}
          </Text>
          <Ionicons name="calendar-outline" size={20} color={colors.textMuted} />
          
        </View>
      </Pressable>

      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.header}>
              <Pressable onPress={() => shiftMonth(-1)} hitSlop={12} style={styles.navBtn}>
                <Ionicons name="chevron-back" size={22} color={colors.textMain} />
              </Pressable>
              <Text style={styles.title}>
                {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
              </Text>
              <Pressable onPress={() => shiftMonth(1)} hitSlop={12} style={styles.navBtn}>
                <Ionicons name="chevron-forward" size={22} color={colors.textMain} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEK.map((w, i) => (
                <Text key={i} style={styles.weekLabel}>{w}</Text>
              ))}
            </View>

            <View style={styles.grid}>
              {grid.map((d, i) => (
                <Pressable
                  key={i}
                  disabled={!d}
                  onPress={() => pick(d)}
                  style={[
                    styles.cell,
                    isSelected(d) && styles.cellSelected,
                    !isSelected(d) && isToday(d) && styles.cellToday,
                  ]}
                >
                  <Text style={[
                    styles.cellText,
                    isSelected(d) && styles.cellTextSelected,
                    !d && styles.cellEmpty,
                  ]}>
                    {d || ''}
                  </Text>
                </Pressable>
              ))}
            </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: colors.textMain,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  navBtn: { padding: 6 },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    color: colors.textDim,
    letterSpacing: 1,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
  cellSelected: { backgroundColor: colors.orange },
  cellToday: { borderWidth: 1, borderColor: colors.orange },
  cellText: { fontFamily: fonts.body, fontSize: 14, color: colors.textMain },
  cellTextSelected: { fontFamily: fonts.bodyBold, color: '#fff' },
  cellEmpty: { color: 'transparent' },
});
