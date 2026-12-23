import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { adminAnnoncesApi } from "../../api/annonces";
import { messageErreur } from "../../api/client";
import { BadgeStatutAnnonce, essentiel, formatJour } from "../../components/annonce/affichage";
import { boutonDanger, boutonSecondaire, carte, formatDate, inputClass, MessageErreur, MessageSucces } from "../../components/ui";
import { ACTIVITES, type Annonce, type Page } from "../../types";
import { Pagination } from "../client/MesAnnonces";

const STATUTS = ["PUBLIEE", "OFFRES_RECUES", "CONFIRMEE", "EN_COURS", "LIVREE", "CLOTUREE", "ANNULEE", "EXPIREE"];

/** Modération : toutes les annonces, retrait avec motif (le client est prévenu). */
export default function AdminAnnonces() {
  const { t, i18n } = useTranslation();
  const [filtres, setFiltres] = useState<{ statut?: string; activite?: string }>({});
  const [page, setPage] = useState(0);
  const [resultat, setResultat] = useState<Page<Annonce> | null>(null);
  const [retrait, setRetrait] = useState<{ id: number; motif: string } | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);

  const charger = () => adminAnnoncesApi.rechercher(filtres, page).then(setResultat).catch((err) => setErreur(messageErreur(err)));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void charger(); }, [filtres, page]);

  async function retirer() {
    if (!retrait) return;
    try {
      await adminAnnoncesApi.retirer(retrait.id, retrait.motif);
      setSucces(`Annonce n° ${retrait.id} retirée, le client est prévenu.`);
      setRetrait(null);
      await charger();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-navy-900">Annonces</h1>
      <p className="mb-5 text-slate-500">Toutes les demandes publiées, avec retrait possible</p>
      <div className={`${carte} mb-4 grid gap-3 p-3 sm:grid-cols-3`}>
        <select className={inputClass} value={filtres.statut ?? ""} onChange={(e) => { setFiltres({ ...filtres, statut: e.target.value || undefined }); setPage(0); }}>
          <option value="">Tous les statuts</option>
          {STATUTS.map((s) => <option key={s} value={s}>{t(`annonces.statuts.${s}`)}</option>)}
        </select>
        <select className={inputClass} value={filtres.activite ?? ""} onChange={(e) => { setFiltres({ ...filtres, activite: e.target.value || undefined }); setPage(0); }}>
          <option value="">Tous les services</option>
          {ACTIVITES.map((a) => <option key={a} value={a}>{t(`annonces.services.${a}`)}</option>)}
        </select>
      </div>
      {erreur && <div className="mb-3"><MessageErreur>{erreur}</MessageErreur></div>}
      {succes && <div className="mb-3"><MessageSucces>{succes}</MessageSucces></div>}
      <ul className="space-y-3">
        {resultat?.contenu.map((a) => (
          <li key={a.id} className={`${carte} p-4`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-navy-900">n° {a.id} · {t(`annonces.services.${a.activite}`)} · {essentiel(a, t, i18n.language)}</p>
                <p className="truncate text-sm text-slate-600">{a.depart.adresse} → {a.arrivee.adresse}</p>
                <p className="text-xs text-slate-500">{a.client} · {formatJour(a.date, i18n.language, a.heure)} · publiée le {formatDate(a.creeLe)}</p>
                {a.commentaire && <p className="mt-1 text-sm text-slate-700">« {a.commentaire} »</p>}
                {a.motifModeration && <p className="mt-1 text-sm text-red-700">Retirée : {a.motifModeration}</p>}
              </div>
              <div className="flex items-center gap-2">
                <BadgeStatutAnnonce statut={a.statut} />
                {["PUBLIEE", "OFFRES_RECUES", "CONFIRMEE"].includes(a.statut) && retrait?.id !== a.id && (
                  <button className={boutonSecondaire} onClick={() => setRetrait({ id: a.id, motif: "" })}>Retirer</button>
                )}
              </div>
            </div>
            {retrait?.id === a.id && (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input className={inputClass} maxLength={500} placeholder="Motif (visible par le client)" value={retrait.motif}
                       onChange={(e) => setRetrait({ ...retrait, motif: e.target.value })} />
                <button className={boutonSecondaire} onClick={() => setRetrait(null)}>Annuler</button>
                <button className={boutonDanger} disabled={retrait.motif.trim().length < 5} onClick={retirer}>Confirmer le retrait</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {resultat?.contenu.length === 0 && <p className={`${carte} p-6 text-center text-slate-500`}>Aucune annonce</p>}
      {resultat && <Pagination page={resultat.page} totalPages={resultat.totalPages} onPage={setPage} />}
    </>
  );
}
