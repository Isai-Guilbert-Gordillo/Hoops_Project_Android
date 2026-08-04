import React, { useState, forwardRef } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '../theme/colors';

/**
 * Campo de texto "filled" de Material 3: superficie tenue, esquinas superiores
 * redondeadas y subrayado que se enciende al enfocar. La etiqueta vive dentro
 * del campo, no encima en mayusculas (eso es patron de formulario web).
 */
const TextField = forwardRef(function TextField(
  { label, secureTextEntry, style, ...props },
  ref
) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!secureTextEntry);

  return (
    <View style={[styles.wrap, focused && styles.wrapFocused, style]}>
      <Text style={[styles.label, focused && styles.labelFocused]}>{label}</Text>

      <View style={styles.inputRow}>
        <TextInput
          ref={ref}
          style={styles.input}
          placeholderTextColor={colors.textDim}
          secureTextEntry={hidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...props}
        />

        {secureTextEntry && (
          <Pressable
            onPress={() => setHidden((v) => !v)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar contrasena' : 'Ocultar contrasena'}
          >
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color={colors.textMuted}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
});

export default TextField;

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 6,
    marginBottom: 18,
  },
  wrapFocused: {
    borderBottomWidth: 2,
    borderBottomColor: colors.orange,
    paddingBottom: 5, // compensa el borde extra para que no salte
  },
  label: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.textMuted,
  },
  labelFocused: {
    color: colors.orange,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.textMain,
    paddingVertical: 6,
  },
});
