import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import L from "leaflet";
import { Circle, Marker, useMap } from "react-leaflet";
import { Expand, LoaderCircle, LocateFixed, Minus, Plus, Scan, Shrink } from "lucide-react";
import { Flottant } from "./Flottant";
import { POSITION } from "./marqueurs";

interface Point {
  lat: number;
  lng: number;
}

/** Zoom, position de l'utilisateur (avec son autorisation), recadrage sur le trajet et plein écran. */
export function MapControls({ cadrage, onErreur }: { cadrage?: Point[]; onErreur: (message: string | null) => void }) {
  const { t } = useTranslation();
  const map = useMap();
  const [position, setPosition] = useState<{ point: Point; precision: number } | null>(null);
  const [localisation, setLocalisation] = useState(false);
  const [pleinEcran, setPleinEcran] = useState(false);

  useEffect(() => {
    const changement = () => {
      setPleinEcran(document.fullscreenElement === map.getContainer().parentElement);
      setTimeout(() => map.invalidateSize(), 100);
    };
    document.addEventListener("fullscreenchange", changement);
    return () => document.removeEventListener("fullscreenchange", changement);
  }, [map]);

  function localiser() {
    if (!navigator.geolocation) return onErreur(t("carte.erreurs.geolocalisation"));
    setLocalisation(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const point = { lat: coords.latitude, lng: coords.longitude };
        setPosition({ point, precision: coords.accuracy });
        map.flyTo([point.lat, point.lng], Math.max(map.getZoom(), 15), { duration: 0.8 });
        setLocalisation(false);
        onErreur(null);
      },
      (err) => {
        setLocalisation(false);
        onErreur(t(err.code === err.PERMISSION_DENIED ? "carte.erreurs.positionRefusee" : "carte.erreurs.geolocalisation"));
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function recadrer() {
    if (!cadrage?.length) return;
    if (cadrage.length === 1) map.flyTo([cadrage[0].lat, cadrage[0].lng], 14, { duration: 0.6 });
    else map.flyToBounds(L.latLngBounds(cadrage.map((p) => [p.lat, p.lng])), { padding: [40, 40], duration: 0.6 });
  }

  function basculerPleinEcran() {
    const conteneur = map.getContainer().parentElement;
    if (!conteneur) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void conteneur.requestFullscreen?.();
  }

  return (
    <>
      {position && (
        <>
          <Circle center={[position.point.lat, position.point.lng]} radius={position.precision}
                  pathOptions={{ color: "#2563eb", weight: 1, fillOpacity: 0.1 }} />
          <Marker position={[position.point.lat, position.point.lng]} icon={POSITION} />
        </>
      )}
      <Flottant className="end-2 top-2 flex flex-col gap-2">
        <div className="flex flex-col overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-black/5">
          <Bouton label={t("carte.zoomAvant")} onClick={() => map.zoomIn()}><Plus size={18} /></Bouton>
          <span className="mx-2 h-px bg-slate-200" />
          <Bouton label={t("carte.zoomArriere")} onClick={() => map.zoomOut()}><Minus size={18} /></Bouton>
        </div>
        <div className="flex flex-col overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-black/5">
          <Bouton label={t("carte.maPosition")} onClick={localiser}>
            {localisation ? <LoaderCircle size={18} className="animate-spin" /> : <LocateFixed size={18} />}
          </Bouton>
          {cadrage && cadrage.length > 0 && (
            <>
              <span className="mx-2 h-px bg-slate-200" />
              <Bouton label={t("carte.recadrer")} onClick={recadrer}><Scan size={18} /></Bouton>
            </>
          )}
          {document.fullscreenEnabled && (
            <>
              <span className="mx-2 h-px bg-slate-200" />
              <Bouton label={t(pleinEcran ? "carte.quitterPleinEcran" : "carte.pleinEcran")} onClick={basculerPleinEcran}>
                {pleinEcran ? <Shrink size={18} /> : <Expand size={18} />}
              </Bouton>
            </>
          )}
        </div>
      </Flottant>
    </>
  );
}

function Bouton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} title={label} aria-label={label}
            className="flex h-10 w-10 items-center justify-center text-slate-700 transition hover:bg-slate-50 hover:text-navy-800 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-navy-600">
      {children}
    </button>
  );
}

/** Coordonnées du pointeur (souris) ou du centre de la carte (tactile). */
export function MapCoordinates() {
  const map = useMap();
  const [point, setPoint] = useState(() => map.getCenter());
  useEffect(() => {
    const souris = (e: L.LeafletMouseEvent) => setPoint(e.latlng);
    const centre = () => setPoint(map.getCenter());
    map.on("mousemove", souris);
    map.on("moveend", centre);
    return () => { map.off("mousemove", souris); map.off("moveend", centre); };
  }, [map]);
  return (
    <Flottant className="end-2 bottom-6 hidden sm:block">
      <span className="rounded-md bg-white/90 px-2 py-0.5 font-mono text-[11px] text-slate-600 shadow ring-1 ring-black/5 tabular-nums">
        {point.lat.toFixed(5)}, {point.lng.toFixed(5)}
      </span>
    </Flottant>
  );
}
