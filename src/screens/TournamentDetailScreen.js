import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert, Pressable, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, RADIUS } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Screen from '../components/Screen';
import Badge from '../components/Badge';
import Avatar from '../components/Avatar';
import Chips from '../components/Chips';
import Button from '../components/Button';
import ListItem from '../components/ListItem';
import StatsRow from '../components/StatsRow';
import EmptyState from '../components/EmptyState';

const TABS = [
  { key: 'franquicias', label: 'Franquicias' },
  { key: 'calendario', label: 'Calendario' },
  { key: 'posiciones', label: 'Posiciones' },
  { key: 'playoffs', label: 'Playoffs' },
];

const PLAYOFF_STAGES = ['CUARTOS', 'SEMIFINAL', 'FINAL'];

export default function TournamentDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const { user } = useAuth();
  const [tournament, setTournament] = useState(null);
  const [standings, setStandings] = useState([]);
  const [tab, setTab] = useState('franquicias');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [t, s] = await Promise.all([
        api(`/api/tournaments/${id}`),
        api(`/api/tournaments/${id}/standings`).catch(() => []),
      ]);
      // El detalle solo devuelve el organizador desde el despliegue que lo
      // incluyo; mientras tanto se saca del listado, que si lo trae.
      let organizer = t.organizer;
      if (!organizer) {
        const list = await api('/api/tournaments').catch(() => []);
        organizer = list.find?.((x) => x.id === id)?.organizer;
      }
      setTournament({ ...t, organizer });
      setStandings(s);
    } catch {}
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function handleEnroll() {
    try {
      const myTeams = await api('/api/users/me/teams');
      if (myTeams.length === 0) {
        Alert.alert('Sin franquicia', 'Primero crea un equipo para poder inscribirlo.');
        return;
      }
      if (myTeams.length === 1) {
        await api(`/api/tournaments/${id}/enroll`, {
          method: 'POST',
          body: JSON.stringify({ teamId: myTeams[0].id }),
        });
        Alert.alert('Inscrito', `${myTeams[0].name} quedo inscrito en la liga.`);
        load();
        return;
      }
      Alert.alert(
        'Elige franquicia',
        'Selecciona cual quieres inscribir.',
        [
          ...myTeams.slice(0, 3).map((t) => ({
            text: t.name,
            onPress: async () => {
              try {
                await api(`/api/tournaments/${id}/enroll`, {
                  method: 'POST',
                  body: JSON.stringify({ teamId: t.id }),
                });
                load();
              } catch (err) {
                Alert.alert('Error', err.message);
              }
            },
          })),
          { text: 'Cancelar', style: 'cancel' },
        ]
      );
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  async function handleDelete() {
    const msg = `Se borrara "${tournament.name}" con sus inscripciones y partidos. Esto no se puede deshacer.`;
    if (Platform.OS === 'web') {
      if (!window.confirm(msg)) return;
      await doDelete();
      return;
    }
    Alert.alert('Eliminar liga', msg, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: doDelete },
    ]);
  }

  async function doDelete() {
    try {
      await api(`/api/tournaments/${id}`, { method: 'DELETE' });
      navigation.goBack();
    } catch (err) {
      const alert = Platform.OS === 'web' ? window.alert : (m) => Alert.alert('Error', m);
      alert(err.message);
    }
  }

  if (!tournament) return null;

  const isOwner = !!tournament.isOrganizer;
  const canDelete = isOwner || user?.role === 'ADMIN';
  const canScore = canDelete; // mismo permiso que abre la mesa de control en el detalle del partido
  // El detalle solo trae al organizador desde el despliegue que lo incluyo; si
  // falta, la fila no se pinta en vez de quedar en blanco.
  const organizerName = [tournament.organizer?.firstName, tournament.organizer?.lastName]
    .filter(Boolean).join(' ');
  const matches = tournament.matches || [];
  const regular = matches.filter((m) => m.stage === 'REGULAR');
  const playoffs = matches.filter((m) => m.stage !== 'REGULAR');
  const final = playoffs.find((m) => m.stage === 'FINAL' && m.status === 'FINISHED');
  const champion = final
    ? (final.homeScore > final.awayScore ? final.homeTeam : final.awayTeam)
    : null;

  return (
    <Screen onRefresh={onRefresh} refreshing={refreshing}>
      <Text style={styles.title}>{tournament.name}</Text>

      <StatsRow
        items={[
          { value: tournament.category, label: 'Formato', tone: 'orange' },
          {
            value: `${tournament.enrollments?.length ?? 0}/${tournament.maxTeams}`,
            label: 'Franquicias',
            tone: 'cyan',
          },
          { value: matches.length, label: 'Partidos', tone: 'pink' },
        ]}
        style={{ marginBottom: 20 }}
      />

      <View style={styles.info}>
        <Row label="Sede" value={tournament.venue} />
        {!!organizerName && <Row label="Organizador" value={organizerName} />}
        {tournament.startDate && (
          <Row label="Inicio" value={new Date(tournament.startDate).toLocaleDateString()} />
        )}
        {tournament.inscriptionFee > 0 && (
          <Row label="Inscripcion" value={`$${tournament.inscriptionFee}`} />
        )}
      </View>

      {user && !isOwner && (
        <Button label="Inscribir mi franquicia" variant="submit" onPress={handleEnroll} />
      )}
      {isOwner && (
        <Button
          label="Gestionar inscritos"
          variant="outline"
          tone="gold"
          onPress={() => navigation.navigate('ManageEnrolled', { id: tournament.id })}
        />
      )}
      {canDelete && (
        <Button
          label="Eliminar liga"
          variant="outline"
          tone="danger"
          onPress={handleDelete}
        />
      )}

      <Chips options={TABS} value={tab} onChange={setTab} showCheck={false} style={{ marginTop: 18 }} />

      {tab === 'franquicias' && (
        (tournament.enrollments || []).length === 0 ? (
          <EmptyState icon="shield-outline" message="Aun no hay franquicias inscritas" />
        ) : (
          (tournament.enrollments || []).map((e, i) => (
            <ListItem
              key={e.id}
              title={e.team.name}
              subtitle={`Cap. ${e.team.captain?.firstName ?? ''} ${e.team.captain?.lastName ?? ''}`.trim()}
              uri={e.team.logoUrl}
              avatarName={e.team.name}
              last={i === (tournament.enrollments || []).length - 1}
              onPress={() => navigation.navigate('TeamProfile', { id: e.team.id })}
            />
          ))
        )
      )}

      {tab === 'calendario' && (
        regular.length === 0 ? (
          <EmptyState icon="calendar-outline" message="El calendario aun no se ha generado" />
        ) : (
          regular.map((m) => (
            <MatchRow key={m.id} match={m} navigation={navigation} canScore={canScore} />
          ))
        )
      )}

      {tab === 'posiciones' && (
        standings.length === 0 ? (
          <EmptyState icon="stats-chart-outline" message="La tabla se llena conforme se juegan partidos" />
        ) : (
          <View style={globalStyles.tableWrap}>
            <View style={globalStyles.tableHeader}>
              <Text style={[globalStyles.tableHeaderText, { width: 22 }]}>#</Text>
              <Text style={[globalStyles.tableHeaderText, { flex: 1 }]}>Equipo</Text>
              <Text style={[globalStyles.tableHeaderText, styles.num]}>PJ</Text>
              <Text style={[globalStyles.tableHeaderText, styles.num]}>G</Text>
              <Text style={[globalStyles.tableHeaderText, styles.num]}>P</Text>
              <Text style={[globalStyles.tableHeaderText, styles.numWide]}>DIF</Text>
            </View>
            {standings.map((s, i) => (
              <View key={s.teamId} style={globalStyles.tableRow}>
                <Text style={[styles.rankCell, i < 3 && { color: colors.gold }]}>{i + 1}</Text>
                <Text style={[globalStyles.tableCell, { flex: 1 }]} numberOfLines={1}>
                  {s.teamName}
                </Text>
                <Text style={[globalStyles.tableCell, styles.num]}>{s.pj}</Text>
                <Text style={[globalStyles.tableCell, styles.num, { color: colors.live }]}>{s.g}</Text>
                <Text style={[globalStyles.tableCell, styles.num, { color: colors.danger }]}>{s.p}</Text>
                <Text style={[
                  globalStyles.tableCell, styles.numWide,
                  { color: s.diff > 0 ? colors.live : s.diff < 0 ? colors.danger : colors.textMuted },
                ]}>
                  {s.diff > 0 ? '+' : ''}{s.diff}
                </Text>
              </View>
            ))}
          </View>
        )
      )}

      {tab === 'playoffs' && (
        playoffs.length === 0 ? (
          <EmptyState icon="trophy-outline" message="Los playoffs aun no se han generado" />
        ) : (
          <>
            {champion && (
              <View style={styles.championBox}>
                <Text style={styles.championLabel}>Campeon</Text>
                <Avatar name={champion.name} uri={champion.logoUrl} size={54} />
                <Text style={styles.championName}>{champion.name}</Text>
                <Text style={globalStyles.textSmall}>
                  Gano la final {Math.max(final.homeScore, final.awayScore)}-
                  {Math.min(final.homeScore, final.awayScore)}
                </Text>
              </View>
            )}
            {PLAYOFF_STAGES.map((stage) => {
              const list = playoffs.filter((m) => m.stage === stage);
              if (list.length === 0) return null;
              return (
                <View key={stage}>
                  <Text style={globalStyles.sectionTitle}>
                    {stage === 'FINAL' ? 'Gran Final' : stage}
                  </Text>
                  {list.map((m) => (
                    <MatchRow key={m.id} match={m} navigation={navigation} canScore={canScore} />
                  ))}
                </View>
              );
            })}
          </>
        )
      )}
    </Screen>
  );
}

