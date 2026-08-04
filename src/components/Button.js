import React from 'react';
import { Text, TouchableOpacity, StyleSheet, ActivityIndicator, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts } from '../theme/colors';

/**
 * variant "submit"  -> .btn-submit: degradado naranja->rosa, texto oscuro (accion principal)
 * variant "outline" -> .btn: transparente con borde de color (orange | cyan | pink | danger)
 * variant "ghost"   -> .btn-ghost: solo texto
 */
export default function Button({
  label,
  onPress,
  variant = 'outline',
  tone = 'orange',
  loading = false,
  disabled = false,
  style,
}) {
  const isDisabled = disabled || loading;
  const color = colors[tone] || colors.orange;

  if (variant === 'submit') {
    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={isDisabled}
        activeOpacity={0.85}
        style={[styles.shell, isDisabled && styles.disabled, style]}
      >
        <LinearGradient
          colors={[colors.orange, colors.pink]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.submitFill}
        >
          {loading ? (
            <ActivityIndicator color={colors.bgDarker} />
          ) : (
            <Text style={styles.submitText}>{label}</Text>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  if (variant === 'ghost') {
    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={isDisabled}
        activeOpacity={0.7}
        style={[styles.ghost, isDisabled && styles.disabled, style]}
      >
        <Text style={[styles.ghostText, { color }]}>{label}</Text>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
      style={[styles.outline, { borderColor: color }, isDisabled && styles.disabled, style]}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <Text style={[styles.outlineText, { color }]}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  // Forma de boton Material: totalmente redondeado, no rectangulo web.
  shell: {
    borderRadius: 28,
    overflow: 'hidden',
    marginBottom: 12,
  },
  submitFill: {
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: colors.bgDarker,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  outline: {
    borderWidth: 1,
    borderRadius: 28,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  outlineText: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  ghost: {
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 8,
  },
  ghostText: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  disabled: {
    opacity: 0.55,
  },
});
