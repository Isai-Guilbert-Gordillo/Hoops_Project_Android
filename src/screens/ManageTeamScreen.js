import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, Alert, Image,
  KeyboardAvoidingView, Platform, StyleSheet,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from '@react-navigation/native';
import { colors, fonts } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { api, apiUpload } from '../api/client';
import ScreenBg from '../components/ScreenBg';
import ListItem from '../components/ListItem';
import TextField from '../components/TextField';
import Button from '../components/Button';
import Chips from '../components/Chips';

const POSITIONS = ['Base', 'Escolta', 'Alero', 'Ala-Pivot', 'Pivot'].map(
  (p) => ({ key: p, label: p })
);

// ponytail: minimo de cancha (5 titulares); ajustar si el backend define otro cupo
const MIN_ROSTER = 5;

export default function ManageTeamScreen({ route }) {
  const { id } = route.params;
  const [team, setTeam] = useState(null);
  const [name, setName] = useState('');
  const [jersey, setJersey] = useState('');
  const [position, setPosition] = useState('');
  const [photo, setPhoto] = useState(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    try {
      setTeam(await api(`/api/teams/${id}`));
    } catch {}
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) setPhoto(result.assets[0]);
  }

  async function addPlayer() {
    if (!name.trim() || !jersey.trim() || !position.trim()) {
      Alert.alert('Faltan datos', 'Nombre, numero y posicion son obligatorios.');
      return;
    }
    setAdding(true);
    try {
      const form = new FormData();
      form.append('name', name.trim());
      form.append('jerseyNumber', jersey.trim());
      form.append('position', position.trim());
      if (photo) {
        const ext = (photo.uri.split('.').pop() || 'jpg').toLowerCase();
        form.append('photo', {
          uri: photo.uri,
          type: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
          name: `player.${ext}`,
        });
      }
      await apiUpload(`/api/teams/${id}/players`, form);
      setName(''); setJersey(''); setPosition(''); setPhoto(null);
      load();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setAdding(false);
    }
  }

  if (!team) return null;

  return (
    <ScreenBg>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={globalStyles.scrollContent}>
          <Text style={styles.teamTitle}>{team.name}</Text>

          <Text style={globalStyles.sectionTitle}>Agregar jugador</Text>

          <TouchableOpacity onPress={pickPhoto} style={styles.picker} activeOpacity={0.8}>
            {photo ? (
              <Image source={{ uri: photo.uri }} style={styles.photo} />
            ) : (
              <View style={styles.placeholder}>
                <Text style={styles.placeholderText}>+ Foto</Text>
              </View>
            )}
          </TouchableOpacity>

          <TextField
            label="Nombre"
            placeholder="Tomas Aguirre"
            value={name}
            onChangeText={setName}
          />

          <TextField
            label="Numero"
            placeholder="23"
            keyboardType="number-pad"
            value={jersey}
            onChangeText={setJersey}
          />

          <Text style={styles.fieldLabel}>Posicion</Text>
          <Chips options={POSITIONS} value={position} onChange={setPosition} />

          <Button
            label={adding ? 'Agregando' : 'Agregar al roster'}
            variant="submit"
            loading={adding}
            onPress={addPlayer}
            style={{ marginTop: 6 }}
          />

          <Text style={globalStyles.sectionTitle}>
            Roster ({team.players?.length ?? 0})
          </Text>

          {(() => {
            const count = team.players?.length ?? 0;
            const done = count >= MIN_ROSTER;
            return (
              <View style={styles.progress}>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.fill,
                      { width: `${Math.min(count / MIN_ROSTER, 1) * 100}%` },
                      done && { backgroundColor: colors.live },
                    ]}
                  />
                </View>
                <Text style={[styles.progressHint, done && { color: colors.live }]}>
                  {done
                    ? 'Roster listo para competir ✓'
                    : `Faltan ${MIN_ROSTER - count} para completar el quinteto`}
                </Text>
              </View>
            );
          })()}

          {(team.players || []).map((p, i) => (
            <ListItem
              key={p.id}
              title={p.name}
              subtitle={`#${p.jerseyNumber} · ${p.position}`}
              uri={p.photoUrl}
              avatarName={p.name}
              last={i === (team.players || []).length - 1}
            />
          ))}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBg>
  );
}

const styles = StyleSheet.create({
  // Nombre de equipo en Outfit: la fuente pixel no tiene acentos ni ñ.
  teamTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 25,
    lineHeight: 31,
    color: colors.textMain,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  fieldLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 10,
  },
  picker: {
    alignItems: 'center',
    marginBottom: 18,
  },
  photo: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  placeholder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontFamily: fonts.bodyBold,
    fontSize: 10,
    color: colors.cyan,
    textTransform: 'uppercase',
  },
  progress: {
    marginTop: -6,
    marginBottom: 16,
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    marginBottom: 8,
  },
  fill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.orange,
  },
  progressHint: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.gold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
