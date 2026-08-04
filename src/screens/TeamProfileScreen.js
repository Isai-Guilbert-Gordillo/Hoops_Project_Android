import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert, Pressable } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Screen from '../components/Screen';
import Avatar from '../components/Avatar';
import ListItem from '../components/ListItem';
import StatsRow from '../components/StatsRow';
import EmptyState from '../components/EmptyState';
import Fab from '../components/Fab';

export default function TeamProfileScreen({ route, navigation }) {
  const { id } = route.params;
  const { user } = useAuth();
  const [team, setTeam] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setTeam(await api(`/api/teams/${id}`));
    } catch {}
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function confirmRemovePlayer(playerId, playerName) {
    Alert.alert('Quitar jugador', `Eliminar a ${playerName} del roster?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/api/players/${playerId}`, { method: 'DELETE' });
            load();
          } catch (err) {
            Alert.alert('Error', err.message);
          }
        },
      },
    ]);
  }

  if (!team) return null;

  const isOwner = user && (team.captainId === user.id || user.role === 'ADMIN');
  const players = team.players || [];
  const matches = [...(team.homeMatches || []), ...(team.awayMatches || [])]
    .sort((a, b) => new Date(b.matchDate) - new Date(a.matchDate));

  const finished = matches.filter((m) => m.status === 'FINISHED');
  const wins = finished.filter((m) => {
    const isHome = m.homeTeamId === team.id;
    return isHome ? m.homeScore > m.awayScore : m.awayScore > m.homeScore;
  }).length;

  const recent = matches.slice(0, 6);

  return (
    <Screen
      onRefresh={onRefresh}
      refreshing={refreshing}
      fab={
        isOwner ? (
          <Fab
            icon="person-add"
            accessibilityLabel="Gestionar roster"
            onPress={() => navigation.navigate('ManageTeam', { id: team.id })}
          />
        ) : null
      }
    >
      <View style={styles.header}>
        <Avatar name={team.name} uri={team.logoUrl} size={84} />
        <Text style={styles.name}>{team.name}</Text>
        <Text style={globalStyles.textMuted}>
          Capitan: {team.captain?.firstName} {team.captain?.lastName}
        </Text>
      </View>

      <StatsRow
        items={[
          { value: players.length, label: 'Jugadores', tone: 'orange' },
          { value: team.enrollments?.length ?? 0, label: 'Ligas', tone: 'cyan' },
          { value: `${wins}-${finished.length - wins}`, label: 'Record', tone: 'pink' },
        ]}
      />

      <Text style={globalStyles.sectionTitle}>Roster</Text>
      {players.length === 0 ? (
        <EmptyState icon="people-outline" message="Sin jugadores registrados" />
      ) : (
        players.map((p, i) => (
          <ListItem
            key={p.id}
            title={p.name}
            subtitle={`#${p.jerseyNumber} · ${p.position}`}
            uri={p.photoUrl}
            avatarName={p.name}
            last={i === players.length - 1}
            onPress={() => navigation.navigate('PlayerProfile', { id: p.id })}
            trailing={
              isOwner ? (
                <Pressable
                  onPress={() => confirmRemovePlayer(p.id, p.name)}
                  hitSlop={16}
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar a ${p.name}`}
                >
                  <Ionicons name="close" size={20} color={colors.textDim} />
                </Pressable>
              ) : null
            }
          />
        ))
      )}

      {recent.length > 0 && (
        <>
          <Text style={globalStyles.sectionTitle}>Partidos</Text>
          {recent.map((m, i) => {
            const isHome = m.homeTeamId === team.id;
            const opponent = isHome ? m.awayTeam?.name : m.homeTeam?.name;
            const own = isHome ? m.homeScore : m.awayScore;
            const other = isHome ? m.awayScore : m.homeScore;
            const done = m.status === 'FINISHED';
            const won = done && own > other;

            return (
              <ListItem
                key={m.id}
                title={`vs ${opponent || 'Por definir'}`}
                subtitle={`${m.tournament?.name} · ${new Date(m.matchDate).toLocaleDateString()}`}
                showAvatar={false}
                last={i === recent.length - 1}
                onPress={() => navigation.navigate('MatchDetail', { id: m.id })}
                trailing={
                  <Text style={[
                    styles.result,
                    { color: !done ? colors.textMuted : won ? colors.live : colors.danger },
                  ]}>
                    {done ? `${own} - ${other}` : 'Programado'}
                  </Text>
                }
              />
            );
          })}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginBottom: 24,
    gap: 10,
  },
  // Nombres de equipo en Outfit: la fuente pixel no tiene acentos ni ñ.
  name: {
    fontFamily: fonts.bodyBold,
    fontSize: 25,
    lineHeight: 31,
    color: colors.orange,
    textTransform: 'uppercase',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  result: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
  },
});
