import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import L from "leaflet";
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { CircleAlert } from "lucide-react";
import { couche, fondDe, MODES, type Couche, type SourceTuiles } from "./couches";
import { MapControls, MapCoordinates } from "./MapControls";
import { MapLayerSelector } from "./MapLayerSelector";
import { MapSearch } from "./MapSearch";

export interface Point {
  lat: number;
  lng: number;
}

const CLE_MODE = "transigo_carte_mode";
const CLE_SURCOUCHES = "transigo_carte_surcouches";

function lire<T>(cle: string, defaut: T): T {
  try {
    const v = localStorage.getItem(cle);
    return v ? (JSON.parse(v) as T) : defaut;
  } catch {
    return defaut;
  }
}
function ecrire(cle: string, valeur: unknown) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    // stockage indisponible : le choix ne sera pas mémorisé
  }
}

/**
 * Carte interactive réutilisable : fonds et surcouches interchangeables (Plan, Satellite, Relief, Trafic,
 * Transports, Vélo, Plus), zoom, déplacement, recherche, géolocalisation, coordonnées, plein écran.
 * Le changement de mode ne remplace que les tuiles : la position et le zoom sont conservés.
 */
export function InteractiveMap({ children, className = "h-72", cadrage, onClic, recherche = true, pays = [], zoomMolette = false }: {
  /** Marqueurs et tracés (composants react-leaflet). */
  children?: ReactNode;
  className?: string;
  /** Points à garder visibles : la carte s'y cadre et le bouton « Recadrer » y revient. */
  cadrage?: Point[];
  onClic?: (p: Point) => void;
  /** Affiche la barre de recherche d'adresse. */
  recherche?: boolean;
  /** Pays proposés par la recherche (codes ISO) ; vide = tous. */
  pays?: string[];
  /** Zoom à la molette (désactivé par défaut dans les pages qui défilent). */
  zoomMolette?: boolean;
}) {
  const { t } = useTranslation();
  // Mode mémorisé, s'il est toujours disponible (un mode « surcouche » du menu Plus n'est jamais un mode)
  const [mode, setMode] = useState<string>(() => {
    const c = couche(lire(CLE_MODE, "plan"));
    const valide = c && !c.cleManquante && (c.type === "fond" || MODES.includes(c));
    return valide ? c.id : "plan";
  });
  const [surcouches, setSurcouches] = useState<string[]>(() =>
    lire<string[]>(CLE_SURCOUCHES, []).filter((id) => couche(id) && !couche(id)!.cleManquante));
  const [erreurCouche, setErreurCouche] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const modeCourant = couche(mode) ?? MODES[0];
  const fond = fondDe(modeCourant);
  const surcouchesActives = useMemo(() => {
    const liste: Couche[] = modeCourant.type === "surcouche" ? [modeCourant] : [];
    return [...liste, ...surcouches.map(couche).filter((c): c is Couche => !!c)];
  }, [modeCourant, surcouches]);

  function changerMode(id: string) {
    setMode(id);
    setErreurCouche(null);
    ecrire(CLE_MODE, id);
  }
  function basculerSurcouche(id: string) {
    const liste = surcouches.includes(id) ? surcouches.filter((x) => x !== id) : [...surcouches, id];
    setSurcouches(liste);
    setErreurCouche(null);
    ecrire(CLE_SURCOUCHES, liste);
  }

  const legende = modeCourant.legende;

  return (
    <div className={`relative isolate overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${className}`}>
      <MapContainer center={[34.6, 9.6]} zoom={6} zoomControl={false} scrollWheelZoom={zoomMolette}
                    className="h-full w-full" worldCopyJump>
        <Tuiles cle={fond.id} sources={fond.sources} onEchec={() => setErreurCouche(fond.id)} />
        {surcouchesActives.map((c) => (
          <Tuiles key={c.id} cle={c.id} sources={c.sources} surcouche onEchec={() => setErreurCouche(c.id)} />
        ))}
        {children}
        <Cadrage points={cadrage} />
        {onClic && <Clic onClic={onClic} />}
        {recherche && <MapSearch pays={pays} />}
        <MapControls cadrage={cadrage} onErreur={setMessage} />
        <MapCoordinates />
      </MapContainer>

      {(erreurCouche || message) && (
        <div role="alert" className="absolute inset-x-2 top-14 z-[1001] mx-auto flex max-w-md items-start gap-2 rounded-xl bg-white px-3 py-2 text-sm text-slate-700 shadow-lg ring-1 ring-amber-300">
          <CircleAlert size={18} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
          <span className="flex-1">
            {erreurCouche ? t("carte.erreurs.tuiles", { mode: t(`carte.modes.${erreurCouche}`) }) : message}
          </span>
          {erreurCouche && erreurCouche !== "plan" && (
            <button type="button" className="shrink-0 font-semibold text-navy-700 hover:underline"
                    onClick={() => { changerMode("plan"); setSurcouches([]); ecrire(CLE_SURCOUCHES, []); }}>
              {t("carte.revenirPlan")}
            </button>
          )}
          {!erreurCouche && (
            <button type="button" className="shrink-0 text-slate-400" onClick={() => setMessage(null)} aria-label={t("annonces.adresse.effacer")}>×</button>
          )}
        </div>
      )}

      {legende && (
        <div className="pointer-events-none absolute start-2 top-14 z-[1000] rounded-xl bg-white/95 px-3 py-2 text-[11px] text-slate-700 shadow-lg ring-1 ring-black/5">
          <p className="mb-1 font-semibold">{t("carte.legende.titre")}</p>
          {legende.map((l) => (
            <p key={l.cle} className="flex items-center gap-2">
              <span className="h-1.5 w-5 rounded-full" style={{ background: l.couleur }} aria-hidden="true" />
              {t(`carte.legende.${l.cle}`)}
            </p>
          ))}
        </div>
      )}

      <MapLayerSelector mode={mode} surcouches={surcouches} onMode={changerMode} onSurcouche={basculerSurcouche} />
    </div>
  );
}

