import { useEffect, useMemo, useState } from "react";
import { calculerItineraire } from "../../api/carte";
import { Marker, Polyline } from "react-leaflet";
import { useReferentiel } from "../../api/referentiel";
import { InteractiveMap, type Point } from "../carte/InteractiveMap";
import { REPERE_ARRIVEE, REPERE_DEPART } from "../carte/marqueurs";

/** Carte d'un trajet : départ (A), arrivée (B) et tracé de l'itinéraire, sur la carte interactive. */
export function CarteTrajet({ depart, arrivee, trace: traceFourni, onClic, recherche = true, calculer = false, className = "h-64" }: {
  depart?: Point | null;
  arrivee?: Point | null;
  trace?: [number, number][] | null;
  /** Un clic sur la carte place le prochain point manquant. */
  onClic?: (p: Point) => void;
  recherche?: boolean;
  /** Calcule l'itinéraire pour l'afficher (pages de détail, où il n'est pas fourni). */
  calculer?: boolean;
  className?: string;
}) {
  const [traceCalcule, setTraceCalcule] = useState<[number, number][] | null>(null);
  useEffect(() => {
    if (!calculer || !depart || !arrivee) return;
    const controle = new AbortController();
    calculerItineraire(depart, arrivee, controle.signal)
      .then((i) => setTraceCalcule(i?.trace ?? null))
      .catch(() => setTraceCalcule(null));
    return () => controle.abort();
  }, [calculer, depart, arrivee]);
  const trace = traceFourni ?? traceCalcule;
  const { pays } = useReferentiel();
  const codes = useMemo(() => pays.map((p) => p.code), [pays]);
  const points = [depart, arrivee].filter((p): p is Point => !!p);
  return (
    <InteractiveMap className={className} cadrage={points} onClic={onClic} recherche={recherche} pays={codes}>
      {depart && <Marker position={[depart.lat, depart.lng]} icon={REPERE_DEPART} />}
      {arrivee && <Marker position={[arrivee.lat, arrivee.lng]} icon={REPERE_ARRIVEE} />}
      {trace && trace.length > 1 && (
        <>
          <Polyline positions={trace} pathOptions={{ color: "#ffffff", weight: 8, opacity: 0.9 }} />
          <Polyline positions={trace} pathOptions={{ color: "#0b2a6b", weight: 5, opacity: 0.9 }} />
        </>
      )}
      {!trace && depart && arrivee && (
        <Polyline positions={[[depart.lat, depart.lng], [arrivee.lat, arrivee.lng]]}
                  pathOptions={{ color: "#0b2a6b", weight: 3, dashArray: "6 8", opacity: 0.7 }} />
      )}
    </InteractiveMap>
  );
}
