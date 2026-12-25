// Klok, weer, agenda, wekkers en timers.
import { esc, ic, inst, zet, lees, bewaar, klok, twee, iso, datum, DAG, duur } from './basis.js';
import { T, A, SCHERM, teken, meld, sch, $ } from './kern.js';
const KN = (a, x, i, k = '') => `<button class="kn ${k}" data-a="${a}" data-x="${esc(x)}">${i}</button>`;

// ---- weer (Open-Meteo, gratis en zonder account)
const SOORT = { 0: 'Helder', 1: 'Vrijwel helder', 2: 'Licht bewolkt', 3: 'Bewolkt', 45: 'Mist', 48: 'Mist met rijp', 51: 'Motregen', 53: 'Motregen', 55: 'Motregen', 56: 'IJzel', 57: 'IJzel', 61: 'Lichte regen', 63: 'Regen', 65: 'Zware regen', 66: 'IJzel', 67: 'IJzel', 71: 'Lichte sneeuw', 73: 'Sneeuw', 75: 'Veel sneeuw', 77: 'Sneeuw', 80: 'Buien', 81: 'Buien', 82: 'Zware buien', 85: 'Sneeuwbuien', 86: 'Sneeuwbuien', 95: 'Onweer', 96: 'Onweer met hagel', 99: 'Onweer met hagel' };
export let weer = lees('weer', null);
export async function haalWeer() {
  try { const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${inst.plek.lat}&longitude=${inst.plek.lon}&current=temperature_2m,apparent_temperature,weather_code&hourly=temperature_2m,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=7`); if (!r.ok) return; const j = await r.json(); weer = { t: Date.now(), nu: Math.round(j.current.temperature_2m), voelt: Math.round(j.current.apparent_temperature), soort: SOORT[j.current.weather_code] || '', uur: j.hourly.time.map((x, i) => ({ t: x, v: Math.round(j.hourly.temperature_2m[i]), r: j.hourly.precipitation_probability?.[i] ?? 0 })), dag: j.daily.time.map((x, i) => ({ d: x, h: Math.round(j.daily.temperature_2m_max[i]), l: Math.round(j.daily.temperature_2m_min[i]), s: SOORT[j.daily.weather_code[i]] || '' })) }; bewaar('weer', weer); } catch { /* zonder internet blijft het oude weer staan */ }
}
export const weerNu = () => weer && Date.now() - weer.t < 6 * 36e5 ? weer : null;
const uren = (n) => { const w = weerNu(); if (!w) return []; const nu = iso(new Date()) + 'T' + twee(new Date().getHours()); return w.uur.filter((x) => x.t >= nu).slice(0, n); };
const graden = (l, h, b) => { const v = l.map((x) => x.v), m = Math.min(...v), M = Math.max(...v); return `<div class="staven" style="gap:${b / 2}px">${l.map((x) => `<div class="staaf">${x.v}°<i style="width:${b}px;height:${Math.round(6 + (x.v - m) / Math.max(1, M - m) * h)}px"></i><small>${x.t.slice(11, 13)}</small></div>`).join('')}</div>`; };

// ---- agenda
const ag = lees('agenda', []); let nieuwA = null;
const opDag = (d) => ag.filter((x) => x.elke ? new Date(x.dag + 'T12:00').getDay() === d.getDay() && x.dag <= iso(d) : x.dag === iso(d)).sort((a, b) => a.tijd.localeCompare(b.tijd));
const straks = (n) => { const u = []; for (let i = 0; i < 14 && u.length < n; i++) { const d = new Date(); d.setDate(d.getDate() + i); for (const x of opDag(d)) if (i || x.tijd >= klok()) u.push({ ...x, w: i === 0 ? 'Vandaag' : i === 1 ? 'Morgen' : DAG[d.getDay()][0].toUpperCase() + DAG[d.getDay()].slice(1) }); } return u.slice(0, n); };
A.agNieuw = () => { nieuwA = nieuwA ? null : { dag: iso(new Date()), tijd: '19:00', wat: '', elke: false }; teken(); };
A.agElke = () => { leesA(); nieuwA.elke = !nieuwA.elke; teken(); };
const leesA = () => { nieuwA.dag = $('#agd').value; nieuwA.tijd = $('#agt').value; nieuwA.wat = $('#agw').value.trim(); };
A.agBewaar = () => { leesA(); if (!nieuwA.wat || !nieuwA.dag || !nieuwA.tijd) return meld('Vul een naam, dag en tijd in.'); ag.push({ ...nieuwA, id: Date.now() }); bewaar('agenda', ag); nieuwA = null; teken(); };
A.agWeg = (x) => { const i = ag.findIndex((y) => y.id === +x); if (i >= 0) { ag.splice(i, 1); bewaar('agenda', ag); teken(); } };
SCHERM.agenda = () => {
  const w = weerNu(), u = uren(12);
  return `<div class="rij"><h1>Agenda en weer</h1><span class="w"></span><span class="g s6">${esc(inst.plek.naam)}</span>${KN('agNieuw', '', nieuwA ? 'Sluiten' : ic('plus') + 'Afspraak', nieuwA ? '' : 'aan')}</div>
  ${nieuwA ? `<div class="kaart" style="flex-direction:row;align-items:center"><input class="w" id="agw" type="text" maxlength="40" placeholder="Wat ga je doen?" aria-label="Wat" value="${esc(nieuwA.wat)}"><input id="agd" type="date" aria-label="Dag" value="${nieuwA.dag}"><input id="agt" type="time" aria-label="Tijd" value="${nieuwA.tijd}"><span class="s6">Elke week</span>${sch('agElke', '', nieuwA.elke, 'Elke week')}${KN('agBewaar', '', 'Bewaar', 'aan')}</div>` : ''}
  <div class="rooster c7 w" style="gap:10px">${[...Array(7).keys()].map((i) => { const d = new Date(); d.setDate(d.getDate() + i); const l = opDag(d), x = w?.dag.find((y) => y.d === iso(d)), c = i ? 'g' : ''; return `<div class="kaart" style="padding:18px 14px;gap:12px;${i ? '' : 'background:var(--a);color:var(--i)'}"><span class="s6 ${c}">${DAG[d.getDay()].slice(0, 2)}</span><span class="n" style="font-size:58px">${d.getDate()}</span><span class="s6 ${c}">${x ? x.h + '° / ' + x.l + '°' : '&nbsp;'}</span><div class="kol rol w" style="gap:8px" data-k="ag${i}">${l.map((y) => `<div style="padding:10px;border-radius:8px;background:var(--k);color:var(--t);position:relative"><div class="n a" style="font-size:28px">${esc(y.tijd)}</div><div class="s6" style="margin-top:6px;overflow-wrap:anywhere">${esc(y.wat)}</div><button class="kn leeg" style="position:absolute;right:0;top:0;min-height:44px;width:44px;padding:0" data-a="agWeg" data-x="${y.id}" aria-label="${esc(y.wat)} verwijderen">${ic('kruis', 18)}</button></div>`).join('') || `<span class="${c}">Vrij</span>`}</div></div>`; }).join('')}</div>
  <div class="kaart" style="height:${nieuwA ? 180 : 230}px;flex:none"><div class="rij"><span class="s6 w" style="font-size:20px">Komende uren</span><span class="g">${w ? esc(w.soort) + ', nu ' + w.nu + '°' : ''}</span></div><span class="w"></span>${u.length ? graden(u, nieuwA ? 40 : 86, 60) : '<span class="g">Het weer is nu niet op te halen.</span>'}</div>`;
};

// ---- wekkers en timers
const wk = lees('wekkers', []); let nieuwW = null; export const timer = lees('timer', null) || { eind: 0, duur: 0, over: 0 };
const DG = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'], dagTekst = (d) => !d.length ? 'Eén keer' : d.length === 7 ? 'Elke dag' : [1,2,3,4,5].every((x) => d.includes(x)) && d.length === 5 ? 'Maandag tot en met vrijdag' : [1,2,3,4,5,6,0].filter((x) => d.includes(x)).map((x) => DG[x]).join(', ');
export function volgendeWekker() { let b = null; for (const x of wk) if (x.aan) for (let i = 0; i < 8; i++) { const d = new Date(); d.setDate(d.getDate() + i); const [u, m] = x.tijd.split(':'); d.setHours(+u, +m, 0, 0); if (d > new Date() && (!x.dagen.length || x.dagen.includes(d.getDay()))) { if (!b || d < b.d) b = { d, x }; break; } } return b; }
const bewaarW = () => bewaar('wekkers', wk), bewaarT = () => bewaar('timer', timer);
A.wkNieuw = () => { nieuwW = nieuwW ? null : { tijd: '07:00', dagen: [], naam: '' }; teken(); };
const leesW = () => { nieuwW.tijd = $('#wkt').value; nieuwW.naam = $('#wkn').value.trim(); };
A.wkDag = (x) => { leesW(); const d = +x; nieuwW.dagen = nieuwW.dagen.includes(d) ? nieuwW.dagen.filter((y) => y !== d) : [...nieuwW.dagen, d]; teken(); };
A.wkBewaar = () => { leesW(); if (!nieuwW.tijd) return meld('Kies een tijd.'); wk.push({ ...nieuwW, id: Date.now(), aan: true }); wk.sort((a, b) => a.tijd.localeCompare(b.tijd)); bewaarW(); nieuwW = null; teken(); };
A.wkAan = (x) => { const w = wk.find((y) => y.id === +x); w.aan = !w.aan; bewaarW(); teken(); };
A.wkWeg = (x) => { const i = wk.findIndex((y) => y.id === +x); if (i >= 0) wk.splice(i, 1); bewaarW(); teken(); };
A.timer = (x) => { Object.assign(timer, { duur: +x * 6e4, eind: Date.now() + +x * 6e4, over: 0 }); bewaarT(); teken(); };
A.timerPauze = () => { if (timer.over) { timer.eind = Date.now() + timer.over; timer.over = 0; } else { timer.over = Math.max(0, timer.eind - Date.now()); timer.eind = 0; } bewaarT(); teken(); };
A.timerStop = () => { Object.assign(timer, { eind: 0, duur: 0, over: 0 }); bewaarT(); teken(); };
export const timerOver = () => timer.over || Math.max(0, timer.eind - Date.now());
const OMTREK = 2 * Math.PI * 130;
SCHERM.wekker = () => `<div class="rij"><h1>Wekker en timers</h1><span class="w"></span>${KN('wkNieuw', '', nieuwW ? 'Sluiten' : ic('plus') + 'Nieuwe wekker', nieuwW ? '' : 'aan')}</div><div class="rooster w" style="grid-template-columns:1.3fr 1fr;gap:16px"><div class="kol rol" data-k="wk">
  ${nieuwW ? `<div class="kaart" style="flex:none"><div class="rij"><input id="wkt" type="time" aria-label="Tijd" value="${nieuwW.tijd}" style="font-size:28px;width:170px"><input id="wkn" class="w" type="text" maxlength="30" placeholder="Naam (mag leeg)" aria-label="Naam" value="${esc(nieuwW.naam)}">${KN('wkBewaar', '', 'Bewaar', 'aan')}</div><div class="rooster c7" style="gap:8px">${[1,2,3,4,5,6,0].map((d) => KN('wkDag', d, DG[d], nieuwW.dagen.includes(d) ? 'aan' : '')).join('')}</div><span class="g">Geen dag gekozen? Dan gaat hij één keer.</span></div>` : ''}
  ${wk.map((w) => `<div class="kaart" style="flex:none;height:120px;flex-direction:row;align-items:center;gap:18px"><span class="n ${w.aan ? '' : 'g'}" style="font-size:72px;width:180px">${esc(w.tijd)}</span><div class="w"><div class="s6 kort" style="font-size:20px">${esc(w.naam || 'Wekker')}</div><div class="g">${dagTekst(w.dagen)}</div></div><button class="kn leeg vk" data-a="wkWeg" data-x="${w.id}" aria-label="Wekker verwijderen">${ic('kruis')}</button>${sch('wkAan', w.id, w.aan, 'Wekker ' + w.tijd)}</div>`).join('') || (nieuwW ? '' : `<div class="kaart leegt">${ic('wekker', 56)}<span>Nog geen wekkers.</span></div>`)}</div>
  <div class="kaart"><h2>Timer</h2><div class="w" style="display:flex;align-items:center;justify-content:center;position:relative"><svg aria-hidden="true" viewBox="0 0 280 280" width="290"><circle cx="140" cy="140" r="130" fill="none" stroke="var(--l)" stroke-width="12"/><circle id="ring" cx="140" cy="140" r="130" fill="none" stroke="var(--a)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${timer.duur ? timerOver() / timer.duur * OMTREK : 0} ${OMTREK}" transform="rotate(-90 140 140)"/></svg><span id="tover" class="n" style="position:absolute;font-size:96px">${duur(timerOver())}</span></div>${timer.duur ? `<div class="rij">${KN('timerStop', '', 'Stop', 'mt w')}${KN('timerPauze', '', timer.over ? 'Verder' : 'Pauze', 'mt w aan')}</div>` : ''}<div class="rooster c5" style="gap:8px">${[1, 5, 10, 25, 45].map((x) => KN('timer', x, x + ' min').replace('class="kn ', 'style="padding:0" class="kn ')).join('')}</div></div></div>`;
export function timerTik() { const e = $('#tover'); if (e && timer.duur) { e.textContent = duur(timerOver()); $('#ring').setAttribute('stroke-dasharray', timerOver() / timer.duur * OMTREK + ' ' + OMTREK); } }

// ---- alarm: gaat over alles heen, ook over de ruststand en de pincode
let ac, geluid; const gehad = lees('gehad', {}); let sluimer = lees('sluimer', 0);
export function wekGeluid() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { /* geen geluid */ } }
function piep(sterk) { wekGeluid(); if (!ac) return; const t = ac.currentTime; [0, .18, .36].forEach((d, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = [660, 880, 990][i]; o.type = 'triangle'; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(sterk, t + d + .02); g.gain.exponentialRampToValueAtTime(.001, t + d + .3); o.connect(g).connect(ac.destination); o.start(t + d); o.stop(t + d + .32); }); }
export const alarmAan = () => $('#alarm').classList.contains('open');
function alarm(kop, tekst, isTimer) {
  const s = straks(1)[0], w = weerNu(); let n = 0; clearInterval(geluid); geluid = setInterval(() => { piep(Math.min(.9, .12 + n++ * .04)); if (n > 600) stil(); }, 1300); piep(.12);
  $('#alarm').innerHTML = `<main style="align-items:center;justify-content:space-between;padding:40px 24px 28px"><span class="s6" style="font-size:28px">${esc(isTimer ? kop : datum())}</span><h1 class="n" style="font-size:${isTimer ? 230 : 380}px;letter-spacing:-6px">${isTimer ? 'Tijd is om' : klok()}</h1><span class="s6" style="font-size:28px">${esc(isTimer ? tekst : [kop, s?.w === 'Vandaag' ? s.wat + ' om ' + s.tijd : '', w ? 'Het is ' + w.nu + '°.' : ''].filter(Boolean).join('. '))}</span><div class="rij" style="width:100%;gap:20px">${isTimer ? '' : `<button class="kn" style="flex:1.6;min-height:120px;font-size:32px;background:var(--i);color:var(--a)" data-a="sluimer">Nog 9 minuten</button>`}<button class="kn" style="flex:1;min-height:120px;font-size:32px;${isTimer ? 'background:var(--i);color:var(--a)' : 'background:transparent;color:var(--i);box-shadow:inset 0 0 0 4px var(--i)'}" data-a="wakker">${isTimer ? 'Stop' : 'Ik ben wakker'}</button></div></main>`;
  $('#alarm').classList.add('open'); try { window.fully?.turnScreenOn?.(); } catch { /* */ }
}
function stil() { clearInterval(geluid); $('#alarm').classList.remove('open'); }
A.wakker = () => { sluimer = 0; bewaar('sluimer', 0); stil(); }; A.sluimer = () => { sluimer = Date.now() + 9 * 6e4; bewaar('sluimer', sluimer); stil(); };
export function kijkWekkers() {
  const nu = new Date(), t = nu.getTime();
  if (sluimer && t >= sluimer) { const oud = t - sluimer > 36e5; sluimer = 0; bewaar('sluimer', 0); if (!oud) alarm('Tijd om op te staan'); }
  if (inst.wekker) for (const w of wk) if (w.aan) { // tot 10 minuten te laat gaat hij alsnog, bijvoorbeeld na een herstart
    const [u, m] = w.tijd.split(':'), d = new Date(nu); d.setHours(+u, +m, 0, 0); const v = t - d.getTime();
    if (v < 0 || v > 6e5 || w.dagen.length && !w.dagen.includes(nu.getDay()) || gehad[w.id] === iso(nu) || w.id > d.getTime()) continue;
    for (const k of Object.keys(gehad)) if (!wk.some((x) => x.id === +k)) delete gehad[k];
    gehad[w.id] = iso(nu); bewaar('gehad', gehad); if (!w.dagen.length) { w.aan = false; bewaarW(); } alarm(w.naam); 
  }
  if (timer.eind && t >= timer.eind) { const min = Math.round(timer.duur / 6e4), oud = t - timer.eind > 6e5; Object.assign(timer, { eind: 0, duur: 0, over: 0 }); bewaarT(); if (T.scherm === 'wekker') teken(); if (!oud) alarm('Timer', min + (min === 1 ? ' minuut' : ' minuten') + ' voorbij', true); }
}

// ---- startscherm
SCHERM.start = () => {
  const w = weerNu(), s = straks(3), v = volgendeWekker(), m = v ? Math.round((v.d - Date.now()) / 6e4) : 0, sp = lees('spel', null), kaarten = [];
  if (inst.darts) kaarten.push(`<button class="kaart" style="background:var(--a);color:var(--i);padding:24px;justify-content:space-between;text-align:left" data-a="${sp ? 'verder' : 'ga'}" data-x="darts"><span class="rij" style="width:100%">${ic('dart', 44)}</span><span class="kol"><span class="n" style="font-size:92px">Darten</span><span class="s6" style="font-size:20px">${sp ? 'Verder met je spel' : 'Kies een spel'}</span></span></button>`);
  if (inst.agenda) kaarten.push(`<div class="kaart"><div class="rij"><span class="s6 w" style="font-size:20px">Straks</span>${KN('ga', 'agenda', 'Agenda', 'leeg').replace('class="kn', 'style="min-height:44px;padding:0" class="kn')}</div>${s.map((x) => `<div class="rij"><span class="n a" style="font-size:34px;width:84px">${esc(x.tijd)}</span><div class="w"><div class="s6 kort" style="font-size:20px">${esc(x.wat)}</div><div class="g">${x.w}</div></div></div>`).join('') || '<span class="g">Niets gepland.</span>'}</div>`);
  if (inst.wekker) kaarten.push(`<div class="kaart"><div class="rij"><span class="s6 w" style="font-size:20px">Wekker</span>${v ? sch('wkAan', v.x.id, true, 'Wekker') : KN('ga', 'wekker', 'Zet wekker', 'leeg').replace('class="kn', 'style="min-height:44px;padding:0" class="kn')}</div>${v ? `<span class="n" style="font-size:84px">${esc(v.x.tijd)}</span><span class="g">${esc(v.x.naam || 'Wekker')}, over ${m >= 60 ? Math.floor(m / 60) + ' uur en ' : ''}${m % 60} min</span>` : '<span class="g">Er staat geen wekker aan.</span>'}<span class="w"></span>${timer.duur ? `<div class="rij"><span class="s6 w">Timer</span><span class="n a" id="tstart" style="font-size:44px">${duur(timerOver())}</span></div>` : ''}<div class="rooster c3" style="gap:8px">${[5, 10, 25].map((x) => KN('timer', x, x + ' min').replace('class="kn ', 'style="padding:0" class="kn ')).join('')}</div></div>`);
  return `<div class="rij" style="align-items:flex-start;padding:8px 4px 0"><div class="kol" style="gap:16px"><span class="n" id="kl" style="font-size:212px;letter-spacing:-2px">${klok()}</span><span class="g" id="dt" style="font-size:26px">${datum()}</span></div><span class="w"></span>${w ? `<div class="kol" style="align-items:flex-end"><div class="rij" style="gap:20px"><span class="n" style="font-size:96px">${w.nu}°</span><div><div class="s6" style="font-size:22px">${esc(w.soort)}</div><div class="g">${esc(inst.plek.naam)}, voelt als ${w.voelt}°</div></div></div>${graden(uren(6), 44, 34)}</div>` : ''}</div><div class="rooster w" style="grid-template-columns:${kaarten.map((_, i) => i ? '1fr' : '1.25fr').join(' ')};gap:16px">${kaarten.join('')}</div>`;
};
void zet;
