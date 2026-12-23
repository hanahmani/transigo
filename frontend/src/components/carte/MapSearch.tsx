import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Marker, useMap } from "react-leaflet";
import { LoaderCircle, MapPin, Search, X } from "lucide-react";
import { chercherAdresses, type Adresse } from "../../api/carte";
import { drapeau } from "../../types";
import { Flottant } from "./Flottant";
import { EPINGLE } from "./marqueurs";

/** Recherche d'une adresse ou d'un lieu (OpenStreetMap / Nominatim) ; la carte s'y déplace. */
export function MapSearch({ pays }: { pays: string[] }) {
  const { t, i18n } = useTranslation();
  const map = useMap();
  const [texte, setTexte] = useState("");
  const [resultats, setResultats] = useState<Adresse[]>([]);
  const [choix, setChoix] = useState<Adresse | null>(null);
  const [recherche, setRecherche] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const dernier = useRef("");

  useEffect(() => {
    const q = texte.trim();
    if (q.length < 3 || q === dernier.current || (choix && q === choix.libelle)) return;
    const controle = new AbortController();
    const minuteur = setTimeout(async () => {
      dernier.current = q;
      setRecherche(true);
      try {
        const r = await chercherAdresses(q, pays, i18n.language, controle.signal);
        setResultats(r);
        setMessage(r.length ? null : t("annonces.adresse.aucune"));
      } catch (e) {
        if ((e as Error).name !== "AbortError") setMessage(t("annonces.adresse.indisponible"));
      } finally {
        setRecherche(false);
      }
    }, 600);
    return () => { clearTimeout(minuteur); controle.abort(); };
  }, [texte, pays, i18n.language, choix, t]);

  function aller(a: Adresse) {
    setChoix(a);
    setTexte(a.libelle);
    setResultats([]);
    map.flyTo([a.lat, a.lng], 15, { duration: 0.8 });
  }

  return (
    <>
      {choix && <Marker position={[choix.lat, choix.lng]} icon={EPINGLE} />}
      <Flottant className="start-2 top-2 w-[min(20rem,calc(100%-4.5rem))]">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input value={texte} onChange={(e) => { setTexte(e.target.value); setMessage(null); }}
                 placeholder={t("carte.rechercher")} aria-label={t("carte.rechercher")}
                 className="w-full rounded-xl border-0 bg-white py-2.5 ps-9 pe-9 text-sm shadow-lg ring-1 ring-black/5 outline-none focus:ring-2 focus:ring-navy-300" />
          <span className="absolute end-2 top-1/2 -translate-y-1/2">
            {recherche
              ? <LoaderCircle size={16} className="animate-spin text-slate-400" />
              : texte && (
                <button type="button" aria-label={t("annonces.adresse.effacer")} className="rounded p-1 text-slate-400 hover:text-slate-600"
                        onClick={() => { setTexte(""); setChoix(null); setResultats([]); setMessage(null); dernier.current = ""; }}>
                  <X size={14} />
                </button>
              )}
          </span>
        </div>
        {(resultats.length > 0 || message) && (
          <ul className="mt-1 max-h-60 overflow-auto rounded-xl bg-white py-1 text-sm shadow-lg ring-1 ring-black/5">
            {message && <li className="px-3 py-2 text-xs text-slate-500">{message}</li>}
            {resultats.map((r, i) => (
              <li key={`${r.lat},${r.lng},${i}`}>
                <button type="button" onClick={() => aller(r)} className="flex w-full items-start gap-2 px-3 py-2 text-start hover:bg-slate-50">
                  <MapPin size={15} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-navy-900">{r.libelle}</span>
                    <span className="block truncate text-xs text-slate-500">{drapeau(r.pays)} {r.detail}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Flottant>
    </>
  );
}