function MatchRow({ match, navigation, canScore }) {
  const done = match.status === 'FINISHED';
  const homeWon = done && match.homeScore > match.awayScore;
  const awayWon = done && match.awayScore > match.homeScore;
  const showPlay = canScore && !done;

  return (
    <Pressable
      onPress={() => navigation.navigate(
        showPlay ? 'Scoreboard' : 'MatchDetail', { id: match.id }
      )}
      android_ripple={{ color: 'rgba(255, 106, 0, 0.15)' }}
      style={({ pressed }) => [styles.matchRow, pressed && styles.matchPressed]}
    >
      <View style={globalStyles.spaceBetween}>
        <Badge label={done ? 'Finalizado' : 'Programado'} tone={done ? 'ended' : 'live'} />
        <Text style={globalStyles.textSmall}>
          {new Date(match.matchDate).toLocaleDateString()}
        </Text>
      </View>

      <View style={styles.matchTeamsRow}>
        <View style={styles.matchTeams}>
          <Text style={[styles.matchTeam, homeWon && styles.matchWinner]} numberOfLines={1}>
            {match.homeTeam?.name || 'Por definir'}
          </Text>
          <Text style={styles.matchScore}>
            {done ? `${match.homeScore} - ${match.awayScore}` : 'vs'}
          </Text>
          <Text style={[styles.matchTeam, styles.matchTeamRight, awayWon && styles.matchWinner]} numberOfLines={1}>
            {match.awayTeam?.name || 'Por definir'}
          </Text>
        </View>

        {showPlay && (
          <View style={styles.playBtn}>
            <Ionicons name="play" size={16} color={colors.live} />
          </View>
        )}
      </View>
    </Pressable>
  );
}

