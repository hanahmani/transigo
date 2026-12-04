import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { messageErreur } from "../../api/client";
import { adminApi } from "../../api/dossier";
import { Badge, boutonSecondaire, carte, formatDate, formatTelephone, MessageErreur } from "../../components/ui";
import { libelleActivite, type Page, type StatutCompte, type TransporteurResume } from "../../types";

const ONGLETS: { statut: StatutCompte; libelle: string }[] = [
  { statut: "EN_ATTENTE_VALIDATION", libelle: "À valider" },
  { statut: "REFUSE", libelle: "Refusés" },
  { statut: "ACTIF", libelle: "Validés" },
  { statut: "SUSPENDU", libelle: "Suspendus" },
];

/** Liste des transporteurs par statut, pour la validation des inscriptions. */
export default function Transporteurs() {
  const [params, setParams] = useSearchParams();
  const statut = (params.get("statut") as StatutCompte | null) ?? "EN_ATTENTE_VALIDATION";
  const page = Number(params.get("page") ?? 0);

  const [resultat, setResultat] = useState<Page<TransporteurResume> | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    setResultat(null);
    adminApi.transporteurs(statut, page).then(setResultat).catch((err) => setErreur(messageErreur(err)));
  }, [statut, page]);

  return (
    <>
      <h1 className="text-2xl font-bold text-navy-900">Transporteurs</h1>
      <p className="mb-6 text-slate-500">Vérifiez les dossiers et validez les comptes des nouveaux transporteurs</p>

      <div className="mb-4 flex flex-wrap gap-2">
        {ONGLETS.map((o) => (
          <button key={o.statut} onClick={() => setParams({ statut: o.statut })}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                    statut === o.statut ? "bg-navy-800 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                  }`}>
            {o.libelle}
          </button>
        ))}
      </div>

      {erreur && <div className="mb-4"><MessageErreur>{erreur}</MessageErreur></div>}

      <div className={`${carte} overflow-x-auto`}>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Transporteur</th>
              <th className="px-4 py-3 font-medium">Téléphone</th>
              <th className="px-4 py-3 font-medium">Activités</th>
              <th className="px-4 py-3 font-medium">Dossier</th>
              <th className="px-4 py-3 font-medium">Inscrit le</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {!resultat && !erreur && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Chargement…</td></tr>
            )}
            {resultat?.contenu.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Aucun transporteur dans cette liste</td></tr>
            )}
            {resultat?.contenu.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="font-medium text-navy-900">{t.prenom} {t.nom}</div>
                  <div className="text-slate-400">{[t.raisonSociale, t.ville, t.pays].filter(Boolean).join(" · ")}</div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap" dir="ltr">{formatTelephone(t.telephone)}</td>
                <td className="px-4 py-3">{t.activites.map((a) => libelleActivite[a]).join(", ")}</td>
                <td className="px-4 py-3">
                  {t.dossierComplet ? <Badge couleur="vert">Complet</Badge> : <Badge couleur="orange">Incomplet</Badge>}
                </td>
                <td className="px-4 py-3">{formatDate(t.creeLe)}</td>
                <td className="px-4 py-3 text-right">
                  <Link to={`/admin/transporteurs/${t.id}`} className="font-medium text-navy-700 hover:underline">
                    Examiner →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {resultat && resultat.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
          <span>{resultat.total} transporteurs · page {resultat.page + 1} / {resultat.totalPages}</span>
          <div className="flex gap-2">
            <button className={boutonSecondaire} disabled={page === 0}
                    onClick={() => setParams({ statut, page: String(page - 1) })}>Précédent</button>
            <button className={boutonSecondaire} disabled={page + 1 >= resultat.totalPages}
                    onClick={() => setParams({ statut, page: String(page + 1) })}>Suivant</button>
          </div>
        </div>
      )}
    </>
  );
}
