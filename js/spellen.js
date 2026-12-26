// Spelregels van alle dartspellen. Geen schermcode: een spel is een lijst gebeurtenissen (log)
// die steeds opnieuw wordt afgespeeld. Daardoor is 'terug' altijd mogelijk en kloppen de statistieken.
// Gebeurtenissen: {t:'d',n,m} pijl | {t:'t',v,k,dp} totaal van een beurt met k pijlen, waarvan dp op een dubbel | {t:'e',tr} einde beurt | {t:'x',n} ander doel

const EEN = ['nul','een','twee','drie','vier','vijf','zes','zeven','acht','negen','tien','elf','twaalf','dertien','veertien','vijftien','zestien','zeventien','achttien','negentien'];
const TIEN = ['', '', 'twintig','dertig','veertig','vijftig','zestig','zeventig','tachtig','negentig'];
export function woord(n) {
  if (n < 0) return 'min ' + woord(-n);
  if (n < 20) return EEN[n];
  if (n < 100) { const e = n % 10; return e ? EEN[e] + (e === 2 || e === 3 ? 'ën' : 'en') + TIEN[(n - e) / 10] : TIEN[n / 10]; }
  if (n < 1000) { const h = Math.floor(n / 100), r = n % 100; return (h > 1 ? EEN[h] : '') + 'honderd' + (r ? woord(r) : ''); }
  return String(n);
}
export const groot = (x) => x.charAt(0).toUpperCase() + x.slice(1);
export const MIS = { n: 0, m: 0 };
export const naam = (d) => !d.n || !d.m ? 'Mis' : d.n === 25 ? (d.m === 2 ? 'Bull' : '25') : ['', '', 'D', 'T'][d.m] + d.n;
export const zegPijl = (d) => !d.n || !d.m ? 'mis' : d.n === 25 ? (d.m === 2 ? 'bull' : 'vijfentwintig') : ['', '', 'dubbel ', 'triple '][d.m] + woord(d.n);
export const punten = (d) => d.n * d.m;
export const lees = (x) => x === 'Bull' ? { n: 25, m: 2 } : x === '25' ? { n: 25, m: 1 } : /^[DT]/.test(x) ? { n: +x.slice(1), m: x[0] === 'D' ? 2 : 3 } : { n: +x, m: 1 };

// ---- uitgooien
const DUB = [20,16,12,8,18,10,4,6,14,2,25,19,17,15,13,11,9,7,5,3,1];
const EERST = [20,19,18,17,16,15,14,13].map((n) => ({ n, m: 3 })).concat([{ n: 25, m: 2 }, { n: 25, m: 1 }], Array.from({ length: 20 }, (_, i) => ({ n: 20 - i, m: 1 })), [12,11,10,9,8,7,6,5,4,3,2,1].map((n) => ({ n, m: 3 })));
const laatste = (x) => DUB.some((n) => n * 2 === x) ? [{ n: x / 2, m: 2 }] : null;
function twee(x) {
  const ok = (p) => p >= 1 && p <= 20 || p === 25;
  for (const n of DUB) { const a = x - 2 * n; if (ok(a)) return [{ n: a, m: 1 }, { n, m: 2 }]; if (a % 3 === 0 && a / 3 >= 13 && a / 3 <= 20) return [{ n: a / 3, m: 3 }, { n, m: 2 }]; }
  for (const f of EERST) { const l = laatste(x - punten(f)); if (l) return [f, l[0]]; }
  return null;
}
const ALLES = EERST.concat(DUB.filter((n) => n !== 25).map((n) => ({ n, m: 2 })));
const DUUR = ALLES.slice().sort((a, b) => punten(b) - punten(a));
export function route(over, pijlen, uit = 'dubbel') { // uit: 'dubbel', 'master' (dubbel of triple) of 'enkel' (alles mag)
  if (uit !== 'dubbel') {
    if (over < (uit === 'enkel' ? 1 : 2) || over > pijlen * 60 || pijlen < 1) return null;
    const eind = (x) => ALLES.find((d) => punten(d) === x && (uit === 'enkel' ? d.m === 1 : d.m === 2)) || ALLES.find((d) => punten(d) === x && (uit === 'enkel' || d.m > 1));
    const l = eind(over); if (l) return [l];
    if (uit === 'master' && pijlen > 1) { const d = route(over, pijlen); if (d) return d; }
    if (pijlen > 1) for (const f of DUUR) { const y = eind(over - punten(f)); if (y) return [f, y]; }
    if (pijlen > 2) for (const f of DUUR) { const y = over - punten(f) > 0 && route(over - punten(f), 2, uit); if (y) return [f, ...y]; }
    return null;
  }
  if (over < 2 || over > 170) return null;
  if (pijlen > 0 && laatste(over)) return laatste(over);
  if (pijlen > 1) { const r = twee(over); if (r) return r; }
  if (pijlen > 2) for (const f of EERST) { const r = twee(over - punten(f)); if (r) return [f, ...r]; }
  return null;
}
// hoeveel pijlen je in deze beurt hoogstens op de laatste dubbel kon gooien
export const maxOpDubbel = (over) => { for (let j = 0; j < 3; j++) if (route(over, j + 1)) return 3 - j; return 0; };
const ONMOGELIJK = [163, 166, 169, 172, 173, 175, 176, 178, 179];
export const kanTotaal = (v) => Number.isInteger(v) && v >= 0 && v <= 180 && !ONMOGELIJK.includes(v);

