import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme/colors';
import Avatar from './Avatar';

/**
 * Fila de lista estilo Material (no tarjeta web): alto minimo de 72dp,
 * avatar guia, titulo + linea de apoyo, y ripple nativo al tocar.
 * La identidad synthwave vive en el color del titulo, no en un contenedor.
 */
export default function ListItem({
  title,
  subtitle,
  uri,
  avatarName,
  showAvatar = true,
  leading,
  trailing,
  onPress,
  last = false,
  titleColor,
}) {
  return (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: 'rgba(255, 106, 0, 0.15)' }}
      style={({ pressed }) => [
        styles.row,
        !last && styles.divider,
        pressed && styles.pressed,
      ]}
    >
      {leading}
      {showAvatar && !leading && (
        <Avatar name={avatarName || title} uri={uri} size={44} />
      )}

      <View style={styles.body}>
        <Text
          style={[styles.title, titleColor && { color: titleColor }]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {!!subtitle && (
          <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
        )}
      </View>

      {trailing}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 72,
    paddingVertical: 12,
    paddingHorizontal: 4,
    gap: 14,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.09)',
  },
  pressed: {
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  body: {
    flex: 1,
    gap: 3,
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
  },
});
