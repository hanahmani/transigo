import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Check, KeyRound, Lock, MailCheck, ShieldCheck } from "lucide-react";
import { authApi, telephoneE164, valide } from "../../api/auth";
import { useReferentiel } from "../../api/referentiel";
import { messageErreur } from "../../api/client";
import {
  AuthLayout, BarreActions, BoutonContinuer, BoutonRetour, ChampMotDePasse, ChampTelephone, classeBoutonPrincipal, ErreurFormulaire,
  MessageInfo, TitreEtape,
} from "../../components/auth/AuthUI";
import { CodeOtp, codeRefuse, LienRenvoi } from "../../components/auth/Code";
import type { CodeEnvoye } from "../../types";

/** Mot de passe oublié : numéro → code SMS + nouveau mot de passe → confirmation. */
export default function MotDePasseOublie() {
  const { t } = useTranslation();
  const [saisie, setSaisie] = useState("");             // numéro tel que saisi
  const [paysTel, setPaysTel] = useState("TN");
  const [telephone, setTelephone] = useState("");       // numéro au format E.164
  const { pays: listePays } = useReferentiel();
  const [codeEnvoye, setCodeEnvoye] = useState<CodeEnvoye | null>(null);
  const [code, setCode] = useState("");
  const [essai, setEssai] = useState(0);              // change pour vider les cases du code
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [termine, setTermine] = useState(false);

  function viderCode() {
    setCode("");
    setEssai((n) => n + 1);
  }

  async function demander(e: FormEvent) {
    e.preventDefault();
    const e164 = telephoneE164(saisie, paysTel);
    if (!e164) {
      setErreurs({ telephone: t("erreurs.telephone") });
      return;
    }
    setTelephone(e164);
    setErreurs({});
    setErreur(null);
    setEnvoi(true);
    try {
      setCodeEnvoye(await authApi.demandeMotDePasse(e164));
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  async function changer(e: FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (code.length !== 6) err.code = t("erreurs.code");
    if (!valide.motDePasse(motDePasse)) err.motDePasse = t("erreurs.motDePasse");
    if (confirmation !== motDePasse) err.confirmation = t("erreurs.confirmation");
    setErreurs(err);
    if (Object.keys(err).length > 0) return;

    setErreur(null);
    setEnvoi(true);
    try {
      await authApi.reinitialiser(telephone, code, motDePasse);
      setTermine(true);
    } catch (er) {
      setErreur(messageErreur(er));
      if (codeRefuse(er)) viderCode();
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <AuthLayout titre={t("motDePasse.titre")} accroche={t("motDePasse.panneau")} icone={KeyRound}>

      {termine ? (
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-500 text-white">
            <Check size={30} strokeWidth={3} />
          </span>
          <p className="mt-5 text-lg leading-relaxed text-slate-700">{t("motDePasse.succes")}</p>
          <Link to="/connexion"
                className={`mt-6 ${classeBoutonPrincipal}`}>
            {t("commun.seConnecter")}
          </Link>
        </div>
      ) : !codeEnvoye ? (
        <form onSubmit={demander} className="space-y-5">
          <TitreEtape titre={t("motDePasse.envoyer")} aide={t("motDePasse.intro")} />
          <ChampTelephone label={t("champs.telephone")} requis autoFocus placeholder={t("placeholders.telephone")}
                          pays={paysTel} onPays={setPaysTel} listePays={listePays}
                          value={saisie} onChange={(e) => setSaisie(e.target.value)} erreur={erreurs.telephone} />
          {erreur && <ErreurFormulaire>{erreur}</ErreurFormulaire>}
          <BarreActions>
            <BoutonContinuer disabled={envoi}>{envoi ? t("commun.envoiEnCours") : t("motDePasse.envoyer")}</BoutonContinuer>
          </BarreActions>
        </form>
      ) : (
        <form onSubmit={changer} className="space-y-5">
          <TitreEtape titre={t("motDePasse.changer")} />
          <MessageInfo icone={MailCheck} couleur="succes">{codeEnvoye.message}</MessageInfo>
          <div>
            <p className="mb-2 text-sm font-medium text-slate-800">{t("champs.code")}</p>
            <CodeOtp key={essai} onChange={setCode} />
            {erreurs.code && <p className="mt-1.5 text-sm text-red-700">{erreurs.code}</p>}
          </div>
          <LienRenvoi delaiInitial={codeEnvoye.delaiRenvoi}
                      onRenvoyer={async () => {
                        const { delaiRenvoi } = await authApi.demandeMotDePasse(telephone);
                        setErreur(null);
                        setErreurs({});
                        viderCode();
                        return delaiRenvoi;
                      }} />
          <ChampMotDePasse label={t("champs.nouveauMotDePasse")} icone={Lock} requis autoComplete="new-password"
                           placeholder={t("placeholders.motDePasse")} value={motDePasse}
                           onChange={(e) => setMotDePasse(e.target.value)} erreur={erreurs.motDePasse} />
          <ChampMotDePasse label={t("champs.confirmation")} icone={ShieldCheck} requis autoComplete="new-password"
                           value={confirmation} onChange={(e) => setConfirmation(e.target.value)} erreur={erreurs.confirmation} />
          {erreur && <ErreurFormulaire>{erreur}</ErreurFormulaire>}
          <BarreActions>
            <BoutonRetour onClick={() => setCodeEnvoye(null)} />
            <BoutonContinuer disabled={envoi}>{envoi ? t("commun.envoiEnCours") : t("motDePasse.changer")}</BoutonContinuer>
          </BarreActions>
        </form>
      )}

      {!termine && (
        <p className="mt-8 text-sm text-slate-600">
          {t("commun.dejaCompte")}{" "}
          <Link to="/connexion" className="font-semibold text-navy-800 underline decoration-brand-500 decoration-2 underline-offset-4">
            {t("commun.seConnecter")}
          </Link>
        </p>
      )}
    </AuthLayout>
  );
}
