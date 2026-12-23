import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { messageErreur } from "../../api/client";
import { adminApi } from "../../api/dossier";
import { Badge, boutonSecondaire, carte, formatDate, formatTelephone, MessageErreur } from "../../components/ui";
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

      <div className={`${carte} overflow-x-auto`}>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">{t("admin.transporteurs.transporteur")}</th>
              <th className="px-4 py-3 font-medium">{t("admin.transporteurs.telephone")}</th>
              <th className="px-4 py-3 font-medium">{t("admin.transporteurs.activites")}</th>
              <th className="px-4 py-3 font-medium">{t("admin.transporteurs.dossier")}</th>
              <th className="px-4 py-3 font-medium">{t("admin.transporteurs.inscritLe")}</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {!resultat && !erreur && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">{t("app.chargement")}</td></tr>
            )}
            {resultat?.contenu.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">{t("admin.transporteurs.aucun")}</td></tr>
            )}
            {resultat?.contenu.map((x) => (
              <tr key={x.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link to={`/admin/transporteurs/${x.id}`} className="font-medium text-navy-900 hover:underline">{x.prenom} {x.nom}</Link>
                  <div className="text-slate-400">{[x.raisonSociale, x.ville, x.pays].filter(Boolean).join(" · ")}</div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap" dir="ltr">{formatTelephone(x.telephone)}</td>
                <td className="px-4 py-3">{x.activites.map((a) => t(`activites.${a}`)).join(", ")}</td>
                <td className="px-4 py-3">
                  {x.dossierComplet ? <Badge couleur="vert">{t("admin.complet")}</Badge> : <Badge couleur="orange">{t("admin.incomplet")}</Badge>}
                </td>
                <td className="px-4 py-3">{formatDate(x.creeLe)}</td>
                <td className="px-4 py-3 text-right">
                  <Link to={`/admin/transporteurs/${x.id}`} className="font-medium text-navy-700 hover:underline">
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
