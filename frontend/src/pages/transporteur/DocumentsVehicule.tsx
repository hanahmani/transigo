import { useState, type FormEvent } from "react";
import { messageErreur } from "../../api/client";
import { flotteApi, ouvrirDocument } from "../../api/flotte";
import {
  BadgeDocument, boutonDanger, boutonSecondaire, bouton, carte, formatDate, formatTaille, inputClass, MessageErreur,
} from "../../components/ui";
import { documentsRequis, type TypeDocument, type Vehicule } from "../../types";

/** Les trois documents obligatoires d'un véhicule, avec envoi et remplacement. */
export function DocumentsVehicule({ vehicule, onChange }: { vehicule: Vehicule; onChange: () => void }) {
  return (
    <div className="space-y-3">
      {documentsRequis.map((requis) => (
        <LigneDocument key={requis.type} vehicule={vehicule} type={requis.type} libelle={requis.libelle}
                       expiration={requis.expiration} onChange={onChange} />
      ))}
      <p className="text-xs text-slate-400">
        Formats acceptés : PDF, JPG, PNG ou WEBP, 5 Mo maximum. Chaque document est vérifié par l'équipe Transigo.
      </p>
    </div>
  );
}

interface LigneProps {
  vehicule: Vehicule;
  type: TypeDocument;
  libelle: string;
  expiration: boolean;
  onChange: () => void;
}

function LigneDocument({ vehicule, type, libelle, expiration, onChange }: LigneProps) {
  const doc = vehicule.documents.find((d) => d.type === type);
  const etat = doc?.etat ?? "MANQUANT";
  const doitEnvoyer = etat === "MANQUANT" || etat === "REFUSE" || etat === "EXPIRE";

  const [formulaireOuvert, setFormulaireOuvert] = useState(false);
  const [fichier, setFichier] = useState<File | null>(null);
  const [dateExpiration, setDateExpiration] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const afficherFormulaire = doitEnvoyer || formulaireOuvert;
  const aujourdhui = new Date().toISOString().slice(0, 10);

  async function envoyer(e: FormEvent) {
    e.preventDefault();
    if (!fichier) return;
    if (fichier.size > 5 * 1024 * 1024) {
      setErreur("Fichier trop volumineux (5 Mo maximum)");
      return;
    }
    setErreur(null);
    setEnvoi(true);
    try {
      await flotteApi.ajouterDocument(vehicule.id, type, expiration ? dateExpiration : null, fichier);
      setFichier(null);
      setDateExpiration("");
      setFormulaireOuvert(false);
      onChange();
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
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
    <div className={`${carte} p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-navy-900">{libelle}</span>
            <BadgeDocument etat={etat} />
          </div>
          {doc && (
            <p className="mt-1 text-sm text-slate-500">
              {doc.nomFichier} · {formatTaille(doc.taille)}
              {doc.dateExpiration && <> · expire le <strong>{formatDate(doc.dateExpiration)}</strong></>}
            </p>
          )}
          {doc?.statut === "REFUSE" && doc.motifRefus && (
            <p className="mt-1 text-sm text-red-700">Motif du refus : {doc.motifRefus}</p>
          )}
        </div>
        {doc && (
          <div className="flex gap-2">
            <button className={boutonSecondaire} onClick={() => action(() => ouvrirDocument(doc.id))}>Voir</button>
            {!doitEnvoyer && (
              <button className={boutonSecondaire} onClick={() => setFormulaireOuvert(!formulaireOuvert)}>
                {formulaireOuvert ? "Annuler" : "Remplacer"}
              </button>
            )}
            <button className={boutonDanger}
                    onClick={() => action(async () => {
                      await flotteApi.supprimerDocument(vehicule.id, doc.id);
                      onChange();
                    })}>
              Supprimer
            </button>
          </div>
        )}
      </div>

      {afficherFormulaire && (
        <form onSubmit={envoyer} className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
          <div className="min-w-56 flex-1">
            <label className="mb-1 block text-sm font-medium">Fichier *</label>
            <input type="file" required accept=".pdf,.jpg,.jpeg,.png,.webp"
                   className={`${inputClass} py-1.5 file:mr-3 file:rounded file:border-0 file:bg-navy-50 file:px-3 file:py-1 file:text-navy-700`}
                   onChange={(e) => setFichier(e.target.files?.[0] ?? null)} />
          </div>
          {expiration && (
            <div>
              <label className="mb-1 block text-sm font-medium">Date d'expiration *</label>
              <input type="date" required min={aujourdhui} className={inputClass}
                     value={dateExpiration} onChange={(e) => setDateExpiration(e.target.value)} />
            </div>
          )}
          <button type="submit" disabled={envoi || !fichier} className={bouton}>
            {envoi ? "Envoi…" : "Envoyer"}
          </button>
        </form>
      )}

      {erreur && <div className="mt-3"><MessageErreur>{erreur}</MessageErreur></div>}
    </div>
  );
}