// ---- hulp
const z = (k, x) => ({ k, x });
const pt = (n) => n === 1 ? 'punt' : 'punten';
const hoogste = (s, f) => { const v = s.sp.map(f), m = Math.max(...v), w = v.filter((x) => x === m); return s.sp.length === 1 ? 0 : w.length > 1 ? -1 : v.indexOf(m); };
const wint = (s, c) => { s.over = c; s.klaar = true; };
const magUit = (s, m) => s.opt.uit === 'enkel' || m === 2 || s.opt.uit === 'master' && m === 3;
const uitPijl = (s, p, d) => { // gedeeld door 501, 121 en willekeurig uitgooien
  s.telt = punten(d);
  if (p.binnen === false) { if (d.m === 2 || s.opt.in === 'master' && d.m === 3) p.binnen = true; else { s.telt = 0; return ''; } }
  if (s.opt.uit !== 'enkel' && (p.score <= 40 && p.score % 2 === 0 || p.score === 50)) s.poging.push({ n: p.score / 2, raak: punten(d) === p.score && d.m === 2 });
  const over = p.score - punten(d);
  if (over === 0 && magUit(s, d.m)) { p.score = 0; return 'uit'; }
  if (over < (s.opt.uit === 'enkel' ? 1 : 2)) { p.score = s.van; if (s.vanBinnen === false) p.binnen = false; s.dood = true; s.klaar = true; return 'dood'; }
  p.score = over; return '';
};
const opDubbel = (s, dp, raak) => { if (dp != null) for (let i = 0; i < dp; i++) s.poging.push({ n: 0, raak: raak && i === dp - 1 }); };
const tip = (s, over, k) => { const r = route(over, k, s.opt.uit); return r ? [z('tip', 'Gooi ' + r.map(zegPijl).join(', ') + '.')] : []; };
const zegOver = (s, p, d) => s.beurt.length === 3 ? [z('beurt', 'Samen ' + woord(s.van - p.score) + '.'), z('over', 'Nog ' + woord(p.score) + '.')]
  : [z('pijl', groot(s.telt ? woord(s.telt) : d.m && p.binnen === false ? 'nog niet binnen' : 'mis') + '.'), z('over', 'Nog ' + woord(p.score) + '.'), ...tip(s, p.score, 3 - s.beurt.length)];

export const SH = [20,19,18,17,16,15,14,13,12,11,10,25];
export const CR = [20,19,18,17,16,15,25];
export const HALVE = ['20', '19', 'Dubbel', '18', '17', 'Triple', '16', 'Bull'];
export const LIJN = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const zegGetal = (n) => n === 25 ? 'de bull' : woord(n);
const raakHalve = (doel, d) => d.m > 0 && (doel === 'Dubbel' ? d.m === 2 : doel === 'Triple' ? d.m === 3 : doel === 'Bull' ? d.n === 25 : d.n === +doel);

