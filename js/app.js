// Start van de app: ruststand -> pincode -> app. Alles wat over de schermen heen gaat staat hier.
import { esc, ic, inst, zet, klok, datum, hash, bewaar, lees, spreek, kiosk, fotoLijst, fotoPak, fotoWeg, fotoErbij, STANDAARD } from './basis.js';
import { T, A, SCHERM, teken, ga, meld, sch, bijTekenen, bijGaan, $ } from './kern.js';
import * as D from './darts.js';
import * as K from './kamer.js';
import * as Mu from './muziek.js';
import * as S from './spotify.js';
const KN = (a, x, i, k = '') => `<button class="kn ${k}" data-a="${a}" data-x="${esc(x)}">${i}</button>`;
Object.assign(SCHERM, { darts: D.kiezen, spel: D.spelen, uitslag: D.uitslagScherm, stats: D.stats });

// ---- vaste schermgrootte 1280x800, passend gemaakt op elk scherm
let hoog = 0, breed = 0;
function pas() { const w = innerWidth, h = innerHeight; if (w !== breed) { breed = w; hoog = 0; } if (!/INPUT|SELECT/.test(document.activeElement?.tagName)) hoog = h; hoog = Math.max(hoog, h); const s = Math.min(w / 1280, hoog / 800), d = $('#doek'); d.style.transform = `translate(${(w - 1280 * s) / 2}px,${(hoog - 800 * s) / 2}px) scale(${s})`; }
addEventListener('resize', pas); document.addEventListener('focusout', () => setTimeout(pas, 300));

// ---- raamwerk rond elk scherm
const NAV = [['start', 'home', 'Start'], ['darts', 'dart', 'Darts'], ['muziek', 'muziek', 'Muziek'], ['wekker', 'wekker', 'Wekker'], ['agenda', 'agenda', 'Agenda']];
const HOORT = { stats: 'darts', uitslag: 'darts' };
bijTekenen((html) => {
  if (T.scherm === 'jaar') return html; const vol = T.scherm === 'spel', nu = HOORT[T.scherm] || T.scherm, speler = T.scherm === 'muziek';
  return (vol ? '' : `<nav aria-label="Hoofdmenu">${NAV.filter(([k]) => k === 'start' || inst[k] !== false).map(([k, i, l]) => `<button class="${nu === k ? 'aan' : ''}" data-a="ga" data-x="${k}">${ic(i, 28)}${l}</button>`).join('')}<span class="w"></span><button class="kl ${nu === 'inst' ? 'aan' : ''}" data-a="ga" data-x="inst" aria-label="Instellingen">${ic('knop', 26)}</button><button class="kl" data-a="slot" aria-label="Vergrendelen">${ic('slot', 26)}</button></nav>`) + `<main><div class="kol w" style="gap:16px">${html}</div>${speler ? '' : '<div id="mini"></div>'}</main>`;
});
bijGaan((x) => { Mu.mini(); if (x === 'muziek') Mu.muziekOpen(); if (x === 'spel') D.plan(); bewaar('scherm', x === 'jaar' ? 'muziek' : x); });

new MutationObserver(() => { const m = $('#mini'); if (m && !m.childElementCount) Mu.mini(); }).observe($('#scherm'), { childList: true });

