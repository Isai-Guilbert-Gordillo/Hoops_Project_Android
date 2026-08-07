import React, { useState, useRef } from 'react';
import {
  View, Text, ScrollView, KeyboardAvoidingView, Platform, StyleSheet, Alert,
} from 'react-native';
import { colors, fonts } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import ScreenBg from '../components/ScreenBg';
import TextField from '../components/TextField';
import Button from '../components/Button';
import GoogleAuthButton from '../components/GoogleAuthButton';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const passwordRef = useRef(null);

  async function handleLogin() {
    if (!email.trim() || !password) {
      Alert.alert('Faltan datos', 'Completa correo y contraseña.');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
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
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.logo}>RETRO HOOPS</Text>
          <Text style={styles.subtitle}>Entra para gestionar tus ligas</Text>

          <TextField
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
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={handleLogin}
            value={password}
            onChangeText={setPassword}
          />

          <Button
            label={loading ? 'Entrando' : 'Entrar'}
            variant="submit"
            loading={loading}
            onPress={handleLogin}
            style={styles.submit}
          />
          <Button
            label="Crear cuenta"
            variant="outline"
            tone="cyan"
            onPress={() => navigation.navigate('Register')}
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
  logo: {
    fontFamily: fonts.arcade,
    fontSize: 20,
    color: colors.orange,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 240, 255, 0.5)',
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 0,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 36,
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
