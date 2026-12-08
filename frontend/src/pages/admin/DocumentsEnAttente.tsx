import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { messageErreur } from "../../api/client";
import { adminFlotteApi, ouvrirDocument } from "../../api/flotte";
import {
  boutonDanger, boutonSecondaire, carte, formatDate, inputClass, MessageErreur,
} from "../../components/ui";
import type { DocumentEnAttente } from "../../types";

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

      <div className={`${carte} overflow-x-auto`}>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">{t("flotte.admin.transporteur")}</th>
              <th className="px-4 py-3 font-medium">{t("flotte.admin.vehicule")}</th>
              <th className="px-4 py-3 font-medium">{t("flotte.admin.document")}</th>
              <th className="px-4 py-3 font-medium">{t("flotte.admin.expiration")}</th>
              <th className="px-4 py-3 font-medium">{t("flotte.admin.envoyeLe")}</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {documents === null && !erreur && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">{t("app.chargement")}</td></tr>
            )}
            {documents?.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">{t("flotte.admin.aucun")}</td></tr>
            )}
            {documents?.map(({ document: doc, immatriculation, transporteur, entreprise }) => (
              <tr key={doc.id} className="align-top">
                <td className="px-4 py-3">
                  <div className="font-medium text-navy-900">{transporteur}</div>
                  <div className="text-slate-400">{entreprise ?? ""}</div>
                </td>
                <td className="px-4 py-3">{immatriculation}</td>
                <td className="px-4 py-3">{t(`flotte.documents.${doc.type}`)}</td>
                <td className="px-4 py-3">{formatDate(doc.dateExpiration)}</td>
                <td className="px-4 py-3">{formatDate(doc.creeLe)}</td>
                <td className="px-4 py-3">
                  {refusEnCours === doc.id ? (
                    <div className="flex min-w-64 flex-col gap-2">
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
                    <div className="flex justify-end gap-2">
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
