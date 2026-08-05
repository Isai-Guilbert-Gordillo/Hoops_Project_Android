import React, { useState, useCallback } from 'react';
import {
  View, Text, Pressable, Modal, Alert, Platform, StyleSheet, ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, RADIUS } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { api } from '../api/client';
import Screen from '../components/Screen';
import Chips from '../components/Chips';
import Button from '../components/Button';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import ActionSheet from '../components/ActionSheet';
import DatePickerField from '../components/DatePickerField';
import TimeField, { label12h } from '../components/TimeField';
import {
  toISO, parseISO, dayOffsets, snapForward, planRound, seasonSize,
} from '../lib/schedule';

const WEEKDAYS = [
  { key: 1, label: 'Lun' }, { key: 2, label: 'Mar' }, { key: 3, label: 'Mie' },
  { key: 4, label: 'Jue' }, { key: 5, label: 'Vie' }, { key: 6, label: 'Sab' },
  { key: 0, label: 'Dom' },
];
const FREQ = [
  { key: 7, label: 'Semanal' },
  { key: 14, label: 'Quincenal' },
];
const DAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];
const MONTH_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const notify = (title, msg) =>
  Platform.OS === 'web' ? window.alert(`${title}\n\n${msg || ''}`) : Alert.alert(title, msg);

