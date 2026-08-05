import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, Pressable, StyleSheet, Alert, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, RADIUS } from '../theme/colors';
import { api } from '../api/client';
import Screen from '../components/Screen';
import Chips from '../components/Chips';
import Button from '../components/Button';

const FIELD = { POINTS: 'points', REBOUNDS: 'rebounds', ASSISTS: 'assists' };
const QUARTER_SECONDS = 600; // 10:00, duracion FIBA
const FOUL_LIMIT = 5;

// Botonera por jugador, agrupada en dos filas por funcion (anotar / lo demas)
// y coloreada por tipo de stat en vez de una barra gris uniforme.
// Las faltas van aparte: PlayerStat no tiene columna para ellas, asi que se
// llevan solo en la mesa (igual que en la version web).
const POINT_ACTIONS = [
  { action: 'POINTS', inc: 1, label: '+1' },
  { action: 'POINTS', inc: 2, label: '+2' },
  { action: 'POINTS', inc: 3, label: '+3' },
];
const OTHER_ACTIONS = [
  { action: 'REBOUNDS', inc: 1, label: 'REB', tint: colors.purple },
  { action: 'ASSISTS', inc: 1, label: 'AST', tint: colors.cyan },
  { action: 'FOULS', inc: 1, label: 'F', tint: colors.danger },
];

const notify = (title, msg) =>
  Platform.OS === 'web' ? window.alert(`${title}\n\n${msg || ''}`) : Alert.alert(title, msg);

