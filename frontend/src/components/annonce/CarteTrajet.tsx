import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from "react-leaflet";

interface Point {
  lat: number;
  lng: number;
}

/** Repère rond « A » (départ, bleu marine) ou « B » (arrivée, orange), sans image externe. */
function repere(lettre: string, couleur: string) {
  return L.divIcon({
    className: "",
    html: `<span style="display:flex;width:30px;height:30px;align-items:center;justify-content:center;border-radius:9999px;
      background:${couleur};color:#fff;font:700 13px/1 'Archivo Variable',sans-serif;border:3px solid #fff;
      box-shadow:0 2px 6px rgba(10,31,77,.35)">${lettre}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}
const REPERE_DEPART = repere("A", "#0b2a6b");
const REPERE_ARRIVEE = repere("B", "#f97316");

function Cadrage({ points }: { points: Point[] }) {
  const map = useMap();
  const cle = points.map((p) => `${p.lat},${p.lng}`).join(";");
  useEffect(() => {
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 13);
    if (points.length >= 2) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [40, 40] });
  }, [cle, map]);
  return null;
}

function Clic({ onClic }: { onClic: (p: Point) => void }) {
  useMapEvents({ click: (e) => onClic({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

/** Carte OpenStreetMap avec le départ, l'arrivée et le tracé de l'itinéraire. */
export function CarteTrajet({ depart, arrivee, trace, onClic, className = "h-64" }: {
  depart?: Point | null;
  arrivee?: Point | null;
  trace?: [number, number][] | null;
  /** Un clic sur la carte place le prochain point manquant. */
  onClic?: (p: Point) => void;
  className?: string;
}) {
  const points = [depart, arrivee].filter((p): p is Point => !!p);
  return (
    <div className={`relative z-0 overflow-hidden rounded-xl border border-slate-200 ${className}`}>
      <MapContainer center={[34.6, 9.6]} zoom={6} scrollWheelZoom={false} className="h-full w-full">
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        {depart && <Marker position={[depart.lat, depart.lng]} icon={REPERE_DEPART} />}
        {arrivee && <Marker position={[arrivee.lat, arrivee.lng]} icon={REPERE_ARRIVEE} />}
        {trace && trace.length > 1 && <Polyline positions={trace} pathOptions={{ color: "#0b2a6b", weight: 4, opacity: 0.8 }} />}
        {!trace && depart && arrivee && (
          <Polyline positions={[[depart.lat, depart.lng], [arrivee.lat, arrivee.lng]]}
                    pathOptions={{ color: "#0b2a6b", weight: 2, dashArray: "6 8", opacity: 0.6 }} />
        )}
        <Cadrage points={points} />
        {onClic && <Clic onClic={onClic} />}
      </MapContainer>
    </div>
  );
}
