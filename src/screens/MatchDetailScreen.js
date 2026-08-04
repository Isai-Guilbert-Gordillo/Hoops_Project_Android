import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, fonts, RADIUS } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Screen from '../components/Screen';
import Badge from '../components/Badge';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';

export default function MatchDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const { user } = useAuth();
  const [match, setMatch] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setMatch(await api(`/api/matches/${id}`));
    } catch {}
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (!match) return null;

  const done = match.status === 'FINISHED';
  const stats = match.stats || [];

  const playerById = {};
  [...(match.homeTeam?.players || []), ...(match.awayTeam?.players || [])].forEach((p) => {
    playerById[p.id] = p;
  });

  const statsFor = (teamId) =>
    stats
      .filter((s) => playerById[s.playerId]?.teamId === teamId)
      .sort((a, b) => b.points - a.points);

  const canScore =
    user && (match.tournament?.organizerId === user.id || user.role === 'ADMIN');

  return (
    <Screen onRefresh={onRefresh} refreshing={refreshing}>
      <View style={styles.metaRow}>
        <Badge label={done ? 'Finalizado' : 'Programado'} tone={done ? 'ended' : 'live'} dot={!done} />
        <Text style={globalStyles.textSmall}>
          {match.stage} · {new Date(match.matchDate).toLocaleDateString()}
        </Text>
      </View>

      <View style={styles.board}>
        <View style={styles.side}>
          <Avatar name={match.homeTeam?.name} uri={match.homeTeam?.logoUrl} size={48} />
          <Text style={styles.sideName} numberOfLines={2}>{match.homeTeam?.name}</Text>
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.score}>{done ? match.homeScore : '—'}</Text>
          <Text style={styles.scoreSep}>:</Text>
          <Text style={styles.score}>{done ? match.awayScore : '—'}</Text>
        </View>

        <View style={styles.side}>
          <Avatar name={match.awayTeam?.name} uri={match.awayTeam?.logoUrl} size={48} />
          <Text style={styles.sideName} numberOfLines={2}>{match.awayTeam?.name}</Text>
        </View>
      </View>

      {canScore && !done && (
        <Button
          label="Abrir mesa de control"
          variant="submit"
          onPress={() => navigation.navigate('Scoreboard', { id: match.id })}
        />
      )}

      {stats.length === 0 ? (
        <EmptyState icon="clipboard-outline" message="Sin estadisticas capturadas" />
      ) : (
        <>
          <BoxScore
            title={match.homeTeam?.name}
            rows={statsFor(match.homeTeamId)}
            playerById={playerById}
          />
          <BoxScore
            title={match.awayTeam?.name}
            rows={statsFor(match.awayTeamId)}
            playerById={playerById}
          />
        </>
      )}
    </Screen>
  );
}

function BoxScore({ title, rows, playerById }) {
  if (rows.length === 0) return null;

  return (
    <View style={{ marginBottom: 20 }}>
      <Text style={globalStyles.sectionTitle}>{title}</Text>
      <View style={globalStyles.tableWrap}>
        <View style={globalStyles.tableHeader}>
          <Text style={[globalStyles.tableHeaderText, { flex: 1 }]}>Jugador</Text>
          <Text style={[globalStyles.tableHeaderText, styles.num]}>PTS</Text>
          <Text style={[globalStyles.tableHeaderText, styles.num]}>REB</Text>
          <Text style={[globalStyles.tableHeaderText, styles.num]}>AST</Text>
          <Text style={[globalStyles.tableHeaderText, styles.num]}>MIN</Text>
        </View>
        {rows.map((s) => (
          <View key={s.id} style={globalStyles.tableRow}>
            <Text style={[globalStyles.tableCell, { flex: 1 }]} numberOfLines={1}>
              {playerById[s.playerId]?.name || '—'}
            </Text>
            <Text style={[globalStyles.tableCell, styles.num, { color: colors.orange }]}>
              {s.points}
            </Text>
            <Text style={[globalStyles.tableCell, styles.num]}>{s.rebounds}</Text>
            <Text style={[globalStyles.tableCell, styles.num]}>{s.assists}</Text>
            <Text style={[globalStyles.tableCell, styles.num]}>{s.minutesPlayed}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  board: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    backgroundColor: colors.cardBg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: RADIUS,
    paddingVertical: 20,
    paddingHorizontal: 12,
    marginBottom: 18,
  },
  side: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  sideName: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.textMain,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  scoreBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingTop: 12,
  },
  score: {
    fontFamily: fonts.arcade,
    fontSize: 20,
    color: colors.orange,
  },
  scoreSep: {
    fontFamily: fonts.arcade,
    fontSize: 14,
    color: colors.textMuted,
    marginHorizontal: 6,
  },
  num: {
    width: 40,
    textAlign: 'center',
  },
});
