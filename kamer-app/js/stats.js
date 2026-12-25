// Rekent alle dartstatistieken uit de bewaarde spellen.
import { SPELLEN, speel, uitpak, naam, punten } from './spellen.js';
const dag = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const maandag = (t) => { const d = new Date(dag(t)); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
export function weeknr(t) { const d = new Date(maandag(t)); d.setDate(d.getDate() + 3); const j = new Date(d.getFullYear(), 0, 4); return 1 + Math.round((maandag(d) - maandag(j)) / 6048e5); }
export function bereken(spellen, wie, nu = Date.now()) {
  const r = { pijlen: 0, vandaag: 0, week: 0, maand: 0, tijd: 0, spellen: 0, legs: 0, legsWin: 0, beurten: 0, pts: 0, p9: 0, d9: 0, x01pijlen: 0, h60: 0, h100: 0, h140: 0, h180: 0, hoogBeurt: 0, uitHoog: [], kortLeg: 0, gem: [], beste: 0, vak: {}, soort: { Enkel: 0, Dubbel: 0, Triple: 0, Bull: 0, Mis: 0 }, los: 0, dub: {}, pogingen: 0, raak: 0, per: {}, dagen: {}, weken: [], reeks: 0, muziek: {} };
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
    q.gespeeld++; q.pijlen += p.pijlen; if (s.sp.length > 1 && s.over != null) { q.tegen++; if (win) q.gewonnen++; reeks = win ? reeks + 1 : 0; r.reeks = Math.max(r.reeks, reeks); }
    const best = (v, laag) => { if (v != null && (q.beste == null || (laag ? v < q.beste : v > q.beste))) q.beste = v; };
    // de nog niet afgemaakte beurt telt ook mee voor de pijlen
    const mijn = s.hist.filter((h) => h.p === ik); if (s.c === ik && s.beurt.length && !s.geboekt) mijn.push({ p: ik, d: s.beurt, pts: null, pog: s.poging });
    for (const h of mijn) for (const d of h.d) if (d.tot == null) {
      r.los++; r.vak[naam(d)] = (r.vak[naam(d)] || 0) + 1;
      r.soort[!d.m ? 'Mis' : d.n === 25 ? 'Bull' : ['', 'Enkel', 'Dubbel', 'Triple'][d.m]]++;
    }
    for (const h of mijn) for (const x of h.pog || []) { if (sp.id === 'dubbels') continue; if (!x.n) continue; r.pogingen++; const y = r.dub[x.n] ||= { r: 0, w: 0 }; y.w++; if (x.raak) { r.raak++; y.r++; } }
    if (sp.id === 'x01') {
      let pp = 0, dd = 0; const legb = {};
      for (const h of mijn) {
        if (h.pts == null) continue; const k = h.d.reduce((t, d) => t + (d.k || 1), 0);
        r.beurten++; pp += h.pts; dd += k; r.hoogBeurt = Math.max(r.hoogBeurt, h.pts);
        if (h.pts >= 60) r.h60++; if (h.pts >= 100) r.h100++; if (h.pts >= 140) r.h140++; if (h.pts === 180) r.h180++;
        legb[h.leg] = (legb[h.leg] || 0) + 1; if (legb[h.leg] <= 3) { r.p9 += h.pts; r.d9 += k; }
        if (h.uit) { r.uitHoog.push({ v: h.uit.van, hoe: h.d.some((d) => d.tot != null) ? '' : h.d.map(naam).join(', ') }); if (sp.opt.start === 501) r.kortLeg = r.kortLeg ? Math.min(r.kortLeg, h.uit.leg) : h.uit.leg; best(h.uit.leg, true); }
        if (h.tr) { const m = r.muziek[h.tr] ||= { p: 0, d: 0 }; m.p += h.pts; m.d += k; } else { const m = r.muziek[''] ||= { p: 0, d: 0 }; m.p += h.pts; m.d += k; }
      }
      r.pts += pp; r.x01pijlen += dd; if (dd >= 9) { const gem = pp / dd * 3; r.gem.push(gem); r.beste = Math.max(r.beste, gem); }
      r.legsWin += p.legs; r.legs += s.sp.reduce((t, x) => t + x.legs, 0);
    } else if (sp.id === 'klok') { if (s.over === ik) best(p.pijlen, true); }
    else if (sp.id === 'shanghai') { if (s.shanghai && s.over === ik) q.beste = (q.beste || 0) + 1; }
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
export const eenheid = { x01: 'pijlen', cricket: 'punten', klok: 'pijlen', shanghai: 'keer Shanghai', bob: 'punten', dubbels: '% raak', hoog: 'punten', halve: 'punten', killer: 'levens over', een21: 'gehaald', golf: 'slagen', bke: '' };
void punten;
