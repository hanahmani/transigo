import { Suspense } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { LimiteErreur } from "./LimiteErreur";
import { MenuMobile, type Lien } from "./MenuMobile";
import { Cloche } from "./Notifications";
import { boutonSecondaire } from "./ui";
import { useAuth } from "../auth/AuthContext";
import type { Utilisateur } from "../types";

/** Menu de chaque espace (avant sa validation, un transporteur accède à son dossier et à sa flotte). */
function menu(u: Utilisateur, t: TFunction): Lien[] {
  if (u.role === "ADMIN")
    return [
      { to: "/admin", libelle: t("admin.transporteurs.titre") },
      { to: "/admin/documents", libelle: t("admin.menuDocuments") },
      { to: "/admin/annonces", libelle: t("admin.annonces.titre") },
      { to: "/admin/soldes", libelle: t("admin.soldes.menu") },
      { to: "/admin/support", libelle: t("admin.support.titre") },
    ];
  if (u.role === "CLIENT")
    return [
      { to: "/client", libelle: t("app.tableauDeBord") },
      { to: "/client/annonces", libelle: t("annonces.mes.titre") },
    ];
  const flotte = [
    { to: "/transporteur/vehicules", libelle: t("app.maFlotte") },
    { to: "/transporteur/dossier", libelle: t("app.monDossier") },
  ];
  return u.statut === "ACTIF"
    ? [
        { to: "/transporteur", libelle: t("app.tableauDeBord") },
        { to: "/transporteur/demandes", libelle: t("annonces.fil.titre") },
        { to: "/transporteur/offres", libelle: t("offres.mes.titre") },
        { to: "/transporteur/portefeuille", libelle: t("portefeuille.titre") },
        ...flotte,
      ]
    : flotte.reverse();
}

/** En-tête commun aux espaces connectés. */
export function AppLayout() {
  const { t, i18n } = useTranslation();
  const { utilisateur, deconnexion, compteChange, fermerAvis } = useAuth();
  const navigate = useNavigate();

  async function quitter() {
    await deconnexion();
    navigate("/connexion", { replace: true });
  }

  const changerLangue = () => void i18n.changeLanguage(i18n.language === "en" ? "fr" : "en");

  const liens = utilisateur ? menu(utilisateur, t) : [];
  // À partir de 768 px, le menu reste sur une ligne : à côté du logo s'il y a la place, sinon sur sa propre ligne sous l'en-tête
  const long = liens.length > 5;

  return (
    <div className="min-h-screen">
      <header className="relative bg-navy-800 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className={`flex shrink-0 items-center ${long ? "gap-5" : "gap-8"}`}>
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="" className="h-10 w-10 rounded-lg" />
              <span className="text-xl font-bold">
                Transig<span className="text-brand-500">o</span>
              </span>
            </div>
            <nav className={`hidden ${long ? "xl:flex" : "gap-1 lg:flex"}`}>
              {liens.map((m) => (
                <NavLink key={m.to} to={m.to} end={m.to.split("/").length === 2}
                         className={({ isActive }) => `whitespace-nowrap rounded-lg py-1.5 text-sm transition ${long ? "px-2.5" : "px-3"} ${
                           isActive ? "bg-white/15 font-semibold" : "text-navy-100 hover:bg-white/10"
                         }`}>
                  {m.libelle}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex min-w-0 items-center gap-1 md:gap-3">
            <div className="hidden min-w-0 text-right text-sm md:block" title={`${utilisateur?.prenom} ${utilisateur?.nom}`}>
              <div className="truncate font-medium">{utilisateur?.prenom} {utilisateur?.nom}</div>
              <div className="text-navy-100">{utilisateur && t(`roles.${utilisateur.role}`)}</div>
            </div>
            <Cloche />
            <button onClick={changerLangue}
                    className="hidden rounded-lg px-2 py-1.5 text-sm font-semibold text-navy-100 transition hover:bg-white/10 md:block"
                    lang={i18n.language === "en" ? "fr" : "en"}>
              {i18n.language === "en" ? "FR" : "EN"}
            </button>
            <button onClick={quitter}
                    className="hidden shrink-0 whitespace-nowrap rounded-lg border border-white/30 px-3 py-1.5 text-sm transition hover:bg-white/10 md:block">
              {t("app.deconnexion")}
            </button>
            {utilisateur && (
              <MenuMobile liens={liens} nom={`${utilisateur.prenom} ${utilisateur.nom}`} role={t(`roles.${utilisateur.role}`)}
                          onLangue={changerLangue} onQuitter={quitter} />
            )}
          </div>
        </div>
        {/* Menu sur sa propre ligne : tablette, et téléphone s'il n'a que deux entrées (client) */}
        <nav className={`mx-auto max-w-6xl gap-1 px-4 pb-2 sm:px-6 ${liens.length > 2 ? "hidden md:flex" : "flex"} ${long ? "xl:hidden" : "lg:hidden"}`}>
          {liens.map((m) => (
            <NavLink key={m.to} to={m.to} end={m.to.split("/").length === 2}
                     className={({ isActive }) => `flex min-h-11 items-center whitespace-nowrap rounded-lg px-3 text-sm md:min-h-0 md:py-1.5 ${
                       isActive ? "bg-white/15" : "text-navy-100"
                     }`}>
              {m.libelle}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {compteChange && utilisateur && (
          <div role="status" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <p>{t("session.compteChange", { nom: `${utilisateur.prenom} ${utilisateur.nom}` })}</p>
            <button type="button" className={boutonSecondaire} onClick={fermerAvis}>{t("session.compris")}</button>
          </div>
        )}
        <LimiteErreur>
        <Suspense fallback={<p className="text-slate-500">{t("app.chargement")}</p>}>
          <Outlet />
        </Suspense>
        </LimiteErreur>
      </main>
      <footer className="mx-auto flex max-w-6xl flex-wrap gap-x-5 gap-y-2 px-4 pb-8 text-xs text-slate-400 sm:px-6">
        <Link to="/contact" className="hover:text-navy-700">{t("public.nav.contact")}</Link>
        <Link to="/conditions" className="hover:text-navy-700">{t("public.pied.conditions")}</Link>
        <Link to="/confidentialite" className="hover:text-navy-700">{t("public.pied.confidentialite")}</Link>
        <Link to="/suppression-compte" className="hover:text-navy-700">{t("public.pied.suppression")}</Link>
      </footer>
    </div>
  );
}

/** Carte d'indicateur du tableau de bord. */
export function CarteIndicateur({ titre, valeur, note }: { titre: string; valeur?: number | string; note: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 sm:p-5">
      <p className="truncate text-xs text-slate-500 sm:text-sm">{titre}</p>
      <p className="mt-1 text-2xl font-bold text-navy-800 sm:mt-2 sm:text-3xl">{valeur ?? "—"}</p>
      <p className="mt-1 hidden text-xs text-slate-400 sm:block">{note}</p>
    </div>
  );
}
