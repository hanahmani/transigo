import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { BadgeCheck, Check, CircleUserRound, Info, Lock, Mail, PartyPopper, ShieldCheck, UserRound } from "lucide-react";
import { authApi, telephoneE164, valide } from "../../api/auth";
import { useReferentiel } from "../../api/referentiel";
import { messageErreur } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import {
  AuthLayout, BarreActions, BoutonContinuer, BoutonRetour, Champ, ChampMotDePasse, ChampPays, ChampTelephone, ErreurFormulaire,
  LiensBas, MessageInfo, TitreEtape,
} from "../../components/auth/AuthUI";
import { EtapeCode } from "../../components/auth/Code";
import type { CodeEnvoye } from "../../types";

/** Inscription client en 4 étapes : profil → identifiants → code SMS → compte créé. */
export default function InscriptionClient() {
  const { t } = useTranslation();
  const { ouvrirSession } = useAuth();
  const navigate = useNavigate();
  const etapes = [t("etapes.profil"), t("etapes.identifiants"), t("etapes.code"), t("etapes.termine")];

  const [etape, setEtape] = useState(0);
  const [form, setForm] = useState({ prenom: "", nom: "", telephone: "", email: "", motDePasse: "", confirmation: "" });
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [codeEnvoye, setCodeEnvoye] = useState<CodeEnvoye | null>(null);
  const { pays: listePays } = useReferentiel();
  const [pays, setPays] = useState("TN");
  const [paysTel, setPaysTel] = useState("TN");
  const [telephone, setTelephone] = useState("");   // numéro au format E.164, une fois validé

  const maj = (champ: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [champ]: e.target.value });
    setErreurs({ ...erreurs, [champ]: "" });
  };

  function etapeProfil(e: FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!form.prenom.trim()) err.prenom = t("erreurs.requis");
    if (!form.nom.trim()) err.nom = t("erreurs.requis");
    setErreurs(err);
    if (Object.keys(err).length === 0) setEtape(1);
  }

  async function etapeSecurite(e: FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    const e164 = telephoneE164(form.telephone, paysTel);
    if (!e164 || !valide.telephone(form.telephone, paysTel)) err.telephone = t("erreurs.telephone");
    if (form.email && !valide.email(form.email)) err.email = t("erreurs.email");
    if (!valide.motDePasse(form.motDePasse)) err.motDePasse = t("erreurs.motDePasse");
    if (form.confirmation !== form.motDePasse) err.confirmation = t("erreurs.confirmation");
    setErreurs(err);
    if (Object.keys(err).length > 0) return;

    setErreur(null);
    setEnvoi(true);
    try {
      const { confirmation: _confirmation, ...data } = form;
      setCodeEnvoye(await authApi.inscriptionClient({ ...data, telephone: e164!, pays }));
      setTelephone(e164!);
      setEtape(2);
    } catch (er) {
      setErreur(messageErreur(er));
    } finally {
      setEnvoi(false);
    }
  }

  // Arrivée depuis une demande préparée sans compte : elle sera publiée dès la fin de l'inscription
  const [params] = useSearchParams();
  const suiteAnnonce = params.get("suite") === "annonce";

  return (
    <AuthLayout titre={t("inscriptionClient.titre")} etapes={etapes} courant={etape} icone={CircleUserRound}
                iconesEtapes={[UserRound, Lock, BadgeCheck, PartyPopper]}>
      {suiteAnnonce && etape < 3 && (
        <p className="mb-5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2.5 text-sm text-brand-800">
          {t("annonces.nouvelle.inscriptionPourPublier")}{" "}
          <Link to="/connexion" className="font-semibold underline">{t("annonces.nouvelle.dejaUnCompte")}</Link>
        </p>
      )}
      {etape === 0 && (
        <form onSubmit={etapeProfil} className="space-y-5">
          <TitreEtape titre={t("inscriptionClient.profilTitre")} />
          <Champ label={t("champs.prenom")} icone={UserRound} requis autoFocus autoComplete="given-name"
                 placeholder={t("placeholders.prenom")} value={form.prenom} onChange={maj("prenom")} erreur={erreurs.prenom} />
          <Champ label={t("champs.nom")} icone={UserRound} requis autoComplete="family-name"
                 placeholder={t("placeholders.nom")} value={form.nom} onChange={maj("nom")} erreur={erreurs.nom} />
          <ChampPays label={t("champs.paysResidence")} requis valeur={pays} listePays={listePays}
                     onChange={(code) => { setPays(code); if (!form.telephone) setPaysTel(code); }} />
          <BarreActions>
            <BoutonContinuer>{t("commun.continuer")}</BoutonContinuer>
          </BarreActions>
        </form>
      )}

      {etape === 1 && (
        <form onSubmit={etapeSecurite} className="space-y-5">
          <TitreEtape titre={t("inscriptionClient.securiteTitre")} aide={t("inscriptionClient.securite")} />
          <ChampTelephone label={t("champs.telephone")} requis autoFocus placeholder={t("placeholders.telephone")}
                          pays={paysTel} onPays={setPaysTel} listePays={listePays}
                          value={form.telephone} onChange={maj("telephone")} erreur={erreurs.telephone} />
          <Champ label={`${t("champs.email")} (${t("commun.facultatif")})`} icone={Mail} type="email" autoComplete="email"
                 placeholder={t("placeholders.email")} value={form.email} onChange={maj("email")} erreur={erreurs.email} dir="ltr" />
          <ChampMotDePasse label={t("champs.motDePasse")} icone={Lock} requis autoComplete="new-password"
                           placeholder={t("placeholders.motDePasse")} value={form.motDePasse} onChange={maj("motDePasse")}
                           erreur={erreurs.motDePasse} />
          <ChampMotDePasse label={t("champs.confirmation")} icone={ShieldCheck} requis autoComplete="new-password"
                           value={form.confirmation} onChange={maj("confirmation")} erreur={erreurs.confirmation} />
          <MessageInfo icone={Info}>{t("inscriptionTransporteur.securiteSms")}</MessageInfo>
          {erreur && <ErreurFormulaire>{erreur}</ErreurFormulaire>}
          <BarreActions>
            <BoutonRetour onClick={() => setEtape(0)} />
            <BoutonContinuer disabled={envoi}>
              {envoi ? t("commun.envoiEnCours") : t("inscriptionClient.bouton")}
            </BoutonContinuer>
          </BarreActions>
        </form>
      )}

      {etape === 2 && codeEnvoye && (
        <>
          <TitreEtape titre={t("code.titre")} />
          <EtapeCode
            telephone={codeEnvoye.telephone}
            delaiRenvoi={codeEnvoye.delaiRenvoi}
            libelleBouton={t("inscriptionTransporteur.finaliser")}
            onRenvoyer={async () => (await authApi.renvoyerCode(telephone)).delaiRenvoi}
            onVerifier={async (code) => {
              ouvrirSession(await authApi.verifier(telephone, code));
              setEtape(3);
            }}
            onRetour={() => setEtape(1)}
          />
        </>
      )}

      {etape === 3 && (
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-500 text-white">
            <Check size={30} strokeWidth={3} />
          </span>
          <h2 className="mt-5 text-xl font-bold tracking-tight text-navy-950">
            {t("inscriptionClient.bienvenue")}
          </h2>
          <p className="mt-1.5 leading-relaxed text-slate-600">{t("inscriptionClient.bienvenueTexte")}</p>
          <BarreActions>
            <BoutonContinuer type="button" onClick={() => navigate("/client", { replace: true })}>
              {t("inscriptionClient.acceder")}
            </BoutonContinuer>
          </BarreActions>
        </div>
      )}

      {etape < 3 && <LiensBas autre="transporteur" />}
    </AuthLayout>
  );
}
