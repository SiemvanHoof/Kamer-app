// Rekent alle dartstatistieken uit de bewaarde spellen.
import { SPELLEN, speel, uitpak, naam, punten } from './spellen.js';
const dag = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const maandag = (t) => { const d = new Date(dag(t)); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
export function weeknr(t) { const d = new Date(maandag(t)); d.setDate(d.getDate() + 3); const j = new Date(d.getFullYear(), 0, 4); return 1 + Math.round((maandag(d) - maandag(j)) / 6048e5); }
const HOOG = [40, 60, 80, 100, 120, 140, 160, 180];
export function filter(spellen, periode, start, nu = Date.now()) {
  const d = new Date(nu), van = { Vandaag: dag(nu), 'Deze week': maandag(nu), 'Deze maand': new Date(d.getFullYear(), d.getMonth(), 1).getTime(), 'Dit jaar': new Date(d.getFullYear(), 0, 1).getTime() }[periode] || 0;
  return spellen.filter((x) => x.van >= van && (!start || x.id === 'x01' && x.opt.start === start));
}
export function wedstrijd(s, i) { // cijfers van één speler in één wedstrijd X01
  const h = s.hist.filter((x) => x.p === i), n = (x) => x.d.reduce((t, d) => t + (d.k || 1), 0), som = (l) => l.reduce((t, x) => t + x.pts, 0), pijl = (l) => l.reduce((t, x) => t + n(x), 0), leg = {};
  for (const x of h) (leg[x.leg] ||= []).push(x);
  const eerste = Object.values(leg).flatMap((l) => l.slice(0, 3)), pog = h.flatMap((x) => x.pog || []), uit = h.filter((x) => x.uit), legs = uit.map((x) => x.uit.leg), gem = (l) => pijl(l) ? som(l) / pijl(l) * 3 : 0;
  return { gem: gem(h), eerste9: gem(eerste), leg: gem(leg[s.legnr] || []), pijlen: pijl(h), pog: pog.length, raak: pog.filter((x) => x.raak).length, best: legs.length ? Math.min(...legs) : 0, slecht: legs.length ? Math.max(...legs) : 0, hoog: Math.max(0, ...h.map((x) => x.pts)), uitHoog: Math.max(0, ...uit.map((x) => x.uit.van)), laatste: h.at(-1)?.pts, tel: Object.fromEntries(HOOG.map((v, k) => [v, h.filter((x) => x.pts >= v && (k === 7 || x.pts < HOOG[k + 1])).length])) };
}
export function bereken(spellen, wie, nu = Date.now()) {
  const r = { pijlen: 0, vandaag: 0, week: 0, maand: 0, tijd: 0, spellen: 0, legs: 0, legsWin: 0, beurten: 0, pts: 0, p9: 0, d9: 0, x01pijlen: 0, tel: Object.fromEntries(HOOG.map((v) => [v, 0])), h180: 0, hoogBeurt: 0, eersteHoog: 0, legPijl: [], gespeeld: 0, winst: 0, uitHoog: [], kortLeg: 0, langLeg: 0, gem: [], beste: 0, vak: {}, soort: { Enkel: 0, Dubbel: 0, Triple: 0, Bull: 0, Mis: 0 }, los: 0, dub: {}, pogingen: 0, raak: 0, per: {}, dagen: {}, weken: [], reeks: 0, muziek: {} };
  const dagen = {}, weken = {}; let reeks = 0;
  for (const ruw of [...spellen].sort((a, b) => a.van - b.van)) {
    const sp = uitpak(ruw), ik = sp.spelers.findIndex((p) => p.naam === wie && !p.bot); if (ik < 0) continue;
    const s = speel(sp), p = s.sp[ik], g = SPELLEN[sp.id], win = s.over === ik && s.sp.length > 1;
    if (!p.pijlen) continue;
    r.spellen++; r.pijlen += p.pijlen; r.tijd += Math.max(0, Math.min((sp.tot || sp.van) - sp.van, 4 * 36e5));
    if (dag(sp.van) === dag(nu)) r.vandaag += p.pijlen; if (maandag(sp.van) === maandag(nu)) r.week += p.pijlen;
    const a = new Date(sp.van), b = new Date(nu); if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) r.maand += p.pijlen;
    dagen[dag(sp.van)] = (dagen[dag(sp.van)] || 0) + p.pijlen; weken[maandag(sp.van)] = (weken[maandag(sp.van)] || 0) + p.pijlen;
    const q = r.per[sp.id] ||= { gespeeld: 0, gewonnen: 0, pijlen: 0, beste: null, tegen: 0 };
    q.gespeeld++; q.pijlen += p.pijlen; if (s.sp.length > 1 && s.over != null) { q.tegen++; r.gespeeld++; if (win) { q.gewonnen++; r.winst++; } reeks = win ? reeks + 1 : 0; r.reeks = Math.max(r.reeks, reeks); }
    const best = (v, laag) => { if (v != null && (q.beste == null || (laag ? v < q.beste : v > q.beste))) q.beste = v; };
    // de nog niet afgemaakte beurt telt ook mee voor de pijlen
    const mijn = s.hist.filter((h) => h.p === ik); if (s.c === ik && s.beurt.length && !s.geboekt) mijn.push({ p: ik, d: s.beurt, pts: null, pog: s.poging });
    for (const h of mijn) for (const d of h.d) if (d.tot == null) {
      r.los++; r.vak[naam(d)] = (r.vak[naam(d)] || 0) + 1;
      r.soort[!d.m ? 'Mis' : d.n === 25 ? 'Bull' : ['', 'Enkel', 'Dubbel', 'Triple'][d.m]]++;
    }
    for (const h of mijn) for (const x of h.pog || []) { if (sp.id === 'dubbels' || sp.id === 'rond') continue; r.pogingen++; if (!x.n) { if (x.raak) r.raak++; continue; } const y = r.dub[x.n] ||= { r: 0, w: 0 }; y.w++; if (x.raak) { r.raak++; y.r++; } }
    if (sp.id === 'x01') {
      let pp = 0, dd = 0; const legb = {};
      for (const h of mijn) {
        if (h.pts == null) continue; const k = h.d.reduce((t, d) => t + (d.k || 1), 0);
        r.beurten++; pp += h.pts; dd += k; r.hoogBeurt = Math.max(r.hoogBeurt, h.pts);
        for (let i = 7; i >= 0; i--) if (h.pts >= HOOG[i]) { r.tel[HOOG[i]]++; break; } if (h.pts === 180) r.h180++;
        legb[h.leg] = (legb[h.leg] || 0) + 1; if (legb[h.leg] === 1) r.eersteHoog = Math.max(r.eersteHoog, h.pts); if (legb[h.leg] <= 3) { r.p9 += h.pts; r.d9 += k; }
        if (h.uit) { r.uitHoog.push({ v: h.uit.van, hoe: h.d.some((d) => d.tot != null) ? '' : h.d.map(naam).join(', ') }); r.legPijl.push(h.uit.leg); if (sp.opt.start === 501) { r.kortLeg = r.kortLeg ? Math.min(r.kortLeg, h.uit.leg) : h.uit.leg; r.langLeg = Math.max(r.langLeg, h.uit.leg); } best(h.uit.leg, true); }
        if (h.tr) { const m = r.muziek[h.tr] ||= { p: 0, d: 0 }; m.p += h.pts; m.d += k; } else { const m = r.muziek[''] ||= { p: 0, d: 0 }; m.p += h.pts; m.d += k; }
      }
      r.pts += pp; r.x01pijlen += dd; if (dd >= 9) { const gem = pp / dd * 3; r.gem.push(gem); r.beste = Math.max(r.beste, gem); }
      r.legsWin += p.legsTot; r.legs += s.sp.reduce((t, x) => t + x.legsTot, 0);
    } else if (sp.id === 'cricket' && (sp.opt.soort || 'gewoon') !== 'gewoon') { /* andere telling, geen record */ }
    else if (sp.id === 'hoog') { if (s.over != null) best(Math.round(p.punten / sp.opt.rondes)); }
    else if (sp.id === 'klok') { if (s.over === ik && (sp.opt.vak || 'alles') === 'alles') best(p.pijlen, true); }
    else if (sp.id === 'shanghai') { if (s.shanghai && s.over === ik) q.beste = (q.beste || 0) + 1; }
    else if (sp.id === 'wuit') { if (s.over != null) best(p.gelukt); for (const h of mijn) if (h.uit) r.uitHoog.push({ v: h.uit.van, hoe: h.d.some((d) => d.tot != null) ? '' : h.d.map(naam).join(', ') }); }
    else if (sp.id === 'dubbels') { const t = Object.values(p.per), w = t.reduce((x, y) => x + y.w, 0); if (w >= 9) best(Math.round(100 * t.reduce((x, y) => x + y.r, 0) / w)); }
    else if (sp.id === 'een21') { best(p.best); for (const h of mijn) if (h.uit) r.uitHoog.push({ v: h.uit.van, hoe: h.d.some((d) => d.tot != null) ? '' : h.d.map(naam).join(', ') }); }
    else if (sp.id === 'golf') { if (s.over != null) best(p.punten, true); }
    else if (sp.id === 'killer') { if (win) best(p.levens); }
    else if (p.punten != null && (s.over != null)) best(p.punten);
  }
  r.uitHoog.sort((a, b) => b.v - a.v); r.uitHoog.length = Math.min(5, r.uitHoog.length);
  r.gemiddeld = r.x01pijlen ? r.pts / r.x01pijlen * 3 : 0; r.eerste9 = r.d9 ? r.p9 / r.d9 * 3 : 0;
  r.besteDag = Math.max(0, ...Object.values(dagen));
  for (let i = 7; i >= 0; i--) { const d = new Date(maandag(nu)); d.setDate(d.getDate() - 7 * i); r.weken.push({ nr: weeknr(d.getTime()), v: weken[d.getTime()] || 0 }); }
  return r;
}
export const eenheid = { x01: 'pijlen', cricket: 'punten', klok: 'pijlen', shanghai: 'keer Shanghai', bob: 'punten', dubbels: '% raak', hoog: 'per beurt', halve: 'punten', killer: 'levens over', een21: 'gehaald', golf: 'slagen', bke: '', enkels: 'punten', rond: 'raak', wuit: 'uit' };
void punten;
