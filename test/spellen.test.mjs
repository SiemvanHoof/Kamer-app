import test from 'node:test'; import assert from 'node:assert/strict';
import { SPELLEN, VOLGORDE, nieuw, speel, terug, route, punten, lees, botPijl, pak, uitpak, woord, vak, worp, wijzig, maxOpDubbel, NIVEAU } from '../js/spellen.js';
import { bereken, filter, wedstrijd } from '../js/stats.js';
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

test('uitgooien met master en met alles', () => {
  assert.equal(route(180, 3, 'master').length, 3); assert.equal(route(180, 3), null); assert.equal(route(1, 1, 'enkel').length, 1); assert.equal(route(1, 1, 'master'), null);
  for (const u of ['master', 'enkel']) for (let k = 1; k <= 3; k++) for (let v = 1; v <= 180; v++) { const r = route(v, k, u); if (r) { assert.equal(r.reduce((t, d) => t + punten(d), 0), v); assert.ok(r.length <= k); if (u === 'master') assert.ok(r.at(-1).m > 1); } else if (route(v, k)) assert.fail(v + ' ' + k + u); }
});
test('master uit: triple mag, enkel niet', () => {
  const sp = nieuw('x01', [S], { start: 160, legs: 1, uit: 'master' }); let s = gooi(sp, 'T20 T20 20 | 20'); assert.equal(s.over, null); assert.equal(s.dood, true);
  const q = nieuw('x01', [S], { start: 180, legs: 1, uit: 'master' }); assert.equal(gooi(q, 'T20 T20 T20').over, 0);
  const e = nieuw('x01', [S], { start: 101, legs: 1, uit: 'enkel' }); s = gooi(e, 'T20 20 20 | 1'); assert.equal(s.over, 0);
});
test('dubbel in: telt pas na een dubbel', () => {
  const sp = nieuw('x01', [S], { start: 301, legs: 1, in: 'dubbel' }); let s = gooi(sp, 'T20 D10 20'); assert.equal(s.sp[0].score, 261); assert.equal(s.sp[0].binnen, true);
});
test('sets: legs beginnen opnieuw en de beginner wisselt', () => {
  const sp = nieuw('x01', [S, T], { start: 101, legs: 2, sets: 2 }), uit = 'T17 Bull';
  let s = gooi(sp, uit + ' | - - - | ' + uit + ' |'); assert.deepEqual([s.sp[0].sets, s.sp[0].legs, s.sp[0].legsTot], [1, 0, 2]); assert.equal(s.c, 1);
  s = gooi(sp, `- - - | ${uit} | ${uit}`); assert.equal(s.over, 0); assert.equal(s.sp[0].sets, 2); assert.equal(bereken([pak(sp)], 'Siem').legsWin, 4);
});
test('pijlen op de dubbel tellen mee bij totalen', () => {
  assert.equal(maxOpDubbel(40), 3); assert.equal(maxOpDubbel(100), 2); assert.equal(maxOpDubbel(170), 1); assert.equal(maxOpDubbel(169), 0);
  const sp = nieuw('x01', [S], { start: 140, legs: 1 }); sp.log.push({ t: 't', v: 100, k: 3, dp: 1 }, { t: 'e' }, { t: 't', v: 40, k: 2, dp: 2 }); const u = uitpak(pak(sp)); assert.deepEqual(u.log, sp.log);
  const c = wedstrijd(speel(u), 0); assert.deepEqual([c.pog, c.raak, c.best], [3, 1, 5]); const r = bereken([pak(sp)], 'Siem'); assert.deepEqual([r.pogingen, r.raak], [3, 1]);
});
test('eerdere beurt verbeteren', () => {
  const sp = nieuw('x01', [S, T], { start: 501, legs: 1 }); gooi(sp, '=60 | =45 | =100 | =26 |');
  const n = wijzig(sp, 0, 81); assert.equal(speel(n).sp[0].score, 320); assert.equal(speel(sp).sp[0].score, 341); assert.equal(speel(n).c, 0);
  gooi(sp, '=180 | =26 | =100 | =26 |'); assert.equal(wijzig(sp, 0, 140), null);
});
test('cricket cut-throat en zonder punten', () => {
  let s = gooi(nieuw('cricket', [S, T], { soort: 'straf' }), 'T20 20 -'); assert.deepEqual([s.sp[0].punten, s.sp[1].punten], [0, 20]);
  s = gooi(nieuw('cricket', [S, T], { soort: 'geen' }), 'T20 20 -'); assert.deepEqual([s.sp[0].punten, s.sp[1].punten], [0, 0]);
});
test('klok: volgorde en alleen dubbels', () => {
  assert.equal(gooi(nieuw('klok', [S], { orde: 'neer' }), '20 19 18').sp[0].i, 3); assert.equal(gooi(nieuw('klok', [S], { vak: 'dubbel' }), '1 D1 D2').sp[0].i, 2);
  assert.equal(new Set(nieuw('klok', [S], { orde: 'mix' }, rnd).opt.rij).size, 21); assert.equal(gooi({ id: 'klok', opt: {}, spelers: [S], log: [], van: 1 }, '1 2 3').sp[0].i, 3);
});
test('nieuwe trainingen', () => {
  let s = gooi(nieuw('enkels', [S]), '1 D1 T1 | 2 2 3 |'); assert.equal(s.sp[0].punten, 8); assert.deepEqual(s.sp[0].reeks, [6, 2]);
  s = gooi(nieuw('rond', [S]), 'D1 1 D1 | D2 - - |'); assert.equal(s.sp[0].punten, 3);
  const sp = nieuw('wuit', [S], { rondes: 5 }, rnd); assert.equal(sp.opt.doelen.length, 5); const d = sp.opt.doelen; s = gooi(sp, `=${d[0]} | =0 | =0 | =0 | =0 |`); assert.equal(s.sp[0].gelukt, 1); assert.notEqual(s.over, null);
});
test('oude bewaarde spellen laden nog', () => {
  const s = speel(uitpak({ id: 'x01', opt: { start: 301, legs: 1, dubbel: false }, spelers: [S], log: 'S180:3 | S121:3', van: 1 })); assert.equal(s.over, 0);
  const t = speel(uitpak({ id: 'x01', opt: { start: 301, legs: 1, dubbel: true }, spelers: [S], log: 'S180:3 |', van: 1 })); assert.equal(t.opt.uit, 'dubbel'); assert.equal(t.sp[0].score, 121);
});
test('elk spel met elke regel loopt af', () => {
  const P = [{ naam: 'A', bot: 14 }, { naam: 'B', bot: 11 }], combi = [];
  for (const id of VOLGORDE) { const g = SPELLEN[id]; let l = [{}]; for (const q of g.keus || []) l = l.flatMap((o) => q.v.map(([w]) => ({ ...o, [q.k]: w }))); if (id === 'x01') l = ['enkel', 'dubbel', 'master'].flatMap((a) => ['enkel', 'dubbel', 'master'].map((b) => ({ start: 301, legs: 1, sets: 2, in: a, uit: b }))); l.forEach((o) => combi.push([id, o])); }
  for (const [id, o] of combi) { if (SPELLEN[id].geenBot || id === 'klok' && o.vak === 'triple' && o.orde !== 'op') continue; const g = SPELLEN[id], sp = nieuw(id, g.max === 1 ? [P[0]] : P, o, rnd); let n = 0; if (g.kies) sp.log.push({ t: 'x', n: 20 }); while (speel(sp).over == null && n++ < 1100) sp.log.push(botPijl(sp, rnd)); if (id !== 'een21') assert.notEqual(speel(sp).over, null, id + JSON.stringify(o)); bereken([pak(sp)], 'A'); assert.deepEqual(speel(uitpak(pak(sp))).sp, speel(sp).sp); }
});
test('filters en scoreverdeling', () => {
  const sp = nieuw('x01', [S], { start: 501, legs: 1 }, rnd, Date.now()); gooi(sp, '=180 | =41 | =100 |'); const oud = { ...pak(sp), van: Date.now() - 800 * 864e5 }, l = [pak(sp), oud];
  assert.equal(filter(l, 'Dit jaar', 0).length, 1); assert.equal(filter(l, 'Altijd', 301).length, 0); const r = bereken(l, 'Siem'); assert.deepEqual([r.tel[180], r.tel[40], r.tel[100], r.tel[60]], [2, 2, 2, 0]); assert.equal(r.eersteHoog, 180); assert.equal(NIVEAU[20], 120);
});
