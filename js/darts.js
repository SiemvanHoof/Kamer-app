// Schermen voor darts: spel kiezen, spelen, uitslag en statistieken.
import { esc, ic, inst, lees, bewaar, wis, getal, komma, spreek, zegTekst } from './basis.js';
import { SPELLEN, VOLGORDE, SH, CR, HALVE, RING, nieuw, speel, terug, botPijl, pak, uitpak, naam, punten, lees as leesPijl, route, kanTotaal, groot } from './spellen.js';
import { bereken, eenheid } from './stats.js';
import { sp as muziek, wieIs } from './spotify.js';
import { T, A, teken, ga, meld, sch } from './kern.js';

const KN = (a, x, i, k = '') => `<button class="kn ${k}" data-a="${a}" data-x="${esc(x)}">${i}</button>`;
const kies = lees('kies', { id: 'x01', mee: [0], bot: true, start: 501, legs: 3, dubbel: true });
let spel = lees('spel', null); if (spel) { try { spel = uitpak(spel); speel(spel); } catch { spel = null; } }
let invoer = lees('invoer', 'totaal'), getypt = '', maal = 1, vraag = null, tijd = null, uitslag = null, gezegd = '';
export const loopt = () => !!spel;
export const bezig = () => T.scherm === 'spel' && !!spel;
const bewaarSpel = () => spel ? bewaar('spel', pak(spel)) : wis('spel');
const botNaam = () => 'Computer ' + inst.botNiveau;
const NIVEAU = [0, 34, 38, 40, 43, 48, 54, 61, 69, 81, 93];

// ---- kiezen
export function kiezen() {
  const g = SPELLEN[kies.id], mee = g.max === 1 ? kies.mee.slice(0, 1) : kies.mee, bot = kies.bot && !g.geenBot;
  const keuze = (l, k, v) => `<div class="kol" style="gap:8px"><span class="g s6">${l}</span><div class="rij" style="gap:8px">${v.map((x) => KN('kiesOpt', k + ':' + x, x, 'w' + (kies[k] === x ? ' aan' : ''))).join('')}</div></div>`;
  return `<div class="rij"><h1>Darts</h1><span class="w"></span>${spel ? KN('verder', '', ic('play', 20) + 'Verder met ' + esc(SPELLEN[spel.id].naam), 'aan') : ''}${KN('ga', 'stats', ic('grafiek') + 'Statistieken')}</div>
  <div class="rooster w" style="grid-template-columns:1fr 390px">
    <div class="rooster c3 gelijk">${VOLGORDE.map((id) => `<button class="tegel ${id === kies.id ? 'aan' : ''}" aria-pressed="${id === kies.id}" data-a="kiesSpel" data-x="${id}"><b>${esc(SPELLEN[id].naam)}</b><span>${esc(SPELLEN[id].uitleg)}</span></button>`).join('')}</div>
    <div class="kaart rol" data-k="kies"><span class="g s6">Wie spelen er mee?</span><div class="rooster c2" style="gap:8px">${inst.spelers.map((n, i) => KN('kiesMee', i, `<span class="kort">${esc(n)}</span>`, mee.includes(i) ? 'aan' : '')).join('')}${g.geenBot ? '' : KN('kiesBot', '', 'Computer', bot ? 'aan' : '')}</div>
      ${bot ? `<div><div class="rij"><span class="g s6 w">Niveau computer</span><span class="s6" id="nivt">${inst.botNiveau} van 10, ±${NIVEAU[inst.botNiveau]} per beurt</span></div><input type="range" min="1" max="10" value="${inst.botNiveau}" data-i="niveau" aria-label="Niveau computer"></div>` : ''}
      ${kies.id === 'x01' ? keuze('Startscore', 'start', [301, 501, 701]) + keuze('Legs om te winnen', 'legs', [1, 2, 3, 5]) + `<div class="rij"><span class="s6 w">Dubbel uit</span>${sch('kiesDubbel', '', kies.dubbel, 'Dubbel uit')}</div>` : ''}
      <div class="rij"><span class="s6 w">Stem</span>${sch('inst', 'stem', inst.stem, 'Stem')}</div><span class="w"></span>${KN('start', '', 'Start spel', 'aan groot')}</div></div>`;
}
Object.assign(A, {
  kiesSpel(x) { kies.id = x; bewaar('kies', kies); teken(); },
  kiesOpt(x) { const [k, v] = x.split(':'); kies[k] = +v; bewaar('kies', kies); teken(); },
  kiesDubbel() { kies.dubbel = !kies.dubbel; bewaar('kies', kies); teken(); },
  kiesBot() { kies.bot = !kies.bot; bewaar('kies', kies); teken(); },
  kiesMee(x) { const i = +x; if (SPELLEN[kies.id].max === 1) kies.mee = [i]; else kies.mee = kies.mee.includes(i) ? kies.mee.filter((v) => v !== i) : [...kies.mee, i].sort(); bewaar('kies', kies); teken(); },
  start() {
    const g = SPELLEN[kies.id], mee = kies.mee.filter((i) => inst.spelers[i]); let l = mee.map((i) => ({ naam: inst.spelers[i] }));
    if (g.max === 1) l = l.slice(0, 1); if (kies.bot && !g.geenBot) l.push({ naam: botNaam(), bot: inst.botNiveau });
    if (!l.some((p) => !p.bot)) return meld('Kies eerst minstens één speler.');
    if (l.length < g.min) return meld(g.naam + ' speel je met minstens twee. Zet de computer aan of kies nog een speler.');
    if (l.length > (g.max || 4)) return meld(g.naam + ' speel je met hoogstens ' + (g.max || 4) + '.');
    if (spel) sluit();
    spel = nieuw(kies.id, l, kies.id === 'x01' ? { start: kies.start, legs: kies.legs, dubbel: kies.dubbel } : {}); getypt = ''; maal = 1; vraag = null; gezegd = ''; bewaarSpel(); ga('spel');
  },
  verder() { ga('spel'); },
  gooi(x) { const s = speel(spel); if (s.klaar || s.sp[s.c].bot || s.over != null) return; doe({ t: 'd', ...(x === 'Mis' ? { n: 0, m: 0 } : leesPijl(x)) }); maal = 1; },
  maal(x) { maal = +x; teken(); },
  invoer(x) { invoer = x; bewaar('invoer', x); getypt = ''; vraag = null; teken(); },
  typ(x) { const s = speel(spel); if (s.klaar) return; getypt = (getypt + x).replace(/^0+(?=\d)/, '').slice(0, 3); vraag = null; teken(); },
  wisc() { getypt = getypt.slice(0, -1); teken(); },
  snel(x) { getypt = x; A.totaal(); },
  totaal() {
    const s = speel(spel), p = s.sp[s.c]; if (s.klaar || s.beurt.length || p.bot) return s.beurt.length && meld('Je hebt al een pijl los ingevoerd. Maak de beurt zo af.');
    if (getypt === '') return; const v = +getypt;
    if (!kanTotaal(v)) { getypt = ''; meld(v + ' kun je niet met drie pijlen gooien.'); return teken(); }
    if (p.score != null && v === p.score) {
      const k = [1, 2, 3].filter((n) => s.opt.dubbel ? route(v, n) : v <= n * 60); if (!k.length) { getypt = ''; meld(v + ' kun je niet uitgooien.'); return teken(); }
      if (k.length > 1) { vraag = { v, k }; return teken(); } return A.uitMet(k[0], v);
    }
    getypt = ''; doe({ t: 't', v, k: 3 });
  },
  uitMet(k, v) { const w = typeof v === 'number' ? v : vraag.v; vraag = null; getypt = ''; doe({ t: 't', v: w, k: +k }); },
  klaar() { const s = speel(spel); if (s.beurt.length && (s.klaar || SPELLEN[s.id].vroeg)) doe({ t: 'e' }); else if (s.beurt.length) { clearTimeout(tijd); while (!speel(spel).klaar) spel.log.push({ t: 'd', n: 0, m: 0 }); doe({ t: 'e' }); } else meld('Voer eerst je pijlen in.'); },
  terugpijl() { clearTimeout(tijd); uitslag = null; spel = terug(spel); getypt = ''; vraag = null; bewaarSpel(); teken(); plan(); },
  doeldub(x) { doe({ t: 'x', n: +x }); },
  stopspel() { ga('darts'); },
  weg() { sluit(); ga('darts'); },
  opnieuw() { const o = uitslag; uitslag = null; const { nummers, vakken, ...r } = o.spel.opt; void nummers; void vakken; spel = nieuw(o.spel.id, o.spel.spelers, r); gezegd = ''; bewaarSpel(); ga('spel'); },
  herstel() { spel = uitslag.spel; const l = lees('spellen', []); l.pop(); bewaar('spellen', l); uitslag = null; spel = terug(spel); bewaarSpel(); ga('spel'); },
  naardarts() { uitslag = null; ga('darts'); },
});
function doe(e) {
  clearTimeout(tijd);
  if (e.t === 'e' && muziek.nu?.speelt && muziek.nu.id && !/\s|\|/.test(muziek.nu.id)) e = { ...e, tr: muziek.nu.id };
  spel.log.push(e); bewaarSpel(); const s = speel(spel);
  const z = zegTekst(s.zeg); gezegd = z || zegTekst(s.zeg, true); if (inst.stem && z) spreek(z);
  if (T.scherm === 'spel') teken(); plan();
}
export function plan() { // computer laten gooien en beurten vanzelf afsluiten
  clearTimeout(tijd); if (!spel || T.scherm !== 'spel' || !T.open) return;
  const s = speel(spel);
  if (s.over != null) { tijd = setTimeout(einde, 1500); return; }
  if (s.klaar) { if (inst.autoVerder || s.sp[s.c].bot) tijd = setTimeout(() => doe({ t: 'e' }), s.legWin != null ? 4000 : 1700); return; }
  if (s.sp[s.c].bot) tijd = setTimeout(() => doe(botPijl(spel)), s.beurt.length ? 1100 : 1500);
}
function sluit() { if (!spel) return null; const s = speel(spel), x = { ...spel, tot: Date.now() }; if (s.sp.some((p) => !p.bot && p.pijlen)) { const l = lees('spellen', []); l.push(pak(x)); if (!bewaar('spellen', l)) meld('Opslag is vol. Maak een reservekopie bij Instellingen.'); } spel = null; bewaarSpel(); return { spel: x, s }; }
function einde() { uitslag = sluit(); ga('uitslag'); }