function Row({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Nombres de liga en Outfit: la fuente pixel no tiene acentos ni ñ.
  title: {
    fontFamily: fonts.bodyBold,
    fontSize: 25,
    lineHeight: 31,
    color: colors.textMain,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 18,
  },
  info: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 14,
    marginBottom: 20,
  },
  matchRow: {
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.09)',
  },
  matchPressed: {
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 7,
    gap: 12,
  },
  detailLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.textDim,
    textTransform: 'uppercase',
  },
  detailValue: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: colors.textMain,
    flexShrink: 1,
    textAlign: 'right',
  },
  num: { width: 30, textAlign: 'center' },
  numWide: { width: 42, textAlign: 'center' },
  rankCell: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.textMuted,
    width: 22,
  },
  matchTeamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  matchTeams: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  playBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.live,
    backgroundColor: 'rgba(43,229,166,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchTeam: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: colors.textMuted,
    flex: 1,
  },
  matchTeamRight: {
    textAlign: 'right',
  },
  matchWinner: {
    color: colors.cyan,
    fontFamily: fonts.bodyBold,
  },
  matchScore: {
    fontFamily: fonts.arcade,
    fontSize: 12,
    color: colors.orange,
    marginHorizontal: 10,
  },
  championBox: {
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: RADIUS,
    backgroundColor: 'rgba(255, 215, 0, 0.07)',
    paddingVertical: 22,
    paddingHorizontal: 16,
    marginBottom: 18,
    gap: 10,
  },
  championLabel: {
    fontFamily: fonts.arcade,
    fontSize: 10,
    color: colors.gold,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  championName: {
    fontFamily: fonts.bodyBold,
    fontSize: 19,
    color: colors.textMain,
    textTransform: 'uppercase',
  },
});
