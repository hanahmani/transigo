import { type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { accueil } from "../types";

/** En-tête et pied de page des pages publiques (accueil, contact, pages légales, demande sans compte). */
export function PublicLayout({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation();
  const { utilisateur } = useAuth();
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-[1100] border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/logo.png" alt="" className="h-9 w-9 rounded-lg" />
            <span className="text-lg font-bold text-navy-900">Transig<span className="text-brand-500">o</span></span>
          </Link>
          <nav className="hidden items-center gap-1 text-sm md:flex">
            <NavLink to="/publier" className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100">{t("public.nav.publier")}</NavLink>
            <NavLink to="/inscription/transporteur" className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100">{t("public.nav.transporteur")}</NavLink>
            <NavLink to="/contact" className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100">{t("public.nav.contact")}</NavLink>
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={() => i18n.changeLanguage(i18n.language === "en" ? "fr" : "en")}
                    className="rounded-lg px-2 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                    lang={i18n.language === "en" ? "fr" : "en"}>
              {i18n.language === "en" ? "FR" : "EN"}
            </button>
            {utilisateur ? (
              <Link to={accueil(utilisateur)} className="rounded-lg bg-navy-800 px-3.5 py-2 text-sm font-semibold text-white hover:bg-navy-900">
                {t("public.nav.monEspace")}
              </Link>
            ) : (
              <Link to="/connexion" className="rounded-lg bg-navy-800 px-3.5 py-2 text-sm font-semibold text-white hover:bg-navy-900">
                {t("public.nav.connexion")}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Transigo · {t("public.pied.zone")}</p>
          <nav className="flex flex-wrap gap-x-5 gap-y-2">
            <Link to="/contact" className="hover:text-navy-800">{t("public.nav.contact")}</Link>
            <Link to="/conditions" className="hover:text-navy-800">{t("public.pied.conditions")}</Link>
            <Link to="/confidentialite" className="hover:text-navy-800">{t("public.pied.confidentialite")}</Link>
            <Link to="/suppression-compte" className="hover:text-navy-800">{t("public.pied.suppression")}</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
