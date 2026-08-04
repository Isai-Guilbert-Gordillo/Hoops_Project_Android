import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, fonts } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Screen from '../components/Screen';
import Badge from '../components/Badge';
import Avatar from '../components/Avatar';
import ListItem from '../components/ListItem';
import StatsRow from '../components/StatsRow';
import EmptyState from '../components/EmptyState';

const ROLE_LABEL = {
  PLAYER: 'Jugador',
  ORGANIZER: 'Organizador',
  ADMIN: 'Administrador',
};

const ROLE_TONE = { PLAYER: 'ended', ORGANIZER: 'open', ADMIN: 'pink' };

export default function ProfileScreen({ navigation }) {
  const { user } = useAuth();
  const [teams, setTeams] = useState([]);
  const [leagues, setLeagues] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [myTeams, allLeagues] = await Promise.all([
        api('/api/users/me/teams').catch(() => []),
        api('/api/tournaments').catch(() => []),
      ]);
      setTeams(myTeams);
      setLeagues(allLeagues.filter((t) => t.organizerId === user.id));
    } catch {}
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (!user) return null;

  return (
    <Screen onRefresh={onRefresh} refreshing={refreshing}>
      <View style={styles.header}>
        <Avatar name={user.firstName} size={84} />
        <Text style={styles.name}>{user.firstName} {user.lastName}</Text>
        <Text style={globalStyles.textMuted}>{user.email}</Text>
        <Badge label={ROLE_LABEL[user.role] || user.role} tone={ROLE_TONE[user.role] || 'ended'} />
      </View>

      <StatsRow
        items={[
          { value: teams.length, label: 'Franquicias', tone: 'orange' },
          { value: leagues.length, label: 'Ligas creadas', tone: 'cyan' },
        ]}
      />

      <Text style={globalStyles.sectionTitle}>Mis franquicias</Text>
      {teams.length === 0 ? (
        <EmptyState icon="shield-outline" message="Todavia no tienes franquicias" />
      ) : (
        teams.map((t, i) => (
          <ListItem
            key={t.id}
            title={t.name}
            subtitle={`${t._count?.players ?? 0} jugadores`}
            uri={t.logoUrl}
            avatarName={t.name}
            last={i === teams.length - 1}
            onPress={() => navigation.navigate('TeamProfile', { id: t.id })}
          />
        ))
      )}

      {leagues.length > 0 && (
        <>
          <Text style={globalStyles.sectionTitle}>Mis ligas</Text>
          {leagues.map((t, i) => (
            <ListItem
              key={t.id}
              title={t.name}
              subtitle={`${t.category} · ${t.venue}`}
              avatarName={t.name}
              last={i === leagues.length - 1}
              onPress={() => navigation.navigate('TournamentDetail', { id: t.id })}
            />
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginBottom: 24,
    gap: 9,
  },
  // Nombres de usuario en Outfit: la fuente pixel no tiene acentos ni ñ.
  name: {
    fontFamily: fonts.bodyBold,
    fontSize: 22,
    lineHeight: 28,
    color: colors.textMain,
    textTransform: 'uppercase',
    textAlign: 'center',
    letterSpacing: 0.5,
    marginTop: 4,
  },
});
