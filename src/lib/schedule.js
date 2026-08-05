// Logica pura del calendario: sin React ni React Native, para poder probarla
// con node. El emparejamiento todos-contra-todos lo hace el backend (metodo del
// circulo); aqui solo vive el reparto por dias y horarios.

// getDay(): 0=Dom..6=Sab. La semana se recorre empezando en lunes.
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function pad(n) { return n < 10 ? `0${n}` : `${n}`; }

export function toISO(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISO(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return isNaN(d) ? null : d;
}

/**
 * Dias elegidos como desplazamiento en dias respecto al primero de la semana.
 * [Sab, Dom] -> [0, 1]; [Mie, Sab] -> [0, 3].
 */
export function dayOffsets(weekdays) {
  const sorted = WEEK_ORDER.filter((d) => weekdays.includes(d));
  if (sorted.length === 0) return [0];
  return sorted.map((d) => (d - sorted[0] + 7) % 7);
}

/** Adelanta una fecha hasta el primer dia de juego elegido. */
export function snapForward(iso, weekdays) {
  const d = parseISO(iso);
  if (!d || weekdays.length === 0) return iso;
  const first = WEEK_ORDER.filter((x) => weekdays.includes(x))[0];
  d.setDate(d.getDate() + ((first - d.getDay() + 7) % 7));
  return toISO(d);
}

/**
 * Reparte los partidos de una jornada entre los dias elegidos con un corte
 * contiguo. Los del primer dia se quedan como los dejo el backend (mismo dia y
 * mismo horario que ya calculo), asi solo hay que mover los de los otros dias.
 */
export function planRound(gameCount, offsets, times) {
  const perDay = Math.ceil(gameCount / offsets.length);
  const plan = [];
  for (let i = 0; i < gameCount; i++) {
    const dayIdx = Math.min(Math.floor(i / perDay), offsets.length - 1);
    const slotIdx = (i - dayIdx * perDay) % times.length;
    plan.push({
      dayOffset: offsets[dayIdx],
      time: times[slotIdx],
      needsMove: dayIdx > 0,
    });
  }
  return plan;
}

/** Jornadas y partidos de un todos-contra-todos con N equipos. */
export function seasonSize(teamCount) {
  if (teamCount < 2) return { rounds: 0, games: 0, perRound: 0 };
  return {
    rounds: teamCount % 2 === 0 ? teamCount - 1 : teamCount,
    games: (teamCount * (teamCount - 1)) / 2,
    perRound: Math.floor(teamCount / 2),
  };
}