export const SPELLEN = {
  x01: {
    naam: 'X01', uitleg: '501, 301 of eigen score', min: 1, opt: { start: 501, legs: 3, sets: 1, in: 'enkel', uit: 'dubbel' }, invoer: 'score',
    init(s) { s.sp.forEach((p) => Object.assign(p, { score: s.opt.start, legs: 0, sets: 0, legsTot: 0, leg: 0, binnen: s.opt.in === 'enkel' })); s.begin = 0; s.setBegin = 0; s.legnr = 1; },
    pijl(s, p, d) {
      p.leg++;
      const r = uitPijl(s, p, d);
      if (r === 'uit') this.legWin(s, p);
      else if (r === 'dood') s.zeg = [z('over', 'Te veel. Je blijft op ' + woord(p.score) + '.')];
      else s.zeg = zegOver(s, p, d);
    },
    totaal(s, p, v, k, dp) {
      p.leg += k; if (v) p.binnen = true;
      const over = p.score - v; opDubbel(s, dp, over === 0);
      if (over === 0) { p.score = 0; this.legWin(s, p); }
      else if (over < (s.opt.uit === 'enkel' ? 1 : 2)) { s.dood = true; if (s.vanBinnen === false) p.binnen = false; s.zeg = [z('over', 'Te veel. Je blijft op ' + woord(p.score) + '.')]; }
      else { p.score = over; s.zeg = [z('beurt', groot(woord(v)) + '.'), z('over', 'Nog ' + woord(over) + '.')]; }
    },
    legWin(s, p) {
      p.legs++; p.legsTot++; s.uit = { van: s.van, leg: p.leg, nr: s.legnr }; s.klaar = true; s.legWin = s.c; s.setWin = p.legs >= s.opt.legs;
      if (s.setWin) p.sets++;
      const einde = p.sets >= s.opt.sets; if (einde) wint(s, s.c);
      s.zeg = [z('over', 'Uit! ' + (einde ? p.naam + ' wint de wedstrijd.' : (s.setWin ? 'Set' : 'Leg') + ' voor ' + p.naam + '.'))];
    },
    punten: (s, p) => s.dood ? 0 : s.van - p.score,
    einde(s) {
      if (s.legWin == null) return false;
      const n = s.sp.length; s.sp.forEach((q) => { q.score = s.opt.start; q.leg = 0; q.binnen = s.opt.in === 'enkel'; if (s.setWin) q.legs = 0; });
      if (s.setWin) { s.setBegin = (s.setBegin + 1) % n; s.begin = s.setBegin; } else s.begin = (s.begin + 1) % n;
      s.legnr++; s.c = s.begin; s.legWin = null; s.setWin = false; return true;
    },
    start: (s, p) => { s.van = p.score; s.vanBinnen = p.binnen; },
    wie: (s, p) => [z('wie', p.naam + ', nog ' + woord(p.score) + '.'), ...(p.score <= 180 && p.binnen ? tip(s, p.score, 3) : [])],
    mik: (s, p) => { if (!p.binnen) return { n: 20, m: 2 }; const r = route(p.score, 3 - s.beurt.length, s.opt.uit); return r ? r[0] : p.score <= 60 ? (p.score % 2 ? { n: 1, m: 1 } : { n: Math.min(20, Math.max(1, p.score - 40)), m: 1 }) : { n: 20, m: 3 }; },
  },
  cricket: {
    naam: 'Cricket', uitleg: 'Sluit 15 tot 20 en bull', min: 1, invoer: 'cricket', opt: { soort: 'gewoon' }, keus: [{ k: 'soort', l: 'Puntentelling', v: [['gewoon', 'Gewoon'], ['straf', 'Cut-throat'], ['geen', 'Zonder punten']] }],
    init(s) { s.sp.forEach((p) => { p.m = {}; CR.forEach((n) => { p.m[n] = 0; }); p.punten = 0; }); },
    pijl(s, p, d) {
      let erbij = 0;
      if (d.m && CR.includes(d.n)) {
        const oud = p.m[d.n], extra = Math.max(0, oud + d.m - 3); p.m[d.n] = Math.min(3, oud + d.m);
        if (extra && s.opt.soort === 'straf') { const l = s.sp.filter((q) => q !== p && q.m[d.n] < 3); if (l.length) { erbij = extra * d.n; l.forEach((q) => { q.punten += erbij; }); } }
        else if (extra && s.opt.soort !== 'geen' && s.sp.some((q) => q !== p && q.m[d.n] < 3)) { erbij = extra * d.n; p.punten += erbij; }
        s.zeg = [z('pijl', groot(zegPijl(d)) + '.'), ...(oud < 3 && p.m[d.n] === 3 ? [z('over', groot(zegGetal(d.n)) + ' dicht.')] : []), ...(erbij ? [z('over', groot(woord(erbij)) + ' erbij.')] : [])];
      } else s.zeg = [z('pijl', 'Mis.')];
      s.bp += erbij;
      if (CR.every((n) => p.m[n] === 3) && s.sp.every((q) => q === p || (s.opt.soort === 'straf' ? p.punten <= q.punten : p.punten >= q.punten))) { wint(s, s.c); s.zeg = [z('over', p.naam + ' wint.')]; }
    },
    wie: (s, p) => [z('wie', p.naam + ' gooit.')],
    mik: (s, p) => { const n = CR.find((x) => p.m[x] < 3); const g = CR.find((x) => p.m[x] === 3 && s.sp.some((q) => q !== p && q.m[x] < 3)); const achter = s.opt.soort === 'straf' ? s.sp.some((q) => q !== p && q.punten < p.punten) : s.sp.some((q) => q.punten > p.punten); const x = achter && g ? g : n ?? g ?? 20; return { n: x, m: x === 25 ? 2 : 3 }; },
  },
  klok: {
    naam: 'Around the Clock', uitleg: 'Alle vakken op volgorde', min: 1, invoer: 'raak', opt: { orde: 'op', vak: 'alles' },
    keus: [{ k: 'orde', l: 'Volgorde', v: [['op', '1 tot 20'], ['neer', '20 tot 1'], ['bord', 'Rond het bord'], ['mix', 'Door elkaar']] }, { k: 'vak', l: 'Wat telt?', v: [['alles', 'Alles'], ['dubbel', 'Dubbels'], ['triple', 'Triples']] }],
    maak: (o, n, rnd) => { const l = Array.from({ length: 20 }, (_, i) => i + 1); if (o.orde === 'neer') l.reverse(); else if (o.orde === 'bord') l.splice(0, 20, ...RING); else if (o.orde === 'mix') for (let i = 19; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } o.rij = [...l, 25]; },
    init(s) { const rij = s.opt.rij || [...Array(20).keys()].map((i) => i + 1).concat(25); s.sp.forEach((p) => { p.i = 0; p.rij = rij; }); s.maal = { dubbel: 2, triple: 3 }[s.opt.vak] || 1; },
    doel: (p) => p.rij[Math.min(p.i, 20)],
    goed: (s, n) => ({ n, m: n === 25 ? (s.maal > 1 ? 2 : 1) : s.maal }),
    pijl(s, p, d) {
      const t = this.doel(p);
      if (d.m && d.n === t && (s.maal === 1 || d.m === this.goed(s, t).m)) { p.i++; s.bp++; if (p.i > 20) { wint(s, s.c); s.zeg = [z('over', p.naam + ' is rond en wint.')]; return; } s.zeg = [z('pijl', 'Raak.'), z('over', 'Nu ' + zegGetal(this.doel(p)) + '.')]; }
      else s.zeg = [z('pijl', 'Mis.')];
    },
    wie(s, p) { return [z('wie', p.naam + ', gooi op ' + zegGetal(this.doel(p)) + '.')]; },
    mik(s, p) { return this.goed(s, this.doel(p)); },
  },
  shanghai: { // huisregels: 20 omlaag tot 10 en dan bull, 3 punten per getal, enkel+dubbel+triple in een beurt wint
    naam: 'Shanghai', uitleg: 'Van 20 naar 10 en bull', min: 1, invoer: 'shanghai',
    init(s) { s.sp.forEach((p) => { p.i = 0; p.p = 0; }); },
    doel: (p) => SH[Math.min(p.i, 11)],
    kan(s) { const b = s.beurt; if (!b.length || b.length > 2 || s.over != null) return null; const n = b[0].n; if (!b[0].m || n === 25 || b.some((d) => d.n !== n || !d.m) || new Set(b.map((d) => d.m)).size !== b.length) return null; return { n, rest: [1,2,3].filter((m) => !b.some((d) => d.m === m)) }; },
    pijl(s, p, d) {
      const t = this.doel(p);
      if (d.m && d.n === t && p.i < 12) {
        p.p += d.m; s.bp += d.m;
        if (p.p >= 3) { p.i++; p.p = 0; s.zeg = [z('over', groot(zegGetal(t)) + ' klaar.' + (p.i < 12 ? ' Door naar ' + zegGetal(this.doel(p)) + '.' : ''))]; }
        else s.zeg = [z('pijl', groot(woord(d.m)) + ' ' + pt(d.m) + '.'), z('over', 'Nog ' + woord(3 - p.p) + '.')];
      } else s.zeg = [z('pijl', d.m ? groot(zegPijl(d)) + '.' : 'Mis.')];
      const per = {}; s.beurt.forEach((x) => { if (x.m && x.n !== 25) (per[x.n] ||= new Set()).add(x.m); });
      if (Object.values(per).some((v) => v.size === 3)) { s.shanghai = true; wint(s, s.c); s.zeg = [z('over', 'Shanghai! ' + p.naam + ' wint het potje.')]; }
      else if (p.i > 11) { wint(s, s.c); s.zeg = [z('over', p.naam + ' heeft de bull en wint.')]; }
    },
    wie(s, p) { return [z('wie', p.naam + ', gooi op ' + zegGetal(this.doel(p)) + '.')]; },
    mik(s, p) { const k = this.kan(s); if (k && s.beurt.length === 2) return { n: k.n, m: k.rest[0] }; const n = this.doel(p); return { n, m: n === 25 ? 2 : 3 }; },
  },
  bob: {
    naam: "Bob's 27", uitleg: 'Dubbels onder druk', min: 1, invoer: 'bob',
    init(s) { s.sp.forEach((p) => { p.punten = 27; p.i = 0; p.reeks = []; }); },
    doel: (p) => p.i < 20 ? p.i + 1 : 25,
    pijl(s, p, d) {
      if (s.beurt.length < 3) { s.zeg = [z('pijl', d.m === 2 && d.n === this.doel(p) ? 'Raak.' : 'Mis.')]; return; }
      const n = this.doel(p), r = s.beurt.filter((x) => x.n === n && x.m === 2).length, erbij = r ? r * n * 2 : -n * 2;
      p.punten += erbij; s.bp = erbij; p.reeks.push(p.punten); p.i++;
      s.zeg = [z('beurt', r ? groot(woord(erbij)) + ' erbij.' : groot(woord(-erbij)) + ' eraf.'), z('over', 'Je staat op ' + woord(p.punten) + '.')];
      if (p.punten <= 0 || p.i > 20) p.uit = true;
      if (s.sp.every((q) => q.uit)) wint(s, hoogste(s, (q) => q.punten));
    },
    wie(s, p) { return [z('wie', p.naam + ', dubbel ' + (this.doel(p) === 25 ? 'bull' : woord(this.doel(p))) + '.')]; },
    mik(s, p) { return { n: this.doel(p), m: 2 }; },
  },
  dubbels: {
    naam: 'Dubbels oefenen', uitleg: 'Kies je eigen dubbels', min: 1, max: 1, geenBot: true, opt: { doel: 16 }, invoer: 'raak', oefen: true,
    init(s) { s.doel = s.opt.doel; s.sp[0].per = {}; },
    kies(s, n) { s.doel = n; s.zeg = [z('wie', 'Dubbel ' + (n === 25 ? 'bull' : woord(n)) + '.')]; },
    pijl(s, p, d) { const q = p.per[s.doel] ||= { r: 0, w: 0 }, raak = d.m === 2 && d.n === s.doel; q.w++; if (raak) { q.r++; s.bp++; } s.poging.push({ n: s.doel, raak }); s.zeg = [z('pijl', raak ? 'Raak.' : 'Mis.')]; },
    wie: () => [],
  },
  hoog: {
    naam: 'Scoretraining', uitleg: 'Zoveel mogelijk punten', min: 1, invoer: 'score', opt: { rondes: 10 }, keus: [{ k: 'rondes', l: 'Aantal beurten', v: [[5, '5'], [10, '10'], [20, '20'], [33, '33']] }],
    init(s) { s.sp.forEach((p) => { p.punten = 0; p.reeks = []; }); },
    pijl(s, p, d) { p.punten += punten(d); s.bp += punten(d); if (s.beurt.length === 3) p.reeks.push(s.bp); s.zeg = s.beurt.length === 3 ? [z('beurt', 'Samen ' + woord(s.bp) + '.'), z('over', 'Totaal ' + woord(p.punten) + '.')] : [z('pijl', groot(punten(d) ? woord(punten(d)) : 'mis') + '.')]; },
    totaal(s, p, v) { p.punten += v; s.bp = v; p.reeks.push(v); s.zeg = [z('beurt', groot(woord(v)) + '.'), z('over', 'Totaal ' + woord(p.punten) + '.')]; },
    na(s) { if (s.ronde > s.opt.rondes) wint(s, hoogste(s, (p) => p.punten)); },
    wie: (s, p) => [z('wie', p.naam + ' gooit.')],
    mik: () => ({ n: 20, m: 3 }),
  },
  halve: {
    naam: 'Halve It', uitleg: 'Mis en je score halveert', min: 1, invoer: 'halve',
    init(s) { s.sp.forEach((p) => { p.punten = 40; p.reeks = []; }); },
    doel: (s) => HALVE[Math.min(s.ronde, 8) - 1],
    pijl(s, p, d) {
      const raak = raakHalve(this.doel(s), d); if (raak) s.bp += punten(d);
      if (s.beurt.length < 3) { s.zeg = [z('pijl', raak ? groot(woord(punten(d))) + '.' : 'Mis.')]; return; }
      p.punten = s.bp ? p.punten + s.bp : Math.ceil(p.punten / 2); p.reeks.push(p.punten);
      s.zeg = [z('beurt', s.bp ? groot(woord(s.bp)) + ' erbij.' : 'Gehalveerd.'), z('over', 'Je staat op ' + woord(p.punten) + '.')];
    },
    na(s) { if (s.ronde > 8) wint(s, hoogste(s, (p) => p.punten)); },
    wie(s, p) { const d = this.doel(s); return [z('wie', p.naam + ', gooi op ' + (/\d/.test(d) ? woord(+d) : d === 'Bull' ? 'de bull' : 'een ' + d.toLowerCase()) + '.')]; },
    mik(s) { const d = this.doel(s); return d === 'Dubbel' ? { n: 16, m: 2 } : d === 'Triple' ? { n: 20, m: 3 } : d === 'Bull' ? { n: 25, m: 2 } : { n: +d, m: 3 }; },
  },
  killer: {
    naam: 'Killer', uitleg: 'Pak elkaars levens', min: 2, invoer: 'killer',
    maak: (o, n, rnd) => { const k = Array.from({ length: 20 }, (_, i) => i + 1); o.nummers = Array.from({ length: n }, () => k.splice(Math.floor(rnd() * k.length), 1)[0]); },
    init(s) { s.sp.forEach((p, i) => { p.doel = s.opt.nummers[i]; p.levens = 3; p.killer = false; }); },
    pijl(s, p, d) {
      s.zeg = [z('pijl', 'Mis.')];
      const q = d.m === 2 && s.sp.find((x) => x.doel === d.n && !x.uit); if (!q) return;
      if (q === p && !p.killer) { p.killer = true; s.zeg = [z('over', p.naam + ' is killer.')]; return; }
      if (!p.killer) return;
      q.levens--; s.bp++; if (!q.levens) q.uit = true;
      s.zeg = [z('over', q.naam + (q.uit ? ' ligt eruit.' : ', nog ' + woord(q.levens) + (q.levens === 1 ? ' leven.' : ' levens.')))];
      const leeft = s.sp.filter((x) => !x.uit); if (leeft.length === 1) { wint(s, s.sp.indexOf(leeft[0])); s.zeg = [z('over', leeft[0].naam + ' wint.')]; } else if (p.uit) s.klaar = true;
    },
    wie: (s, p) => [z('wie', p.naam + (p.killer ? ', jij bent killer.' : ', gooi je eigen dubbel ' + woord(p.doel) + '.'))],
    mik: (s, p) => ({ n: p.killer ? s.sp.filter((q) => q !== p && !q.uit).sort((a, b) => b.levens - a.levens)[0].doel : p.doel, m: 2 }),
  },
  een21: {
    naam: '121', uitleg: 'Uitgooien in 9 pijlen', min: 1, max: 1, geenBot: true, invoer: 'score', opt: { uit: 'dubbel' }, oefen: true,
    init(s) { Object.assign(s.sp[0], { doel: 121, score: 121, nr: 0, best: 121, gelukt: 0, reeks: [] }); },
    start: (s, p) => { s.van = p.score; },
    win(s, p) { p.gelukt++; p.best = Math.max(p.best, p.doel); s.uit = { van: s.van, leg: 0 }; s.klaar = true; s.haal = true; s.zeg = [z('over', 'Uit! Door naar ' + woord(p.doel + 1) + '.')]; },
    pijl(s, p, d) { const r = uitPijl(s, p, d); if (r === 'uit') this.win(s, p); else if (r === 'dood') s.zeg = [z('over', 'Te veel. Je blijft op ' + woord(p.score) + '.')]; else s.zeg = zegOver(s, p, d); },
    totaal(s, p, v, k, dp) { const o = p.score - v; opDubbel(s, dp, o === 0); if (o === 0) { p.score = 0; this.win(s, p); } else if (o < 2) { s.dood = true; s.zeg = [z('over', 'Te veel. Je blijft op ' + woord(p.score) + '.')]; } else { p.score = o; s.zeg = [z('beurt', groot(woord(v)) + '.'), z('over', 'Nog ' + woord(o) + '.')]; } },
    punten: (s, p) => s.dood ? 0 : s.van - p.score,
    einde(s) { const p = s.sp[0]; p.reeks.push(this.punten(s, p)); p.nr++; if (s.haal) { p.doel++; } else if (p.nr < 3) { s.ronde++; return true; } else p.doel = 121; p.score = p.doel; p.nr = 0; p.reeks = []; s.haal = false; s.ronde++; return true; },
    wie: (s, p) => [z('wie', 'Nog ' + woord(p.score) + '.'), ...tip(s, p.score, 3)],
  },
  enkels: {
    naam: 'Enkels oefenen', uitleg: 'Drie pijlen op elk getal', min: 1, invoer: 'vak',
    init(s) { s.sp.forEach((p) => { p.punten = 0; p.raak = 0; p.reeks = []; }); },
    doel: (s) => s.ronde < 21 ? s.ronde : 25,
    pijl(s, p, d) { const r = d.n === this.doel(s) ? d.m : 0; if (r) p.raak++; p.punten += r; s.bp += r; if (s.beurt.length === 3) p.reeks.push(s.bp); s.zeg = [z('pijl', r ? groot(woord(r)) + ' ' + pt(r) + '.' : 'Mis.')]; },
    na(s) { if (s.ronde > 21) wint(s, hoogste(s, (p) => p.punten)); },
    wie(s, p) { return [z('wie', p.naam + ', gooi op ' + zegGetal(this.doel(s)) + '.')]; },
    mik(s) { const n = this.doel(s); return { n, m: n === 25 ? 2 : 3 }; },
  },
  rond: {
    naam: 'Dubbels rond', uitleg: 'Drie pijlen op elke dubbel', min: 1, invoer: 'vak',
    init(s) { s.sp.forEach((p) => { p.punten = 0; p.reeks = []; }); },
    doel: (s) => s.ronde < 21 ? s.ronde : 25,
    pijl(s, p, d) { const n = this.doel(s), raak = d.n === n && d.m === 2; s.poging.push({ n, raak }); if (raak) { p.punten++; s.bp++; } if (s.beurt.length === 3) p.reeks.push(s.bp); s.zeg = [z('pijl', raak ? 'Raak.' : 'Mis.')]; },
    na(s) { if (s.ronde > 21) wint(s, hoogste(s, (p) => p.punten)); },
    wie(s, p) { const n = this.doel(s); return [z('wie', p.naam + ', dubbel ' + (n === 25 ? 'bull' : woord(n)) + '.')]; },
    mik(s) { return { n: this.doel(s), m: 2 }; },
  },
  wuit: {
    naam: 'Willekeurig uit', uitleg: 'Elke beurt een andere uitgooi', min: 1, invoer: 'score', opt: { uit: 'dubbel', tot: 100, rondes: 10 },
    keus: [{ k: 'tot', l: 'Uitgooien tot en met', v: [[40, '40'], [60, '60'], [100, '100'], [170, '170']] }, { k: 'rondes', l: 'Aantal uitgooien', v: [[5, '5'], [10, '10'], [20, '20']] }],
    maak: (o, n, rnd) => { o.doelen = Array.from({ length: o.rondes }, () => { for (;;) { const v = 2 + Math.floor(rnd() * (o.tot - 1)); if (route(v, 3) && (o.tot < 60 || v > 20)) return v; } }); },
    init(s) { s.sp.forEach((p) => { p.score = s.opt.doelen[0]; p.gelukt = 0; p.hoog = 0; }); },
    start: (s, p) => { p.score = s.opt.doelen[Math.min(s.ronde, s.opt.rondes) - 1]; s.van = p.score; },
    win(s, p) { p.gelukt++; p.hoog = Math.max(p.hoog, s.van); s.uit = { van: s.van, leg: 0 }; s.klaar = true; s.zeg = [z('over', groot(woord(s.van)) + ' uit!')]; },
    totaal(s, p, v, k, dp) { const o = p.score - v; opDubbel(s, dp, o === 0); if (o === 0) { p.score = 0; this.win(s, p); } else if (o < 2) { s.dood = true; s.zeg = [z('over', 'Te veel. Volgende keer beter.')]; } else { p.score = o; s.zeg = [z('over', 'Niet uit. Je had er nog ' + woord(o) + '.')]; } },
    pijl(s, p, d) { const r = uitPijl(s, p, d); if (r === 'uit') this.win(s, p); else if (r === 'dood') s.zeg = [z('over', 'Te veel. Volgende keer beter.')]; else s.zeg = zegOver(s, p, d); },
    punten: (s, p) => s.dood ? 0 : s.van - p.score,
    na(s) { if (s.ronde > s.opt.rondes) wint(s, hoogste(s, (p) => p.gelukt)); },
    wie: (s, p) => [z('wie', p.naam + ', gooi ' + woord(p.score) + ' uit.')],
    mik: (s, p) => (route(p.score, 3 - s.beurt.length) || [{ n: p.score % 2 ? 1 : 20, m: 1 }])[0],
  },
  golf: {
    naam: 'Golf', uitleg: 'Negen holes, laagste wint', min: 1, invoer: 'golf', vroeg: true,
    init(s) { s.sp.forEach((p) => { p.reeks = []; p.punten = 0; }); },
    slag: (s, d) => d && d.m && d.n === s.ronde ? [0, 3, 1, 2][d.m] : 5,
    pijl(s, p, d) { const k = this.slag(s, d); s.bp = k; s.zeg = [z('pijl', groot(woord(k)) + '.')]; },
    einde(s) { const p = s.sp[s.c], k = this.slag(s, s.beurt.at(-1)); p.reeks.push(k); p.punten += k; return false; },
    na(s) { if (s.ronde > 9) wint(s, hoogste(s, (p) => -p.punten)); },
    wie: (s, p) => [z('wie', p.naam + ', hole ' + woord(s.ronde) + '.')],
    mik: (s) => ({ n: s.ronde, m: 2 }), stop: (s) => s.bp <= 2,
  },
  bke: {
    naam: 'Boter-kaas', uitleg: 'Drie vakken op een rij', min: 2, max: 2, invoer: 'bke',
    maak: (o, n, rnd) => { const k = [20,19,18,17,16,15,14,12,10,8]; const v = [{ n: 25, m: 2 }]; const pak = () => k.splice(Math.floor(rnd() * k.length), 1)[0]; for (let i = 0; i < 4; i++) v.push({ n: pak(), m: 3 }, { n: pak(), m: 2 }); const r = []; const bull = v.shift(); while (v.length) r.push(v.splice(Math.floor(rnd() * v.length), 1)[0]); r.splice(4, 0, bull); o.vakken = r; },
    init(s) { s.van9 = Array(9).fill(null); },
    pijl(s, p, d) {
      const i = s.opt.vakken.findIndex((v, k) => v.n === d.n && v.m === d.m && s.van9[k] == null);
      if (i < 0) { s.zeg = [z('pijl', 'Mis.')]; return; }
      s.van9[i] = s.c; s.bp++; s.zeg = [z('over', groot(zegPijl(d)) + ' is van ' + p.naam + '.')];
      s.rij = LIJN.find((l) => l.every((k) => s.van9[k] === s.c));
      if (s.rij) { wint(s, s.c); s.zeg = [z('over', p.naam + ' wint.')]; } else if (s.van9.every((v) => v != null)) { wint(s, -1); s.zeg = [z('over', 'Gelijkspel.')]; }
    },
    wie: (s, p) => [z('wie', p.naam + ' gooit.')],
    mik(s) { const vrij = s.van9.map((v, i) => v == null ? i : -1).filter((i) => i >= 0); const bijna = (c) => vrij.find((i) => LIJN.some((l) => l.includes(i) && l.every((k) => k === i || s.van9[k] === c))); const i = bijna(s.c) ?? bijna(1 - s.c) ?? (vrij.includes(4) ? 4 : vrij[0]); return s.opt.vakken[i]; },
  },
};
export const VOLGORDE = ['x01','cricket','shanghai','killer','halve','golf','bke','hoog','klok','enkels','rond','dubbels','bob','een21','wuit'];

