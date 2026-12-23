/**
 * Configuration des couches cartographiques, séparée de l'interface.
 *
 * Pour changer de fournisseur : modifier `url` / `attribution` ici, ou passer par les variables
 * d'environnement (VITE_CARTE_*). Pour ajouter un mode : ajouter une entrée dans `MODES` (ou `PLUS`)
 * et ses libellés dans les traductions (carte.modes.<id>).
 *
 * Toutes les sources sont réelles. Les services publics (OpenStreetMap, OpenTopoMap, CyclOSM,
 * ÖPNVKarte…) sont gratuits sous réserve de leur politique d'usage équitable : en production,
 * prévoir un hébergement dédié ou un fournisseur commercial. Le trafic temps réel exige une clé TomTom.
 */

const env = import.meta.env;
const CLE_TOMTOM: string | undefined = env.VITE_TOMTOM_KEY || undefined;

const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export interface SourceTuiles {
  url: string;
  attribution: string;
  maxZoom: number;
  /** Zoom natif maximal du fournisseur ; au-delà, Leaflet agrandit les tuiles. */
  maxNativeZoom?: number;
  subdomains?: string;
  opacity?: number;
}

export interface Couche {
  id: string;
  /** Fond de carte (un seul à la fois) ou surcouche (ajoutée au-dessus du fond). */
  type: "fond" | "surcouche";
  /** Tuiles affichées. Pour un mode « surcouche » (Trafic), le fond utilisé est `fond`. */
  sources: SourceTuiles[];
  /** Fond utilisé sous une surcouche. */
  fond?: string;
  /** Nom de la variable d'environnement manquante : le mode est alors désactivé, avec une explication. */
  cleManquante?: string;
  /** Légende affichée quand le mode est actif (clé de traduction de chaque entrée + couleur). */
  legende?: { cle: string; couleur: string }[];
}

// ---------- Sources ----------

/** Style français d'OpenStreetMap : les noms s'affichent en français quand ils existent (sans clé d'API). */
const PLAN: SourceTuiles = {
  url: env.VITE_CARTE_PLAN_URL ?? "https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png",
  attribution: `Fond de carte &copy; <a href="https://www.openstreetmap.fr">OpenStreetMap France</a>, données ${OSM}`,
  maxZoom: 20,
  subdomains: "abc",
};

/** Style d'origine d'OpenStreetMap : noms dans la langue locale (arabe et tifinagh au Maghreb). */
const PLAN_LOCAL: SourceTuiles = {
  url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution: OSM,
  maxZoom: 19,
};

const SATELLITE: SourceTuiles = {
  // Esri World Imagery : conditions d'utilisation ArcGIS (compte requis pour un usage commercial en production)
  url: env.VITE_CARTE_SATELLITE_URL
    ?? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  attribution: "Imagerie &copy; Esri, Maxar, Earthstar Geographics, GIS User Community",
  maxZoom: 20,
  maxNativeZoom: 18,
};

const LIBELLES: SourceTuiles = {
  url: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
  attribution: "Libellés &copy; Esri",
  maxZoom: 20,
  maxNativeZoom: 18,
};

const RELIEF: SourceTuiles = {
  url: env.VITE_CARTE_RELIEF_URL ?? "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
  attribution: `${OSM}, SRTM | Style &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)`,
  maxZoom: 19,
  maxNativeZoom: 17,
  subdomains: "abc",
};

const TRANSPORTS: SourceTuiles = {
  url: env.VITE_CARTE_TRANSPORTS_URL ?? "https://tileserver.memomaps.de/tilegen/{z}/{x}/{y}.png",
  attribution: `Carte <a href="https://memomaps.de">memomaps.de</a> CC-BY-SA, données ${OSM}`,
  maxZoom: 19,
  maxNativeZoom: 18,
};

const VELO: SourceTuiles = {
  url: env.VITE_CARTE_VELO_URL ?? "https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png",
  attribution: `<a href="https://www.cyclosm.org">CyclOSM</a> | Données ${OSM}`,
  maxZoom: 20,
  subdomains: "abc",
};

