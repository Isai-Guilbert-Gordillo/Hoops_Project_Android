import React, { useState, useRef } from 'react';
import {
  Text, ScrollView, KeyboardAvoidingView, Platform, Alert, StyleSheet,
} from 'react-native';
import { colors, fonts } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { api } from '../api/client';
import { MIN_PASSWORD_LENGTH as MIN_LENGTH } from '../constants';
import ScreenBg from '../components/ScreenBg';
import TextField from '../components/TextField';
import Button from '../components/Button';

export default function ChangePasswordScreen({ navigation }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const nextRef = useRef(null);
  const confirmRef = useRef(null);

  async function handleSave() {
    if (!current || !next || !confirm) {
      Alert.alert('Faltan datos', 'Completa los tres campos.');
      return;
    }
    if (next.length < MIN_LENGTH) {
      Alert.alert('Contrasena corta', `Usa al menos ${MIN_LENGTH} caracteres.`);
      return;
    }
    if (next !== confirm) {
      Alert.alert('No coinciden', 'La nueva contrasena y su confirmacion son distintas.');
      return;
    }
    setLoading(true);
    try {
      await api('/api/auth/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      Alert.alert('Listo', 'Tu contrasena fue actualizada.', [
        { text: 'Cerrar', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenBg>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={globalStyles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.intro}>
            Escribe tu contrasena actual y elige una nueva de al menos {MIN_LENGTH} caracteres.
          </Text>

          <TextField
            label="Contrasena actual"
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="next"
            onSubmitEditing={() => nextRef.current?.focus()}
            value={current}
            onChangeText={setCurrent}
          />

          <TextField
            ref={nextRef}
            label="Nueva contrasena"
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            onSubmitEditing={() => confirmRef.current?.focus()}
            value={next}
            onChangeText={setNext}
          />

          <TextField
            ref={confirmRef}
            label="Confirmar nueva"
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={handleSave}
            value={confirm}
            onChangeText={setConfirm}
          />

          <Button
            label={loading ? 'Guardando' : 'Cambiar contrasena'}
            variant="submit"
            loading={loading}
            onPress={handleSave}
            style={styles.submit}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBg>
  );
}

const styles = StyleSheet.create({
  intro: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textMuted,
    marginBottom: 26,
  },
  submit: {
    marginTop: 12,
  },
});
