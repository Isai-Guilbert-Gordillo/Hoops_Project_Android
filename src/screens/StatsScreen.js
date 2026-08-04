import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, fonts } from '../theme/colors';
import { api } from '../api/client';
import Screen from '../components/Screen';
import Avatar from '../components/Avatar';
import Chips from '../components/Chips';
import ListItem from '../components/ListItem';
import EmptyState from '../components/EmptyState';

const CATEGORIES = [
  { key: 'topScorers', label: 'Puntos', unit: 'PPG', field: 'ppg' },
  { key: 'topRebounders', label: 'Rebotes', unit: 'RPG', field: 'rpg' },
  { key: 'topAssists', label: 'Asistencias', unit: 'APG', field: 'apg' },
];

export default function StatsScreen({ navigation }) {
  const [leaders, setLeaders] = useState(null);
  const [tab, setTab] = useState('topScorers');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setLeaders(await api('/api/stats/leaders'));
    } catch {}
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const cat = CATEGORIES.find((c) => c.key === tab);
  const items = leaders?.[tab] || [];

  return (
    <Screen onRefresh={onRefresh} refreshing={refreshing}>
      <Text style={styles.intro}>
        Promedios acumulados de todas las ligas registradas.
      </Text>

      <Chips options={CATEGORIES} value={tab} onChange={setTab} showCheck={false} />

      {items.length === 0 ? (
        <EmptyState icon="stats-chart-outline" message="Todavia no hay estadisticas" />
      ) : (
        items.map((p, i) => (
          <ListItem
            key={p.id}
            title={p.name}
            subtitle={p.teamName}
            last={i === items.length - 1}
            onPress={() => navigation.navigate('PlayerProfile', { id: p.id })}
            leading={
              <View style={styles.rankWrap}>
                <Text style={[styles.rank, i === 0 && { color: colors.gold }]}>{i + 1}</Text>
                <Avatar name={p.teamName} size={40} />
              </View>
            }
            trailing={
              <View style={styles.valueWrap}>
                <Text style={[styles.value, i === 0 && { color: colors.gold }]}>
                  {p[cat.field]}
                </Text>
                <Text style={styles.unit}>{cat.unit}</Text>
              </View>
            }
          />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 20,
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
  valueWrap: {
    alignItems: 'flex-end',
  },
  value: {
    fontFamily: fonts.arcade,
    fontSize: 13,
    color: colors.cyan,
  },
  unit: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.textDim,
    marginTop: 3,
  },
});