// ---- acties
document.addEventListener('click', (e) => { tik(); const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = A[b.dataset.a]; if (f) f(b.dataset.x ?? '', b); });
document.addEventListener('pointerdown', () => { tik(); K.wekGeluid(); });
document.addEventListener('input', (e) => { const t = e.target, k = t.dataset?.i; tik(); if (k === 'niveau') { zet({ botNiveau: +t.value }); } else if (k === 'zoek') Mu.typZoek(t.value); else if (k === 'volume') Mu.volume(t.value); });
document.addEventListener('change', (e) => { const t = e.target, k = t.dataset?.i; if (k === 'niveau') teken(); else if (k?.startsWith('inst.')) { const n = k.slice(5), v = t.type === 'number' ? Math.max(+t.min, Math.min(+t.max, Math.round(+t.value) || +t.min)) : t.value.trim(); zet({ [n]: v }); if (t.type === 'number') t.value = v; } else if (k?.startsWith('naam.')) naamWijzig(+k.slice(5), t.value.trim().slice(0, 16), t); else if (k === 'foto') fotos(t.files); else if (k === 'kopie') terugzetten(t.files[0]); else if (k === 'plek') zoekPlek(t.value); });
document.addEventListener('contextmenu', (e) => e.preventDefault());
A.inst = (x) => { zet({ [x]: !inst[x] }); if (x === 'stem' && inst.stem) spreek('Stem aan.'); teken(); };
A.slot = () => rust(true);

// ---- ruststand en pincode
let laatst = Date.now(), cijfers = '', fout = 0, dicht = 0, eerste = '';
const tik = () => { laatst = Date.now(); if (T.open) $('#nacht').classList.remove('aan'); };
const boom = [[60,18,120],[100,22,160],[150,16,110],[1010,20,140],[1055,26,190],[1112,18,130],[1160,22,160]].map(([x, w, h]) => `<path d="M${x} 560l${w} -${h} ${w} ${h}z" fill="#0B0F14"/>`).join('');
const PLAAT = `<svg aria-hidden="true" viewBox="0 0 1280 800" preserveAspectRatio="none"><rect width="1280" height="800" fill="#1B2A3A"/><rect y="250" width="1280" height="110" fill="#31455A"/><rect y="360" width="1280" height="90" fill="#6E6470"/><rect y="450" width="1280" height="70" fill="#C98B5E"/><rect y="520" width="1280" height="40" fill="#F0B76A"/><circle cx="860" cy="540" r="46" fill="#FFE1A8"/><rect y="556" width="1280" height="244" fill="#131A20"/><path d="M814 556h92l70 244H744z" fill="#8A6B52"/><path d="M842 556h36l22 244H820z" fill="#E9B878"/>${boom}<rect y="548" width="1280" height="12" fill="#0B0F14"/></svg>`;
$('#rust').innerHTML = PLAAT + `<img class="foto" alt=""><img class="foto" alt=""><div class="schaduw"></div><div class="onder"><span class="n" id="rk" style="font-size:200px;line-height:.8"></span><div style="padding-bottom:2px"><div class="s6" id="rd" style="font-size:24px"></div><div id="rw" style="font-size:22px"></div></div><span class="w"></span><span class="hint">Tik om te openen</span></div><button class="alles" data-a="wek1" aria-label="Openen"></button>`;
let fl = [], fi = 0, fv = 0, fw = 0;
async function wisselFoto(nu) {
  if (!nu && Date.now() - fw < inst.fotoWissel * 1000) return; fw = Date.now(); if (!fl.length) { document.querySelectorAll('#rust .foto').forEach((x) => x.classList.remove('zie')); return; } if (!nu && fl.length === 1) return;
  try { const b = await fotoPak(fl[fi++ % fl.length]); if (!b) return; const [a, c] = document.querySelectorAll('#rust .foto'), n = fv ? a : c, o = fv ? c : a; if (n.src) URL.revokeObjectURL(n.src); n.src = URL.createObjectURL(b); await n.decode(); n.classList.add('zie'); o.classList.remove('zie'); fv = 1 - fv; } catch { /* volgende foto */ }
}
const herlaadFotos = async () => { fl = await fotoLijst(); fi = 0; await wisselFoto(true); };
function rustTekst() { $('#rk').textContent = klok(); $('#rd').textContent = datum(); const w = K.weerNu(), n = S.sp.nu; $('#rw').textContent = [w ? w.nu + '°, ' + w.soort.toLowerCase() : '', n?.speelt ? n.naam + ', ' + n.wie : ''].filter(Boolean).join('  ·  ').slice(0, 60); }
function rust(op) { // op = het slot gaat ook dicht
  document.activeElement?.blur?.(); $('#pin').classList.remove('open'); $('#rust').classList.add('open'); if (op) { T.open = false; $('#scherm').inert = true; } D.plan(); rustTekst(); wisselFoto(true); }
