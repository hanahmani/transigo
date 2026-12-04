import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { CircleHelp, CircleUserRound, Lock, LogIn, ShieldCheck, Truck, UserPlus, UserRound } from "lucide-react";
import { authApi } from "../../api/auth";
import { codeErreur, messageErreur } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import {
  AuthLayout, BarreActions, BoutonContinuer, Champ, ChampMotDePasse, ErreurFormulaire, TitreEtape,
} from "../../components/auth/AuthUI";
import { EtapeCode } from "../../components/auth/Code";
import { accueil, type CodeEnvoye } from "../../types";

type Espace = "client" | "transporteur";

export default function Connexion() {
  const { t } = useTranslation();
  const { utilisateur, connexion, ouvrirSession } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const espace: Espace = params.get("espace") === "transporteur" ? "transporteur" : "client";

  const [identifiant, setIdentifiant] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [nonVerifie, setNonVerifie] = useState(false);
  const [codeEnvoye, setCodeEnvoye] = useState<CodeEnvoye | null>(null);
  const [envoi, setEnvoi] = useState(false);

  if (utilisateur && !codeEnvoye) return <Navigate to={accueil(utilisateur)} replace />;

  async function seConnecter(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setNonVerifie(false);
    setEnvoi(true);
    try {
      const u = await connexion(identifiant, motDePasse, espace === "client" ? "CLIENT" : "TRANSPORTEUR");
      navigate(accueil(u), { replace: true });
    } catch (err) {
      const code = codeErreur(err);
      setErreur(code === "MAUVAIS_ESPACE"
        ? t(espace === "client" ? "connexion.mauvaisEspaceClient" : "connexion.mauvaisEspaceTransporteur")
        : messageErreur(err));
      setNonVerifie(code === "TELEPHONE_NON_VERIFIE" && !identifiant.includes("@"));
    } finally {
      setEnvoi(false);
    }
  }

  /** Inscription commencée mais jamais vérifiée : on renvoie un code pour la terminer. */
  async function recevoirCode() {
    setErreur(null);
    try {
      setCodeEnvoye(await authApi.renvoyerCode(identifiant));
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  if (codeEnvoye) {
    return (
      <AuthLayout titre={t("connexion.titreVerification")} accroche={t("code.sousTitre")} icone={ShieldCheck}>
        <TitreEtape titre={t("code.titre")} />
        <EtapeCode
          telephone={codeEnvoye.telephone}
          delaiRenvoi={codeEnvoye.delaiRenvoi}
          libelleBouton={t("code.valider")}
          onRenvoyer={async () => (await authApi.renvoyerCode(identifiant)).delaiRenvoi}
          onVerifier={async (code) => {
            const session = await authApi.verifier(identifiant, code);
            ouvrirSession(session);
            navigate(accueil(session.utilisateur), { replace: true });
          }}
          onRetour={() => setCodeEnvoye(null)}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout icone={espace === "client" ? CircleUserRound : Truck}
                titre={espace === "client" ? t("connexion.titreClient") : t("connexion.titreTransporteur")}
                accroche={espace === "client" ? t("connexion.sousTitreClient") : t("connexion.sousTitreTransporteur")}>
      {/* Espace client / transporteur */}
      <div role="tablist" className="-mt-1 mb-6 grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
        {(["client", "transporteur"] as const).map((e) => {
          const Icone = e === "client" ? UserRound : Truck;
          return (
            <button key={e} type="button" role="tab" aria-selected={espace === e}
                    onClick={() => setParams(e === "client" ? {} : { espace: e }, { replace: true })}
                    className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                      espace === e ? "bg-blue-600 text-white shadow-md shadow-blue-900/20" : "text-slate-500 hover:text-slate-700"
                    }`}>
              <Icone size={16} aria-hidden="true" />
              {t(`connexion.${e}`)}
            </button>
          );
        })}
      </div>

      <form onSubmit={seConnecter} className="space-y-5">
        <Champ label={t("champs.identifiant")} icone={UserRound} placeholder={t("placeholders.identifiant")}
               required autoComplete="username" value={identifiant} onChange={(e) => setIdentifiant(e.target.value)} />
        <div>
          <ChampMotDePasse label={t("champs.motDePasse")} icone={Lock} required autoComplete="current-password"
                           value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} />
          <div className="mt-2 flex justify-end">
            <Link to="/mot-de-passe-oublie" className="flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline">
              <CircleHelp size={15} aria-hidden="true" />
              {t("connexion.oublie")}
            </Link>
          </div>
        </div>

        {erreur && <ErreurFormulaire>{erreur}</ErreurFormulaire>}
        {nonVerifie && (
          <button type="button" onClick={recevoirCode}
                  className="w-full rounded-xl border border-blue-300 bg-blue-50 py-3 font-semibold text-blue-800 transition hover:bg-blue-100">
            {t("connexion.recevoirCode")}
          </button>
        )}

        <BarreActions>
          <BoutonContinuer disabled={envoi} icone={LogIn}>{envoi ? t("commun.envoiEnCours") : t("connexion.bouton")}</BoutonContinuer>
        </BarreActions>
      </form>

      <div className="mt-7 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        {t("connexion.pasDeCompte")}
        <span className="h-px flex-1 bg-slate-200" />
      </div>
      <Link to={espace === "client" ? "/inscription/client" : "/inscription/transporteur"}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 py-3 font-semibold text-blue-700 transition hover:bg-blue-100">
        <UserPlus size={18} aria-hidden="true" />
        {espace === "client" ? t("connexion.creerClient") : t("connexion.creerTransporteur")}
      </Link>
    </AuthLayout>
  );
}