/** Trafic en temps réel TomTom (mis à jour chaque minute), couleurs relatives à la vitesse libre. */
const TRAFIC: SourceTuiles = {
  url: `https://api.tomtom.com/traffic/map/4/tile/flow/relative0/{z}/{x}/{y}.png?key=${CLE_TOMTOM ?? ""}`,
  attribution: 'Trafic &copy; <a href="https://www.tomtom.com">TomTom</a>',
  maxZoom: 22,
  opacity: 0.9,
};

const INCIDENTS: SourceTuiles = {
  url: `https://api.tomtom.com/traffic/map/4/tile/incidents/s3/{z}/{x}/{y}.png?key=${CLE_TOMTOM ?? ""}`,
  attribution: 'Incidents &copy; <a href="https://www.tomtom.com">TomTom</a>',
  maxZoom: 22,
};

// ---------- Modes principaux (barre de sélection) ----------

export const MODES: Couche[] = [
  { id: "plan", type: "fond", sources: [PLAN] },
  { id: "satellite", type: "fond", sources: [SATELLITE, LIBELLES] },
  { id: "relief", type: "fond", sources: [RELIEF] },
  {
    id: "trafic", type: "surcouche", fond: "plan", sources: [TRAFIC],
    cleManquante: CLE_TOMTOM ? undefined : "VITE_TOMTOM_KEY",
    // Couleurs du style TomTom « relative0 » (vitesse actuelle / vitesse sans trafic)
    legende: [
      { cle: "fluide", couleur: "#2eab30" },
      { cle: "modere", couleur: "#f1bf40" },
      { cle: "dense", couleur: "#f18237" },
      { cle: "bloque", couleur: "#e70704" },
      { cle: "ferme", couleur: "#c1272d" },
    ],
  },
  { id: "transports", type: "fond", sources: [TRANSPORTS] },
  { id: "velo", type: "fond", sources: [VELO] },
];

// ---------- Couches du menu « Plus » ----------

export const PLUS: Couche[] = [
  { id: "local", type: "fond", sources: [PLAN_LOCAL] },
  {
    id: "humanitaire", type: "fond",
    sources: [{
      url: "https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png",
      attribution: `${OSM}, style <a href="https://www.hotosm.org">Humanitarian OSM Team</a>`,
      maxZoom: 19, subdomains: "abc",
    }],
  },
  {
    id: "topographique", type: "fond",
    sources: [{
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
      attribution: "Carte &copy; Esri et contributeurs", maxZoom: 19,
    }],
  },
  {
    id: "rail", type: "surcouche",
    sources: [{
      url: "https://{s}.tiles.openrailwaymap.org/standard/{z}/{x}/{y}.png",
      attribution: 'Voies ferrées &copy; <a href="https://www.openrailwaymap.org">OpenRailwayMap</a> (CC-BY-SA)',
      maxZoom: 19, subdomains: "abc",
    }],
  },
  {
    id: "maritime", type: "surcouche",
    sources: [{
      url: "https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png",
      attribution: 'Balisage &copy; <a href="https://www.openseamap.org">OpenSeaMap</a>',
      maxZoom: 18,
    }],
  },
  {
    id: "incidents", type: "surcouche", sources: [INCIDENTS],
    cleManquante: CLE_TOMTOM ? undefined : "VITE_TOMTOM_KEY",
  },
];

export const TOUTES = [...MODES, ...PLUS];
export const couche = (id: string) => TOUTES.find((c) => c.id === id);

/** Fond réellement affiché pour un mode (un mode surcouche s'affiche sur son fond). */
export function fondDe(mode: Couche): Couche {
  return mode.type === "fond" ? mode : couche(mode.fond ?? "plan")!;
}

/**
 * Miniature : une vraie tuile du fournisseur, centrée sur Tunis (zoom 12).
 * Pour un mode surcouche, la tuile du fond et celle de la surcouche sont superposées.
 */
const MINIATURE = { z: 12, x: 2163, y: 1597 };
export function urlMiniature(source: SourceTuiles): string {
  return source.url
    .replace("{s}", (source.subdomains ?? "a")[0])
    .replace("{z}", String(MINIATURE.z))
    .replace("{x}", String(MINIATURE.x))
    .replace("{y}", String(MINIATURE.y))
    .replace("{r}", "");
}
export function miniatures(c: Couche): string[] {
  const sources = c.type === "surcouche" ? [...fondDe(c).sources, ...c.sources] : c.sources;
  return sources.slice(0, 2).map(urlMiniature);
}
