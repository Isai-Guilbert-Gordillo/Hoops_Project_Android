import React from 'react';
import { View, Text, Modal, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '../theme/colors';

/**
 * Bottom sheet de Material 3 para acciones sobre un elemento.
 * Evita anidar Alerts (en Android el segundo dialogo se descarta si se abre
 * mientras el primero se cierra) y no tiene el limite de 3 botones.
 *
 * actions: [{ key, label, icon, destructive }]
 */
export default function ActionSheet({ visible, title, subtitle, actions = [], onSelect, onClose }) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose} />

      <View style={styles.sheet}>
        <View style={styles.handle} />

        {!!title && (
          <View style={styles.header}>
            <Text style={styles.title} numberOfLines={1}>{title}</Text>
            {!!subtitle && (
              <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
            )}
          </View>
        )}

        <ScrollView bounces={false}>
          {actions.map((a) => {
            const tint = a.destructive ? colors.danger : colors.textMain;
            return (
              <Pressable
                key={a.key}
                onPress={() => onSelect(a.key)}
                android_ripple={{ color: 'rgba(255,255,255,0.08)' }}
                style={({ pressed }) => [styles.action, pressed && styles.pressed]}
              >
                {!!a.icon && (
                  <Ionicons
                    name={a.icon}
                    size={21}
                    color={a.destructive ? colors.danger : colors.textMuted}
                  />
                )}
                <Text style={[styles.actionLabel, { color: tint }]}>{a.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '75%',
    backgroundColor: colors.cardBg2,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingBottom: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  handle: {
    alignSelf: 'center',
    width: 32,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginTop: 12,
    marginBottom: 8,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  title: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    color: colors.textMain,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 3,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    minHeight: 56,
    paddingHorizontal: 24,
  },
  pressed: {
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  actionLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 15,
  },
});