const confirmAsync = (title, msg) =>
  Platform.OS === 'web'
    ? Promise.resolve(window.confirm(`${title}\n\n${msg}`))
    : new Promise((resolve) => {
        Alert.alert(title, msg, [
          { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Continuar', style: 'destructive', onPress: () => resolve(true) },
        ]);
      });

const hhmm = (d) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const dayLabel = (d) => `${DAY_SHORT[d.getDay()]} ${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;

export default function ScheduleScreen({ route, navigation }) {
  const { id } = route.params;
  const [tournament, setTournament] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(null); // texto de progreso

  // Formulario del generador
  const [weekdays, setWeekdays] = useState([6]); // sabado por defecto
  const [startDate, setStartDate] = useState('');
  const [gap, setGap] = useState(7);
  const [times, setTimes] = useState(['18:00']);

  const [editing, setEditing] = useState(null); // partido | 'new'

  const load = useCallback(async () => {
    try {
      const t = await api(`/api/tournaments/${id}`);
      setTournament(t);
      setStartDate((prev) => {
        const base = prev || (t.startDate ? toISO(new Date(t.startDate)) : toISO(new Date()));
        return base;
      });
    } catch (err) {
      notify('Error', err.message);
    }
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (!tournament) return null;

  const teams = (tournament.enrollments || []).map((e) => e.team).filter(Boolean);
  const matches = (tournament.matches || []).filter((m) => m.stage === 'REGULAR');
  const hasSchedule = matches.length > 0;

  // --- Resumen del generador ---
  const T = teams.length;
  const { rounds, games: totalGames, perRound } = seasonSize(T);
  const capacity = dayOffsets(weekdays).length * times.length;
  const overflow = perRound > capacity;

  const snapped = snapForward(startDate, weekdays);
  const firstDay = parseISO(snapped);
  const lastDay = firstDay && rounds > 0
    ? new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate() + (rounds - 1) * gap)
    : null;

  async function generate() {
    if (T < 2) return notify('Faltan franquicias', 'Hacen falta al menos 2 inscritas.');
    if (weekdays.length === 0) return notify('Falta el dia', 'Elige al menos un dia de juego.');
    if (times.length === 0) return notify('Falta el horario', 'Agrega al menos un horario.');

    const ok = await confirmAsync(
      'Generar calendario',
      `Se crearan ${totalGames} partidos en ${rounds} jornadas. Podras mover o borrar cualquiera despues.`
    );
    if (!ok) return;

    setBusy('Generando calendario...');
    try {
      await api(`/api/tournaments/${id}/schedule`, {
        method: 'POST',
        body: JSON.stringify({
          startDate: snapped,
          times,
          daysBetweenRounds: gap,
          // Render corre en UTC: sin el offset, "18:00" se guardaba como 18:00 UTC
          // y se veia seis horas corrido.
          tzOffsetMinutes: new Date().getTimezoneOffset(),
        }),
      });

      const t = await api(`/api/tournaments/${id}`);
      const created = (t.matches || []).filter((m) => m.stage === 'REGULAR');
      const { moved, failed } = await spreadAcrossDays(created);

      setTournament(await api(`/api/tournaments/${id}`));
      notify(
        'Calendario listo',
        failed > 0
          ? `${totalGames} partidos creados. ${failed} no se pudieron mover de dia; ajustalos a mano.`
          : `${totalGames} partidos en ${rounds} jornadas.${moved > 0 ? ` ${moved} repartidos en los otros dias.` : ''}`
      );
    } catch (err) {
      notify('Error', err.message);
    } finally {
      setBusy(null);
    }
  }

  // El backend deja toda la jornada el mismo dia; aqui se reparte en los demas
  // dias elegidos. Corte contiguo: los primeros van al dia 1, el resto al 2...
  // asi los del primer dia ya quedan con la hora correcta y no se tocan.
  async function spreadAcrossDays(created) {
    const offsets = dayOffsets(weekdays);
    if (offsets.length < 2) return { moved: 0, failed: 0 };

    const byDay = new Map();
    created.forEach((m) => {
      const k = dayKey(new Date(m.matchDate));
      if (!byDay.has(k)) byDay.set(k, []);
      byDay.get(k).push(m);
    });

    const jornadas = [...byDay.values()];
    const plans = jornadas.map((j) => planRound(j.length, offsets, times));
    const toMove = plans.reduce(
      (acc, plan) => acc + plan.filter((p) => p.needsMove).length, 0
    );

    let moved = 0;
    let failed = 0;
    let done = 0;

    for (let r = 0; r < jornadas.length; r++) {
      for (let i = 0; i < jornadas[r].length; i++) {
        const step = plans[r][i];
        if (!step.needsMove) continue; // el backend ya lo dejo en su sitio

        const [hh, mm] = step.time.split(':').map(Number);
        const base = new Date(jornadas[r][i].matchDate);
        const target = new Date(
          base.getFullYear(), base.getMonth(), base.getDate() + step.dayOffset, hh, mm
        );
        try {
          await api(`/api/matches/${jornadas[r][i].id}`, {
            method: 'PATCH',
            body: JSON.stringify({ matchDate: target.toISOString() }),
          });
          moved++;
        } catch {
          failed++;
        }
        done++;
        setBusy(`Repartiendo por dia... ${done}/${toMove}`);
      }
    }
    return { moved, failed };
  }

  async function clearSchedule() {
    const ok = await confirmAsync(
      'Borrar calendario',
      `Se eliminaran los ${matches.length} partidos de fase regular y sus estadisticas. Los pagos no se tocan.`
    );
    if (!ok) return;

    setBusy('Borrando...');
    let failed = 0;
    for (let i = 0; i < matches.length; i++) {
      try {
        await api(`/api/matches/${matches[i].id}`, { method: 'DELETE' });
      } catch {
        failed++;
      }
      setBusy(`Borrando... ${i + 1}/${matches.length}`);
    }
    await load();
    setBusy(null);
    if (failed > 0) notify('Aviso', `${failed} partidos no se pudieron borrar (quiza ya se jugaron).`);
  }

  // --- Lista agrupada por dia real de juego ---
  const groups = [];
  matches.forEach((m) => {
    const d = new Date(m.matchDate);
    const k = dayKey(d);
    const last = groups[groups.length - 1];
    if (last && last.key === k) last.items.push(m);
    else groups.push({ key: k, date: d, items: [m] });
  });

  return (
    <Screen onRefresh={onRefresh} refreshing={refreshing}>
      <Text style={globalStyles.pageTitle}>Calendario</Text>
      <Text style={globalStyles.pageSubtitle}>
        {tournament.name} · {T} {T === 1 ? 'franquicia' : 'franquicias'}
      </Text>

      {busy && (
        <View style={styles.busy}>
          <ActivityIndicator color={colors.orange} />
          <Text style={styles.busyText}>{busy}</Text>
        </View>
      )}

      {!hasSchedule ? (
        <>
          {T < 2 ? (
            <EmptyState
              icon="people-outline"
              message="Inscribe al menos 2 franquicias para armar el rol"
            />
          ) : (
            <>
              <Text style={globalStyles.sectionTitle}>Dias de juego</Text>
              <Chips options={WEEKDAYS} value={weekdays} onChange={setWeekdays} />

              <Text style={globalStyles.sectionTitle}>Frecuencia</Text>
              <Chips options={FREQ} value={gap} onChange={setGap} />

              <Text style={globalStyles.sectionTitle}>Horarios</Text>
              {times.map((t, i) => (
                <View key={i} style={styles.slotRow}>
                  <TimeField
                    label={`Horario ${i + 1}`}
                    value={t}
                    onChange={(v) => setTimes(times.map((x, j) => (j === i ? v : x)))}
                    style={styles.slotField}
                  />
                  {times.length > 1 && (
                    <Pressable
                      onPress={() => setTimes(times.filter((_, j) => j !== i))}
                      hitSlop={12}
                      style={styles.slotRemove}
                      accessibilityLabel={`Quitar horario ${i + 1}`}
                    >
                      <Ionicons name="close" size={20} color={colors.textDim} />
                    </Pressable>
                  )}
                </View>
              ))}
              <Pressable style={styles.addSlot} onPress={() => setTimes([...times, '20:00'])}>
                <Ionicons name="add" size={18} color={colors.cyan} />
                <Text style={styles.addSlotText}>Agregar horario</Text>
              </Pressable>

              <Text style={globalStyles.sectionTitle}>Primera jornada</Text>
              <DatePickerField
                label="Fecha de inicio"
                value={snapped}
                onChange={(v) => setStartDate(snapForward(v, weekdays))}
              />

              <View style={styles.summary}>
                <Text style={styles.summaryMain}>
                  {totalGames} partidos · {rounds} jornadas
                </Text>
                <Text style={styles.summaryLine}>
                  Cada franquicia juega una vez contra cada rival, alternando local y visitante.
                </Text>
                {firstDay && lastDay && (
                  <Text style={styles.summaryLine}>
                    Del {dayLabel(firstDay)} al {dayLabel(lastDay)}.
                  </Text>
                )}
                {overflow && (
                  <Text style={styles.warn}>
                    Son {perRound} partidos por jornada y solo caben {capacity} sin repetir horario.
                    Agrega horarios o dias para que no coincidan.
                  </Text>
                )}
              </View>

              <Button label="Generar calendario" variant="submit" onPress={generate} />
            </>
          )}

          <Button
            label="Agregar partido a mano"
            variant="outline"
            tone="cyan"
            disabled={T < 2}
            onPress={() => setEditing('new')}
          />
        </>
      ) : (
        <>
          <Button
            label="Agregar partido"
            variant="outline"
            tone="cyan"
            onPress={() => setEditing('new')}
          />

          {groups.map((g) => (
            <View key={g.key}>
              <View style={styles.dayHeader}>
                <Text style={styles.dayTitle}>{dayLabel(g.date).toUpperCase()}</Text>
                <Text style={styles.dayCount}>
                  {g.items.length} {g.items.length === 1 ? 'partido' : 'partidos'}
                </Text>
              </View>

              {g.items.map((m) => {
                const done = m.status === 'FINISHED';
                const when = new Date(m.matchDate);
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => (done
                      ? navigation.navigate('MatchDetail', { id: m.id })
                      : navigation.navigate('Scoreboard', { id: m.id }))}
                    android_ripple={{ color: 'rgba(255,106,0,0.15)' }}
                    style={({ pressed }) => [styles.match, pressed && styles.matchPressed]}
                  >
                    <Text style={styles.matchTime}>{label12h(hhmm(when))}</Text>
                    <View style={styles.matchTeams}>
                      <Text style={styles.matchTeam} numberOfLines={1}>
                        {m.homeTeam?.name || 'Por definir'}
                      </Text>
                      <Text style={styles.vs}>vs</Text>
                      <Text style={styles.matchTeam} numberOfLines={1}>
                        {m.awayTeam?.name || 'Por definir'}
                      </Text>
                    </View>
                    {done ? (
                      <Badge label="Jugado" tone="ended" />
                    ) : (
                      <View style={styles.matchActions}>
                        <Pressable
                          onPress={() => setEditing(m)}
                          hitSlop={12}
                          accessibilityLabel="Editar partido"
                          style={styles.iconBtn}
                        >
                          <Ionicons name="create-outline" size={18} color={colors.textDim} />
                        </Pressable>
                        <View style={styles.playBtn}>
                          <Ionicons name="play" size={16} color={colors.live} />
                        </View>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          ))}

          <Button
            label="Borrar calendario"
            variant="outline"
            tone="danger"
            onPress={clearSchedule}
            style={{ marginTop: 24 }}
          />
        </>
      )}

      {editing && (
        <MatchEditor
          match={editing === 'new' ? null : editing}
          teams={teams}
          tournamentId={id}
          onClose={() => setEditing(null)}
          onSaved={async () => { setEditing(null); await load(); }}
          onOpenScoreboard={(matchId) => {
            setEditing(null);
            navigation.navigate('Scoreboard', { id: matchId });
          }}
        />
      )}
    </Screen>
  );
}

/** Alta y edicion comparten campos, asi que comparten formulario. */
function MatchEditor({ match, teams, tournamentId, onClose, onSaved, onOpenScoreboard }) {
  const initial = match ? new Date(match.matchDate) : new Date();
  const [home, setHome] = useState(match?.homeTeamId ?? null);
  const [away, setAway] = useState(match?.awayTeamId ?? null);
  const [date, setDate] = useState(toISO(initial));
  const [time, setTime] = useState(hhmm(initial));
  const [picking, setPicking] = useState(null); // 'home' | 'away'
  const [saving, setSaving] = useState(false);

  const nameOf = (teamId) => teams.find((t) => t.id === teamId)?.name ?? 'Elegir franquicia';

  async function save() {
    if (!home || !away) return notify('Faltan equipos', 'Elige local y visitante.');
    if (home === away) return notify('Equipos repetidos', 'Un equipo no puede jugar contra si mismo.');

    const d = parseISO(date);
    if (!d) return notify('Fecha invalida', 'Elige la fecha del partido.');
    const [hh, mm] = time.split(':').map(Number);
    const when = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm).toISOString();

    setSaving(true);
    try {
      if (match) {
        await api(`/api/matches/${match.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ matchDate: when, homeTeamId: home, awayTeamId: away }),
        });
      } else {
        await api(`/api/tournaments/${tournamentId}/matches`, {
          method: 'POST',
          body: JSON.stringify({ homeTeamId: home, awayTeamId: away, matchDate: when }),
        });
      }
      onSaved();
    } catch (err) {
      notify('Error', err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    const ok = await confirmAsync('Eliminar partido', 'Se borrara este partido del calendario.');
    if (!ok) return;
    setSaving(true);
    try {
      await api(`/api/matches/${match.id}`, { method: 'DELETE' });
      onSaved();
    } catch (err) {
      notify('Error', err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.editor}>
        <View style={styles.handle} />
        <Text style={styles.editorTitle}>{match ? 'Editar partido' : 'Nuevo partido'}</Text>

        <Pressable style={styles.pick} onPress={() => setPicking('home')}>
          <Text style={styles.pickLabel}>Local</Text>
          <Text style={styles.pickValue} numberOfLines={1}>{nameOf(home)}</Text>
        </Pressable>

        <Pressable style={styles.pick} onPress={() => setPicking('away')}>
          <Text style={styles.pickLabel}>Visitante</Text>
          <Text style={styles.pickValue} numberOfLines={1}>{nameOf(away)}</Text>
        </Pressable>

        <DatePickerField label="Fecha" value={date} onChange={setDate} />
        <TimeField label="Hora" value={time} onChange={setTime} />

        <Button
          label={saving ? 'Guardando' : 'Guardar'}
          variant="submit"
          loading={saving}
          onPress={save}
        />
        {match && match.status !== 'FINISHED' && (
          <Button
            label="Abrir mesa de control"
            variant="outline"
            tone="live"
            onPress={() => onOpenScoreboard(match.id)}
          />
        )}
        {match && (
          <Button label="Eliminar partido" variant="outline" tone="danger" onPress={remove} />
        )}
        <Button label="Cancelar" variant="ghost" tone="textMuted" onPress={onClose} />

        <ActionSheet
          visible={!!picking}
          title={picking === 'home' ? 'Equipo local' : 'Equipo visitante'}
          actions={teams.map((t) => ({ key: t.id, label: t.name, icon: 'shield-outline' }))}
          onSelect={(teamId) => {
            if (picking === 'home') setHome(teamId);
            else setAway(teamId);
            setPicking(null);
          }}
          onClose={() => setPicking(null)}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  busy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,106,0,0.1)',
    borderWidth: 1,
    borderColor: colors.orange,
    borderRadius: RADIUS,
    padding: 14,
    marginBottom: 18,
  },
  busyText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.orange },

  slotRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  slotField: { flex: 1 },
  slotRemove: { paddingTop: 20, paddingHorizontal: 4 },
  addSlot: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, marginBottom: 8 },
  addSlotText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.cyan },

  summary: {
    backgroundColor: colors.cardBg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: RADIUS,
    padding: 16,
    marginTop: 8,
    marginBottom: 18,
    gap: 6,
  },
  summaryMain: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.cyan },
  summaryLine: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  warn: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.gold, lineHeight: 18, marginTop: 4 },

  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 8,
  },
  dayTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.orange,
    letterSpacing: 1.5,
  },
  dayCount: { fontFamily: fonts.body, fontSize: 12, color: colors.textDim },

  match: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.09)',
  },
  matchPressed: { backgroundColor: 'rgba(255,255,255,0.03)' },
  matchTime: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.cyan,
    width: 66,
  },
  matchTeams: { flex: 1 },
  matchTeam: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.textMain },
  vs: { fontFamily: fonts.body, fontSize: 11, color: colors.textDim, marginVertical: 1 },
  matchActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { padding: 4 },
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

  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)' },
  editor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '90%',
    backgroundColor: colors.cardBg2,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: 28,
  },
  handle: {
    alignSelf: 'center',
    width: 32,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginBottom: 14,
  },
  editorTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 17,
    color: colors.textMain,
    marginBottom: 16,
  },
  pick: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 12,
    marginBottom: 18,
  },
  pickLabel: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.textMuted },
  pickValue: { fontFamily: fonts.body, fontSize: 16, color: colors.textMain, marginTop: 6 },
});
