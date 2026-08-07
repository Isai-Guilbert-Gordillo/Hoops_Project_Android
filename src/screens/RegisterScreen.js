import React, { useState, useRef } from 'react';
import {
  View, Text, ScrollView, KeyboardAvoidingView, Platform, StyleSheet, Alert,
} from 'react-native';
import { colors, fonts } from '../theme/colors';
import { MIN_PASSWORD_LENGTH } from '../constants';
import ScreenBg from '../components/ScreenBg';
import TextField from '../components/TextField';
import Button from '../components/Button';
import GoogleAuthButton from '../components/GoogleAuthButton';

export default function RegisterScreen({ navigation }) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const lastNameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  function handleRegister() {
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password) {
      Alert.alert('Faltan datos', 'Completa todos los campos.');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      Alert.alert('Contraseña corta', `Usa al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
      return;
    }
    // La cuenta se crea al final del onboarding (tras elegir el rol).
    navigation.navigate('Onboarding', {
      fields: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        password,
      },
    });
  }

  return (
    <ScreenBg>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>Crear cuenta</Text>
          <Text style={styles.subtitle}>
            Con una cuenta puedes inscribir equipos y seguir tus estadisticas.
          </Text>

          <TextField
            label="Nombre"
            placeholder="Tu nombre"
            autoComplete="name-given"
            textContentType="givenName"
            returnKeyType="next"
            onSubmitEditing={() => lastNameRef.current?.focus()}
            value={firstName}
            onChangeText={setFirstName}
          />

          <TextField
            ref={lastNameRef}
            label="Apellido"
            placeholder="Tu apellido"
            autoComplete="name-family"
            textContentType="familyName"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
            value={lastName}
            onChangeText={setLastName}
          />

          <TextField
            ref={emailRef}
            label="Correo"
            placeholder="tu@correo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            value={email}
            onChangeText={setEmail}
          />

          <TextField
            ref={passwordRef}
            label="Contraseña"
            placeholder={`Minimo ${MIN_PASSWORD_LENGTH} caracteres`}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={handleRegister}
            value={password}
            onChangeText={setPassword}
          />

          <Button
            label="Continuar"
            variant="submit"
            onPress={handleRegister}
            style={styles.submit}
          />
          <Button
            label="Ya tengo cuenta"
            variant="ghost"
            tone="textMuted"
            onPress={() => navigation.goBack()}
          />

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>o</Text>
            <View style={styles.line} />
          </View>

          <GoogleAuthButton />
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBg>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontFamily: fonts.arcade,
    fontSize: 16,
    lineHeight: 28,
    color: colors.textMain,
    textTransform: 'uppercase',
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
    marginTop: 12,
    marginBottom: 32,
  },
  submit: {
    marginTop: 14,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 10,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderSoft,
  },
  dividerText: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.textDim,
    textTransform: 'uppercase',
  },
});
