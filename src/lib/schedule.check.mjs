// Autocomprobacion del reparto del calendario:  node src/lib/schedule.check.mjs
import assert from 'node:assert';
import { dayOffsets, snapForward, planRound, seasonSize } from './schedule.js';

// Sab(6) + Dom(0): el domingo cae un dia despues del sabado, no seis antes.
assert.deepStrictEqual(dayOffsets([6, 0]), [0, 1]);
assert.deepStrictEqual(dayOffsets([0, 6]), [0, 1]); // el orden de seleccion no importa
assert.deepStrictEqual(dayOffsets([3, 6]), [0, 3]);
assert.deepStrictEqual(dayOffsets([2]), [0]);
assert.deepStrictEqual(dayOffsets([]), [0]);

// 2026-08-04 es martes. Al elegir sabado, la primera jornada se va al dia 8.
assert.strictEqual(snapForward('2026-08-04', [6]), '2026-08-08');
assert.strictEqual(snapForward('2026-08-08', [6]), '2026-08-08'); // ya cae en sabado
assert.strictEqual(snapForward('2026-08-04', [0]), '2026-08-09'); // domingo siguiente
assert.strictEqual(snapForward('2026-08-04', []), '2026-08-04'); // sin dias, no toca nada

// 4 partidos, sabado y domingo, dos horarios: mitad y mitad, sin repetir hora.
const a = planRound(4, [0, 1], ['16:00', '18:00']);
assert.deepStrictEqual(a.map((p) => p.dayOffset), [0, 0, 1, 1]);
assert.deepStrictEqual(a.map((p) => p.time), ['16:00', '18:00', '16:00', '18:00']);
// Los del primer dia ya los dejo bien el backend: solo se mueven los otros.
assert.deepStrictEqual(a.map((p) => p.needsMove), [false, false, true, true]);

// Reparto impar entre tres dias: 2/2/1, nunca un dia de mas.
const b = planRound(5, [0, 1, 2], ['18:00', '20:00']);
assert.deepStrictEqual(b.map((p) => p.dayOffset), [0, 0, 1, 1, 2]);

// Un solo dia: nada que mover.
assert.ok(planRound(4, [0], ['18:00']).every((p) => !p.needsMove));

// Un solo partido con dos dias no debe saltar al segundo dia.
assert.deepStrictEqual(planRound(1, [0, 1], ['18:00'])[0].dayOffset, 0);

// El horario elegido nunca se sale de la lista.
assert.ok(planRound(7, [0, 1], ['18:00']).every((p) => p.time === '18:00'));

// Todos contra todos: 8 equipos -> 28 partidos en 7 jornadas, 4 por jornada.
assert.deepStrictEqual(seasonSize(8), { rounds: 7, games: 28, perRound: 4 });
// Numero impar: hace falta una jornada extra porque cada uno descansa una vez.
assert.deepStrictEqual(seasonSize(5), { rounds: 5, games: 10, perRound: 2 });
assert.deepStrictEqual(seasonSize(1), { rounds: 0, games: 0, perRound: 0 });

console.log('schedule.check.mjs OK');
