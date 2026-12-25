import test from 'node:test'; import assert from 'node:assert/strict';
import { SPELLEN, VOLGORDE, nieuw, speel, terug, route, punten, lees, botPijl, pak, uitpak, woord, vak, worp } from '../js/spellen.js';
import { bereken } from '../js/stats.js';
const S = { naam: 'Siem' }, T = { naam: 'Tim' };
let zaad = 7; const rnd = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647;
const gooi = (sp, txt) => { for (const x of txt.split(' ')) sp.log.push(x === '|' ? { t: 'e' } : x === '-' ? { t: 'd', n: 0, m: 0 } : x[0] === '=' ? { t: 't', v: +x.slice(1).split(':')[0], k: +(x.split(':')[1] || 3) } : { t: 'd', ...lees(x) }); return speel(sp); };
test('getallen in woorden', () => { assert.equal(woord(61), 'eenenzestig'); assert.equal(woord(122), 'honderdtweeëntwintig'); assert.equal(woord(501), 'vijfhonderdeen'); });
test('elke uitgooi klopt', () => {
  const kan = (x, k) => { for (let a = 1; a <= 20; a++) for (const m of [1,2,3]) if (k > 1 && x - a * m > 1 && kan(x - a * m, k - 1)) return true; return x === 50 || x <= 40 && x > 1 && x % 2 === 0 || k > 1 && [25, 50].some((v) => x - v > 1 && kan(x - v, k - 1)); };
  for (let k = 1; k <= 3; k++) for (let v = 2; v <= 170; v++) { const r = route(v, k); assert.equal(!!r, kan(v, k), v + ' met ' + k); if (r) { assert.equal(r.reduce((t, d) => t + punten(d), 0), v); assert.equal(r.at(-1).m, 2); assert.ok(r.length <= k); } }
});
test('501: per pijl, te veel, uit en wissel van beginner', () => {
  const sp = nieuw('x01', [S, T], { start: 301, legs: 2 });
  let s = gooi(sp, 'T20 T20 T20 | =60 | 20'); assert.equal(s.sp[0].score, 101); assert.equal(s.sp[1].score, 241);
  s = gooi(sp, 'T20 1 | =60 | T20'); assert.equal(s.dood, true); assert.equal(s.sp[0].score, 40);
});
test('501: dood gooien zet score terug', () => {
  const sp = nieuw('x01', [S], { start: 301, legs: 1 });
  let s = gooi(sp, '=180 | =81 | 20 T20'); assert.equal(s.dood, true); assert.equal(s.sp[0].score, 40);
  s = gooi(sp, '| D20'); assert.equal(s.over, 0); assert.equal(s.hist.at(-1).uit.van, 40);
});
test('501: legs en wie begint', () => {
  const sp = nieuw('x01', [S, T], { start: 301, legs: 2 });
  let s = gooi(sp, '=180 | =10 | T19 32 |'.replace('32', 'D16') + ' =10 | D16'); assert.equal(s.sp[0].legs, 1); s = gooi(sp, '|'); assert.equal(s.c, 1); assert.equal(s.sp[0].score, 301);
});
test('shanghai: huisregels', () => {
  let sp = nieuw('shanghai', [S, T]); let s = gooi(sp, '20 D20'); assert.equal(s.sp[0].i, 1); assert.equal(s.over, null); s = gooi(sp, 'T20'); assert.equal(s.over, 0); assert.equal(s.shanghai, true);
  sp = nieuw('shanghai', [S, T]); s = gooi(sp, 'T20 T19 T18 | 20 - 20 |'); assert.equal(s.sp[0].i, 3); assert.deepEqual([s.sp[1].i, s.sp[1].p], [0, 2]);
  s = gooi(sp, 'T17 T16 T15 | - - - | T14 T13 T12 | - - - | T11 T10 25 | - - - | Bull'); assert.equal(s.over, 0);
});
test('cricket: punten en winnen', () => {
  const sp = nieuw('cricket', [S, T]); let s = gooi(sp, 'T20 20 T19 | T20 T19 - |'); assert.equal(s.sp[0].punten, 20); assert.equal(s.sp[1].m[20], 3);
  s = gooi(sp, 'T18 T17 T16 | - - - | T15 Bull 25'); assert.equal(s.over, 0);
});
test("bob's 27, halve it, golf, killer, boter-kaas, klok, 121, high score", () => {
  let s = gooi(nieuw('bob', [S]), 'D1 - - | - - - | D3 D3 -'); assert.deepEqual(s.sp[0].reeks, [29, 25, 37]);
  s = gooi(nieuw('halve', [S]), 'T20 - - | - - - | D10'); assert.deepEqual(s.sp[0].reeks, [100, 50]);
  s = gooi(nieuw('golf', [S, T]), 'D1 | 1 - |'); assert.deepEqual([s.sp[0].punten, s.sp[1].punten, s.ronde], [1, 5, 2]);
  const k = nieuw('killer', [S, T]); k.opt.nummers = [5, 9]; s = gooi(k, 'D9 D5 D9 | - - - | D9 D9'); assert.equal(s.over, 0);
  const b = nieuw('bke', [S, T], {}, rnd); b.log = [0, 1, 2].map((i) => ({ t: 'd', ...b.opt.vakken[i] })); assert.equal(speel(b).over, 0);
  s = gooi(nieuw('klok', [S]), '1 D2 T3 | 5'); assert.equal(s.sp[0].i, 3);
  s = gooi(nieuw('een21', [S]), 'T20 T7 D20'); assert.equal(s.haal, true); s = gooi(nieuw('een21', [S]), '=0 | =0 | =0 |'); assert.equal(s.sp[0].score, 121);
  s = gooi(nieuw('hoog', [S, T], { rondes: 1 }), '=60 | =100 |'); assert.equal(s.over, 1);
});
test('terug haalt ook de computer weg', () => {
  let sp = nieuw('x01', [S, { naam: 'Computer', bot: 5 }]); gooi(sp, '20 20 20 |'); while (speel(sp).c === 1) sp.log.push(botPijl(sp, rnd)); sp = terug(sp); assert.equal(speel(sp).sp[0].score, 461); assert.equal(sp.log.length, 2);
});
test('computer speelt elk spel uit, op elk niveau', () => {
  for (const id of VOLGORDE.filter((i) => !SPELLEN[i].geenBot)) for (const l of [1, 5, 10]) {
    const sp = nieuw(id, [{ naam: 'A', bot: l }, { naam: 'B', bot: l }], { legs: 1 }, rnd); let i = 0;
    while (speel(sp).over == null && i++ < 2500) sp.log.push(botPijl(sp, rnd)); assert.notEqual(speel(sp).over, null, id + ' niveau ' + l);
    assert.deepEqual(speel(uitpak(JSON.parse(JSON.stringify(pak(sp))))).sp, speel(sp).sp);
  }
});
test('niveau van de computer', () => { const uit = []; for (let l = 1; l <= 10; l++) { let t = 0; for (let i = 0; i < 30000; i++) t += punten(worp({ n: 20, m: 3 }, l, rnd)); uit.push(+(t / 10000).toFixed(1)); } console.log('gemiddelde per beurt op T20:', uit.join(' ')); for (let i = 1; i < 10; i++) assert.ok(uit[i] > uit[i - 1]); assert.deepEqual(vak(0, 103), { n: 20, m: 3 }); });
test('statistieken', () => {
  const a = nieuw('x01', [S, T], { start: 301, legs: 1 }); gooi(a, 'T20 T20 T20 | =60 | T19 - D16 | =60 | D16'); a.tot = a.van + 6e5;
  const r = bereken([pak(a)], 'Siem'); assert.equal(r.pijlen, 7); assert.equal(r.h180, 1); assert.equal(r.kortLeg, 0); assert.equal(r.legsWin, 1); assert.equal(r.dub[16].r, 1); assert.equal(r.uitHoog[0].v, 32); assert.equal(Math.round(r.gemiddeld), 129); assert.equal(r.weken.at(-1).v, 7); assert.equal(r.soort.Triple, 4);
});