const pinHtml = (kop, tekst, naam) => `<div class="w" style="display:grid;grid-template-columns:1fr 420px;gap:100px;align-items:center;padding:0 90px"><div class="kol" style="gap:24px"><span class="a">${ic('slot', 56)}</span><h1 style="font-size:52px">${kop}</h1><p class="g" style="font-size:22px;max-width:540px">${tekst}</p>${naam ? `<input type="text" id="wn" maxlength="16" placeholder="Jouw naam" aria-label="Jouw naam" value="${esc(inst.spelers[0] === STANDAARD.spelers[0] ? '' : inst.spelers[0])}" style="font-size:22px;height:64px;width:360px">` : KN('pinTerug', '', 'Terug', 'mt').replace('class="kn', 'style="align-self:flex-start" class="kn')}</div><div class="kol"><div class="rij" style="justify-content:center;gap:24px;padding-bottom:20px" role="status" aria-label="${cijfers.length} van 4 cijfers">${[0, 1, 2, 3].map((i) => `<i class="punt ${cijfers.length > i ? 'v' : ''}"></i>`).join('')}</div><div class="rooster c3">${[1,2,3,4,5,6,7,8,9].map((x) => KN('pin', x, x, 'vl cf')).join('')}${KN('pinWis', '', 'Wis', 'vl')}${KN('pin', 0, 0, 'vl cf')}<span></span></div></div></div>`.replace(/class="kn vl/g, 'style="min-height:88px" class="kn vl');
function pinScherm() { const wn = $('#wn')?.value; const w = $('#pin'); w.innerHTML = inst.pin ? pinHtml('Vul je pincode in', dicht > Date.now() ? 'Te vaak fout. Probeer het over ' + Math.ceil((dicht - Date.now()) / 1000) + ' seconden opnieuw.' : fout ? 'Dat was niet goed. Probeer het nog eens.' : 'Daarna ga je meteen de app in.') : pinHtml(eerste ? 'Nog een keer' : 'Welkom', eerste ? 'Vul dezelfde pincode nog een keer in.' : 'Vul je naam in en kies een pincode van vier cijfers.', !eerste); if (wn != null && $('#wn')) $('#wn').value = wn; $('#rust').classList.remove('open'); w.classList.add('open'); }
function open() { T.open = true; cijfers = ''; fout = 0; laatst = Date.now(); $('#pin').classList.remove('open'); $('#rust').classList.remove('open'); $('#scherm').inert = false; const x = lees('scherm', 'start'); ga(SCHERM[x] && x !== 'uitslag' ? x : 'start'); }
A.wek1 = () => { tik(); $('#nacht').classList.remove('aan'); K.wekGeluid(); if (T.open) { $('#rust').classList.remove('open'); D.plan(); return; } cijfers = ''; pinScherm(); };
A.pinTerug = () => rust(true); A.pinWis = () => { cijfers = cijfers.slice(0, -1); pinScherm(); };
A.pin = async (x) => {
  if (dicht > Date.now()) return pinScherm(); if (cijfers.length >= 4) return; 
  const nm = $('#wn')?.value.trim(); if (nm) { const l = [...inst.spelers]; l[0] = nm.slice(0, 16); if (!l.slice(1).includes(l[0])) zet({ spelers: l }); }
  cijfers += x; pinScherm(); if (cijfers.length < 4) return; const h = await hash(cijfers); await new Promise((r) => setTimeout(r, 160)); cijfers = '';
  if (!inst.pin) { if (!eerste) { eerste = h; return pinScherm(); } if (eerste !== h) { eerste = ''; meld('De twee pincodes waren niet gelijk. Kies opnieuw.'); return pinScherm(); } eerste = ''; zet({ pin: h }); return open(); }
  if (h === inst.pin) return open(); fout++; if (fout % 5 === 0) dicht = Date.now() + 30000; pinScherm();
};
const nachtNu = () => { if (!inst.nacht) return false; const t = klok(), a = inst.nachtVan, b = inst.nachtTot; return a > b ? t >= a || t < b : t >= a && t < b; };

// ---- instellingen
let tab = 'Algemeen';
A.instTab = (x) => { tab = x; teken(); }; A.naarInst = (x) => { tab = x; ga('inst'); };
A.pinNieuw = () => { zet({ pin: '' }); eerste = ''; cijfers = ''; T.open = false; pinScherm(); };
A.spErbij = () => { if (inst.spelers.length >= 6) return meld('Zes spelers is het maximum.'); let n = inst.spelers.length + 1; while (inst.spelers.includes('Speler ' + n)) n++; zet({ spelers: [...inst.spelers, 'Speler ' + n] }); teken(); };
A.spWeg = (x) => { if (inst.spelers.length < 2) return; zet({ spelers: inst.spelers.filter((_, i) => i !== +x) }); teken(); };
function naamWijzig(i, n, t) { const oud = inst.spelers[i]; if (!n || /^Computer/i.test(n) || inst.spelers.some((x, j) => j !== i && x === n)) { t.value = oud; return meld('Kies een andere naam.'); } const l = [...inst.spelers]; l[i] = n; zet({ spelers: l }); const sp = lees('spellen', []); let v = 0; for (const s of sp) for (const p of s.spelers) if (p.naam === oud && !p.bot) { p.naam = n; v++; } if (v) bewaar('spellen', sp); }
A.stemTest = () => spreek('Twintig. Nog eenenzestig.'); A.spLogin = () => { bewaar('naLogin', Date.now()); S.login(); }; A.spUit = () => { S.ontkoppel(); teken(); };
async function fotos(l) { let n = 0; for (const f of [...l]) { try { await fotoErbij(f); n++; } catch { /* geen afbeelding */ } } meld(n ? n + (n === 1 ? ' foto' : " foto's") + ' toegevoegd.' : 'Deze bestanden kan ik niet als foto openen.'); await herlaadFotos(); teken(); }
A.fotoWeg = async (x) => { await fotoWeg(+x); await herlaadFotos(); teken(); };
async function zoekPlek(q) { if (!q.trim()) return; try { const j = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=nl&name=' + encodeURIComponent(q))).json(), p = j.results?.[0]; if (!p) return meld('Die plaats vind ik niet.'); zet({ plek: { naam: p.name, lat: p.latitude, lon: p.longitude } }); await K.haalWeer(); teken(); } catch { meld('Geen internet.'); } }
const BEWAAR = ['inst', 'spellen', 'agenda', 'wekkers', 'sp.boek', 'sp.namen', 'kies'];
A.kopie = () => { const o = {}; for (const k of BEWAAR) o[k] = lees(k, null); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' })); a.download = 'kamer-app-kopie.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
async function terugzetten(f) { try { const o = JSON.parse(await f.text()); if (!o || !Array.isArray(o.spellen) && !o.inst) throw 0; for (const k of BEWAAR) if (o[k] != null) bewaar(k, o[k]); location.reload(); } catch { meld('Dit is geen reservekopie van deze app.'); } }
const regel = (l, r, s = '') => `<div class="regel"><span>${l}${s ? `<small>${s}</small>` : ''}</span>${r}</div>`, tg = (l, k, s) => regel(l, sch('inst', k, inst[k], l), s), nr = (k, a, b, e) => `<input type="number" inputmode="numeric" data-i="inst.${k}" min="${a}" max="${b}" value="${inst[k]}" aria-label="${k}" style="width:110px;text-align:right"><span class="g" style="flex:none;width:74px">${e}</span>`;
SCHERM.inst = () => {
  const V = {
    Algemeen: () => `<div class="rooster c2 w" style="gap:16px"><div class="kaart rol" data-k="i1"><h2>Ruststand en slot</h2>${regel('Ruststand na', nr('rust', 1, 60, 'min'), 'Daarna is de pincode weer nodig')}${regel('Tijdens een dartspel na', nr('rustDarts', 5, 120, 'min'))}${regel('Foto wisselen na', nr('fotoWissel', 10, 3600, 'sec'))}${tg("'s Nachts donkerder", 'nacht')}${inst.nacht ? regel('Van en tot', `<input type="time" data-i="inst.nachtVan" value="${inst.nachtVan}" aria-label="Van"><input type="time" data-i="inst.nachtTot" value="${inst.nachtTot}" aria-label="Tot">`) : ''}${regel('Pincode', KN('pinNieuw', '', 'Wijzig'))}</div><div class="kaart rol" data-k="i2"><h2>Wat staat er aan?</h2>${tg('Darts', 'darts')}${tg('Muziek', 'muziek')}${tg('Wekker en timers', 'wekker')}${tg('Agenda en weer', 'agenda')}<h2>Weer</h2>${regel('Plaats', `<input type="text" data-i="plek" value="${esc(inst.plek.naam)}" aria-label="Plaats" style="width:230px">`)}<h2>Over</h2>${regel('Tablet-programma', `<span class="g" style="flex:none">${kiosk() ? 'Fully Kiosk gevonden' : 'Gewone browser'}</span>`)}</div></div>`,
    Darts: () => `<div class="rooster c2 w" style="gap:16px"><div class="kaart rol" data-k="i3"><h2>Spelers</h2>${inst.spelers.map((n, i) => `<div class="rij"><input class="w" type="text" maxlength="16" data-i="naam.${i}" value="${esc(n)}" aria-label="Naam speler ${i + 1}">${inst.spelers.length > 1 ? `<button class="kn leeg vk" data-a="spWeg" data-x="${i}" aria-label="${esc(n)} weghalen">${ic('kruis')}</button>` : ''}</div>`).join('')}${KN('spErbij', '', ic('plus') + 'Speler erbij')}<span class="g">De eerste speler ben jij. Verander je een naam, dan gaan de statistieken mee.</span></div><div class="kaart rol" data-k="i4"><h2>Stem</h2>${tg('Stem aan', 'stem')}${tg('Punten na elke pijl', 'stemPijl')}${tg('Totaal na elke beurt', 'stemBeurt')}${tg('Wat je nog moet', 'stemOver')}${tg('Tip om uit te gooien', 'stemTip')}${tg('Wie er aan de beurt is', 'stemWie')}${KN('stemTest', '', ic('volume') + 'Test de stem')}<h2>Spel</h2>${tg('Beurt sluit vanzelf na drie pijlen', 'autoVerder')}</div></div>`,
    Spotify: () => `<div class="rooster w" style="grid-template-columns:1fr 1.1fr;gap:16px"><div class="kaart"><h2>Koppeling</h2><span class="n" style="font-size:46px;line-height:1">${S.gekoppeld() ? 'Gekoppeld' : 'Nog niet gekoppeld'}</span>${S.sp.fout ? `<span class="a">${esc(S.sp.fout)}</span>` : ''}<label class="g s6" for="cid">Client ID</label><input id="cid" type="text" data-i="inst.spotifyId" value="${esc(inst.spotifyId)}" autocapitalize="off" autocomplete="off" spellcheck="false">${S.gekoppeld() ? KN('spUit', '', 'Ontkoppel') : KN('spLogin2', '', 'Inloggen bij Spotify', 'aan')}<span class="w"></span>${KN('wek', '', ic('speaker') + 'Start Spotify op deze tablet')}</div><div class="kaart rol" data-k="i5"><h2>Zo krijg je een Client ID</h2><ol style="margin:0;padding-left:24px;display:flex;flex-direction:column;gap:12px;line-height:1.4"><li>Ga op je MacBook naar <b class="s6">developer.spotify.com/dashboard</b> en log in.</li><li>Kies Create app. Een naam verzin je zelf.</li><li>Zet bij Redirect URI precies dit adres:<br><b class="s6 a" style="user-select:text;overflow-wrap:anywhere">${esc(S.adres())}</b></li><li>Vink Web API aan en bewaar.</li><li>Kopieer de Client ID. Het makkelijkst zet je die via de beheerpagina op je MacBook hierheen.</li></ol></div></div>`,
    "Foto's": () => `<div class="kaart w"><div class="rij"><h2 class="w">Foto's voor de ruststand</h2><label class="kn aan">${ic('plus')}Foto's kiezen<input type="file" accept="image/*" multiple data-i="foto" style="position:absolute;opacity:0;width:1px;height:1px"></label></div><span class="g">Je foto's blijven op deze tablet en gaan nergens anders heen.</span><div class="rooster c5 rol w" data-k="fot" style="align-content:start">${fl.map((k) => `<div style="position:relative;aspect-ratio:16/10"><img class="hoes" data-foto="${k}" alt="" style="width:100%;height:100%"><button class="kn vk" style="position:absolute;right:6px;top:6px;min-height:44px;width:44px" data-a="fotoWeg" data-x="${k}" aria-label="Foto verwijderen">${ic('kruis', 18)}</button></div>`).join('') || `<div class="g" style="grid-column:1/-1">Nog geen eigen foto's. Nu zie je de tekening met de zonsondergang.</div>`}</div></div>`,
    Reservekopie: () => `<div class="kaart leegt">${ic('grafiek', 56)}<p style="max-width:660px">Al je scores, instellingen, wekkers en luistertijd staan alleen op deze tablet. Maak af en toe een kopie. Je Spotify-login en foto's zitten er niet in.</p><div class="rij">${KN('kopie', '', 'Kopie maken', 'aan groot')}<label class="kn groot">Kopie terugzetten<input type="file" accept="application/json,.json" data-i="kopie" style="position:absolute;opacity:0;width:1px;height:1px"></label></div></div>`,
  };
  setTimeout(async () => { for (const e of document.querySelectorAll('[data-foto]')) { const b = await fotoPak(+e.dataset.foto).catch(() => null); if (b) { const u = URL.createObjectURL(b); e.onload = () => URL.revokeObjectURL(u); e.src = u; } } });
  return `<div class="rij"><h1>Instellingen</h1><div class="rij" style="gap:8px">${Object.keys(V).map((x) => KN('instTab', x, x, tab === x ? 'aan' : 'vl')).join('')}</div></div>${V[tab]()}`;
};
A.spLogin2 = () => { const v = $('#cid')?.value.trim() || ''; if (!/^[0-9a-f]{32}$/i.test(v)) return meld('Een Client ID bestaat uit 32 letters en cijfers. Kijk hem nog eens na.'); zet({ spotifyId: v }); A.spLogin(); };

// ---- instellingen vanaf de MacBook: beheer.html maakt een link die je in Fully Remote Admin laadt
const MAG = ['spelers', 'pin', 'rust', 'rustDarts', 'nachtVan', 'nachtTot', 'nacht', 'plek', 'stem', 'stemPijl', 'stemBeurt', 'stemOver', 'stemTip', 'stemWie', 'autoVerder', 'spotifyId', 'darts', 'muziek', 'wekker', 'agenda', 'fotoWissel'];
function vanMacBook() {
  if (!location.hash.startsWith('#zet=')) return false; const h = location.hash.slice(5); history.replaceState(null, '', S.adres());
  try { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(h.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))), n = {}; for (const k of MAG) if (k in o && (inst[k] == null || typeof o[k] === typeof STANDAARD[k])) n[k] = o[k]; if (n.spelers && (!Array.isArray(n.spelers) || !n.spelers.length || n.spelers.some((x) => typeof x !== 'string'))) delete n.spelers; if (n.plek && !(Number.isFinite(n.plek.lat) && Number.isFinite(n.plek.lon))) delete n.plek; if (n.pin && !/^[0-9a-f]{64}$/.test(n.pin)) delete n.pin; if (n.spelers) n.spelers = n.spelers.slice(0, 6).map((x) => x.slice(0, 16)); zet(n); eerste = ''; meld('Instellingen van je MacBook zijn overgenomen.'); return true; } catch { meld('Deze instellingen kon ik niet lezen.'); return false; }
}
addEventListener('hashchange', () => { if (vanMacBook()) { if (T.open) teken(); else rust(true); K.haalWeer(); } });

// ---- scherm wakker houden, tijd bijhouden, zichzelf bijwerken
let wl; const wakker = async () => { try { if (document.visibilityState === 'visible' && navigator.wakeLock) { wl = await navigator.wakeLock.request('screen'); void wl; } } catch { /* Fully houdt het scherm zelf aan */ } };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { wakker(); rustTekst(); S.ververs(); } });
let vk = '', versie = null;
setInterval(() => {
  K.kijkWekkers(); const k = klok(), inRust = $('#rust').classList.contains('open'), stil = Date.now() - laatst;
  if (k !== vk) { vk = k; rustTekst(); const a = $('#kl'); if (a) { a.textContent = k; $('#dt').textContent = datum(); } if (T.scherm === 'start' && T.open && !inRust) teken(); }
  if (K.alarmAan()) laatst = Date.now();
  else if (!inRust && stil > (D.bezig() ? inst.rustDarts : inst.rust) * 6e4) rust(true);
  else if ($('#pin').classList.contains('open') && inst.pin && stil > 30000) rust(true);
  if (dicht && $('#pin').classList.contains('open') && inst.pin) { if (dicht < Date.now()) { dicht = 0; fout = 0; } pinScherm(); }
  if (inRust) wisselFoto(); $('#nacht').classList.toggle('aan', inRust && stil > 15000 && nachtNu() && !K.alarmAan());
  if (T.open && !inRust) { Mu.muziekTik(); K.timerTik(); const t = $('#tstart'); if (t && K.timer.duur) t.textContent = document.querySelector('#tstart') && Math.floor(K.timerOver() / 6e4) + ':' + String(Math.floor(K.timerOver() / 1000) % 60).padStart(2, '0'); }
}, 1000);
setInterval(() => { if (document.visibilityState === 'visible') S.ververs(); }, 5000);
setInterval(S.luisterlog, 10 * 6e4); setInterval(K.haalWeer, 20 * 6e4);
async function kijkVersie() { try { const v = (await (await fetch('versie.json', { cache: 'no-store' })).json()).v; if (versie && v !== versie && !T.open && !K.alarmAan()) location.reload(); versie ||= v; } catch { /* offline */ } } // alleen verversen in de ruststand
setInterval(kijkVersie, 30 * 6e4);

(async () => {
  pas(); vanMacBook(); $('#scherm').inert = true;
  const terug = await S.terugkomst(); teken();
  if (terug && Date.now() - lees('naLogin', 0) < 15 * 6e4 && inst.pin) { bewaar('naLogin', 0); tab = 'Spotify'; bewaar('scherm', S.gekoppeld() ? 'muziek' : 'inst'); open(); } else rust(true);
  rustTekst(); wakker(); herlaadFotos(); kijkVersie(); K.haalWeer().then(() => { rustTekst(); if (T.open && T.scherm === 'start') teken(); }); S.ververs().then(Mu.mini); setTimeout(S.luisterlog, 4000);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();

