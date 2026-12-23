import L from "leaflet";

/** Repère rond avec une lettre (A = départ en bleu marine, B = arrivée en orange). */
export function repereLettre(lettre: string, couleur: string) {
  return L.divIcon({
    className: "",
    html: `<span style="display:flex;width:30px;height:30px;align-items:center;justify-content:center;border-radius:9999px;
      background:${couleur};color:#fff;font:700 13px/1 'Archivo Variable',sans-serif;border:3px solid #fff;
      box-shadow:0 2px 6px rgba(10,31,77,.35)">${lettre}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}
export const REPERE_DEPART = repereLettre("A", "#0b2a6b");
export const REPERE_ARRIVEE = repereLettre("B", "#f97316");

/** Épingle d'un résultat de recherche. */
export const EPINGLE = L.divIcon({
  className: "",
  html: `<svg width="30" height="40" viewBox="0 0 30 40" style="filter:drop-shadow(0 2px 3px rgba(10,31,77,.35))">
    <path d="M15 1C7.3 1 1 7.1 1 14.7 1 25 15 39 15 39s14-14 14-24.3C29 7.1 22.7 1 15 1z" fill="#f97316" stroke="#fff" stroke-width="2"/>
    <circle cx="15" cy="14.5" r="5" fill="#fff"/></svg>`,
  iconSize: [30, 40],
  iconAnchor: [15, 39],
});

/** Position de l'utilisateur. */
export const POSITION = L.divIcon({
  className: "",
  html: `<span style="display:block;width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #fff;
    box-shadow:0 0 0 6px rgba(37,99,235,.2),0 1px 4px rgba(0,0,0,.3)"></span>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});
