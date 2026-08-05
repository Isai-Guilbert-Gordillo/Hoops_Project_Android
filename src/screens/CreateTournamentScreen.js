import React, { useState, useRef } from 'react';
import {
  Text, ScrollView, KeyboardAvoidingView, Platform, Alert, StyleSheet,
} from 'react-native';

const notify = (title, msg, buttons) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${msg || ''}`);
    buttons?.find((b) => b.onPress)?.onPress?.();
    return;
  }
  Alert.alert(title, msg, buttons);
};
import { globalStyles } from '../theme/styles';
import { colors, fonts } from '../theme/colors';
import { api } from '../api/client';
import ScreenBg from '../components/ScreenBg';
import TextField from '../components/TextField';
import Button from '../components/Button';
import Chips from '../components/Chips';
import DatePickerField from '../components/DatePickerField';

const FORMAT_OPTIONS = [
  { key: '3x3', label: '3x3' },
  { key: '4x4', label: '4x4' },
  { key: '5x5', label: '5x5' },
];

export default function CreateTournamentScreen({ navigation }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('5x5');
  const [venue, setVenue] = useState('');
  const [maxTeams, setMaxTeams] = useState('8');
  const [startDate, setStartDate] = useState('');
  const [fee, setFee] = useState('0');
  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);

  async function handleCreate() {
    if (submitting.current) return; // el estado `loading` es async; el ref bloquea el doble-clic ya
    if (!name.trim() || !category.trim() || !venue.trim()) {
      notify('Faltan datos', 'Nombre, formato y sede son obligatorios.');
      return;
    }
    submitting.current = true;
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
      notify('Liga creada', 'Ya puedes inscribir franquicias.', [
        { text: 'Listo', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      notify('Error', err.message);
    } finally {
      submitting.current = false;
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

          <Text style={styles.fieldLabel}>Formato</Text>
          <Chips
            options={FORMAT_OPTIONS}
            value={category}
            onChange={setCategory}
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

          <DatePickerField
            label="Fecha de inicio"
            placeholder="Selecciona fecha"
            value={startDate}
            onChange={setStartDate}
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

const styles = StyleSheet.create({
  fieldLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
});