// ---- afspelen
export function nieuw(id, spelers, opt = {}, rnd = Math.random, tijd = Date.now()) {
  const g = SPELLEN[id], o = { ...(g.opt || {}), ...opt };
  if (g.maak) g.maak(o, spelers.length, rnd);
  return { id, opt: o, spelers: spelers.map((p) => ({ naam: p.naam, ...(p.bot ? { bot: p.bot } : {}) })), log: [], van: tijd };
}
const verse = (s) => { s.beurt = []; s.klaar = false; s.dood = false; s.bp = 0; s.telt = 0; s.li = null; s.poging = []; s.uit = null; const p = s.sp[s.c]; SPELLEN[s.id].start?.(s, p); };
function boek(s, e) {
  const g = SPELLEN[s.id], p = s.sp[s.c];
  s.hist.push({ p: s.c, d: s.beurt, pts: g.punten ? g.punten(s, p) : s.bp, van: s.van, pog: s.poging, uit: s.uit, ronde: s.ronde, leg: s.legnr, li: s.li, dood: s.dood, tr: e?.tr });
}
function volgende(s) {
  if (s.sp.every((p) => p.uit)) return;
  do { s.c++; if (s.c >= s.sp.length) { s.c = 0; s.ronde++; } } while (s.sp[s.c].uit);
}
function stap(s, e) {
  const g = SPELLEN[s.id];
  if (s.over != null) return;
  const p = s.sp[s.c];
  if (e.t === 'x') { g.kies?.(s, e.n); return; }
  if (e.t === 'd' && !s.klaar) { const d = { n: e.n, m: e.m }; s.beurt.push(d); p.pijlen++; g.pijl(s, p, d); if (s.beurt.length >= 3) s.klaar = true; }
  else if (e.t === 't' && !s.beurt.length && g.totaal) { s.beurt.push({ tot: e.v, k: e.k }); p.pijlen += e.k; g.totaal(s, p, e.v, e.k, e.dp); s.klaar = true; s.li = e.li; }
  else if (e.t === 'e' && s.beurt.length && (s.klaar || g.vroeg)) {
    const h = s.sp[s.c]; boek(s, e); void h;
    if (!g.einde?.(s)) volgende(s);
    g.na?.(s);
    if (s.over == null) { verse(s); s.zeg = g.wie(s, s.sp[s.c]); } else { s.beurt = []; const w = s.sp[s.over]; s.zeg = [z('over', w ? (s.sp.length > 1 ? w.naam + ' wint.' : 'Klaar.') : 'Gelijkspel.')]; }
    return;
  }
  if (s.over != null && s.beurt.length) { boek(s, e); s.geboekt = true; }
}
export function speel(spel) {
  const opt = { ...spel.opt }; opt.uit ??= opt.dubbel === false ? 'enkel' : 'dubbel'; opt.in ??= 'enkel'; opt.sets ??= 1; // oude spellen
  const s = { id: spel.id, opt, sp: spel.spelers.map((p) => ({ ...p, pijlen: 0 })), c: 0, ronde: 1, over: null, hist: [], zeg: [] };
  SPELLEN[s.id].init(s); verse(s); s.zeg = SPELLEN[s.id].wie(s, s.sp[0]);
  spel.log.forEach((e, i) => stap(s, e.t === 't' ? { ...e, li: i } : e));
  return s;
}
export function wijzig(spel, li, v) { // een eerder totaal verbeteren; mag alleen als de rest van de wedstrijd hetzelfde blijft lopen
  const oud = speel(spel), log = spel.log.map((e, i) => i === li ? { t: 't', v, k: 3 } : e), n = { ...spel, log }, s = speel(n);
  const h = oud.hist.find((x) => x.li === li), zelfde = (a, b) => a.p === b.p && a.leg === b.leg && !a.uit === !b.uit && !!a.dood === !!b.dood;
  if (log[li]?.t !== 't' || h && (h.uit || h.leg !== oud.legnr) || oud.legWin != null || s.legWin != null || s.over !== oud.over || s.hist.length !== oud.hist.length || s.c !== oud.c || s.dood || s.hist.some((x, i) => !zelfde(x, oud.hist[i]))) return null;
  return n;
}
export function terug(spel) { // laatste pijl van een mens weghalen, inclusief wat de computer daarna deed
  const log = [...spel.log];
  while (log.length) {
    const s = speel({ ...spel, log: log.slice(0, -1) }), e = log.pop();
    if (e.t !== 'e' && e.t !== 'x' && !s.sp[s.c].bot) break;
  }
  return { ...spel, log };
}

