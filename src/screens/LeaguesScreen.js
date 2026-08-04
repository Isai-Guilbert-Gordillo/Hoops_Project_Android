import React, { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Screen from '../components/Screen';
import Badge from '../components/Badge';
import Chips from '../components/Chips';
import SearchInput from '../components/SearchInput';
import EmptyState from '../components/EmptyState';
import ListItem from '../components/ListItem';
import Fab from '../components/Fab';

const STATUS = {
  open: { tone: 'open', label: 'Inscripciones' },
  live: { tone: 'live', label: 'En curso' },
  ended: { tone: 'ended', label: 'Finalizado' },
};

export default function LeaguesScreen({ navigation }) {
  const { user } = useAuth();
  const [tournaments, setTournaments] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setTournaments(await api('/api/tournaments'));
    } catch {}
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const canCreate = user && (user.role === 'ORGANIZER' || user.role === 'ADMIN');

  const options = [
    { key: 'all', label: 'Todas' },
    { key: 'open', label: 'Abiertas' },
    { key: 'live', label: 'En curso' },
    ...(user ? [{ key: 'mine', label: 'Mis ligas' }] : []),
  ];

  const filtered = tournaments.filter((t) => {
    const q = search.trim().toLowerCase();
    const hit = !q || t.name.toLowerCase().includes(q) || t.venue.toLowerCase().includes(q);
    if (!hit) return false;
    if (filter === 'mine') return t.organizerId === user?.id;
    if (filter === 'all') return true;
    return t.status === filter;
  });

  return (
    <Screen
      onRefresh={onRefresh}
      refreshing={refreshing}
      fab={
        canCreate ? (
          <Fab
            accessibilityLabel="Nueva liga"
            onPress={() => navigation.navigate('CreateTournament')}
          />
        ) : null
      }
    >
      <SearchInput
        placeholder="Buscar liga por nombre..."
        value={search}
        onChangeText={setSearch}
      />

      <Chips options={options} value={filter} onChange={setFilter} />

      {filtered.length === 0 ? (
        <EmptyState icon="trophy-outline" message="No se encontraron ligas" />
      ) : (
        filtered.map((t, i) => {
          const s = STATUS[t.status] || STATUS.ended;
          return (
            <ListItem
              key={t.id}
              title={t.name}
              subtitle={`${t.category} · ${t.venue} · ${t.enrolledTeams ?? 0}/${t.maxTeams}`}
              avatarName={t.name}
              last={i === filtered.length - 1}
              trailing={<Badge label={s.label} tone={s.tone} dot={t.status === 'live'} />}
              onPress={() => navigation.navigate('TournamentDetail', { id: t.id })}
            />
          );
        })
      )}
    </Screen>
  );
}