/**
 * Tuiles d'un fond ou d'une surcouche. Si plusieurs tuiles échouent sans qu'aucune ne se charge,
 * le fournisseur est signalé comme indisponible (au lieu d'une carte grise sans explication).
 */
function Tuiles({ cle, sources, surcouche, onEchec }: {
  cle: string; sources: SourceTuiles[]; surcouche?: boolean; onEchec: () => void;
}) {
  const compteurs = useRef({ ok: 0, erreurs: 0 });
  useEffect(() => { compteurs.current = { ok: 0, erreurs: 0 }; }, [cle]);
  const map = useMap();
  // Le zoom maximal suit le fond choisi
  useEffect(() => {
    if (!surcouche) map.setMaxZoom(Math.max(...sources.map((s) => s.maxZoom)));
  }, [map, sources, surcouche]);

  return (
    <>
      {sources.map((s, i) => (
        <TileLayer
          key={`${cle}-${i}`}
          url={s.url}
          attribution={s.attribution}
          maxZoom={s.maxZoom}
          maxNativeZoom={s.maxNativeZoom}
          subdomains={s.subdomains ?? "abc"}
          opacity={s.opacity ?? 1}
          zIndex={surcouche ? 10 + i : 1 + i}
          eventHandlers={{
            tileload: () => { compteurs.current.ok += 1; },
            tileerror: () => {
              compteurs.current.erreurs += 1;
              if (compteurs.current.erreurs >= 4 && compteurs.current.ok === 0) onEchec();
            },
          }}
        />
      ))}
    </>
  );
}

function Cadrage({ points }: { points?: Point[] }) {
  const map = useMap();
  const cle = (points ?? []).map((p) => `${p.lat},${p.lng}`).join(";");
  useEffect(() => {
    if (!points?.length) return;
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 13);
    else map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [48, 48] });
  }, [cle, map]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function Clic({ onClic }: { onClic: (p: Point) => void }) {
  useMapEvents({ click: (e) => onClic({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}
