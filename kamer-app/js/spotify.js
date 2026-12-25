// Koppeling met Spotify (inloggen met PKCE, dus zonder geheime sleutel in de code).
import { lees, bewaar, wis, inst, kiosk } from './basis.js';
const RECHTEN = 'user-read-playback-state user-modify-playback-state user-read-currently-playing user-read-recently-played user-top-read playlist-read-private playlist-read-collaborative user-library-read user-library-modify';
const API = 'https://api.spotify.com/v1';
export const adres = () => location.origin + location.pathname.replace(/index\.html$/, '');
export const sp = { nu: null, per: 0, fout: '', wachtrij: [], apparaten: [], bewaard: false };
let tok = lees('sp.tok', null), bezig = null, stopTot = 0;
export const gekoppeld = () => !!(inst.spotifyId && tok?.r);
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function login() {
  const v = b64(crypto.getRandomValues(new Uint8Array(64))), state = b64(crypto.getRandomValues(new Uint8Array(12)));
  bewaar('sp.pkce', { v, state }); const c = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
  location.href = 'https://accounts.spotify.com/authorize?' + new URLSearchParams({ client_id: inst.spotifyId, response_type: 'code', redirect_uri: adres(), code_challenge_method: 'S256', code_challenge: c, scope: RECHTEN, state });
}
async function ruil(velden) {
  const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', body: new URLSearchParams({ client_id: inst.spotifyId, ...velden }) });
  if (!r.ok) { const e = new Error('token'); e.status = r.status; throw e; }
  const j = await r.json(); tok = { a: j.access_token, r: j.refresh_token || tok?.r, tot: Date.now() + (j.expires_in - 60) * 1000 }; bewaar('sp.tok', tok);
}
export async function terugkomst() { // na het inloggen komt Spotify terug met ?code=
  const q = new URLSearchParams(location.search); if (!q.has('code') && !q.has('error')) return false;
  const p = lees('sp.pkce', null); history.replaceState(null, '', adres()); wis('sp.pkce');
  if (!p || q.get('state') !== p.state || !q.has('code')) { sp.fout = 'Inloggen bij Spotify is niet gelukt. Probeer het nog eens.'; return true; }
  try { await ruil({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: adres(), code_verifier: p.v }); sp.fout = ''; } catch { sp.fout = 'Spotify gaf geen toegang. Controleer de Client ID en de Redirect URI.'; }
  return true;
}
export function ontkoppel() { tok = null; wis('sp.tok'); sp.nu = null; }
async function sleutel() {
  if (!tok) throw new Error('niet gekoppeld');
  if (Date.now() < tok.tot) return tok.a;
  bezig ||= ruil({ grant_type: 'refresh_token', refresh_token: tok.r }).finally(() => { bezig = null; });
  try { await bezig; } catch (e) { if (e.status === 400) { ontkoppel(); sp.fout = 'Spotify vraagt om opnieuw in te loggen.'; } throw e; }
  return tok.a;
}
export async function api(pad, opt = {}, nogeens = true) {
  if (Date.now() < stopTot) throw new Error('even wachten');
  const r = await fetch(API + pad, { method: opt.method || 'GET', headers: { Authorization: 'Bearer ' + await sleutel(), ...(opt.body ? { 'Content-Type': 'application/json' } : {}) }, body: opt.body ? JSON.stringify(opt.body) : undefined });
  if (r.status === 401 && nogeens) { tok.tot = 0; return api(pad, opt, false); }
  if (r.status === 429) { stopTot = Date.now() + (+r.headers.get('Retry-After') || 5) * 1000; }
  if (!r.ok) { const e = new Error('Spotify ' + r.status); e.status = r.status; throw e; }
  if (r.status === 204) return null; const t = await r.text(); try { return t ? JSON.parse(t) : null; } catch { return null; }
}
export const plaat = (x, klein) => { const l = x?.images || x?.album?.images || []; return (klein ? l.at(-2) || l.at(-1) : l[0])?.url || ''; };
const nummer = (t) => t && t.type !== 'episode' ? { id: t.id, uri: t.uri, naam: t.name, wie: (t.artists || []).map((a) => a.name).join(', '), foto: plaat(t), klein: plaat(t, true), ms: t.duration_ms } : t ? { id: t.id, uri: t.uri, naam: t.name, wie: t.show?.name || '', foto: plaat(t), klein: plaat(t, true), ms: t.duration_ms } : null;
export { nummer };
export async function ververs() {
  if (!gekoppeld()) return; const oud = sp.nu?.id;
  try {
    const j = await api('/me/player?additional_types=track,episode');
    sp.nu = j?.item ? { ...nummer(j.item), speelt: j.is_playing, op: j.progress_ms || 0, volume: j.device?.volume_percent, kanVolume: j.device?.supports_volume !== false, apparaat: j.device?.name, shuffle: j.shuffle_state, herhaal: j.repeat_state, uit: j.context?.uri } : null; sp.per = Date.now(); sp.fout = '';
    if (sp.nu?.id && sp.nu.id !== oud) { onthoud(sp.nu); try { sp.bewaard = !!(await api('/me/library/contains?uris=' + encodeURIComponent(sp.nu.uri)))?.[0]; } catch { sp.bewaard = false; } }
  } catch (e) { if (gekoppeld() && e.status !== 429) sp.fout = navigator.onLine === false ? 'Geen internet.' : sp.fout; }
}
export const op = () => sp.nu ? Math.min(sp.nu.ms, sp.nu.op + (sp.nu.speelt ? Date.now() - sp.per : 0)) : 0;
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
export async function wekSpotify() { // Spotify op de achtergrond starten en meteen terug naar deze app
  const f = kiosk(); if (!f?.startApplication) return false;
  try { f.startApplication('com.spotify.music'); await wacht(3500); f.bringToForeground?.(); await wacht(1500); return true; } catch { return false; }
}
export async function apparaten() { try { sp.apparaten = (await api('/me/player/devices'))?.devices || []; } catch { sp.apparaten = []; } return sp.apparaten; }
export async function doe(pad, opt) { // opdracht aan de speler; zonder actief apparaat zoeken we er zelf een
  const m = { method: 'PUT', ...opt };
  try { await api('/me/player' + pad, m); }
  catch (e) {
    if (e.status !== 404) { sp.fout = e.status === 403 ? 'Dat kan nu niet in Spotify.' : 'Spotify reageert niet.'; throw e; }
    let l = await apparaten(); if (!l.length && await wekSpotify()) l = await apparaten();
    const d = l.find((x) => x.id === lees('sp.app', '')) || l.find((x) => x.type === 'Tablet') || l[0];
    if (!d) { sp.fout = 'Spotify staat nergens open. Open Spotify een keer op de tablet.'; throw e; }
    await api('/me/player', { method: 'PUT', body: { device_ids: [d.id], play: false } }); await wacht(700); await api('/me/player' + pad, m);
  }
  await wacht(350); await ververs();
}
export const speel = (body) => doe('/play', body ? { body } : {});
export const bewaarNummer = async (n, aan) => { await api('/me/library?uris=' + encodeURIComponent(n.uri), { method: aan ? 'PUT' : 'DELETE' }); if (sp.nu?.id === n.id) sp.bewaard = aan; };

