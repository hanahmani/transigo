import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { BadgeCheck, CircleAlert, Clock, FileText, Truck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { messageErreur } from "../../api/client";
import { dossierApi, ouvrirDocument } from "../../api/dossier";
import { useAuth } from "../../auth/AuthContext";
import { ResumeDossier } from "../../components/ResumeDossier";
import {
  Badge, bouton, boutonDanger, boutonSecondaire, carte, formatDate, formatTaille, inputClass, MessageErreur,
} from "../../components/ui";
import { documentsPersonnelsComplets, libelleDocument, type Dossier, type DocumentTransporteur, type TypeDocumentTransporteur } from "../../types";

/** Espace du transporteur avant (et après) la validation : état du compte, documents à fournir, profil. */
export default function MonDossier() {
  const { t } = useTranslation();
  const { recharger } = useAuth();
  const location = useLocation();
  const bienvenue = (location.state as { bienvenue?: boolean } | null)?.bienvenue;

  const [dossier, setDossier] = useState<Dossier | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(() => {
    dossierApi.dossier().then(setDossier).catch((err) => setErreur(messageErreur(err)));
  }, []);

  useEffect(charger, [charger]);

  // Si l'admin a validé le compte entre-temps, le menu et les accès se mettent à jour
  useEffect(() => {
    if (dossier?.utilisateur.statut === "ACTIF") recharger().catch(() => undefined);
  }, [dossier?.utilisateur.statut, recharger]);

  if (!dossier) {
    return erreur ? <MessageErreur>{erreur}</MessageErreur> : <p className="text-slate-500">Chargement…</p>;
  }

  const statut = dossier.utilisateur.statut;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Mon dossier</h1>
        <p className="text-slate-500">Les documents demandés permettent à l'équipe Transigo de vérifier votre activité.</p>
      </div>

      {/* État du compte */}
      {statut === "ACTIF" ? (
        <Etat icone={BadgeCheck} couleur="vert" titre="Compte validé">
          Vous pouvez recevoir les annonces des clients.{" "}
          <Link to="/transporteur" className="font-semibold underline">Accéder à mon tableau de bord</Link>
        </Etat>
      ) : statut === "REFUSE" ? (
        <Etat icone={CircleAlert} couleur="rouge" titre="Dossier à corriger">
          {dossier.profil.motifRefus ?? "Votre dossier n'a pas été accepté."} Envoyez les documents corrigés :
          votre dossier repassera automatiquement en vérification.
        </Etat>
      ) : dossier.complet ? (
        <Etat icone={Clock} couleur="bleu" titre="Dossier en cours de vérification">
          Merci ! Notre équipe vérifie vos documents. Vous serez informé dès la validation de votre compte.
        </Etat>
      ) : documentsPersonnelsComplets(dossier) ? (
        <Etat icone={Truck} couleur="orange" titre={t("flotte.dossier.etapeTitre")}>
          {t("flotte.dossier.etapeTexte")}{" "}
          <Link to="/transporteur/vehicules/nouveau" className="font-semibold underline">{t("flotte.ajouter")}</Link>
        </Etat>
      ) : (
        <Etat icone={FileText} couleur="orange" titre={bienvenue ? "Bienvenue sur Transigo !" : "Dossier à compléter"}>
          Votre numéro est vérifié. Envoyez les documents ci-dessous pour que votre compte soit validé.
        </Etat>
      )}

      {erreur && <MessageErreur>{erreur}</MessageErreur>}

      <section>
        <h2 className="mb-3 text-lg font-semibold text-navy-900">Documents</h2>
        <div className="space-y-3">
          {dossier.documentsRequis.map((r) => (
            <LigneDocument key={r.type} type={r.type} expiration={r.expirationObligatoire}
                           document={dossier.documents.find((d) => d.type === r.type)}
                           modifiable={statut !== "ACTIF"} onChange={charger} />
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-400">
          Formats acceptés : PDF, JPG, PNG ou WEBP, 5 Mo maximum. Les documents de chaque véhicule
          s'envoient depuis la flotte.
        </p>
      </section>

      {statut !== "ACTIF" && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-navy-900">{t("flotte.dossier.titre")}</h2>
          <div className={`${carte} flex flex-col gap-4 p-4 sm:flex-row sm:items-center`}>
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              dossier.vehiculeComplet ? "bg-green-50 text-green-700" : "bg-brand-50 text-brand-600"
            }`}>
              {dossier.vehiculeComplet ? <BadgeCheck size={22} aria-hidden="true" /> : <Truck size={22} aria-hidden="true" />}
            </span>
            <p className="flex-1 text-sm text-slate-600">
              {dossier.vehiculeComplet ? t("flotte.dossier.fait") : t("flotte.dossier.aFaire")}
            </p>
            <Link to="/transporteur/vehicules" className={dossier.vehiculeComplet ? boutonSecondaire : bouton}>
              {t("flotte.dossier.bouton")}
            </Link>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold text-navy-900">Mon profil</h2>
        <ResumeDossier dossier={dossier} />
      </section>
    </div>
  );
}

function Etat({ icone: Icone, couleur, titre, children }: {
  icone: typeof BadgeCheck; couleur: "vert" | "rouge" | "bleu" | "orange"; titre: string; children: React.ReactNode;
}) {
  const styles = {
    vert: "border-green-200 bg-green-50 text-green-800",
    rouge: "border-red-200 bg-red-50 text-red-800",
    bleu: "border-navy-100 bg-navy-50 text-navy-800",
    orange: "border-amber-200 bg-amber-50 text-amber-800",
  };
  return (
    <div className={`flex gap-3 rounded-xl border p-4 ${styles[couleur]}`}>
      <Icone size={22} className="mt-0.5 shrink-0" />
      <div>
        <p className="font-semibold">{titre}</p>
        <p className="text-sm">{children}</p>
      </div>
    </div>
  );
}

function LigneDocument({ type, expiration, document: doc, modifiable, onChange }: {
  type: TypeDocumentTransporteur;
  expiration: boolean;
  document?: DocumentTransporteur;
  modifiable: boolean;
  onChange: () => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [fichier, setFichier] = useState<File | null>(null);
  const [dateExpiration, setDateExpiration] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const afficherFormulaire = modifiable && (!doc || doc.statut === "REFUSE" || ouvert);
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
      await dossierApi.ajouterDocument(type, expiration ? dateExpiration : null, fichier);
      setFichier(null);
      setDateExpiration("");
      setOuvert(false);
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
            <span className="font-semibold text-navy-900">{libelleDocument[type]}</span>
            {!doc && <Badge couleur="gris">À envoyer</Badge>}
            {doc?.statut === "EN_ATTENTE" && <Badge couleur="bleu">En vérification</Badge>}
            {doc?.statut === "VALIDE" && <Badge couleur="vert">Validé</Badge>}
            {doc?.statut === "REFUSE" && <Badge couleur="rouge">Refusé</Badge>}
          </div>
          {doc && (
            <p className="mt-1 text-sm text-slate-500">
              <span className="break-all">{doc.nomFichier}</span> · {formatTaille(doc.taille)}
              {doc.dateExpiration && <> · expire le {formatDate(doc.dateExpiration)}</>}
            </p>
          )}
        </div>
        {doc && (
          <div className="flex gap-2">
            <button className={boutonSecondaire} onClick={() => action(() => ouvrirDocument(doc.id))}>Voir</button>
            {modifiable && doc.statut !== "REFUSE" && (
              <button className={boutonSecondaire} onClick={() => setOuvert(!ouvert)}>
                {ouvert ? "Annuler" : "Remplacer"}
              </button>
            )}
            {modifiable && (
              <button className={boutonDanger}
                      onClick={() => action(async () => { await dossierApi.supprimerDocument(doc.id); onChange(); })}>
                Supprimer
              </button>
            )}
          </div>
        )}
      </div>

      {afficherFormulaire && (
        <form onSubmit={envoyer} className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
          <div className="min-w-56 flex-1">
            <label className="mb-1 block text-sm font-medium">Fichier *</label>
            <input type="file" required accept=".pdf,.jpg,.jpeg,.png,.webp"
                   className={`${inputClass} py-1.5 file:me-3 file:rounded file:border-0 file:bg-navy-50 file:px-3 file:py-1 file:text-navy-700`}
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
