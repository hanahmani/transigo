import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, useLocation } from "react-router-dom";
import { LogOut, Menu, X } from "lucide-react";

export interface Lien {
  to: string;
  libelle: string;
}

/** Menu des trois espaces sur téléphone (moins de 768 px) : pages, langue et déconnexion dans un panneau sous l'en-tête. */
export function MenuMobile({ liens, nom, role, onLangue, onQuitter }: {
  liens: Lien[]; nom: string; role: string; onLangue: () => void; onQuitter: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const panneau = useRef<HTMLDivElement>(null);

  /** Ferme et rend le focus au bouton : le lien choisi va disparaître. */
  const fermer = useCallback(() => {
    setOuvert(false);
    bouton.current?.focus();
  }, []);

  useEffect(() => setOuvert(false), [pathname]);

  useEffect(() => {
    if (!ouvert) return;
    // Le focus entre dans le panneau, sur la page active
    (panneau.current?.querySelector<HTMLElement>('[aria-current="page"]') ?? panneau.current?.querySelector<HTMLElement>("a, button"))?.focus();
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") fermer();
    };
    const dehors = (e: Event) => { if (!zone.current?.contains(e.target as Node)) setOuvert(false); };
    document.addEventListener("keydown", surTouche);
    document.addEventListener("pointerdown", dehors);
    document.addEventListener("focusin", dehors);
    return () => {
      document.removeEventListener("keydown", surTouche);
      document.removeEventListener("pointerdown", dehors);
      document.removeEventListener("focusin", dehors);
    };
  }, [ouvert, fermer]);

  const ligne = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-start text-base";
  return (
    <div ref={zone} className="md:hidden">
      <button ref={bouton} type="button" aria-expanded={ouvert} aria-controls="menu-mobile"
              aria-label={t(ouvert ? "app.fermerMenu" : "app.ouvrirMenu")} onClick={() => setOuvert(!ouvert)}
              className="flex h-11 w-11 items-center justify-center rounded-lg transition hover:bg-white/10">
        {ouvert ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
      </button>
      <div id="menu-mobile" ref={panneau} hidden={!ouvert}
           className="absolute inset-x-0 top-full z-[2000] max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-white/10 bg-navy-800 px-4 pb-4 pt-3 shadow-xl">
        <p className="truncate px-3 text-sm text-navy-100"><span className="font-medium text-white">{nom}</span> · {role}</p>
        <nav aria-label={t("app.menu")} className="mt-2 space-y-1">
          {liens.map((m) => (
            <NavLink key={m.to} to={m.to} end={m.to.split("/").length === 2} onClick={fermer}
                     className={({ isActive }) => `${ligne} ${isActive ? "bg-white/15 font-semibold" : "text-navy-100 hover:bg-white/10"}`}>
              {m.libelle}
            </NavLink>
          ))}
        </nav>
        <div className="mt-3 space-y-1 border-t border-white/10 pt-3">
          <button type="button" lang={i18n.language === "en" ? "fr" : "en"} onClick={() => { onLangue(); fermer(); }}
                  className={`${ligne} text-navy-100 hover:bg-white/10`}>
            {i18n.language === "en" ? "Passer en français" : "Switch to English"}
          </button>
          <button type="button" onClick={onQuitter} className={`${ligne} text-navy-100 hover:bg-white/10`}>
            <LogOut size={20} aria-hidden="true" /> {t("app.deconnexion")}
          </button>
        </div>
      </div>
    </div>
  );
}