// ---- computer: mikt op een punt en gooit er met een spreiding naast
export const RING = [20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
export const SPREIDING = [0, 42.6, 33.9, 27.8, 23.3, 20, 18, 15.7, 14.2, 12.6, 11.6, 10.5, 9.5, 8.7, 7.9, 7.1, 6.5, 5.8, 5.3, 4.7, 4.2]; // afgesteld op echte 501-gemiddelden
export const NIVEAU = SPREIDING.map((_, i) => i ? Math.round(20 + (i - 1) * 100 / 19) : 0);
export function vak(x, y) {
  const r = Math.hypot(x, y);
  if (r <= 6.35) return { n: 25, m: 2 }; if (r <= 15.9) return { n: 25, m: 1 }; if (r > 170) return { ...MIS };
  const n = RING[Math.round(((Math.atan2(x, y) * 180 / Math.PI + 360) % 360) / 18) % 20];
  return { n, m: r >= 162 ? 2 : r >= 99 && r <= 107 ? 3 : 1 };
}
export function worp(doel, niveau, rnd = Math.random) {
  const a = RING.indexOf(doel.n) * Math.PI / 10, r = doel.n === 25 ? 0 : doel.m === 2 ? 166 : doel.m === 3 ? 103 : 132;
  const u = Math.sqrt(-2 * Math.log(1 - rnd())), v = 2 * Math.PI * rnd(), g = SPREIDING[niveau];
  return vak((doel.n === 25 ? 0 : r * Math.sin(a)) + g * u * Math.cos(v), (doel.n === 25 ? 0 : r * Math.cos(a)) + g * u * Math.sin(v));
}
export function botPijl(spel, rnd = Math.random) {
  const s = speel(spel), p = s.sp[s.c], g = SPELLEN[s.id];
  if (s.klaar || (s.beurt.length && g.stop?.(s))) return { t: 'e' };
  return { t: 'd', ...worp(g.mik(s, p), p.bot, rnd) };
}

// ---- klein opslaan
export const pak = (sp) => ({ ...sp, log: sp.log.map((e) => e.t === 'd' ? naam(e) : e.t === 't' ? 'S' + e.v + ':' + e.k + (e.dp != null ? ':' + e.dp : '') : e.t === 'x' ? 'X' + e.n : '|' + (e.tr || '')).join(' ') });
export const uitpak = (sp) => ({ ...sp, log: typeof sp.log !== 'string' ? sp.log : !sp.log ? [] : sp.log.split(' ').map((x) => x[0] === '|' ? { t: 'e', ...(x.length > 1 ? { tr: x.slice(1) } : {}) } : x[0] === 'S' ? { t: 't', v: +x.slice(1).split(':')[0], k: +x.split(':')[1], ...(x.split(':')[2] ? { dp: +x.split(':')[2] } : {}) } : x[0] === 'X' ? { t: 'x', n: +x.slice(1) } : { t: 'd', ...(x === 'Mis' ? MIS : lees(x)) }) });