// ---- luisterlogboek: Spotify geeft steeds alleen de laatste 50 nummers, dus halen we ze regelmatig op
const boek = lees('sp.boek', { laatst: 0, sinds: 0, dag: {}, uur: Array(24).fill(0), nr: {}, art: {} });
export const logboek = boek;
const namen = lees('sp.namen', {});
function onthoud(n) { if (!n?.id) return; namen[n.id] = { n: n.naam, w: n.wie, f: n.klein }; const k = Object.keys(namen); if (k.length > 1500) k.slice(0, 200).forEach((x) => delete namen[x]); bewaar('sp.namen', namen); }
export const wieIs = (id) => namen[id];
export function verwerk(items) {
  for (const x of [...items].reverse()) {
    const t = Date.parse(x.played_at); if (!(t > boek.laatst) || !x.track) continue;
    boek.laatst = t; boek.sinds ||= t; const d = new Date(t), jaar = d.getFullYear(), dag = jaar + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), min = x.track.duration_ms / 6e4;
    boek.dag[dag] = (boek.dag[dag] || 0) + min; boek.uur[d.getHours()] += min;
    const n = (boek.nr[jaar] ||= {}), a = (boek.art[jaar] ||= {}); n[x.track.id] = (n[x.track.id] || 0) + 1; onthoud(nummer(x.track));
    const w = x.track.artists?.[0]?.name; if (w) a[w] = (a[w] || 0) + min;
  }
  bewaar('sp.boek', boek);
}
export async function luisterlog() { if (!gekoppeld()) return; try { const j = await api('/me/player/recently-played?limit=50' + (boek.laatst ? '&after=' + boek.laatst : '')); verwerk(j?.items || []); } catch { /* volgende keer weer */ } }
