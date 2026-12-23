import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { annoncesApi } from "../api/annonces";
import { annonceEnAttente, oublierAnnonce } from "../api/annonceEnAttente";
import { messageErreur } from "../api/client";
import { MessageErreur } from "../components/ui";
import { useAuth } from "../auth/AuthContext";
import { CarteIndicateur } from "../components/AppLayout";
import { CarteAnnonce } from "../components/annonce/affichage";
import { iconeActivite } from "../components/auth/AuthUI";
import { bouton } from "../components/ui";
import { ACTIVITES, type Annonce, type Page } from "../types";

export default function ClientDashboard() {
  const { t } = useTranslation();
  const { utilisateur } = useAuth();
  const [ouvertes, setOuvertes] = useState<Page<Annonce> | null>(null);
  const [confirmees, setConfirmees] = useState<number | undefined>(undefined);
  const [aCloturer, setACloturer] = useState<Annonce[]>([]);
  const [erreurAttente, setErreurAttente] = useState<string | null>(null);
  const navigate = useNavigate();

  // Demande préparée avant la création du compte : elle est publiée maintenant
  useEffect(() => {
    const enAttente = annonceEnAttente();
    if (!enAttente) return;
    oublierAnnonce();
    annoncesApi.publier(enAttente)
      .then((a) => navigate(`/client/annonces/${a.id}`, { state: { publiee: true } }))
      .catch((err) => setErreurAttente(messageErreur(err)));
  }, [navigate]);

  useEffect(() => {
    annoncesApi.mesAnnonces("OUVERTES").then(setOuvertes).catch(() => setOuvertes(null));
    annoncesApi.mesAnnonces("A_CLOTURER").then((p) => setACloturer(p.contenu)).catch(() => undefined);
    annoncesApi.mesAnnonces("CONFIRMEES").then((p) => setConfirmees(p.total)).catch(() => undefined);
  }, []);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">{t("app.bonjour", { prenom: utilisateur?.prenom })}</h1>
          <p className="text-slate-500">{t("annonces.tableau.sousTitre")}</p>
        </div>
        <Link to="/client/annonces/nouvelle" className={`${bouton} hidden items-center gap-1.5 sm:inline-flex`}>
          <Plus size={18} aria-hidden="true" /> {t("annonces.nouvelle.bouton")}
        </Link>
      </div>

      {erreurAttente && <div className="mb-4"><MessageErreur>{t("annonces.nouvelle.erreurAttente", { erreur: erreurAttente })}</MessageErreur></div>}
      {aCloturer.length > 0 && (
        <section className="mb-8">
          <h2 className="font-semibold text-navy-900">{t("annonces.tableau.aCloturer")}</h2>
          <p className="mb-3 text-sm text-slate-500">{t("annonces.tableau.aCloturerTexte")}</p>
          <div className="space-y-3">
            {aCloturer.map((a) => <CarteAnnonce key={a.id} annonce={a} lien={`/client/annonces/${a.id}`} />)}
          </div>
        </section>
      )}
      <h2 className="mb-3 font-semibold text-navy-900">{t("annonces.nouvelle.question")}</h2>
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ACTIVITES.map((a) => {
          const Icone = iconeActivite[a];
          return (
            <Link key={a} to={`/client/annonces/nouvelle?service=${a}`}
                  className="group flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-brand-400">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white">
                <Icone size={20} aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold leading-tight text-navy-900">{t(`annonces.services.${a}`)}</span>
            </Link>
          );
        })}
      </div>

      <div className="mb-8 grid grid-cols-3 gap-3 sm:gap-4">
        <CarteIndicateur titre={t("annonces.tableau.enCours")} valeur={ouvertes?.total} note={t("annonces.tableau.enCoursNote")} />
        <CarteIndicateur titre={t("annonces.tableau.offres")} valeur={ouvertes?.contenu.reduce((n, a) => n + (a.nbOffres ?? 0), 0)} note={t("annonces.tableau.offresNote")} />
        <CarteIndicateur titre={t("annonces.tableau.confirmees")} valeur={confirmees} note={t("annonces.tableau.confirmeesNote")} />
      </div>

      {ouvertes && ouvertes.contenu.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-navy-900">{t("annonces.tableau.dernieres")}</h2>
            <Link to="/client/annonces" className="text-sm text-navy-700 hover:underline">{t("annonces.tableau.toutes")}</Link>
          </div>
          <div className="space-y-3">
            {ouvertes.contenu.slice(0, 3).map((a) => <CarteAnnonce key={a.id} annonce={a} lien={`/client/annonces/${a.id}`} />)}
          </div>
        </section>
      )}
    </>
  );
}
