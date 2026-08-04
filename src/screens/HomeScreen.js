import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, fonts } from '../theme/colors';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Screen from '../components/Screen';
import Badge from '../components/Badge';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';
import ListItem from '../components/ListItem';
import SectionHeader from '../components/SectionHeader';
import Fab from '../components/Fab';

const STATUS = {
  open: { tone: 'open', label: 'Inscripciones' },
  live: { tone: 'live', label: 'En curso' },
  ended: { tone: 'ended', label: 'Finalizado' },
};

// Posicion serial: el slot destacado (primero) es el mas recordado,
// asi que va la liga mas accionable: en curso > inscripciones > finalizada.
const STATUS_RANK = { live: 0, open: 1, ended: 2 };

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const canCreate = user && (user.role === 'ORGANIZER' || user.role === 'ADMIN');
  const [tournaments, setTournaments] = useState([]);
  const [leaders, setLeaders] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [t, l] = await Promise.all([
        api('/api/tournaments'),
        api('/api/stats/leaders').catch(() => null),
      ]);
      setTournaments(
        [...t]
          .sort((a, b) => (STATUS_RANK[a.status] ?? 3) - (STATUS_RANK[b.status] ?? 3))
          .slice(0, 4)
      );
      setLeaders(l);
    } catch {}
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const topScorers = leaders?.topScorers?.slice(0, 3) ?? [];

  return (
    <Screen
      onRefresh={onRefresh}
      refreshing={refreshing}
      fab={
        <Fab
          accessibilityLabel={canCreate ? 'Nueva liga' : 'Nueva franquicia'}
          onPress={() =>
            navigation.navigate(canCreate ? 'CreateTournament' : 'CreateTeam')
          }
        />
      }
    >
      {/* Inicio de app: el contexto del usuario, no un argumento de venta. */}
      <Text style={styles.greeting}>
        Hola, <Text style={styles.greetingName}>{user?.firstName}</Text>
      </Text>

      <SectionHeader
        title="Ligas destacadas"
        actionLabel="Ver todas"
        onAction={() => navigation.navigate('LeaguesTab')}
      />

      {tournaments.length === 0 ? (
        <EmptyState icon="trophy-outline" message="Todavia no hay ligas publicadas" />
      ) : (
        tournaments.map((t, i) => {
          const s = STATUS[t.status] || STATUS.ended;
          return (
            <ListItem
              key={t.id}
              title={t.name}
              subtitle={`${t.category} · ${t.venue} · ${t.enrolledTeams ?? 0}/${t.maxTeams}`}
              avatarName={t.name}
              last={i === tournaments.length - 1}
              trailing={<Badge label={s.label} tone={s.tone} dot={t.status === 'live'} />}
              onPress={() => navigation.navigate('TournamentDetail', { id: t.id })}
            />
          );
        })
      )}

      {topScorers.length > 0 && (
        <>
          <SectionHeader
            title="Lideres de puntos"
            actionLabel="Ver tabla"
            onAction={() => navigation.navigate('Stats')}
          />
          {topScorers.map((p, i) => (
            <ListItem
              key={p.id}
              title={p.name}
              subtitle={p.teamName}
              last={i === topScorers.length - 1}
              leading={
                <View style={styles.rankWrap}>
                  <Text style={[styles.rank, i === 0 && { color: colors.gold }]}>
                    {i + 1}
                  </Text>
                  <Avatar name={p.teamName} size={40} />
                </View>
              }
              trailing={
                <Text style={[styles.ppg, i === 0 && { color: colors.gold }]}>
                  {p.ppg}
                </Text>
              }
              onPress={() => navigation.navigate('PlayerProfile', { id: p.id })}
            />
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  greeting: {
    fontFamily: fonts.body,
    fontSize: 20,
    color: colors.textMuted,
    marginBottom: 2,
  },
  greetingName: {
    fontFamily: fonts.bodyBold,
    color: colors.textMain,
  },
  rankWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rank: {
    fontFamily: fonts.arcade,
    fontSize: 11,
    color: colors.orange,
    width: 16,
  },
  ppg: {
    fontFamily: fonts.arcade,
    fontSize: 13,
    color: colors.cyan,
  },
});
