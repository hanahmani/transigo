import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { messageErreur } from "../../api/client";
import { adminApi, ouvrirDocument } from "../../api/dossier";
import { ResumeDossier } from "../../components/ResumeDossier";
import {
  Badge, boutonDanger, boutonNavy, boutonSecondaire, carte, formatDate, formatTaille, inputClass, MessageErreur,
  MessageSucces,
} from "../../components/ui";
import { documentsPersonnelsComplets, type Dossier, type StatutCompte } from "../../types";

const couleurStatut: Record<StatutCompte, "vert" | "orange" | "rouge" | "gris"> = {
  EN_ATTENTE_OTP: "gris",
  EN_ATTENTE_VALIDATION: "orange",
  ACTIF: "vert",
  REFUSE: "rouge",
  SUSPENDU: "gris",
};

/** Examen du dossier d'un transporteur : documents, profil, validation ou refus motivé. */
export default function TransporteurDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [dossier, setDossier] = useState<Dossier | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);
  const [refus, setRefus] = useState(false);
  const [motif, setMotif] = useState("");
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    adminApi.transporteur(Number(id)).then(setDossier).catch((err) => setErreur(messageErreur(err)));
  }, [id]);

  async function action(fn: () => Promise<Dossier>, message: string) {
    setErreur(null);
    setSucces(null);
    setEnvoi(true);
    try {
      setDossier(await fn());
      setSucces(message);
      setRefus(false);
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  if (!dossier) {
    return erreur ? <MessageErreur>{erreur}</MessageErreur> : <p className="text-slate-500">{t("app.chargement")}</p>;
  }

  const { utilisateur: u } = dossier;
  const aTraiter = u.statut === "EN_ATTENTE_VALIDATION" || u.statut === "REFUSE";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link to="/admin" className="text-sm text-navy-700 hover:underline">← {t("admin.transporteurs.titre")}</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-navy-900">{u.prenom} {u.nom}</h1>
            <Badge couleur={couleurStatut[u.statut]}>{t(`admin.statuts.${u.statut}`)}</Badge>
          </div>
          {aTraiter && !refus && (
            <div className="flex gap-2">
              <button className={boutonNavy} disabled={envoi || !dossier.complet}
                      title={dossier.complet ? undefined : t("admin.fiche.validerAide")}
                      onClick={() => action(() => adminApi.valider(u.id), t("admin.fiche.valide"))}>
                {t("admin.fiche.valider")}
              </button>
              <button className={boutonDanger} disabled={envoi} onClick={() => { setMotif(""); setRefus(true); }}>
                {t("flotte.admin.refuser")}
              </button>
            </div>
          )}
        </div>
      </div>

      {refus && (
        <div className={`${carte} space-y-3 p-4`}>
          <label htmlFor="motif-refus" className="block text-sm font-medium">{t("flotte.admin.motif")} *</label>
          <input id="motif-refus" autoFocus maxLength={255} className={inputClass} value={motif}
                 placeholder={t("admin.fiche.motifPh")}
                 onChange={(e) => setMotif(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button className={boutonSecondaire} onClick={() => setRefus(false)}>{t("admin.annuler")}</button>
            <button className={boutonDanger} disabled={envoi || !motif.trim()}
                    onClick={() => action(() => adminApi.refuser(u.id, motif), t("admin.fiche.refuse"))}>
              {t("flotte.admin.confirmerRefus")}
            </button>
          </div>
        </div>
      )}

      {aTraiter && !dossier.complet && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-semibold">{t("admin.fiche.impossible")}</p>
          <ul className="mt-1 list-disc ps-5">
            {!documentsPersonnelsComplets(dossier) && <li>{t("admin.fiche.manqueDocuments")}</li>}
            {!dossier.vehiculeComplet && <li>{t("admin.fiche.manqueVehicule")}</li>}
          </ul>
        </div>
      )}
      {succes && <MessageSucces>{succes}</MessageSucces>}
      {erreur && <MessageErreur>{erreur}</MessageErreur>}
      {u.statut === "REFUSE" && dossier.profil.motifRefus && (
        <MessageErreur>{t("admin.fiche.dernierRefus", { motif: dossier.profil.motifRefus })}</MessageErreur>
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold text-navy-900">
          {t("admin.menuDocuments")} {dossier.complet ? <Badge couleur="vert">{t("admin.complet")}</Badge> : <Badge couleur="orange">{t("admin.incomplet")}</Badge>}{" "}
          {dossier.vehiculeComplet
            ? <Badge couleur="vert">{t("admin.fiche.vehiculePret")}</Badge>
            : <Badge couleur="orange">{t("admin.fiche.aucunVehicule")}</Badge>}
        </h2>
        <div className={`${carte} divide-y divide-slate-100`}>
          {dossier.documentsRequis.map((r) => {
            const doc = dossier.documents.find((d) => d.type === r.type);
            return (
              <div key={r.type} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <div className="font-medium text-navy-900">{t(`dossier.documents.${r.type}`)}</div>
                  <div className="text-slate-500">
                    {doc
                      ? <><span className="break-all">{doc.nomFichier}</span> · {formatTaille(doc.taille)} · {t("dossier.envoyeLe", { date: formatDate(doc.creeLe) })}
                          {doc.dateExpiration && <> · {t("flotte.documents.expireLe", { date: formatDate(doc.dateExpiration) })}</>}</>
                      : t("dossier.nonEnvoye")}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {doc?.statut === "VALIDE" && <Badge couleur="vert">{t("dossier.valide")}</Badge>}
                  {doc?.statut === "EN_ATTENTE" && <Badge couleur="bleu">{t("dossier.aVerifier")}</Badge>}
                  {doc && (
                    <button className={boutonSecondaire}
                            onClick={() => ouvrirDocument(doc.id).catch((err) => setErreur(messageErreur(err)))}>
                      {t("flotte.documents.voir")}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-navy-900">{t("admin.fiche.profil")}</h2>
        <ResumeDossier dossier={dossier} />
      </section>
    </div>
  );
}
