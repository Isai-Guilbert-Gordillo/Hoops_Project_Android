import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, Alert, StyleSheet, Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, fonts } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { api } from '../api/client';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import Badge from '../components/Badge';
import ListItem from '../components/ListItem';
import TextField from '../components/TextField';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import ActionSheet from '../components/ActionSheet';

const notify = (title, msg) =>
  Platform.OS === 'web' ? window.alert(`${title}\n\n${msg || ''}`) : Alert.alert(title, msg);

const PAYMENT_TONE = { PAID: 'green', PARTIAL: 'gold', PENDING: 'danger' };

export default function ManageEnrolledScreen({ route, navigation }) {
  const { id } = route.params;
  const [tournament, setTournament] = useState(null);
  const [teams, setTeams] = useState([]);
  const [allTeams, setAllTeams] = useState([]);
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState(null);
  const [amount, setAmount] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [t, all] = await Promise.all([
        api(`/api/tournaments/${id}`),
        api('/api/teams').catch(() => []),
      ]);
      setTournament(t);
      // tournament.enrollments trae la forma { id, team:{...}, amountPaid,
      // paymentStatus } — la misma que renderiza el detalle. El endpoint
      // /teams devuelve equipos planos (sin .team) y rompia el render.
      const list = Array.isArray(t?.enrollments) ? t.enrollments : [];
      setTeams(list);
      setAllTeams(Array.isArray(all) ? all : []);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function confirm(title, message, onConfirm) {
    if (Platform.OS === 'web') {
      if (window.confirm(`${title}\n\n${message}`)) onConfirm();
      return;
    }
    Alert.alert(title, message, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Continuar', onPress: onConfirm },
    ]);
  }

  async function run(path, okMessage) {
    try {
      await api(path, { method: 'POST' });
      notify('Listo', okMessage);
      load();
    } catch (err) {
      notify('Error', err.message);
    }
  }

  async function savePayment(enrollmentId) {
    const parsed = parseFloat(amount);
    if (Number.isNaN(parsed) || parsed < 0) {
      Alert.alert('Monto invalido', 'Escribe una cantidad valida.');
      return;
    }
    try {
      await api(`/api/enrollments/${enrollmentId}/payment`, {
        method: 'PUT',
        body: JSON.stringify({ amountPaid: parsed }),
      });
      setEditing(null);
      setAmount('');
      load();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  async function addTeam(teamId) {
    setPicking(false);
    try {
      await api(`/api/tournaments/${id}/enroll`, {
        method: 'POST',
        body: JSON.stringify({ teamId }),
      });
      load();
    } catch (err) {
      notify('Error', err.message);
    }
  }

  function removeTeam(enrollmentId, teamName) {
    Alert.alert('Quitar franquicia', `Sacar a ${teamName} de la liga?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Quitar',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/api/enrollments/${enrollmentId}`, { method: 'DELETE' });
            load();
          } catch (err) {
            Alert.alert('Error', err.message);
          }
        },
      },
    ]);
  }

  const fee = tournament?.inscriptionFee ?? 0;
  const enrolledIds = new Set(teams.map((e) => e.team?.id ?? e.teamId));
  const available = allTeams.filter((t) => !enrolledIds.has(t.id));
  const full = tournament && teams.length >= tournament.maxTeams;

  return (
    <Screen onRefresh={onRefresh} refreshing={refreshing}>
      <Text style={globalStyles.pageTitle}>Inscritos</Text>
      {tournament && (
        <Text style={globalStyles.pageSubtitle}>
          {tournament.name}
          {fee > 0 ? `  ·  Cuota $${fee}` : ''}
        </Text>
      )}

      <Button
        label="Calendario de juegos"
        variant="submit"
        onPress={() => navigation.navigate('Schedule', { id })}
      />
      <Button
        label="Generar playoffs"
        variant="outline"
        tone="gold"
        onPress={() =>
          confirm(
            'Generar playoffs',
            'Se armara el bracket con los mejores equipos.',
            () => run(`/api/tournaments/${id}/playoffs`, 'Playoffs generados.')
          )
        }
      />

      <Button
        label={full ? 'Liga llena' : 'Agregar franquicia'}
        variant="outline"
        tone="cyan"
        disabled={full || available.length === 0}
        onPress={() => setPicking(true)}
      />

      <Text style={globalStyles.sectionTitle}>Franquicias ({teams.length})</Text>

      {teams.length === 0 ? (
        <EmptyState icon="shield-outline" message="Nadie se ha inscrito todavia" />
      ) : (
        teams.map((e, i) => {
          const team = e.team ?? {};
          return (
          <View key={e.id} style={[styles.row, i === teams.length - 1 && styles.rowLast]}>
            <ListItem
              title={team.name ?? 'Franquicia'}
              subtitle={`Cap. ${team.captain?.firstName ?? ''} ${team.captain?.lastName ?? ''}`.trim()}
              uri={team.logoUrl}
              avatarName={team.name ?? '?'}
              last
              onPress={() => team.id && navigation.navigate('TeamProfile', { id: team.id })}
              trailing={
                <TouchableOpacity
                  onPress={() => removeTeam(e.id, team.name ?? 'la franquicia')}
                  hitSlop={16}
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar a ${team.name ?? 'franquicia'}`}
                >
                  <Ionicons name="close" size={20} color={colors.textDim} />
                </TouchableOpacity>
              }
            />

            {editing === e.id ? (
              <View style={styles.editor}>
                <TextField
                  label="Monto pagado"
                  placeholder="0"
                  keyboardType="decimal-pad"
                  value={amount}
                  onChangeText={setAmount}
                  autoFocus
                />
                <View style={styles.actions}>
                  <Button
                    label="Guardar"
                    variant="submit"
                    onPress={() => savePayment(e.id)}
                    style={styles.action}
                  />
                  <Button
                    label="Cancelar"
                    variant="outline"
                    tone="textMuted"
                    onPress={() => { setEditing(null); setAmount(''); }}
                    style={styles.action}
                  />
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={[globalStyles.spaceBetween, styles.payment]}
                onPress={() => { setEditing(e.id); setAmount(String(e.amountPaid ?? 0)); }}
              >
                <Text style={globalStyles.textSmall}>
                  Pagado ${e.amountPaid ?? 0}{fee > 0 ? ` de $${fee}` : ''}
                </Text>
                <Badge
                  label={e.paymentStatus ?? 'PENDING'}
                  tone={PAYMENT_TONE[e.paymentStatus] || 'ended'}
                />
              </TouchableOpacity>
            )}
          </View>
          );
        })
      )}

      <ActionSheet
        visible={picking}
        title="Agregar franquicia"
        subtitle={`${available.length} disponibles`}
        actions={available.map((t) => ({ key: t.id, label: t.name, icon: 'shield-outline' }))}
        onSelect={addTeam}
        onClose={() => setPicking(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.09)',
    paddingBottom: 12,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  payment: {
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
  editor: {
    paddingHorizontal: 4,
    paddingTop: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  action: {
    flex: 1,
    marginBottom: 0,
  },
});
