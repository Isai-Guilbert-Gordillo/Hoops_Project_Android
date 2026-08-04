import React, { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Screen from '../components/Screen';
import Chips from '../components/Chips';
import SearchInput from '../components/SearchInput';
import EmptyState from '../components/EmptyState';
import ListItem from '../components/ListItem';
import Fab from '../components/Fab';

export default function TeamsScreen({ navigation }) {
  const { user } = useAuth();
  const [teams, setTeams] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setTeams(await api('/api/teams'));
    } catch {}
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const options = [
    { key: 'all', label: 'Todas' },
    ...(user ? [{ key: 'mine', label: 'Mis equipos' }] : []),
  ];

  const filtered = teams.filter((t) => {
    const q = search.trim().toLowerCase();
    const hit = !q || t.name.toLowerCase().includes(q);
    if (!hit) return false;
    if (filter === 'mine') return t.captainId === user?.id;
    return true;
  });

  return (
    <Screen
      onRefresh={onRefresh}
      refreshing={refreshing}
      fab={
        user ? (
          <Fab
            accessibilityLabel="Nueva franquicia"
            onPress={() => navigation.navigate('CreateTeam')}
          />
        ) : null
      }
    >
      <SearchInput
        placeholder="Buscar equipo..."
        value={search}
        onChangeText={setSearch}
      />

      <Chips options={options} value={filter} onChange={setFilter} />

      {filtered.length === 0 ? (
        <EmptyState icon="basketball-outline" message="No se encontraron franquicias" />
      ) : (
        filtered.map((t, i) => {
          const players = t._count?.players ?? 0;
          const captain = t.captain
            ? `${t.captain.firstName} ${t.captain.lastName}`
            : 'Sin capitan';
          return (
            <ListItem
              key={t.id}
              title={t.name}
              subtitle={`${captain} · ${players} ${players === 1 ? 'jugador' : 'jugadores'}`}
              uri={t.logoUrl}
              avatarName={t.name}
              last={i === filtered.length - 1}
              onPress={() => navigation.navigate('TeamProfile', { id: t.id })}
            />
          );
        })
      )}
    </Screen>
  );
}