const mmss = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function ScoreboardScreen({ route, navigation }) {
  const { id } = route.params;

  const [match, setMatch] = useState(null);
  const [stats, setStats] = useState({});   // playerId -> { points, rebounds, assists }
  const [fouls, setFouls] = useState({});   // playerId -> n (no se persiste)
  const [score, setScore] = useState({ home: 0, away: 0 });
  const [side, setSide] = useState('home');

  const [stack, setStack] = useState([]);   // puntos anotados, para anular el ultimo
  const [saveState, setSaveState] = useState('saved'); // saved | saving | error

  const [quarter, setQuarter] = useState(1);
  const [seconds, setSeconds] = useState(QUARTER_SECONDS);
  const [running, setRunning] = useState(false);
  const [finishing, setFinishing] = useState(false);

  // Carga unica: recargar al volver de otra pantalla pisaria el reloj y las
  // faltas, que solo viven aqui.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const m = await api(`/api/matches/${id}`);
        if (!alive) return;
        const seed = {};
        (m.stats || []).forEach((s) => {
          seed[s.playerId] = {
            points: s.points ?? 0,
            rebounds: s.rebounds ?? 0,
            assists: s.assists ?? 0,
          };
        });
        setStats(seed);
        setScore({ home: m.homeScore ?? 0, away: m.awayScore ?? 0 });
        setMatch(m);
      } catch (err) {
        notify('Error', err.message);
      }
    })();
    return () => { alive = false; };
  }, [id]);

  useEffect(() => {
    if (!running) return undefined;
    const t = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);

  useEffect(() => { if (seconds === 0) setRunning(false); }, [seconds]);

  const isHomePlayer = useCallback(
    (playerId) => (match?.homeTeam?.players || []).some((p) => p.id === playerId),
    [match]
  );

  // Aplica el cambio en pantalla al instante. La misma funcion con el
  // incremento invertido deshace el efecto si la peticion falla.
  const applyLocal = useCallback((playerId, action, inc) => {
    if (action === 'FOULS') {
      setFouls((prev) => ({ ...prev, [playerId]: Math.max(0, (prev[playerId] ?? 0) + inc) }));
      return;
    }
    const field = FIELD[action];
    setStats((prev) => {
      const cur = prev[playerId] || { points: 0, rebounds: 0, assists: 0 };
      return { ...prev, [playerId]: { ...cur, [field]: Math.max(0, cur[field] + inc) } };
    });
    if (action === 'POINTS') {
      const key = isHomePlayer(playerId) ? 'home' : 'away';
      setScore((prev) => ({ ...prev, [key]: Math.max(0, prev[key] + inc) }));
    }
  }, [isHomePlayer]);

  // Se pinta primero y se confirma despues: en una mesa de control el marcador
  // no puede esperar el viaje al servidor en cada canasta.
  async function sendStat(playerId, action, inc) {
    if (action === 'FOULS') { applyLocal(playerId, action, inc); return true; }

    applyLocal(playerId, action, inc);
    setSaveState('saving');
    try {
      await api(`/api/matches/${id}/player-stat`, {
        method: 'PATCH',
        body: JSON.stringify({ playerId, action, increment: inc }),
      });
      setSaveState('saved');
      return true;
    } catch (err) {
      applyLocal(playerId, action, -inc); // revertir
      setSaveState('error');
      notify('No se guardo', err.message);
      return false;
    }
  }

  async function bump(playerId, action, inc) {
    const ok = await sendStat(playerId, action, inc);
    if (ok && action === 'POINTS' && inc > 0) {
      setStack((s) => [...s, { playerId, value: inc }]);
    }
  }

  async function undoPoint() {
    const last = stack[stack.length - 1];
    if (!last) return;
    setStack((s) => s.slice(0, -1));
    const ok = await sendStat(last.playerId, 'POINTS', -last.value);
    if (!ok) setStack((s) => [...s, last]); // no se pudo anular: sigue en la pila
  }

  function nextQuarter() {
    setRunning(false);
    setQuarter((q) => (q === 4 ? 'OT' : q === 'OT' ? 'OT' : q + 1));
    setSeconds(QUARTER_SECONDS);
  }

  function finish() {
    if (score.home === score.away) {
      notify(
        'Empate',
        'El partido no puede terminar empatado. Juega tiempo extra para romper el empate.'
      );
      return;
    }
    const msg = `Marcador final ${score.home} - ${score.away}. Se guardara como finalizado.`;
    const go = async () => {
      setFinishing(true);
      try {
        await api(`/api/matches/${id}/score`, {
          method: 'PUT',
          body: JSON.stringify({ homeScore: score.home, awayScore: score.away }),
        });
        navigation.goBack();
      } catch (err) {
        notify('Error', err.message);
      } finally {
        setFinishing(false);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Terminar partido\n\n${msg}`)) go();
      return;
    }
    Alert.alert('Terminar partido', msg, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Terminar', onPress: go },
    ]);
  }

  if (!match) return null;

  const team = side === 'home' ? match.homeTeam : match.awayTeam;
  const players = team?.players || [];
  const teamFouls = (list) => list.reduce((acc, p) => acc + (fouls[p.id] ?? 0), 0);
  const done = match.status === 'FINISHED';

  const sides = [
    { key: 'home', label: match.homeTeam?.name || 'Local' },
    { key: 'away', label: match.awayTeam?.name || 'Visitante' },
  ];

  return (
    <Screen>
      {/* Marcador: nombres, puntaje y control de reloj en una sola tarjeta */}
      <View style={styles.board}>
        <View style={styles.boardSide}>
          <Text style={styles.boardName} numberOfLines={1}>{match.homeTeam?.name}</Text>
          <Text style={styles.boardScore}>{score.home}</Text>
          <Text style={styles.boardFouls}>
            Faltas {teamFouls(match.homeTeam?.players || [])}
          </Text>
        </View>

        <View style={styles.boardMid}>
          <Pressable onPress={nextQuarter} hitSlop={10} style={styles.quarter}>
            <Text style={styles.quarterText}>
              {quarter === 'OT' ? 'OT' : `Q${quarter}`}
            </Text>
          </Pressable>
          <Text style={styles.clock}>{mmss(seconds)}</Text>
          <Pressable
            onPress={() => setRunning((r) => !r)}
            accessibilityRole="button"
            accessibilityLabel={running ? 'Pausar reloj' : 'Iniciar reloj'}
            style={[styles.clockBtn, running ? styles.clockBtnPause : styles.clockBtnPlay]}
          >
            <Ionicons
              name={running ? 'pause' : 'play'}
              size={20}
              color={running ? colors.danger : colors.live}
            />
          </Pressable>
        </View>

        <View style={styles.boardSide}>
          <Text style={styles.boardName} numberOfLines={1}>{match.awayTeam?.name}</Text>
          <Text style={styles.boardScore}>{score.away}</Text>
          <Text style={styles.boardFouls}>
            Faltas {teamFouls(match.awayTeam?.players || [])}
          </Text>
        </View>
      </View>

      {/* Estado de guardado + corregir la ultima canasta */}
      <View style={styles.utilRow}>
        <View style={styles.saveRow}>
          <View style={[
            styles.dot,
            saveState === 'saved' && { backgroundColor: colors.live },
            saveState === 'saving' && { backgroundColor: colors.gold },
            saveState === 'error' && { backgroundColor: colors.danger },
          ]} />
          <Text style={styles.saveText}>
            {saveState === 'saved' && 'Guardado'}
            {saveState === 'saving' && 'Guardando...'}
            {saveState === 'error' && 'No se guardo'}
          </Text>
        </View>

        <Pressable
          onPress={undoPoint}
          disabled={stack.length === 0}
          hitSlop={8}
          style={[styles.undoBtn, stack.length === 0 && styles.undoBtnOff]}
        >
          <Ionicons name="arrow-undo" size={14} color={colors.gold} />
          <Text style={styles.undoText}>
            Anular{stack.length > 0 ? ` (${stack[stack.length - 1].value})` : ''}
          </Text>
        </Pressable>
      </View>

      <Chips options={sides} value={side} onChange={setSide} showCheck={false} />

      {players.length === 0 ? (
        <Text style={styles.empty}>Esta franquicia no tiene jugadores en el roster.</Text>
      ) : (
        players.map((p, i) => {
          const st = stats[p.id] || { points: 0, rebounds: 0, assists: 0 };
          const pf = fouls[p.id] ?? 0;
          return (
            <View
              key={p.id}
              style={[styles.player, i === players.length - 1 && styles.playerLast]}
            >
              <View style={styles.playerHead}>
                <View style={styles.jersey}>
                  <Text style={styles.jerseyText}>{p.jerseyNumber}</Text>
                </View>

                <Text style={styles.playerName} numberOfLines={1}>{p.name}</Text>

                <View style={styles.values}>
                  <Val n={st.points} tone={colors.orange} />
                  <Val n={st.rebounds} tone={colors.purple} />
                  <Val n={st.assists} tone={colors.cyan} />
                  <Val
                    n={pf}
                    tone={pf >= FOUL_LIMIT ? colors.danger : pf >= 4 ? colors.gold : colors.textDim}
                  />
                </View>
              </View>

              <View style={styles.actions}>
                {POINT_ACTIONS.map((a) => (
                  <Chip
                    key={a.label}
                    label={a.label}
                    tint={colors.orange}
                    done={done}
                    onPress={() => bump(p.id, a.action, a.inc)}
                    onLongPress={() => bump(p.id, a.action, -a.inc)}
                  />
                ))}
              </View>
              <View style={styles.actions}>
                {OTHER_ACTIONS.map((a) => (
                  <Chip
                    key={a.label}
                    label={a.label}
                    tint={a.tint}
                    done={done}
                    onPress={() => bump(p.id, a.action, a.inc)}
                    onLongPress={() => bump(p.id, a.action, -a.inc)}
                  />
                ))}
              </View>
            </View>
          );
        })
      )}

      {players.length > 0 && (
        <Text style={styles.hint}>Manten pulsado un chip para restar.</Text>
      )}

      {!done && (
        <Button
          label={finishing ? 'Guardando' : 'Terminar partido y guardar'}
          variant="submit"
          loading={finishing}
          onPress={finish}
          style={{ marginTop: 8 }}
        />
      )}
    </Screen>
  );
}

function Val({ n, tone }) {
  return <Text style={[styles.valNum, { color: tone }]}>{n}</Text>;
}

// Chip tonal de accion: mismo lenguaje visual que Chips.js (relleno tenue del
// color + contorno), pero como boton momentaneo en vez de seleccion.
function Chip({ label, tint, done, onPress, onLongPress }) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={done}
      android_ripple={{ color: 'rgba(255,255,255,0.12)' }}
      style={({ pressed }) => [
        styles.chip,
        { borderColor: tint, backgroundColor: `${tint}24` },
        pressed && styles.chipPressed,
        done && styles.off,
      ]}
    >
      <Text style={[styles.chipText, { color: tint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  board: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: RADIUS,
    paddingVertical: 18,
    paddingHorizontal: 10,
    marginBottom: 14,
  },
  boardSide: { flex: 1, alignItems: 'center', gap: 5 },
  boardName: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  boardScore: { fontFamily: fonts.arcade, fontSize: 30, color: colors.orange },
  boardFouls: { fontFamily: fonts.body, fontSize: 11, color: colors.textDim },
  boardMid: { alignItems: 'center', gap: 8, paddingHorizontal: 10 },
  quarter: {
    borderWidth: 1,
    borderColor: colors.purple,
    backgroundColor: 'rgba(123,47,247,0.2)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  quarterText: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.textMain },
  clock: { fontFamily: fonts.arcade, fontSize: 17, color: colors.gold },
  // Boton de reloj: circular e icono-solo, como un control de reproductor,
  // en vez de la pareja de botones con texto que hacia de barra de web.
  clockBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockBtnPlay: { borderColor: colors.live, backgroundColor: 'rgba(43,229,166,0.14)' },
  clockBtnPause: { borderColor: colors.danger, backgroundColor: 'rgba(255,59,59,0.14)' },

  utilRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  saveRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.live },
  saveText: { fontFamily: fonts.body, fontSize: 12, color: colors.textDim },
  undoBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, padding: 4 },
  undoText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.gold },
  off: { opacity: 0.35 },
  undoBtnOff: { opacity: 0.35 },

  hint: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.textDim,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 4,
  },
  empty: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textMuted,
    paddingVertical: 20,
    textAlign: 'center',
  },

  // Fila de jugador: sin caja ni borde propio, separada por una linea fina,
  // igual que el resto de listas de la app (ListItem).
  player: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.09)',
  },
  playerLast: { borderBottomWidth: 0 },
  playerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  jersey: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.orange,
    backgroundColor: 'rgba(255,106,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  jerseyText: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.orange },
  playerName: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 14, color: colors.textMain },
  values: { flexDirection: 'row', gap: 12 },
  valNum: { fontFamily: fonts.arcade, fontSize: 12, minWidth: 16, textAlign: 'center' },

  actions: { flexDirection: 'row', gap: 6, marginTop: 6 },
  chip: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  chipPressed: { opacity: 0.65 },
  chipText: { fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 0.4 },
});
