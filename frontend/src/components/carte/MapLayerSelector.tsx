import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Layers, Lock, MoreHorizontal, X } from "lucide-react";
import { miniatures, MODES, PLUS, type Couche } from "./couches";

/**
 * Barre flottante de choix du type de carte, avec une vraie tuile de chaque fournisseur en miniature.
 * Repliée : un bouton « Calques ». Dépliée : une rangée de vignettes (défilement horizontal sur mobile).
 */
export function MapLayerSelector({ mode, surcouches, onMode, onSurcouche }: {
  mode: string;
  surcouches: string[];
  onMode: (id: string) => void;
  onSurcouche: (id: string) => void;
}) {
  const { t } = useTranslation();
  const [ouvert, setOuvert] = useState(false);
  const [plus, setPlus] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  const apercu = MODES.find((c) => c.id === (mode === "satellite" ? "plan" : "satellite"))!;
  const fondsPlus = PLUS.filter((c) => c.type === "fond");
  const surcouchesPlus = PLUS.filter((c) => c.type === "surcouche");
  const plusActif = fondsPlus.some((c) => c.id === mode) || surcouches.length > 0;

  function choisir(c: Couche) {
    if (c.cleManquante) return setInfo(t("carte.cleManquante", { mode: t(`carte.modes.${c.id}`), cle: c.cleManquante }));
    setInfo(null);
    onMode(c.id);
  }

  return (
    <div className="pointer-events-none absolute inset-x-2 bottom-2 z-[1000] flex flex-col items-start gap-2">
      {info && (
        <div role="status" className="pointer-events-auto max-w-sm rounded-xl bg-white px-3 py-2 text-xs text-slate-700 shadow-lg ring-1 ring-black/5">
          {info}
        </div>
      )}

      {/* Menu « Plus » */}
      {ouvert && plus && (
        <div className="pointer-events-auto max-h-56 w-64 max-w-full overflow-y-auto rounded-xl bg-white p-3 shadow-xl ring-1 ring-black/5">
          <p className="mb-2 text-xs font-semibold text-slate-500">{t("carte.autresFonds")}</p>
          <div className="mb-3 space-y-1">
            {fondsPlus.map((c) => (
              <LignePlus key={c.id} couche={c} active={mode === c.id} onClick={() => choisir(c)} />
            ))}
          </div>
          <p className="mb-2 text-xs font-semibold text-slate-500">{t("carte.surcouches")}</p>
          <div className="space-y-1">
            {surcouchesPlus.map((c) => (
              <LignePlus key={c.id} couche={c} active={surcouches.includes(c.id)} case
                         onClick={() => c.cleManquante
                           ? setInfo(t("carte.cleManquante", { mode: t(`carte.modes.${c.id}`), cle: c.cleManquante }))
                           : onSurcouche(c.id)} />
            ))}
          </div>
        </div>
      )}

      <div className="flex max-w-full items-end gap-2">
        {/* Bouton replié : aperçu du mode le plus utile ensuite (comme « Calques ») */}
        <button type="button" onClick={() => { setOuvert(!ouvert); setPlus(false); setInfo(null); }}
                aria-expanded={ouvert} aria-label={t("carte.calques")}
                className="pointer-events-auto relative h-16 w-16 shrink-0 sm:h-[4.5rem] sm:w-[4.5rem] overflow-hidden rounded-xl bg-slate-200 shadow-lg ring-2 ring-white transition hover:scale-[1.03]">
          {ouvert
            ? <span className="flex h-full w-full items-center justify-center bg-white text-slate-600"><X size={22} /></span>
            : <>
                <Miniature couche={apercu} />
                <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-gradient-to-t from-black/70 to-transparent pt-4 pb-1 text-[11px] font-semibold text-white">
                  <Layers size={12} aria-hidden="true" /> {t("carte.calques")}
                </span>
              </>}
        </button>

        {/* Barre dépliée */}
        <div role="radiogroup" aria-label={t("carte.typeDeCarte")}
             className={`pointer-events-auto flex min-w-0 gap-1 overflow-x-auto rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-black/5 transition-all duration-200 snap-x [scrollbar-width:none] ${
               ouvert ? "translate-x-0 opacity-100" : "pointer-events-none -translate-x-2 opacity-0"
             }`}>
          {MODES.map((c) => {
            const actif = mode === c.id;
            return (
              <button key={c.id} type="button" role="radio" aria-checked={actif} tabIndex={ouvert ? 0 : -1}
                      onClick={() => choisir(c)}
                      title={c.cleManquante ? t("carte.cleManquanteCourt") : undefined}
                      className="group flex w-16 shrink-0 snap-start flex-col items-center gap-1 rounded-lg p-1 transition hover:bg-slate-50">
                <span className={`relative h-12 w-12 overflow-hidden rounded-lg ring-2 transition ${
                  actif ? "ring-brand-500" : "ring-transparent group-hover:ring-slate-300"
                } ${c.cleManquante ? "opacity-50 grayscale" : ""}`}>
                  <Miniature couche={c} />
                  {c.cleManquante && (
                    <span className="absolute inset-0 flex items-center justify-center bg-white/40 text-slate-700"><Lock size={16} /></span>
                  )}
                </span>
                <span className={`text-[11px] leading-tight ${actif ? "font-semibold text-brand-600" : "text-slate-600"}`}>
                  {t(`carte.modes.${c.id}`)}
                </span>
              </button>
            );
          })}
          <button type="button" onClick={() => { setPlus(!plus); setInfo(null); }} aria-expanded={plus} tabIndex={ouvert ? 0 : -1}
                  className="group flex w-16 shrink-0 flex-col items-center gap-1 rounded-lg p-1 transition hover:bg-slate-50">
            <span className={`flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-600 ring-2 transition ${
              plusActif || plus ? "ring-brand-500" : "ring-transparent group-hover:ring-slate-300"
            }`}>
              <MoreHorizontal size={22} />
            </span>
            <span className={`text-[11px] leading-tight ${plusActif ? "font-semibold text-brand-600" : "text-slate-600"}`}>
              {t("carte.modes.plus")}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

function Miniature({ couche }: { couche: Couche }) {
  return (
    <span className="absolute inset-0 bg-slate-200">
      {miniatures(couche).map((src) => (
        <img key={src} src={src} alt="" loading="lazy" draggable={false}
             onError={(e) => { (e.target as HTMLImageElement).style.visibility = "hidden"; }}
             className="absolute inset-0 h-full w-full object-cover" />
      ))}
    </span>
  );
}

function LignePlus({ couche, active, case: estCase, onClick }: {
  couche: Couche; active: boolean; case?: boolean; onClick: () => void;
}) {
  const { t } = useTranslation();
  return (
    <button type="button" onClick={onClick} role={estCase ? "checkbox" : "radio"} aria-checked={active}
            className={`flex w-full items-center gap-2.5 rounded-lg p-1.5 text-start text-sm transition hover:bg-slate-50 ${
              couche.cleManquante ? "text-slate-400" : "text-slate-700"
            }`}>
      <span className={`relative h-9 w-9 shrink-0 overflow-hidden rounded-md ring-2 ${active ? "ring-brand-500" : "ring-slate-200"} ${couche.cleManquante ? "opacity-50 grayscale" : ""}`}>
        <Miniature couche={couche} />
      </span>
      <span className="min-w-0 flex-1">{t(`carte.modes.${couche.id}`)}</span>
      {couche.cleManquante ? <Lock size={14} /> : active && <Check size={16} className="text-brand-600" />}
    </button>
  );
}
