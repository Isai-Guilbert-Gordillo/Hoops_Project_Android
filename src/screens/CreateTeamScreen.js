import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  KeyboardAvoidingView, Platform, Alert, Image, StyleSheet,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { colors, fonts } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { apiUpload } from '../api/client';
import ScreenBg from '../components/ScreenBg';
import TextField from '../components/TextField';
import Button from '../components/Button';

export default function CreateTeamScreen({ navigation }) {
  const [name, setName] = useState('');
  const [logo, setLogo] = useState(null);
  const [loading, setLoading] = useState(false);

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) setLogo(result.assets[0]);
  }

  async function handleCreate() {
    if (!name.trim()) {
      Alert.alert('Falta el nombre', 'Escribe como se llama tu franquicia.');
      return;
    }
    setLoading(true);
    try {
      const form = new FormData();
      form.append('name', name.trim());
      if (logo) {
        const ext = (logo.uri.split('.').pop() || 'jpg').toLowerCase();
        form.append('logo', {
          uri: logo.uri,
          type: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
          name: `logo.${ext}`,
        });
      }
      await apiUpload('/api/teams', form);
      Alert.alert('Franquicia creada', 'Ya puedes agregar jugadores.', [
        { text: 'Listo', onPress: () => navigation.goBack() },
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
          <TouchableOpacity onPress={pickImage} style={styles.picker} activeOpacity={0.8}>
            {logo ? (
              <Image source={{ uri: logo.uri }} style={styles.logo} />
            ) : (
              <View style={styles.placeholder}>
                <Text style={styles.placeholderText}>+ Logo</Text>
              </View>
            )}
          </TouchableOpacity>

          <TextField
            label="Nombre"
            placeholder="Aguilas del Puente"
            value={name}
            onChangeText={setName}
          />

          <Button
            label={loading ? 'Creando' : 'Crear franquicia'}
            variant="submit"
            loading={loading}
            onPress={handleCreate}
            style={{ marginTop: 14 }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBg>
  );
}

const styles = StyleSheet.create({
  picker: {
    alignItems: 'center',
    marginBottom: 22,
  },
  logo: {
    width: 104,
    height: 104,
    borderRadius: 52,
  },
  placeholder: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.pink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    color: colors.pink,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
