import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { messageErreur } from "../../api/client";
import { adminApi } from "../../api/dossier";
import { Badge, boutonSecondaire, carte, fiche, formatDate, formatTelephone, MessageErreur } from "../../components/ui";
import type { Page, StatutCompte, TransporteurResume } from "../../types";

const ONGLETS: StatutCompte[] = ["EN_ATTENTE_VALIDATION", "REFUSE", "ACTIF", "SUSPENDU"];

/** Liste des transporteurs par statut, pour la validation des inscriptions. */
export default function Transporteurs() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const statut = (params.get("statut") as StatutCompte | null) ?? "EN_ATTENTE_VALIDATION";
  const page = Number(params.get("page") ?? 0);

  const [resultat, setResultat] = useState<Page<TransporteurResume> | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    setResultat(null);
    setErreur(null);
    adminApi.transporteurs(statut, page).then(setResultat).catch((err) => setErreur(messageErreur(err)));
  }, [statut, page]);

  return (
    <>
      <h1 className="text-2xl font-bold text-navy-900">{t("admin.transporteurs.titre")}</h1>
      <p className="mb-6 text-slate-500">{t("admin.transporteurs.sousTitre")}</p>

      <div className="mb-4 flex flex-wrap gap-2">
        {ONGLETS.map((o) => (
          <button key={o} onClick={() => setParams({ statut: o })}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                    statut === o ? "bg-navy-800 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                  }`}>
            {t(`admin.transporteurs.onglets.${o}`)}
          </button>
        ))}
      </div>

      {erreur && <div className="mb-4"><MessageErreur>{erreur}</MessageErreur></div>}

      <div className={`${carte} overflow-hidden`}>
        <table className={fiche.table}>
          <thead className={fiche.entete}>
            <tr>
              <th className="px-4 py-3 font-medium">{t("admin.transporteurs.transporteur")}</th>
              <th className="px-4 py-3 font-medium">{t("admin.transporteurs.telephone")}</th>
              <th className="px-4 py-3 font-medium">{t("admin.transporteurs.activites")}</th>
              <th className="px-4 py-3 font-medium">{t("admin.transporteurs.dossier")}</th>
              <th className="px-4 py-3 font-medium">{t("admin.transporteurs.inscritLe")}</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className={fiche.corps}>
            {!resultat && !erreur && (
              <tr className="block lg:table-row"><td colSpan={6} className="block px-4 py-6 text-center text-slate-400 lg:table-cell">{t("app.chargement")}</td></tr>
            )}
            {resultat?.contenu.length === 0 && (
              <tr className="block lg:table-row"><td colSpan={6} className="block px-4 py-6 text-center text-slate-400 lg:table-cell">{t("admin.transporteurs.aucun")}</td></tr>
            )}
            {resultat?.contenu.map((x) => (
              <tr key={x.id} className={`${fiche.ligne} hover:bg-slate-50`}>
                <td className="block pb-2 lg:table-cell lg:px-4 lg:py-3">
                  <Link to={`/admin/transporteurs/${x.id}`} className="font-medium text-navy-900 hover:underline">{x.prenom} {x.nom}</Link>
                  <div className="text-slate-400">{[x.raisonSociale, x.ville, x.pays].filter(Boolean).join(" · ")}</div>
                </td>
                <td className={fiche.cellule}><span className={fiche.intitule}>{t("admin.transporteurs.telephone")}</span><span className="whitespace-nowrap" dir="ltr">{formatTelephone(x.telephone)}</span></td>
                <td className={fiche.cellule}><span className={fiche.intitule}>{t("admin.transporteurs.activites")}</span>{x.activites.map((a) => t(`activites.${a}`)).join(", ")}</td>
                <td className={fiche.cellule}>
                  <span className={fiche.intitule}>{t("admin.transporteurs.dossier")}</span>
                  {x.dossierComplet ? <Badge couleur="vert">{t("admin.complet")}</Badge> : <Badge couleur="orange">{t("admin.incomplet")}</Badge>}
                </td>
                <td className={fiche.cellule}><span className={fiche.intitule}>{t("admin.transporteurs.inscritLe")}</span>{formatDate(x.creeLe)}</td>
                <td className="block pt-3 lg:table-cell lg:px-4 lg:py-3 lg:text-right">
                  <Link to={`/admin/transporteurs/${x.id}`} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg border border-slate-300 px-4 font-medium text-navy-700 hover:underline lg:min-h-0 lg:border-0 lg:px-0">
                    {t("admin.transporteurs.examiner")} →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {resultat && resultat.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
          <span>{t("admin.transporteurs.total", { count: resultat.total })} · {resultat.page + 1} / {resultat.totalPages}</span>
          <div className="flex gap-2">
            <button className={boutonSecondaire} disabled={page === 0}
                    onClick={() => setParams({ statut, page: String(page - 1) })}>{t("annonces.precedent")}</button>
            <button className={boutonSecondaire} disabled={page + 1 >= resultat.totalPages}
                    onClick={() => setParams({ statut, page: String(page + 1) })}>{t("annonces.suivant")}</button>
          </div>
        </div>
      )}
    </>
  );
}
