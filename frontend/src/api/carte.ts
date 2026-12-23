/**
 * Cartographie OpenStreetMap, sans clé d'API :
 * - recherche d'adresse : Nominatim ;
 * - itinéraire (distance et durée par la route) : OSRM.
 * Les serveurs publics suffisent pour le développement (Nominatim : une requête par seconde au plus).
 * En production : instances dédiées ou fournisseur payant, via VITE_GEOCODEUR_URL et VITE_ITINERAIRE_URL.
 */

const GEOCODEUR = import.meta.env.VITE_GEOCODEUR_URL ?? "https://nominatim.openstreetmap.org";
const ITINERAIRE = import.meta.env.VITE_ITINERAIRE_URL ?? "https://router.project-osrm.org";

export interface Adresse {
  libelle: string;
  detail: string;
  pays: string;
  lat: number;
  lng: number;
}

interface ResultatNominatim {
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  address?: Record<string, string>;
}

function versAdresse(r: ResultatNominatim): Adresse | null {
  const a = r.address ?? {};
  const pays = (a.country_code ?? "").toUpperCase();
  if (!pays) return null;
  const rue = [a.house_number, a.road].filter(Boolean).join(" ");
  const lieu = a.city ?? a.town ?? a.village ?? a.municipality ?? a.suburb ?? a.county ?? "";
  const principal = r.name || rue || lieu || r.display_name.split(",")[0];
  const detail = [principal === lieu ? null : lieu, a.state, a.country].filter(Boolean).join(", ");
  return { libelle: principal, detail, pays, lat: Number(r.lat), lng: Number(r.lon) };
}

export async function chercherAdresses(texte: string, pays: string[], langue: string, signal?: AbortSignal): Promise<Adresse[]> {
  const params = new URLSearchParams({
    q: texte, format: "jsonv2", addressdetails: "1", limit: "6", "accept-language": langue,
  });
  if (pays.length) params.set("countrycodes", pays.join(",").toLowerCase());
  const r = await fetch(`${GEOCODEUR}/search?${params}`, { signal });
  if (!r.ok) throw new Error("geocodage");
  const resultats: ResultatNominatim[] = await r.json();
  return resultats.map(versAdresse).filter((x): x is Adresse => x !== null);
}

/**
 * Adresse d'un point (clic sur la carte, position de l'appareil). Les coordonnées restent celles du point :
 * le géocodage inverse, qui renvoie le centre de la localité, ne sert qu'au libellé et au pays.
 * Renvoie null si le point n'est dans aucun pays (en mer) ; lève une erreur si le service ne répond pas.
 */
export async function adresseDuPoint(lat: number, lng: number, langue: string): Promise<Adresse | null> {
  const params = new URLSearchParams({
    lat: String(lat), lon: String(lng), format: "jsonv2", addressdetails: "1", "accept-language": langue,
  });
  const r = await fetch(`${GEOCODEUR}/reverse?${params}`);
  if (!r.ok) throw new Error("geocodage");
  const resultat = (await r.json()) as ResultatNominatim & { error?: string };
  if (resultat.error) return null;
  const adresse = versAdresse(resultat);
  return adresse && { ...adresse, lat, lng };
}

/** Deux points à moins de 20 m l'un de l'autre sont considérés comme le même lieu (même règle que le backend). */
export function memeLieu(a: { lat: number; lng: number }, b: { lat: number; lng: number }): boolean {
  const rad = Math.PI / 180;
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * 6371 < 0.02;
}

export interface Itineraire {
  distanceKm: number;
  dureeMin: number;
  /** Tracé [lat, lng] pour la carte. */
  trace: [number, number][];
}

export async function calculerItineraire(a: { lat: number; lng: number }, b: { lat: number; lng: number },
                                         signal?: AbortSignal): Promise<Itineraire | null> {
  const url = `${ITINERAIRE}/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=simplified&geometries=geojson`;
  const r = await fetch(url, { signal });
  if (!r.ok) return null;
  const json = await r.json();
  const route = json.routes?.[0];
  if (!route) return null;
  return {
    distanceKm: Math.round(route.distance / 100) / 10,
    dureeMin: Math.round(route.duration / 60),
    trace: (route.geometry.coordinates as [number, number][]).map(([lng, lat]) => [lat, lng]),
  };
}
