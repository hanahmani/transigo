import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { messageErreur } from "../../api/client";
import { supportApi } from "../../api/support";
import { useAuth } from "../../auth/AuthContext";
import { PublicLayout } from "../../components/PublicLayout";
import { boutonDanger, carte, inputClass, MessageErreur, MessageSucces } from "../../components/ui";

/** Suppression du compte : page publique (exigée par Google Play), action réservée à l'utilisateur connecté. */
export default function SuppressionCompte() {
  const { t } = useTranslation();
  const { utilisateur, deconnexion } = useAuth();
  const [motDePasse, setMotDePasse] = useState("");
  const [compris, setCompris] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [supprime, setSupprime] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  async function supprimer(e: FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    setErreur(null);
    try {
      await supportApi.supprimerMonCompte(motDePasse);
      setSupprime(true);
      await deconnexion().catch(() => undefined);
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-10 sm:px-6">
        <div>
          <h1 className="text-3xl font-bold text-navy-900">{t("suppression.titre")}</h1>
          <p className="mt-2 text-slate-600">{t("suppression.texte")}</p>
        </div>
        <ul className={`${carte} list-disc space-y-2 p-5 ps-10 text-sm text-slate-700`}>
          <li>{t("suppression.efface")}</li>
          <li>{t("suppression.annonces")}</li>
          <li>{t("suppression.conserve")}</li>
          <li>{t("suppression.bloque")}</li>
        </ul>

        {supprime ? (
          <MessageSucces>{t("suppression.fait")}</MessageSucces>
        ) : utilisateur ? (
          <form onSubmit={supprimer} className={`${carte} space-y-4 p-5`}>
            <p className="text-sm text-slate-600">{t("suppression.compte", { nom: `${utilisateur.prenom} ${utilisateur.nom}` })}</p>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{t("suppression.motDePasse")} *</span>
              <input type="password" required autoComplete="current-password" className={inputClass} value={motDePasse}
                     onChange={(e) => setMotDePasse(e.target.value)} />
            </label>
            <label className="flex items-start gap-2 text-sm text-slate-700">
              <input type="checkbox" className="mt-1" checked={compris} onChange={(e) => setCompris(e.target.checked)} />
              {t("suppression.compris")}
            </label>
            {erreur && <MessageErreur>{erreur}</MessageErreur>}
            <button type="submit" disabled={!compris || !motDePasse || envoi} className={boutonDanger}>{t("suppression.bouton")}</button>
          </form>
        ) : (
          <div className={`${carte} space-y-2 p-5 text-sm text-slate-600`}>
            <p>{t("suppression.seConnecter")}</p>
            <div className="flex flex-wrap gap-4">
              <Link to="/connexion" className="font-semibold text-navy-700 underline">{t("public.nav.connexion")}</Link>
              <Link to="/contact?sujet=COMPTE" className="font-semibold text-navy-700 underline">{t("suppression.parMessage")}</Link>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
