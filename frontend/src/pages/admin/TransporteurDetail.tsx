import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { messageErreur } from "../../api/client";
import { adminApi, ouvrirDocument } from "../../api/dossier";
import { ResumeDossier } from "../../components/ResumeDossier";
import {
  Badge, boutonDanger, boutonNavy, boutonSecondaire, carte, formatDate, formatTaille, inputClass, MessageErreur,
  MessageSucces,
} from "../../components/ui";
import { documentsPersonnelsComplets, libelleDocument, type Dossier, type StatutCompte } from "../../types";

const libelleStatut: Record<StatutCompte, { libelle: string; couleur: "vert" | "orange" | "rouge" | "gris" | "bleu" }> = {
  EN_ATTENTE_OTP: { libelle: "Téléphone non vérifié", couleur: "gris" },
  EN_ATTENTE_VALIDATION: { libelle: "À valider", couleur: "orange" },
  ACTIF: { libelle: "Validé", couleur: "vert" },
  REFUSE: { libelle: "Refusé", couleur: "rouge" },
  SUSPENDU: { libelle: "Suspendu", couleur: "gris" },
};

/** Examen du dossier d'un transporteur : documents, profil, validation ou refus motivé. */
export default function TransporteurDetail() {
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
    return erreur ? <MessageErreur>{erreur}</MessageErreur> : <p className="text-slate-500">Chargement…</p>;
  }

  const { utilisateur: u } = dossier;
  const statut = libelleStatut[u.statut];
  const aTraiter = u.statut === "EN_ATTENTE_VALIDATION" || u.statut === "REFUSE";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link to="/admin" className="text-sm text-navy-700 hover:underline">← Transporteurs</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-navy-900">{u.prenom} {u.nom}</h1>
            <Badge couleur={statut.couleur}>{statut.libelle}</Badge>
          </div>
          {aTraiter && !refus && (
            <div className="flex gap-2">
              <button className={boutonNavy} disabled={envoi || !dossier.complet}
                      title={dossier.complet ? undefined : "Il faut tous les documents exigés et au moins un véhicule avec ses trois documents"}
                      onClick={() => action(() => adminApi.valider(u.id), "Compte validé : le transporteur peut maintenant travailler.")}>
                Valider le compte
              </button>
              <button className={boutonDanger} disabled={envoi} onClick={() => { setMotif(""); setRefus(true); }}>
                Refuser
              </button>
            </div>
          )}
        </div>
      </div>

      {refus && (
        <div className={`${carte} space-y-3 p-4`}>
          <label className="block text-sm font-medium">Motif du refus (visible par le transporteur) *</label>
          <input autoFocus maxLength={255} className={inputClass} value={motif}
                 placeholder="Ex. La pièce d'identité envoyée est illisible, merci de la renvoyer."
                 onChange={(e) => setMotif(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button className={boutonSecondaire} onClick={() => setRefus(false)}>Annuler</button>
            <button className={boutonDanger} disabled={envoi || !motif.trim()}
                    onClick={() => action(() => adminApi.refuser(u.id, motif), "Dossier refusé : le transporteur a été informé du motif.")}>
              Confirmer le refus
            </button>
          </div>
        </div>
      )}

      {aTraiter && !dossier.complet && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-semibold">Validation impossible pour le moment :</p>
          <ul className="mt-1 list-disc ps-5">
            {!documentsPersonnelsComplets(dossier) && <li>il manque des documents personnels (ou l'un d'eux est refusé) ;</li>}
            {!dossier.vehiculeComplet && <li>aucun véhicule n'a encore ses trois documents (certificat d'immatriculation, assurance, contrôle technique).</li>}
          </ul>
        </div>
      )}
      {succes && <MessageSucces>{succes}</MessageSucces>}
      {erreur && <MessageErreur>{erreur}</MessageErreur>}
      {u.statut === "REFUSE" && dossier.profil.motifRefus && (
        <MessageErreur>Motif du dernier refus : {dossier.profil.motifRefus}</MessageErreur>
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold text-navy-900">
          Documents {dossier.complet ? <Badge couleur="vert">Complet</Badge> : <Badge couleur="orange">Incomplet</Badge>}{" "}
          {dossier.vehiculeComplet
            ? <Badge couleur="vert">Véhicule prêt</Badge>
            : <Badge couleur="orange">Aucun véhicule complet</Badge>}
        </h2>
        <div className={`${carte} divide-y divide-slate-100`}>
          {dossier.documentsRequis.map((r) => {
            const doc = dossier.documents.find((d) => d.type === r.type);
            return (
              <div key={r.type} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <div className="font-medium text-navy-900">{libelleDocument[r.type]}</div>
                  <div className="text-slate-500">
                    {doc
                      ? <><span className="break-all">{doc.nomFichier}</span> · {formatTaille(doc.taille)} · envoyé le {formatDate(doc.creeLe)}
                          {doc.dateExpiration && <> · expire le {formatDate(doc.dateExpiration)}</>}</>
                      : "Non envoyé"}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {doc?.statut === "VALIDE" && <Badge couleur="vert">Validé</Badge>}
                  {doc?.statut === "EN_ATTENTE" && <Badge couleur="bleu">À vérifier</Badge>}
                  {doc && (
                    <button className={boutonSecondaire}
                            onClick={() => ouvrirDocument(doc.id).catch((err) => setErreur(messageErreur(err)))}>
                      Voir
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-navy-900">Profil</h2>
        <ResumeDossier dossier={dossier} />
      </section>
    </div>
  );
}
