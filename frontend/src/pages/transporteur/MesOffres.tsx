import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { offresApi } from "../../api/annonces";
import { messageErreur } from "../../api/client";
import { BadgeStatutAnnonce, BadgeStatutOffre, essentiel, formatJour, formatPrix } from "../../components/annonce/affichage";
import { iconeActivite } from "../../components/auth/AuthUI";
import { carte, MessageErreur } from "../../components/ui";
import type { MonOffre, OngletOffres, Page } from "../../types";
import { Pagination } from "../client/MesAnnonces";

const ONGLETS: OngletOffres[] = ["EN_ATTENTE", "ACCEPTEES", "AUTRES"];

export default function MesOffres() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const onglet = (ONGLETS as string[]).includes(params.get("onglet") ?? "") ? (params.get("onglet") as OngletOffres) : "EN_ATTENTE";
  const [page, setPage] = useState(0);
  const [resultat, setResultat] = useState<Page<MonOffre> | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    setResultat(null);
    offresApi.mesOffres(onglet, page).then(setResultat).catch((err) => setErreur(messageErreur(err)));
  }, [onglet, page]);

  return (
    <>
      <h1 className="text-2xl font-bold text-navy-900">{t("offres.mes.titre")}</h1>
      <p className="mb-5 text-slate-500">{t("offres.mes.sousTitre")}</p>
      <div role="tablist" className="-mx-4 mb-5 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200 px-4 sm:mx-0 sm:px-0">
        {ONGLETS.map((o) => (
          <button key={o} role="tab" aria-selected={o === onglet} onClick={() => { setParams({ onglet: o }); setPage(0); }}
                  className={`-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium transition ${
                    o === onglet ? "border-brand-500 text-navy-900" : "border-transparent text-slate-500 hover:text-navy-700"
                  }`}>
            {t(`offres.mes.onglets.${o}`)}
          </button>
        ))}
      </div>
      {erreur && <MessageErreur>{erreur}</MessageErreur>}
      {!resultat && !erreur && <p className="text-slate-500">{t("app.chargement")}</p>}
      {resultat?.contenu.length === 0 && (
        <div className={`${carte} px-6 py-10 text-center`}>
          <p className="font-semibold text-navy-900">{t(`offres.mes.vide.${onglet}`)}</p>
          <Link to="/transporteur/demandes" className="mt-3 inline-block text-sm text-navy-700 hover:underline">{t("offres.mes.voirDemandes")}</Link>
        </div>
      )}
      <ul className="space-y-3">
        {resultat?.contenu.map(({ offre, annonce }) => {
          const Icone = iconeActivite[annonce.activite];
          return (
            <li key={offre.id}>
              <Link to={`/transporteur/demandes/${annonce.id}`} className={`${carte} flex gap-3 p-4 transition hover:border-navy-300 sm:gap-4 sm:p-5`}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700"><Icone size={22} aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-navy-900">{essentiel(annonce, t, i18n.language)}</span>
                    {offre.statut === "ACCEPTEE" ? <BadgeStatutAnnonce statut={annonce.statut} /> : <BadgeStatutOffre statut={offre.statut} />}
                  </span>
                  <span className="mt-1 block truncate text-sm text-slate-600">{annonce.depart.adresse}</span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {formatJour(offre.date, i18n.language, offre.heure)}
                    {offre.statut === "ACCEPTEE" && annonce.contact?.telephone && ` · ${annonce.contact.nom} · ${annonce.contact.telephone}`}
                  </span>
                </span>
                <span className="shrink-0 text-end text-lg font-bold text-navy-900">{formatPrix(offre.prix, offre.devise, i18n.language)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {resultat && <Pagination page={resultat.page} totalPages={resultat.totalPages} onPage={setPage} />}
    </>
  );
}