// ---- spelen
const vakjes = (s) => { const g = SPELLEN[s.id]; return `<div class="pijlen">${[0, 1, 2].map((i) => { const d = s.beurt[i], nu = i === s.beurt.length && !s.klaar; return `<div class="${nu ? 'nu' : ''}">Pijl ${i + 1}<div class="n">${d ? (d.tot != null ? d.tot : naam(d)) : '…'}</div></div>`; }).join('')}</div>${g ? '' : ''}`; };
const voet = (s) => `<div class="rij" style="gap:8px">${KN('terugpijl', '', ic('undo') + 'Pijl terug', 'mt w')}${KN('klaar', '', 'Beurt klaar', 'mt w aan')}</div>`;
const dik = (x, b, o, k = '') => `<button class="kn dik ${k}" data-a="gooi" data-x="${x}"><b>${b}</b><span>${o}</span></button>`;
const staven = (v, k, h = 90) => { const m = Math.max(1, ...v); return `<div class="staven" style="height:${h + 26}px;gap:10px">${v.map((x) => `<div class="staaf">${x}<i style="width:24px;height:${Math.max(3, Math.round(Math.max(0, x) / m * h))}px;background:var(--p${k})"></i></div>`).join('')}</div>`; };
function bord(goed) {
  let o = ''; const pt = (r, a) => (300 + r * Math.sin(a)).toFixed(1) + ' ' + (300 - r * Math.cos(a)).toFixed(1);
  const vak = (r0, r1, a0, a1, f, x) => `<path d="M${pt(r0, a0)}L${pt(r1, a0)}A${r1} ${r1} 0 0 1 ${pt(r1, a1)}L${pt(r0, a1)}A${r0} ${r0} 0 0 0 ${pt(r0, a0)}z" fill="${x === goed ? '#F5B544' : f}" stroke="#0F0E0D" stroke-width="2" data-a="gooi" data-x="${x}"/>`;
  RING.forEach((n, i) => { const a = (i - .5) * Math.PI / 10, b = a + Math.PI / 10, e = i % 2 === 0, s = e ? '#2B2723' : '#D9CFBF', r = e ? '#C8483B' : '#357A4F'; o += vak(34, 118, a, b, s, n) + vak(118, 156, a, b, r, 'T' + n) + vak(156, 214, a, b, s, n) + vak(214, 254, a, b, r, 'D' + n); const m = i * Math.PI / 10; o += `<text x="${(300 + 277 * Math.sin(m)).toFixed(1)}" y="${(310 - 277 * Math.cos(m)).toFixed(1)}" text-anchor="middle" font-size="30" font-weight="600" font-family="BC" fill="#F4F1EC" pointer-events="none">${n}</text>`; });
  return `<svg role="group" aria-label="Dartbord, tik waar je pijl zit" viewBox="0 0 600 600" style="width:100%;height:100%;min-height:0"><rect width="600" height="600" fill="transparent" data-a="gooi" data-x="Mis"/>${o}<circle cx="300" cy="300" r="34" fill="#357A4F" stroke="#0F0E0D" stroke-width="2" data-a="gooi" data-x="25"/><circle cx="300" cy="300" r="17" fill="#C8483B" stroke="#0F0E0D" stroke-width="2" data-a="gooi" data-x="Bull"/></svg>`;
}
const cijfers = (vast) => { const m = vast || maal; return `${vast ? '' : `<div class="rooster c3" style="gap:8px">${['Enkel', 'Dubbel', 'Triple'].map((x, i) => KN('maal', i + 1, x, maal === i + 1 ? 'aan' : '')).join('')}</div>`}<div class="rooster c4 gelijk w" style="gap:8px">${Array.from({ length: 20 }, (_, i) => KN('gooi', ['', '', 'D', 'T'][m] + (i + 1), i + 1, 'cf')).join('')}</div><div class="rooster c3" style="gap:8px">${vast ? (vast === 2 ? KN('gooi', 'Bull', 'Bull', 'cf mt') : '<span></span>') + '<span></span>' : KN('gooi', '25', '25', 'cf mt') + KN('gooi', 'Bull', 'Bull', 'cf mt')}${KN('gooi', 'Mis', 'Mis', 'mt')}</div>`; };
function scoreInvoer(s) {
  const tabs = `<div class="rooster c3" style="gap:8px">${[['totaal', 'Totaal'], ['pijl', 'Per pijl'], ['bord', 'Bord']].map(([k, x]) => KN('invoer', k, x, invoer === k ? 'aan' : '')).join('')}</div>`, p = s.sp[s.c];
  if (vraag) return tabs + `<div class="kaart w mid" style="justify-content:center"><h1>${vraag.v} uit!</h1><p class="g" style="font-size:20px">Met hoeveel pijlen?</p><div class="rooster c3 gelijk" style="height:200px">${[1, 2, 3].map((k) => `<button class="kn dik ${vraag.k.includes(k) ? 'aan' : ''}" ${vraag.k.includes(k) ? '' : 'disabled'} data-a="uitMet" data-x="${k}"><b>${k}</b></button>`).join('')}</div>${KN('invoer', 'totaal', 'Toch niet')}</div>`;
  if (invoer === 'pijl') return tabs + cijfers() + voet(s);
  if (invoer === 'bord') { const r = p.score != null && s.opt.dubbel && route(p.score, 3 - s.beurt.length); return tabs + `<div class="w" style="display:flex">${bord(r ? naam(r[0]) : '')}</div>` + `<div class="rij" style="gap:8px">${KN('terugpijl', '', ic('undo') + 'Terug', 'w')}${KN('gooi', 'Mis', 'Mis', 'w')}${KN('klaar', '', 'Beurt klaar', 'w aan')}</div>`; }
  return tabs + `<div class="rij" style="height:80px;padding:0 20px 0 8px;border-radius:10px;background:var(--v)">${`<button class="kn mt vk" style="width:64px" data-a="terugpijl" aria-label="Beurt terug">${ic('undo')}</button>`}<span class="w"></span><span class="n a" style="font-size:72px">${esc(getypt || (s.klaar && s.beurt[0]?.tot != null ? s.beurt[0].tot : '0'))}</span></div><div class="rooster c3" style="gap:8px">${[26, 41, 45, 60, 100, 140].map((x) => KN('snel', x, x, 'vl cf')).join('').replace(/cf"/g, 'cf" style="font-size:24px;min-height:46px"')}</div><div class="rooster c3 gelijk w" style="gap:8px">${[1,2,3,4,5,6,7,8,9].map((x) => KN('typ', x, x, 'cf')).join('')}<button class="kn g" data-a="wisc" aria-label="Wis cijfer">${ic('wisc', 30)}</button>${KN('typ', 0, 0, 'cf')}${KN('totaal', '', 'Invoer', 'aan')}</div>`;
}
function scoreBord(s) {
  const smal = s.sp.length > 2;
  return `<div class="rij uit w" style="gap:14px">${s.sp.map((p, i) => {
    const h = s.hist.filter((x) => x.p === i), nu = i === s.c, r = nu && p.score != null && s.opt.dubbel && !s.klaar && route(p.score, 3 - s.beurt.length), pj = h.reduce((t, x) => t + x.d.reduce((q, d) => q + (d.k || 1), 0), 0), pn = h.reduce((t, x) => t + x.pts, 0);
    const groots = p.score ?? p.punten;
    return `<section class="speler sp${i} ${nu ? 'nu' : ''}"><div class="rij"><span class="stip"></span><span class="s6 w kort" style="font-size:${smal ? 20 : 26}px">${esc(p.naam)}</span>${s.id === 'x01' ? `<span class="g s6">${p.legs} ${p.legs === 1 ? 'leg' : 'legs'}</span>` : ''}</div>
    ${s.id === 'een21' ? `<span class="g s6" style="font-size:22px">Je speelt ${p.doel} uit, beurt ${Math.min(3, p.nr + 1)} van 3</span>` : ''}<div class="n" style="font-size:${smal ? 130 : s.sp.length === 1 ? 300 : invoer === 'bord' ? 205 : 240}px;letter-spacing:-3px;padding:6px 0">${groots}</div>
    <span class="s6 ${nu ? '' : 'g'}" style="font-size:${smal ? 17 : 22}px">${s.id === 'een21' ? 'Beste: ' + p.best + ', ' + p.gelukt + ' keer uit' : 'Gemiddeld ' + komma(pj ? pn / pj * 3 : 0)}</span>
    ${nu && s.beurt.length && s.beurt[0].tot == null || nu && invoer !== 'totaal' ? vakjes(s) : ''}${r ? `<div class="uitg"><span>Uitgooien</span><span class="n">${r.map(naam).join(' ')}</span></div>` : ''}<span class="w"></span>${s.id === 'een21' ? '' : staven(h.slice(smal ? -4 : -7).map((x) => x.pts), i, smal || (nu && invoer !== 'totaal') ? 50 : 90)}</section>`;
  }).join('')}</div>`;
}
const kopjes = (s, f, gr = 100) => `<div class="rij" style="align-items:flex-start">${s.sp.map((p, i) => `<div class="w sp${i}"><div class="s6 pk kort" style="font-size:22px">${i === s.c ? '● ' : ''}${esc(p.naam)}</div><div class="n" style="font-size:${s.sp.length > 2 ? 70 : gr}px;margin-top:10px;${i === s.c ? '' : 'color:var(--g)'}">${f(p)}</div></div>`).join('')}</div>`;
const blokken = (n, i) => `<span class="sp${i}">${[1, 2, 3].map((k) => `<i class="blok ${n >= k ? 'v' : ''}"></i>`).join('')}</span>`;
const doelkop = (x, a, b, i) => `<div class="rij sp${i}" style="gap:28px"><span class="n pk" style="font-size:170px">${x}</span><div class="kol"><span class="s6" style="font-size:26px">${a}</span><span class="g">${b}</span></div></div>`;
const kruis = (n, i) => `<span class="sp${i} pk">${n ? `<svg role="img" aria-label="${n} keer" width="46" height="46" viewBox="0 0 52 52" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M13 39L39 13"/>${n > 1 ? '<path d="M13 13l26 26"/>' : ''}${n > 2 ? '<circle cx="26" cy="26" r="22"/>' : ''}</svg>` : ''}</span>`;
const tabel = (kop, rijen) => `<table><thead><tr>${kop.map((x) => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${rijen.map((r) => `<tr class="${r.nu ? 'nu' : ''}">${r.map((x, i) => i ? `<td>${x}</td>` : `<th scope="row">${esc(x)}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
const SCH = {
  score: (s) => [scoreBord(s), scoreInvoer(s), invoer === 'bord' ? 520 : 416],
  cricket(s) {
    const helft = Math.ceil(s.sp.length / 2), rij = (f, m, k) => { const c = s.sp.map(f); c.splice(helft, 0, m); return `<div class="trede" style="background:${k || 'var(--v)'}">${c.join('')}</div>`; };
    const l = `<div class="kol w"><div class="rij" style="align-items:flex-start">${(() => { const c = s.sp.map((p, i) => `<div class="w mid sp${i}"><div class="s6 pk kort">${i === s.c ? '● ' : ''}${esc(p.naam)}</div><div class="n" style="font-size:86px;margin-top:8px;${i === s.c ? '' : 'color:var(--g)'}">${p.punten}</div></div>`); c.splice(helft, 0, '<span style="width:90px"></span>'); return c.join(''); })()}</div><div class="ladder" style="gap:6px">${CR.map((n) => { const dicht = s.sp.every((p) => p.m[n] === 3); return rij((p, i) => kruis(p.m[n], dicht ? 9 : i), `<span class="n" style="font-size:42px;${dicht ? 'color:var(--l);text-decoration:line-through' : ''}">${n === 25 ? 'Bull' : n}</span>`); }).join('')}</div></div>`;
    return [l, vakjes(s) + `<div class="rooster c3" style="gap:8px">${['Enkel', 'Dubbel', 'Triple'].map((x, i) => KN('maal', i + 1, x, maal === i + 1 ? 'aan' : '')).join('')}</div><div class="rooster c2 gelijk w" style="gap:8px">${CR.slice(0, 6).map((n) => KN('gooi', ['', '', 'D', 'T'][maal] + n, n, 'cf')).join('')}${KN('gooi', maal > 1 ? 'Bull' : '25', maal > 1 ? 'Bull' : '25', 'cf')}${KN('gooi', 'Mis', 'Mis')}</div>` + voet(s), 416];
  },
  raak(s) {
    const p = s.sp[s.c];
    if (s.id === 'dubbels') { const t = Object.values(p.per), w = t.reduce((a, b) => a + b.w, 0), r = t.reduce((a, b) => a + b.r, 0), q = p.per[s.doel] || { r: 0, w: 0 }, nm = s.doel === 25 ? 'Bull' : 'D' + s.doel;
      return [`<div class="kaart w">${doelkop(nm, s.doel === 25 ? 'Gooi op de bull' : 'Gooi op dubbel ' + s.doel, q.w ? `${q.r} van de ${q.w} raak, dat is ${Math.round(100 * q.r / q.w)}%` : 'Nog geen pijlen op deze dubbel', 0)}<span class="w"></span><span class="g s6">Welke dubbel wil je oefenen?</span><div class="rooster c7" style="gap:8px">${[...Array(20).keys()].map((i) => i + 1).concat(25).map((n) => KN('doeldub', n, n === 25 ? 'Bull' : 'D' + n, 'cf' + (n === s.doel ? ' aan' : ''))).join('').replace(/cf( aan)?"/g, 'cf$1" style="font-size:26px"')}</div></div>`, `<div class="rooster c2 gelijk w" style="gap:10px">${dik(nm, 'Raak', 'erbij', 'aan')}${dik('Mis', 'Mis', 'volgende pijl')}</div><div class="kaart rol" data-k="dub" style="max-height:270px;padding:12px 16px">${tabel(['Dubbel', 'Raak', 'Score'], Object.entries(p.per).map(([n, x]) => [n === '25' ? 'Bull' : 'D' + n, x.r + ' van ' + x.w, Math.round(100 * x.r / x.w) + '%']).concat([['Totaal', r + ' van ' + w, w ? Math.round(100 * r / w) + '%' : '-']]))}</div>${KN('terugpijl', '', ic('undo') + 'Pijl terug', 'mt')}`, 440]; }
    const n = SPELLEN.klok.doel(p), nm = n === 25 ? 'Bull' : n;
    return [`<div class="kaart w">${s.sp.length > 1 ? kopjes(s, (q) => q.i > 19 ? 'Bull' : q.i + 1, 60) : ''}${doelkop(nm, 'Raak de ' + (n === 25 ? 'bull' : n), `${p.i} van de 21 vakken klaar, ${p.pijlen} pijlen`, s.c)}<span class="w"></span><div class="rooster c7" style="gap:8px">${[...Array(21).keys()].map((i) => `<div class="vakje ${i < p.i ? 'v' : i === p.i ? 'nu' : ''}">${i === 20 ? 'Bull' : i + 1}</div>`).join('')}</div></div>`, vakjes(s) + `<div class="rooster gelijk w" style="gap:10px">${dik(n, 'Raak', 'volgende vak', 'aan')}${dik('Mis', 'Mis', 'blijf op ' + nm)}</div>` + voet(s), 440];
  },
  shanghai(s) {
    const g = SPELLEN.shanghai, p = s.sp[s.c], t = g.doel(p), bull = t === 25, k = g.kan(s), nog = 3 - p.p, helft = Math.ceil(s.sp.length / 2), toch = k && k.n !== t && !s.klaar;
    const mix = (c, m) => { c.splice(helft, 0, m); return c.join(''); }, nm = (m) => naam({ n: k.n, m });
    return [`<div class="kaart w" style="padding:18px;gap:10px"><div class="rij">${mix(s.sp.map((q, i) => `<div class="w mid s6 sp${i} pk kort" style="font-size:22px">${i === s.c ? '● ' : ''}${esc(q.naam)}</div>`), '<span class="mid g s6" style="width:90px">Getal</span>')}</div><div class="ladder">${SH.map((n, i) => `<div class="trede ${i === p.i ? 'nu' : ''}">${mix(s.sp.map((q, j) => blokken(q.i > i ? 3 : q.i === i ? q.p : 0, j)), `<span class="n sp${s.c} ${i === p.i ? 'pk' : ''}">${n === 25 ? 'Bull' : n}</span>`)}</div>`).join('')}</div></div>`,
      `<div class="rij sp${s.c}" style="height:150px;gap:24px"><span class="n pk" style="font-size:165px">${bull ? 'Bull' : t}</span><div class="kol"><span class="s6" style="font-size:26px">${s.over != null ? 'Gewonnen' : 'Nog ' + nog + (nog === 1 ? ' punt' : ' punten')}</span><span class="g">${k ? 'Shanghai kan nog: ' + k.rest.map(nm).join(' en ') : bull ? 'De 25 is 1 punt, de bull is 2 punten' : 'Enkel, dubbel en triple in één beurt wint het hele potje'}</span></div></div>${vakjes(s)}<div class="rooster c4 w gelijk" style="gap:8px">${dik(bull ? '25' : t, bull ? '25' : t, '1 punt')}${dik(bull ? 'Bull' : 'D' + t, bull ? 'Bull' : 'D' + t, '2 punten')}${bull ? '<span></span>' : dik('T' + t, 'T' + t, '3 punten')}${dik('Mis', 'Mis', '0 punten')}</div>${toch ? `<div class="rij" style="gap:8px"><span class="s6">Of toch op de ${k.n}:</span>${k.rest.map((m) => KN('gooi', nm(m), nm(m) + (s.beurt.length === 2 ? ' is Shanghai' : ''), 'aan w mt')).join('')}</div>` : ''}${voet(s)}`, 600];
  },
  bob(s) {
    const g = SPELLEN.bob, p = s.sp[s.c], n = g.doel(p), nm = n === 25 ? 'Bull' : 'D' + n;
    return [`<div class="kaart w">${s.sp.length > 1 ? kopjes(s, (q) => q.punten, 60) : ''}${doelkop(nm, 'Gooi drie pijlen op ' + nm, `Raak is ${n * 2} erbij, drie keer mis is ${n * 2} eraf`, s.c)}<div class="rij"><span class="n" style="font-size:84px">${p.punten}</span><span class="g s6" style="font-size:20px">punten, ronde ${Math.min(21, p.i + 1)} van 21</span></div><span class="w"></span>${staven(p.reeks.slice(-11), s.c, 90)}</div>`, `<h1 style="font-size:24px">Hoeveel raak?</h1><div class="rooster c2 gelijk w">${[0, 1, 2, 3].map((k) => `<button class="kn dik" data-a="bob" data-x="${k}"><b>${k}</b><span>${k ? k * n * 2 + ' erbij' : n * 2 + ' eraf'}</span></button>`).join('')}</div>${KN('terugpijl', '', ic('undo') + 'Vorige ronde terug', 'mt')}`, 500];
  },
  halve(s) {
    const d = SPELLEN.halve.doel(s), p = s.sp[s.c];
    return [`<div class="kaart w">${tabel(['Doel', ...s.sp.map((q) => q.naam)], [['Start', ...s.sp.map(() => 40)], ...HALVE.map((h, i) => { const r = [h, ...s.sp.map((q, j) => q.reeks[i] ?? (i === s.ronde - 1 && j === s.c ? 'Nu gooien' : ''))]; r.nu = i === s.ronde - 1; return r; })]).replace(/<t([hd])(?=[ >])/g, '<t$1 style="font-size:21px;height:50px"')}</div>`,
      `<span class="s6" style="font-size:20px">${esc(p.naam)}: raak je niets, dan houd je ${Math.ceil(p.punten / 2)} over.</span>${vakjes(s)}` + (d === 'Dubbel' ? cijfers(2) : d === 'Triple' ? cijfers(3) : `<div class="rooster c2 gelijk w" style="gap:10px">${d === 'Bull' ? dik('25', '25', '25 punten') + dik('Bull', 'Bull', '50 punten') : dik(d, d, 'Enkel') + dik('D' + d, d * 2, 'Dubbel') + dik('T' + d, d * 3, 'Triple')}${dik('Mis', 'Mis', '0 punten')}</div>`) + voet(s), 440];
  },
  killer(s) {
    const p = s.sp[s.c];
    return [`<div class="kol w">${s.sp.map((q, i) => `<div class="kaart w sp${i}" style="flex-direction:row;align-items:center;padding:0 28px;${i === s.c ? 'box-shadow:inset 0 0 0 3px var(--p)' : ''};${q.uit ? 'opacity:.4' : ''}"><span class="n pk" style="font-size:86px;width:140px">D${q.doel}</span><div class="w"><div class="s6 kort" style="font-size:26px">${esc(q.naam)}</div><div class="g">${q.uit ? 'Ligt eruit' : q.killer ? 'Killer' : 'Nog geen killer'}</div></div><div class="rij" style="gap:12px" role="img" aria-label="${q.levens} levens">${[1, 2, 3].map((k) => `<i class="blok ${q.levens >= k ? 'v' : ''}" style="width:24px;height:80px"></i>`).join('')}</div></div>`).join('')}</div>`,
      `${vakjes(s)}<span class="s6" style="font-size:22px">${p.killer ? 'Wat raakte je?' : 'Raak eerst je eigen dubbel'}</span><div class="rooster c2 gelijk w" style="gap:10px">${s.sp.filter((q) => !q.uit).map((q) => dik('D' + q.doel, 'D' + q.doel, q === p ? (p.killer ? 'eigen, 1 leven eraf' : 'je wordt killer') : p.killer ? esc(q.naam) + ', 1 leven eraf' : esc(q.naam))).join('')}${dik('Mis', 'Mis', 'niets gebeurt')}</div>${voet(s)}`, 440];
  },
  golf(s) {
    return [`<div class="kaart w">${tabel(['Hole', ...s.sp.map((q) => q.naam)], [...Array(9).keys()].map((i) => { const r = [String(i + 1), ...s.sp.map((q, j) => q.reeks[i] ?? (i === s.ronde - 1 && j === s.c ? 'Nu gooien' : ''))]; r.nu = i === s.ronde - 1; return r; })).replace(/<t([hd])(?=[ >])/g, '<t$1 style="font-size:20px;height:44px"')}<span class="w"></span><div class="rij"><span class="g s6 w" style="font-size:20px">Totaal, laagste wint</span>${s.sp.map((q, i) => `<span class="n sp${i} pk" style="font-size:54px;min-width:80px;text-align:right">${q.punten}</span>`).join('')}</div></div>`,
      `<span class="s6" style="font-size:22px">Gooi op de ${s.ronde}. Je laatste pijl telt.</span>${vakjes(s)}<div class="rooster c2 gelijk w" style="gap:10px">${dik('D' + s.ronde, '1', 'Dubbel')}${dik('T' + s.ronde, '2', 'Triple')}${dik(s.ronde, '3', 'Enkel')}${dik('Mis', '5', 'Mis')}</div>${voet(s)}`, 440];
  },
  bke(s) {
    return [`<div class="rooster c3 gelijk w" style="gap:10px">${s.opt.vakken.map((v, i) => { const w = s.van9[i]; return `<button class="kn dik ${w == null ? 'vl' : 'sp' + w}" ${w == null ? '' : 'disabled'} style="${w == null ? '' : 'opacity:1;background:var(--p);color:var(--i)'}${s.rij?.includes(i) ? ';outline:5px solid var(--t);outline-offset:-5px' : ''}" data-a="gooi" data-x="${naam(v)}"><b style="font-size:80px">${naam(v)}</b><span style="${w == null ? '' : 'color:var(--i)'}">${w == null ? 'Vrij' : esc(s.sp[w].naam)}</span></button>`; }).join('')}</div>`,
      `<div class="kaart"><span class="s6" style="font-size:22px">Drie op een rij wint</span><span class="g">Raak je een vrij vak, tik dan dat vak aan. Geraakt is geclaimd.</span>${s.sp.map((p, i) => `<div class="rij sp${i}"><span class="stip"></span><span class="s6 kort ${i === s.c ? 'pk' : 'g'}">${esc(p.naam)}${i === s.c ? ' gooit' : ''}</span></div>`).join('')}</div>${vakjes(s)}<div class="rooster gelijk w">${dik('Mis', 'Mis', 'geen vak geraakt')}</div>${voet(s)}`, 440];
  },
};
A.bob = (x) => { const s = speel(spel), n = SPELLEN.bob.doel(s.sp[s.c]), k = +x; if (s.klaar || s.sp[s.c].bot) return; clearTimeout(tijd); for (let i = 0; i < 2; i++) spel.log.push(i < k ? { t: 'd', n, m: 2 } : { t: 'd', n: 0, m: 0 }); doe(k > 2 ? { t: 'd', n, m: 2 } : { t: 'd', n: 0, m: 0 }); };
export function spelen() {
  if (!spel) return kiezen();
  const s = speel(spel), g = SPELLEN[spel.id], [l, r, b] = SCH[g.invoer](s), bot = s.sp[s.c].bot;
  const info = s.id === 'x01' ? `${s.opt.start}, eerste tot ${s.opt.legs}` : g.oefen ? s.sp[0].pijlen + ' pijlen' : s.id === 'hoog' ? `Ronde ${Math.min(10, s.ronde)} van 10` : s.id === 'halve' ? `Ronde ${Math.min(8, s.ronde)} van 8` : s.id === 'golf' ? `Hole ${Math.min(9, s.ronde)} van 9` : 'Ronde ' + s.ronde;
  return `<div class="rij" style="height:52px;flex:none"><button class="kn vk vl" data-a="stopspel" aria-label="Terug, spel blijft bewaard">${ic('terug')}</button><h1 style="font-size:26px">${esc(s.id === 'x01' ? s.opt.start + (s.opt.dubbel ? ', dubbel uit' : '') : g.naam)}</h1>${KN('weg', '', g.oefen ? 'Klaar met oefenen' : 'Spel stoppen', 'leeg')}<span class="w"></span><button class="stem ${inst.stem ? '' : 'uitst'}" data-a="inst" data-x="stem" aria-label="Stem ${inst.stem ? 'aan' : 'uit'}">${ic('volume')}<span class="kort">${esc(gezegd || zegTekst(s.zeg, true) || 'Gooi maar')}</span></button><span class="g s6">${esc(info)}</span></div>
  <div class="rij uit w" style="gap:20px">${l}<div class="kol" style="gap:10px;width:${b}px;flex:none;${bot ? 'pointer-events:none;opacity:.45' : ''}" ${bot ? 'inert' : ''}>${r}</div></div>`;
}
export function uitslagScherm() {
  if (!uitslag) return kiezen();
  const { s } = uitslag, w = s.over >= 0 ? s.sp[s.over] : null, g = SPELLEN[s.id], h = s.hist.at(-1), uit = h?.uit;
  const gem = (i) => { const t = s.hist.filter((x) => x.p === i), k = t.reduce((a, x) => a + x.d.reduce((q, d) => q + (d.k || 1), 0), 0); return k ? komma(t.reduce((a, x) => a + x.pts, 0) / k * 3) : '-'; }, hb = (i) => Math.max(0, ...s.hist.filter((x) => x.p === i).map((x) => x.pts));
  const rij = [['Pijlen', ...s.sp.map((p) => p.pijlen)]];
  if (s.id === 'x01') rij.unshift(['Legs', ...s.sp.map((p) => p.legs)], ['Gemiddelde', ...s.sp.map((_, i) => gem(i))], ['Hoogste beurt', ...s.sp.map((_, i) => hb(i))]);
  else if (s.sp[0].punten != null) rij.unshift(['Punten', ...s.sp.map((p) => p.punten)]);
  const kopt = s.shanghai ? 'Shanghai!' : s.sp.length === 1 ? 'Klaar' : w ? 'Gewonnen' : 'Gelijk';
  return `<div class="rooster w c2" style="gap:20px"><div class="kaart sp${Math.max(0, s.over)}" style="background:var(--p);color:var(--i);padding:32px"><div class="rij">${ic('dart', 40)}<span class="w"></span><span class="s6" style="font-size:22px">${esc(g.naam)}</span></div><span class="w"></span><h1 style="font-size:40px">${w ? esc(w.naam) : 'Niemand wint'}</h1><div class="n" style="font-size:150px;letter-spacing:-2px">${kopt}</div><span class="s6" style="font-size:26px">${uit ? uit.van + ' uit' + (h.d[0]?.tot == null ? ' met ' + h.d.map(naam).join(', ') : '') : w && s.sp.length > 1 ? '' : ''}</span></div>
  <div class="kaart" style="padding:28px">${tabel(['', ...s.sp.map((p) => p.naam)], rij).replace(/<t([hd])(?=[ >])/g, '<t$1 style="font-size:22px;height:62px"')}<span class="w"></span>${KN('opnieuw', '', 'Nog een keer', 'aan groot')}<div class="rij">${KN('herstel', '', ic('undo') + 'Klopt niet', 'mt w')}${KN('naardarts', '', 'Ander spel', 'mt w')}</div></div></div>`;
}

// ---- statistieken
let tab = 'Overzicht', wie = 0, kas = null;
A.statTab = (x) => { tab = x; teken(); }; A.statWie = () => { wie = (wie + 1) % inst.spelers.length; kas = null; teken(); };
export function cijfersVan(n) { const l = lees('spellen', []); if (spel) l.push(pak({ ...spel, tot: Date.now() })); const sl = n + l.length + ':' + (spel?.log.length || 0) + new Date().toDateString(); if (kas?.sl !== sl) kas = { sl, r: bereken(l, n) }; return kas.r; }
const kpi = (a, x, b, m = 64) => `<div class="kaart" style="gap:10px;justify-content:space-between"><span class="g s6">${a}</span><span class="n" style="font-size:${m}px">${x}</span><span class="g">${b || ''}</span></div>`;
const meet = (l, v, m, r) => `<div class="meet"><span style="width:74px">${l}</span><i><u style="width:${m ? 100 * v / m : 0}%"></u></i><span style="min-width:56px;text-align:right">${r ?? v}</span></div>`;
const zuil = (v, l, h, b = 42, f = (x) => Math.round(x)) => { const m = Math.max(1, ...v); return `<div class="staven" style="gap:${b / 2}px">${v.map((x, i) => `<div class="staaf">${f(x)}<i style="width:${b}px;height:${Math.max(3, Math.round(x / m * h))}px;${i === v.length - 1 ? 'background:var(--a)' : ''}"></i><small>${l[i]}</small></div>`).join('')}</div>`; };
function warmte(vk) {
  const m = Math.max(1, ...Object.values(vk)), kl = (x) => { const q = Math.sqrt((vk[x] || 0) / m), a = [38, 35, 31], b = [245, 181, 68]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * q)).join()})`; };
  let o = bord('').replace(/ data-a="gooi"/g, ''); o = o.replace(/fill="#[0-9A-F]+" (stroke="#0F0E0D" stroke-width="2") data-x="([^"]+)"/g, (_, st, x) => `fill="${kl(x)}" ${st}`).replace('Dartbord, tik waar je pijl zit', 'Hoe feller, hoe vaker geraakt'); return o;
}
export function stats() {
  const n = inst.spelers[wie] || inst.spelers[0], r = cijfersVan(n), pc = (a, b) => b ? Math.round(100 * a / b) + '%' : '-';
  const kop = `<div class="rij"><button class="kn vk vl" data-a="ga" data-x="darts" aria-label="Terug naar darts">${ic('terug')}</button><h1>Statistieken</h1><div class="rij" style="gap:8px">${['Overzicht', 'Pijlen', 'Uitgooien', 'Per spel', 'Records'].map((x) => KN('statTab', x, x, tab === x ? 'aan' : 'vl')).join('')}</div><span class="w"></span><button class="kn leeg a kort" style="max-width:190px" data-a="statWie">${esc(n)}</button></div>`;
  if (!r.pijlen) return kop + `<div class="kaart leegt">${ic('dart', 56)}<span>Nog geen pijlen gegooid door ${esc(n)}.<br>Na je eerste spel staan hier je cijfers.</span></div>`;
  const uur = r.tijd / 36e5, d = Object.entries(r.dub).sort((a, b) => b[1].w - a[1].w).slice(0, 7);
  const S = {
    Overzicht: () => `<div class="rooster c4">${kpi('Pijlen gegooid', getal(r.pijlen), 'sinds je eerste spel')}${kpi('Gemiddelde per beurt', komma(r.gemiddeld), 'eerste 9 pijlen: ' + komma(r.eerste9))}${kpi('Legs gewonnen', pc(r.legsWin, r.legs), `${r.legsWin} van de ${r.legs}`)}${kpi('Speeltijd', uur < 1 ? Math.round(uur * 60) + ' min' : Math.round(uur) + ' uur', r.spellen + (r.spellen === 1 ? ' spel' : ' spellen'))}</div><div class="rooster w" style="grid-template-columns:1.5fr 1fr"><div class="kaart"><h2>Gemiddelde, laatste 10 wedstrijden 501</h2><span class="w"></span>${r.gem.length ? zuil(r.gem.slice(-10), r.gem.slice(-10).map((_, i) => i + 1), 210) : '<span class="g">Speel een potje 501 om je gemiddelde te zien.</span>'}</div><div class="kaart"><h2>Hoge beurten</h2>${meet('60+', r.h60, r.h60)}${meet('100+', r.h100, r.h60)}${meet('140+', r.h140, r.h60)}${meet('180', r.h180, r.h60)}<span class="w"></span>${[['Beste leg 501', r.kortLeg ? r.kortLeg + ' pijlen' : '-'], ['Hoogste beurt', r.hoogBeurt || '-'], ['Hoogste uitgooi', r.uitHoog[0]?.v || '-']].map(([a, b]) => `<div class="rij"><span class="g s6 w">${a}</span><span class="s6">${b}</span></div>`).join('')}</div></div>`,
    Pijlen: () => { const top = Object.entries(r.vak).filter(([k]) => k !== 'Mis').sort((a, b) => b[1] - a[1]).slice(0, 5); return `<div class="rooster w" style="grid-template-columns:480px 1fr"><div class="kaart"><h2>Waar je pijlen landen</h2><div class="w" style="display:flex">${warmte(r.vak)}</div><span class="g" style="font-size:16px">Hoe feller, hoe vaker raak. Telt ${getal(r.los)} pijlen die je per stuk of op het bord invoerde.</span></div><div class="kol"><div class="rooster c4">${[['Vandaag', r.vandaag], ['Deze week', r.week], ['Deze maand', r.maand], ['Totaal', r.pijlen]].map(([a, b]) => kpi(a, getal(b), 'pijlen', 46)).join('')}</div><div class="rooster c2 w"><div class="kaart" style="justify-content:space-between"><h2>Soort vak</h2>${Object.entries(r.soort).map(([k, v]) => meet(k, v, Math.max(...Object.values(r.soort)), pc(v, r.los))).join('')}</div><div class="kaart"><h2>Vaakst geraakt</h2>${top.length ? top.map(([k, v]) => meet(k, v, top[0][1])).join('') : '<span class="g">Nog geen losse pijlen.</span>'}</div></div></div></div>`; },
    Uitgooien: () => `<div class="rooster c3">${kpi('Uitgooien gelukt', pc(r.raak, r.pogingen), `${r.raak} van de ${r.pogingen} pijlen op een dubbel`)}${kpi('Hoogste uitgooi', r.uitHoog[0]?.v || '-', r.uitHoog[0]?.hoe)}${kpi('Pijlen nodig per dubbel', r.raak ? komma(r.pogingen / r.raak) : '-', 'gemiddeld')}</div><div class="rooster w" style="grid-template-columns:1.3fr 1fr"><div class="kaart">${d.length ? tabel(['Dubbel', 'Raak', 'Score'], d.map(([k, v]) => [k === '25' ? 'Bull' : 'D' + k, v.r + ' van ' + v.w, pc(v.r, v.w)])) : '<span class="g">Voer je pijlen los in, dan zie je hier welke dubbel het best gaat.</span>'}</div><div class="kaart"><h2>Hoogste uitgooien</h2>${r.uitHoog.map((u, i) => `<div class="rij"><span class="n ${i ? '' : 'a'}" style="font-size:46px;width:84px">${u.v}</span><span class="s6">${u.hoe || 'ingevoerd als totaal'}</span></div>`).join('') || '<span class="g">Nog niets uitgegooid.</span>'}</div></div>`,
    'Per spel': () => `<div class="kaart w" style="padding:10px 14px">${tabel(['Spel', 'Gespeeld', 'Gewonnen', 'Pijlen', 'Beste'], VOLGORDE.map((id) => { const q = r.per[id]; return [SPELLEN[id].naam, q?.gespeeld || 0, q?.tegen ? q.gewonnen + ' van ' + q.tegen : '', getal(q?.pijlen || 0), q?.beste != null ? q.beste + ' ' + eenheid[id] : '']; }))}</div>`,
    Records: () => `<div class="rooster c4">${kpi('Kortste leg 501', r.kortLeg || '-', 'pijlen', 58)}${kpi('Beste gemiddelde', r.beste ? komma(r.beste) : '-', 'in één wedstrijd', 58)}${kpi('Hoogste uitgooi', r.uitHoog[0]?.v || '-', r.uitHoog[0]?.hoe, 58)}${kpi('Hoogste beurt', r.hoogBeurt || '-', r.h180 + ' keer 180', 58)}${kpi('Winstreeks', r.reeks, 'wedstrijden', 58)}${kpi('Meeste pijlen', getal(r.besteDag), 'op één dag', 58)}${kpi("Bob's 27", r.per.bob?.beste ?? '-', 'punten', 58)}${kpi('High Score', r.per.hoog?.beste ?? '-', 'punten', 58)}</div><div class="kaart w"><h2>Pijlen per week</h2><span class="w"></span>${zuil(r.weken.map((x) => x.v), r.weken.map((x) => 'wk ' + x.nr), 130, 78, getal)}</div>`,
  };
  return kop + S[tab]();
}
export const muziekDarts = () => { const r = cijfersVan(inst.spelers[0]).muziek; return Object.entries(r).filter(([k, v]) => v.d >= (k ? 15 : 9)).map(([k, v]) => ({ id: k, naam: k ? wieIs(k)?.n || 'Onbekend nummer' : 'Zonder muziek', foto: k ? wieIs(k)?.f : '', g: v.p / v.d * 3 })).sort((a, b) => b.g - a.g); };
void groot; void punten;
