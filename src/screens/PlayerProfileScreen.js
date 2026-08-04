import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, fonts } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { api } from '../api/client';
import Screen from '../components/Screen';
import Avatar from '../components/Avatar';
import StatsRow from '../components/StatsRow';
import EmptyState from '../components/EmptyState';

export default function PlayerProfileScreen({ route }) {
  const { id } = route.params;
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api(`/api/players/${id}`));
    } catch {}
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (!data) return null;

  const player = data.player;
  const avg = data.averages || {};
  const games = player.stats || [];

  return (
    <Screen onRefresh={onRefresh} refreshing={refreshing}>
      <View style={styles.header}>
        <Avatar name={player.name} uri={player.photoUrl} size={90} />
        <Text style={styles.name}>{player.name}</Text>
        <Text style={globalStyles.textMuted}>
          #{player.jerseyNumber} · {player.position}
        </Text>
        <Text style={styles.team}>{player.team?.name}</Text>
      </View>

      <StatsRow
        items={[
          { value: avg.ppg ?? '0.0', label: 'PPG', tone: 'orange' },
          { value: avg.rpg ?? '0.0', label: 'RPG', tone: 'cyan' },
          { value: avg.apg ?? '0.0', label: 'APG', tone: 'pink' },
          { value: games.length, label: 'PJ', tone: 'gold' },
        ]}
        style={{ marginBottom: 20 }}
      />

      <Text style={globalStyles.sectionTitle}>Registro de partidos</Text>

      {games.length === 0 ? (
        <EmptyState icon="stats-chart-outline" message="Sin partidos jugados" />
      ) : (
        <View style={globalStyles.tableWrap}>
          <View style={globalStyles.tableHeader}>
            <Text style={[globalStyles.tableHeaderText, { flex: 1 }]}>Rival</Text>
            <Text style={[globalStyles.tableHeaderText, styles.num]}>PTS</Text>
            <Text style={[globalStyles.tableHeaderText, styles.num]}>REB</Text>
            <Text style={[globalStyles.tableHeaderText, styles.num]}>AST</Text>
            <Text style={[globalStyles.tableHeaderText, styles.num]}>MIN</Text>
          </View>
          {games.map((g) => {
            const m = g.match || {};
            const isHome = m.homeTeamId === player.teamId;
            const opponent = isHome ? m.awayTeam?.name : m.homeTeam?.name;
            return (
              <View key={g.id} style={globalStyles.tableRow}>
                <Text style={[globalStyles.tableCell, { flex: 1 }]} numberOfLines={1}>
                  {opponent || '—'}
                </Text>
                <Text style={[globalStyles.tableCell, styles.num, { color: colors.orange }]}>
                  {g.points}
                </Text>
                <Text style={[globalStyles.tableCell, styles.num]}>{g.rebounds}</Text>
                <Text style={[globalStyles.tableCell, styles.num]}>{g.assists}</Text>
                <Text style={[globalStyles.tableCell, styles.num]}>{g.minutesPlayed}</Text>
              </View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginBottom: 22,
    gap: 8,
  },
  // Nombres de jugador en Outfit: la fuente pixel no tiene acentos ni ñ.
  name: {
    fontFamily: fonts.bodyBold,
    fontSize: 23,
    lineHeight: 29,
    color: colors.textMain,
    textTransform: 'uppercase',
    textAlign: 'center',
    letterSpacing: 0.5,
    marginTop: 4,
  },
  team: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.orange,
    textTransform: 'uppercase',
  },
  num: {
    width: 42,
    textAlign: 'center',
  },
});
