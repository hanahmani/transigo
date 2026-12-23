import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Crosshair, LoaderCircle, MapPin, X } from "lucide-react";
import { adresseDuPoint, chercherAdresses, type Adresse } from "../../api/carte";
import { drapeau } from "../../types";

/**
 * Champ d'adresse avec suggestions (OpenStreetMap). La valeur n'est retenue qu'une fois une suggestion
 * choisie (ou la position actuelle), pour avoir toujours des coordonnées GPS.
 */
export function ChampAdresse({ label, lettre, valeur, onChange, pays, maPosition, requis }: {
  label: string;
  lettre: "A" | "B";
  valeur: Adresse | null;
  onChange: (a: Adresse | null) => void;
  /** Codes des pays proposés (pays actifs sur Transigo). */
  pays: string[];
  /** Affiche le bouton « Ma position » (utile pour une panne). */
  maPosition?: boolean;
  requis?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [texte, setTexte] = useState(valeur ? valeur.libelle : "");
  const [suggestions, setSuggestions] = useState<Adresse[]>([]);
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState(false);
  const [actif, setActif] = useState(-1);
  const [erreur, setErreur] = useState<string | null>(null);
  const dernier = useRef("");

  // Le texte suit la valeur choisie (ex. point placé en cliquant sur la carte)
  useEffect(() => {
    if (valeur) setTexte(valeur.libelle);
  }, [valeur]);

  // Recherche différée (Nominatim limite à une requête par seconde)
  useEffect(() => {
    const q = texte.trim();
    if (!ouvert || q.length < 3 || (valeur && q === valeur.libelle) || q === dernier.current) return;
    const controle = new AbortController();
    const minuteur = setTimeout(async () => {
      dernier.current = q;
      setRecherche(true);
      setErreur(null);
      try {
        const r = await chercherAdresses(q, pays, i18n.language, controle.signal);
        setSuggestions(r);
        setActif(-1);
        if (r.length === 0) setErreur(t("annonces.adresse.aucune"));
      } catch (e) {
        if ((e as Error).name !== "AbortError") setErreur(t("annonces.adresse.indisponible"));
      } finally {
        setRecherche(false);
      }
    }, 600);
    return () => { clearTimeout(minuteur); controle.abort(); };
  }, [texte, ouvert, pays, i18n.language, valeur, t]);

  function choisir(a: Adresse) {
    onChange(a);
    setTexte(a.libelle);
    setSuggestions([]);
    setOuvert(false);
    setErreur(null);
  }

  function positionActuelle() {
    if (!navigator.geolocation) return setErreur(t("annonces.adresse.positionImpossible"));
    setRecherche(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const a = await adresseDuPoint(coords.latitude, coords.longitude, i18n.language).catch(() => null);
        setRecherche(false);
        if (a && pays.length && !pays.includes(a.pays)) setErreur(t("annonces.adresse.horsZone"));
        else if (a) choisir(a);
        else setErreur(t("annonces.adresse.positionImpossible"));
      },
      () => { setRecherche(false); setErreur(t("annonces.adresse.positionRefusee")); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function clavier(e: React.KeyboardEvent) {
    if (!suggestions.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActif((i) => Math.min(i + 1, suggestions.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActif((i) => Math.max(i - 1, 0)); }
    if (e.key === "Enter" && actif >= 0) { e.preventDefault(); choisir(suggestions[actif]); }
    if (e.key === "Escape") setOuvert(false);
  }

  const couleur = lettre === "A" ? "bg-navy-800" : "bg-brand-500";

  return (
    <div className="relative min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}{requis && " *"}</label>
      <div className="relative">
        <span className={`pointer-events-none absolute start-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-xs font-bold text-white ${couleur}`}>
          {lettre}
        </span>
        <input
          id={id} role="combobox" aria-expanded={ouvert && suggestions.length > 0} aria-controls={`${id}-liste`}
          aria-autocomplete="list" autoComplete="off" value={texte}
          placeholder={t("annonces.adresse.placeholder")}
          onChange={(e) => { setTexte(e.target.value); setOuvert(true); if (valeur) onChange(null); }}
          onFocus={() => setOuvert(true)}
          onBlur={() => setTimeout(() => setOuvert(false), 150)}
          onKeyDown={clavier}
          className={`w-full rounded-lg border bg-white py-2.5 ps-11 pe-20 outline-none transition focus:border-navy-600 focus:ring-2 focus:ring-navy-100 ${
            valeur ? "border-slate-300" : "border-slate-300"
          }`}
        />
        <span className="absolute end-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {recherche && <LoaderCircle size={18} className="animate-spin text-slate-400" aria-hidden="true" />}
          {texte && !recherche && (
            <button type="button" onClick={() => { setTexte(""); onChange(null); setSuggestions([]); dernier.current = ""; }}
                    className="rounded p-1 text-slate-400 hover:text-slate-600" aria-label={t("annonces.adresse.effacer")}>
              <X size={16} />
            </button>
          )}
          {maPosition && (
            <button type="button" onClick={positionActuelle} title={t("annonces.adresse.maPosition")}
                    className="rounded p-1 text-navy-700 hover:bg-navy-50" aria-label={t("annonces.adresse.maPosition")}>
              <Crosshair size={18} />
            </button>
          )}
        </span>
      </div>
      {valeur && valeur.detail && <p className="mt-1 truncate text-xs text-slate-500">{drapeau(valeur.pays)} {valeur.detail}</p>}
      {erreur && <p className="mt-1 text-xs text-amber-700">{erreur}</p>}
      {ouvert && suggestions.length > 0 && (
        <ul id={`${id}-liste`} role="listbox"
            className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {suggestions.map((s, i) => (
            <li key={`${s.lat},${s.lng},${i}`} role="option" aria-selected={i === actif}
                onMouseDown={(e) => { e.preventDefault(); choisir(s); }}
                className={`flex cursor-pointer items-start gap-2 px-3 py-2 text-sm ${i === actif ? "bg-navy-50" : "hover:bg-slate-50"}`}>
              <MapPin size={16} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block truncate font-medium text-navy-900">{s.libelle}</span>
                <span className="block truncate text-xs text-slate-500">{drapeau(s.pays)} {s.detail}</span>
              </span>
            </li>
          ))}
          <li className="px-3 pt-1 text-[11px] text-slate-400">© OpenStreetMap</li>
        </ul>
      )}
    </div>
  );
}
