import React, { useState } from 'react';
import {
  Text, ScrollView, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { globalStyles } from '../theme/styles';
import { api } from '../api/client';
import ScreenBg from '../components/ScreenBg';
import TextField from '../components/TextField';
import Button from '../components/Button';

export default function CreateTournamentScreen({ navigation }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [venue, setVenue] = useState('');
  const [maxTeams, setMaxTeams] = useState('8');
  const [startDate, setStartDate] = useState('');
  const [fee, setFee] = useState('0');
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    if (!name.trim() || !category.trim() || !venue.trim()) {
      Alert.alert('Faltan datos', 'Nombre, formato y sede son obligatorios.');
      return;
    }
    setLoading(true);
    try {
      const body = {
        name: name.trim(),
        category: category.trim(),
        venue: venue.trim(),
        maxTeams: parseInt(maxTeams, 10) || 8,
      };
      if (startDate.trim()) body.startDate = startDate.trim();
      const parsedFee = parseInt(fee, 10);
      if (parsedFee > 0) body.inscriptionFee = parsedFee;

      await api('/api/tournaments', { method: 'POST', body: JSON.stringify(body) });
      Alert.alert('Liga creada', 'Ya puedes inscribir franquicias.', [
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
          {/* Miller: 6 campos partidos en 2 chunks de 3 (identidad / configuracion) */}
          <Text style={globalStyles.sectionTitle}>Datos principales</Text>

          <TextField
            label="Nombre"
            placeholder="Liga Barrio Norte 2026"
            value={name}
            onChangeText={setName}
          />

          <TextField
            label="Formato"
            placeholder="5x5"
            value={category}
            onChangeText={setCategory}
          />

          <TextField
            label="Sede"
            placeholder="Deportivo Municipal Norte"
            value={venue}
            onChangeText={setVenue}
          />

          <Text style={globalStyles.sectionTitle}>Configuracion</Text>

          <TextField
            label="Cupos"
            placeholder="8"
            keyboardType="number-pad"
            value={maxTeams}
            onChangeText={setMaxTeams}
          />

          <TextField
            label="Fecha de inicio (AAAA-MM-DD)"
            placeholder="2026-09-01"
            value={startDate}
            onChangeText={setStartDate}
          />

          <TextField
            label="Cuota de inscripcion"
            placeholder="0"
            keyboardType="number-pad"
            value={fee}
            onChangeText={setFee}
          />

          <Button
            label={loading ? 'Creando' : 'Crear liga'}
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
