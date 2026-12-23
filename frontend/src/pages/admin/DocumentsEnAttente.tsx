import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { messageErreur } from "../../api/client";
import { adminFlotteApi, ouvrirDocument } from "../../api/flotte";
import {
  boutonDanger, boutonSecondaire, carte, formatDate, inputClass, MessageErreur,
} from "../../components/ui";
import type { DocumentEnAttente } from "../../types";

/** Sous 1024 px, chaque ligne devient une fiche : les actions restent visibles sans défilement horizontal. */
const cellule = "flex gap-3 py-1 lg:table-cell lg:px-4 lg:py-3";
const intitule = "w-28 shrink-0 text-slate-500 lg:hidden";

export default function DocumentsEnAttente() {
  const { t } = useTranslation();
  const [documents, setDocuments] = useState<DocumentEnAttente[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [refusEnCours, setRefusEnCours] = useState<number | null>(null);
  const [motif, setMotif] = useState("");

  useEffect(() => {
    adminFlotteApi.documentsEnAttente().then(setDocuments).catch((err) => setErreur(messageErreur(err)));
  }, []);

  function retirer(id: number) {
    setDocuments((liste) => liste?.filter((d) => d.document.id !== id) ?? null);
  }

  async function action(fn: () => Promise<unknown>) {
    setErreur(null);
    try {
      await fn();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-navy-900">{t("flotte.admin.titre")}</h1>
      <p className="mb-6 text-slate-500">
        {t("flotte.admin.sousTitre")}
      </p>

      {erreur && <div className="mb-4"><MessageErreur>{erreur}</MessageErreur></div>}

      <div className={`${carte} overflow-hidden`}>
        <table className="block w-full text-left text-sm lg:table">
          <thead className="hidden bg-slate-50 text-slate-500 lg:table-header-group">
            <tr>
              <th className="px-4 py-3 font-medium">{t("flotte.admin.transporteur")}</th>
              <th className="px-4 py-3 font-medium">{t("flotte.admin.vehicule")}</th>
              <th className="px-4 py-3 font-medium">{t("flotte.admin.document")}</th>
              <th className="px-4 py-3 font-medium">{t("flotte.admin.expiration")}</th>
              <th className="px-4 py-3 font-medium">{t("flotte.admin.envoyeLe")}</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="block divide-y divide-slate-100 lg:table-row-group">
            {documents === null && !erreur && (
              <tr className="block lg:table-row"><td colSpan={6} className="block lg:table-cell px-4 py-6 text-center text-slate-400">{t("app.chargement")}</td></tr>
            )}
            {documents?.length === 0 && (
              <tr className="block lg:table-row"><td colSpan={6} className="block lg:table-cell px-4 py-6 text-center text-slate-400">{t("flotte.admin.aucun")}</td></tr>
            )}
            {documents?.map(({ document: doc, immatriculation, transporteurId, transporteur, entreprise }) => (
              <tr key={doc.id} className="block p-4 align-top lg:table-row">
                <td className="block pb-2 lg:table-cell lg:px-4 lg:py-3">
                  <Link to={`/admin/transporteurs/${transporteurId}`} className="font-medium text-navy-900 underline-offset-2 hover:underline">
                    {entreprise ?? transporteur}
                  </Link>
                  {entreprise && <div className="text-slate-400">{transporteur}</div>}
                </td>
                <td className={cellule}><span className={intitule}>{t("flotte.admin.vehicule")}</span>{immatriculation}</td>
                <td className={cellule}><span className={intitule}>{t("flotte.admin.document")}</span>{t(`flotte.documents.${doc.type}`)}</td>
                <td className={cellule}><span className={intitule}>{t("flotte.admin.expiration")}</span>{formatDate(doc.dateExpiration)}</td>
                <td className={cellule}><span className={intitule}>{t("flotte.admin.envoyeLe")}</span>{formatDate(doc.creeLe)}</td>
                <td className="block pt-3 lg:table-cell lg:px-4 lg:py-3">
                  {refusEnCours === doc.id ? (
                    <div className="flex flex-col gap-2 lg:min-w-64">
                      <input autoFocus maxLength={255} placeholder={t("flotte.admin.motif")}
                             className={inputClass} value={motif} onChange={(e) => setMotif(e.target.value)} />
                      <div className="flex justify-end gap-2">
                        <button className={boutonSecondaire} onClick={() => setRefusEnCours(null)}>{t("flotte.admin.annuler")}</button>
                        <button className={boutonDanger} disabled={!motif.trim()}
                                onClick={() => action(async () => {
                                  await adminFlotteApi.refuser(doc.id, motif);
                                  retirer(doc.id);
                                  setRefusEnCours(null);
                                })}>
                          {t("flotte.admin.confirmerRefus")}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2 lg:justify-end">
                      <button className={boutonSecondaire} onClick={() => action(() => ouvrirDocument(doc.id))}>
                        {t("flotte.documents.voir")}
                      </button>
                      <button className="rounded-lg bg-navy-800 px-3 py-1.5 text-sm text-white transition hover:bg-navy-700"
                              onClick={() => action(async () => {
                                await adminFlotteApi.valider(doc.id);
                                retirer(doc.id);
                              })}>
                        {t("flotte.admin.valider")}
                      </button>
                      <button className={boutonDanger} onClick={() => { setMotif(""); setRefusEnCours(doc.id); }}>
                        {t("flotte.admin.refuser")}
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
