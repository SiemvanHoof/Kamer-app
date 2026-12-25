// Gedeelde hulpjes: opslag, iconen, tekst veilig maken, stem.
export const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const lees = (k, v) => { try { const x = localStorage.getItem('kamer.' + k); return x == null ? v : JSON.parse(x); } catch { return v; } };
export const bewaar = (k, v) => { try { localStorage.setItem('kamer.' + k, JSON.stringify(v)); return true; } catch { return false; } };
export const wis = (k) => { try { localStorage.removeItem('kamer.' + k); } catch { /* niets */ } };
export const twee = (n) => String(n).padStart(2, '0');
export const klok = (t = new Date()) => twee(t.getHours()) + ':' + twee(t.getMinutes());
export const duur = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + twee(s % 60); };
export const getal = (n) => Math.round(n).toLocaleString('nl-NL');
export const komma = (n) => n.toLocaleString('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const DAG = ['zondag','maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag'];
export const MAAND = ['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
export const datum = (d = new Date()) => { const x = DAG[d.getDay()] + ' ' + d.getDate() + ' ' + MAAND[d.getMonth()]; return x[0].toUpperCase() + x.slice(1); };
export const iso = (d) => d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate());
export async function hash(x) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('kamer-app:' + x)); return [...new Uint8Array(b)].map((v) => v.toString(16).padStart(2, '0')).join(''); }

export const STANDAARD = { spelers: ['Speler 1', 'Speler 2'], pin: '', rust: 3, rustDarts: 20, nachtVan: '23:00', nachtTot: '07:00', nacht: true, plek: { naam: 'De Bilt', lat: 52.11, lon: 5.18 }, stem: true, stemPijl: true, stemBeurt: true, stemOver: true, stemTip: true, stemWie: true, autoVerder: true, botNiveau: 5, spotifyId: '', darts: true, muziek: true, wekker: true, agenda: true, fotoWissel: 60 };
export const inst = { ...STANDAARD, ...lees('inst', {}) };
export const zet = (x) => { Object.assign(inst, x); bewaar('inst', inst); };

const P = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', dart: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7a5 5 0 100 10 5 5 0 000-10zM12 11.500v1', muziek: 'M9 18V5l11-2v13M6.500 15.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM17.500 13.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5z',
  wekker: 'M12 5a8 8 0 100 16 8 8 0 000-16zM12 9v4l3 2M4 4L2 6M20 4l2 2', agenda: 'M4 7a2 2 0 012-2h12a2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2zM4 10h16M8 3v4M16 3v4', slot: 'M5 13a2 2 0 012-2h10a2 2 0 012 2v5a2 2 0 01-2 2H7a2 2 0 01-2-2zM8 11V8a4 4 0 018 0v3',
  terug: 'M15 5l-7 7 7 7', undo: 'M9 7L4 12l5 5M4 12h11a5 5 0 010 10', plus: 'M12 5v14M5 12h14', kruis: 'M6 6l12 12M18 6L6 18', grafiek: 'M5 20v-9M12 20V4M19 20v-6', wisc: 'M9 5h12v14H9l-6-7zM12 9l6 6M18 9l-6 6',
  shuffle: 'M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3', herhaal: 'M4 12V9a3 3 0 013-3h13M17 3l3 3-3 3M20 12v3a3 3 0 01-3 3H4M7 21l-3-3 3-3', volume: 'M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 010 6M19.500 6a8 8 0 010 12', hart: 'M12 20S4 15 4 9a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z', zoek: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5',
  speaker: 'M8 3h8a2 2 0 012 2v14a2 2 0 01-2 2H8a2 2 0 01-2-2V5a2 2 0 012-2zM12 10.500a3.500 3.500 0 100 7 3.500 3.500 0 000-7zM12 7h.01', knop: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM8 14.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5z', foto: 'M3 7a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 16l5-5 5 5 3-3 5 4',
};
const VOL = { play: 'M7 4l13 8-13 8z', pauze: 'M6 4h4v16H6zM14 4h4v16h-4z', volg: 'M5 5l10 7-10 7zM17 5h3v14h-3z', vorig: 'M19 5L9 12l10 7zM4 5h3v14H4z' };
export const ic = (n, s = 24) => VOL[n] ? `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor"><path d="${VOL[n]}"/></svg>` : `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"><path d="${P[n]}"/></svg>`;

// Stem: Fully Kiosk heeft een eigen stem; in een gewone browser gebruiken we die van de browser.
export const kiosk = () => typeof window !== 'undefined' && window.fully ? window.fully : null;
export function spreek(tekst) {
  if (!tekst) return;
  const f = kiosk();
  try {
    if (f?.textToSpeech) { f.stopTextToSpeech?.(); f.textToSpeech(tekst, 'nl_NL'); return; }
    const s = window.speechSynthesis; if (!s) return;
    s.cancel(); const u = new SpeechSynthesisUtterance(tekst); u.lang = 'nl-NL'; u.voice = s.getVoices().find((v) => v.lang.startsWith('nl')) || null; u.rate = 1.05; s.speak(u);
  } catch { /* zonder stem speel je gewoon verder */ }
}
export const zegTekst = (z, alles) => z.filter((x) => alles || ({ pijl: inst.stemPijl, beurt: inst.stemBeurt, over: inst.stemOver, tip: inst.stemTip, wie: inst.stemWie })[x.k]).map((x) => x.x).join(' ');

// Foto's staan alleen op de tablet zelf (IndexedDB)
const db = () => new Promise((ok, nee) => { const r = indexedDB.open('kamer', 1); r.onupgradeneeded = () => r.result.createObjectStore('foto', { autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => nee(r.error); });
const doe = async (soort, f) => { const d = await db(); return new Promise((ok, nee) => { const t = d.transaction('foto', soort), r = f(t.objectStore('foto')); t.oncomplete = () => { ok(r.result); d.close(); }; t.onerror = () => nee(t.error); }); };
export const fotoLijst = async () => { try { return await doe('readonly', (s) => s.getAllKeys()); } catch { return []; } };
export const fotoPak = (k) => doe('readonly', (s) => s.get(k));
export const fotoWeg = (k) => doe('readwrite', (s) => s.delete(k));
export async function fotoErbij(bestand) {
  const b = await createImageBitmap(bestand, { imageOrientation: 'from-image' }), k = Math.min(1, Math.max(1920 / b.width, 1200 / b.height));
  const c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', .85)); return doe('readwrite', (s) => s.add(blob));
}
