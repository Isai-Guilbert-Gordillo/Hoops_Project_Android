import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, fonts, RADIUS } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { api } from '../api/client';
import Screen from '../components/Screen';
import Chips from '../components/Chips';
import Button from '../components/Button';

const STAT_ROWS = [
  { action: 'POINTS', label: 'PTS', field: 'points' },
  { action: 'REBOUNDS', label: 'REB', field: 'rebounds' },
  { action: 'ASSISTS', label: 'AST', field: 'assists' },
];

export default function ScoreboardScreen({ route, navigation }) {
  const { id } = route.params;
  const [match, setMatch] = useState(null);
  const [side, setSide] = useState('home');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setMatch(await api(`/api/matches/${id}`));
    } catch {}
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function bump(playerId, action, increment) {
    try {
      await api(`/api/matches/${id}/player-stat`, {
        method: 'PATCH',
        body: JSON.stringify({ playerId, action, increment }),
      });
      load();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  function finish() {
    Alert.alert(
      'Finalizar partido',
      `Marcador final ${match.homeScore} - ${match.awayScore}. Confirmar?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Finalizar',
          onPress: async () => {
            setSaving(true);
            try {
              await api(`/api/matches/${id}/score`, {
                method: 'PUT',
                body: JSON.stringify({
                  homeScore: match.homeScore,
                  awayScore: match.awayScore,
                }),
              });
              navigation.goBack();
            } catch (err) {
              Alert.alert('Error', err.message);
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  }

  if (!match) return null;

  const team = side === 'home' ? match.homeTeam : match.awayTeam;
  const players = team?.players || [];

  const statsByPlayer = {};
  (match.stats || []).forEach((s) => { statsByPlayer[s.playerId] = s; });

  const sides = [
    { key: 'home', label: match.homeTeam?.name || 'Local' },
    { key: 'away', label: match.awayTeam?.name || 'Visitante' },
  ];

  return (
    <Screen>
      <View style={styles.board}>
        <View style={styles.side}>
          <Text style={styles.sideName} numberOfLines={1}>{match.homeTeam?.name}</Text>
          <Text style={styles.score}>{match.homeScore}</Text>
        </View>
        <Text style={styles.sep}>:</Text>
        <View style={styles.side}>
          <Text style={styles.sideName} numberOfLines={1}>{match.awayTeam?.name}</Text>
          <Text style={styles.score}>{match.awayScore}</Text>
        </View>
      </View>

      <Chips options={sides} value={side} onChange={setSide} showCheck={false} />

      {players.map((p, i) => {
        const st = statsByPlayer[p.id] || { points: 0, rebounds: 0, assists: 0 };
        return (
          <View
            key={p.id}
            style={[styles.player, i === players.length - 1 && styles.playerLast]}
          >
            <Text style={styles.playerName}>
              <Text style={{ color: colors.orange }}>#{p.jerseyNumber}</Text>  {p.name}
            </Text>

            {STAT_ROWS.map((row) => (
              <View key={row.action} style={styles.statRow}>
                <Text style={styles.statLabel}>{row.label}</Text>
                <View style={styles.stepper}>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => bump(p.id, row.action, -1)}
                    hitSlop={8}
                  >
                    <Text style={styles.stepText}>−</Text>
                  </TouchableOpacity>
                  <Text style={styles.statValue}>{st[row.field]}</Text>
                  <TouchableOpacity
                    style={[styles.stepBtn, styles.stepBtnPlus]}
                    onPress={() => bump(p.id, row.action, 1)}
                    hitSlop={8}
                  >
                    <Text style={styles.stepText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            <View style={styles.quickRow}>
              {[2, 3].map((pts) => (
                <TouchableOpacity
                  key={pts}
                  style={styles.quickBtn}
                  onPress={() => bump(p.id, 'POINTS', pts)}
                >
                  <Text style={styles.quickText}>+{pts} PTS</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      })}

      {match.status !== 'FINISHED' && (
        <Button
          label="Finalizar partido"
          variant="submit"
          loading={saving}
          onPress={finish}
          style={{ marginTop: 10 }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  board: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardBg,
    borderWidth: 1,
    borderColor: colors.orange,
    borderRadius: RADIUS,
    paddingVertical: 18,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  side: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  sideName: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  score: {
    fontFamily: fonts.arcade,
    fontSize: 26,
    color: colors.orange,
  },
  sep: {
    fontFamily: fonts.arcade,
    fontSize: 16,
    color: colors.textMuted,
    marginHorizontal: 4,
  },
  player: {
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.09)',
  },
  playerLast: {
    borderBottomWidth: 0,
  },
  playerName: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: colors.textMain,
    marginBottom: 14,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  statLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnPlus: {
    borderColor: colors.orange,
    backgroundColor: 'rgba(255, 106, 0, 0.14)',
  },
  stepText: {
    fontFamily: fonts.bodyBold,
    fontSize: 18,
    color: colors.textMain,
    lineHeight: 22,
  },
  statValue: {
    fontFamily: fonts.arcade,
    fontSize: 13,
    color: colors.textMain,
    minWidth: 46,
    textAlign: 'center',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  quickBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.cyan,
    alignItems: 'center',
  },
  quickText: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    color: colors.cyan,
    letterSpacing: 1,
  },
});
