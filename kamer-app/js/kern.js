// Klein hart van de app: staat, acties en tekenen. Schermen melden zich hier aan.
export const T = { scherm: 'start', open: false };
export const A = {};         // acties: data-a="naam" data-x="waarde"
export const SCHERM = {};    // schermen: naam -> functie die html geeft
export const $ = (s) => document.querySelector(s);
let naTeken = () => {};
export const bijTekenen = (f) => { naTeken = f; };
export function teken() {
  const el = $('#scherm'), rol = {}; el.querySelectorAll('[data-k]').forEach((x) => { rol[x.dataset.k] = x.scrollTop; });
  el.innerHTML = naTeken(SCHERM[T.scherm]());
  el.querySelectorAll('[data-k]').forEach((x) => { if (rol[x.dataset.k]) x.scrollTop = rol[x.dataset.k]; });
}
const bij = []; export const bijGaan = (f) => bij.push(f);
export function ga(x) { T.scherm = x; teken(); bij.forEach((f) => f(x)); }
A.ga = ga;
let mt; export function meld(x) { const m = $('#melding'); m.textContent = x; m.classList.add('zie'); clearTimeout(mt); mt = setTimeout(() => m.classList.remove('zie'), 4500); }
export const sch = (a, x, aan, lab) => `<button class="sch" role="switch" aria-checked="${!!aan}" aria-label="${lab}" data-a="${a}" data-x="${x}"><i></i></button>`;
