import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import {
  BadgeCheck, Building2, Car, ChevronDown, FileText, Hash, Info, Lock, Mail, MapPin, MessageSquareText, Printer,
  ShieldCheck, Truck, UserRound, UserRoundCog,
} from "lucide-react";
import { authApi, telephoneE164, typeIdentifiantFiscal, valide, type InscriptionTransporteurData } from "../../api/auth";
import { codeErreur, messageErreur } from "../../api/client";
import { useLibelle, useReferentiel } from "../../api/referentiel";
import { useAuth } from "../../auth/AuthContext";
import {
  AuthLayout, BandeauOffre, BarreActions, BoutonContinuer, BoutonRetour, Champ, ChampMotDePasse, ChampPays, ChampTelephone,
  ErreurFormulaire, iconeActivite, iconeVehicule, LiensBas, MessageInfo, Pastille, TitreEtape, TuileChoix,
} from "../../components/auth/AuthUI";
import { EtapeCode } from "../../components/auth/Code";
import { ACTIVITES, drapeau, type Activite, type CodeEnvoye } from "../../types";

type Form = Omit<InscriptionTransporteurData, "activites" | "categories" | "pays" | "paysDesservis" | "regions"> & { confirmation: string };

/**
 * Inscription transporteur en 5 étapes :
 * activités → véhicule(s) → informations pro → identifiants → code SMS.
 * Le compte reste ensuite en attente de validation par l'administrateur.
 */
export default function InscriptionTransporteur() {
  const { t } = useTranslation();
  const { nom, libelle, capacite } = useLibelle();
  const { ouvrirSession } = useAuth();
  const navigate = useNavigate();
  const { pays: listePays, regions, categories, erreur: erreurReferentiel } = useReferentiel();
  const etapes = [t("etapes.activites"), t("etapes.vehicules"), t("etapes.entreprise"), t("etapes.identifiants"), t("etapes.code")];

  const [etape, setEtape] = useState(0);
  const [activites, setActivites] = useState<Activite[]>([]);
  const [vehicules, setVehicules] = useState<number[]>([]);
  const [pays, setPays] = useState("TN");                   // pays de l'adresse
  const [paysDesservis, setPaysDesservis] = useState<string[]>(["TN"]);
  const [regionsChoisies, setRegionsChoisies] = useState<string[]>([]);
  const [paysTel, setPaysTel] = useState("TN");
  const [telephone, setTelephone] = useState("");           // numéro au format E.164, une fois validé
  const [optionnelOuvert, setOptionnelOuvert] = useState(false);
  const [form, setForm] = useState<Form>({
    prenom: "", nom: "", adresse: "", ville: "", codePostal: "",
    societe: false, raisonSociale: "", identifiantFiscal: "",
    fax: "", registreCommerce: "", responsableAdministratif: "",
    telephone: "", email: "", motDePasse: "", confirmation: "",
  });
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [codeEnvoye, setCodeEnvoye] = useState<CodeEnvoye | null>(null);

  const maj = (champ: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [champ]: e.target.value });
    setErreurs({ ...erreurs, [champ]: "" });
  };

  function basculer<T>(liste: T[], valeur: T): T[] {
    return liste.includes(valeur) ? liste.filter((v) => v !== valeur) : [...liste, valeur];
  }

  function aller(prochaine: number, err: Record<string, string>) {
    setErreurs(err);
    if (Object.keys(err).length === 0) {
      setErreur(null);
      setEtape(prochaine);
      window.scrollTo({ top: 0 });
    }
  }

  // ---------- Étape 1 : activités ----------
  function validerActivites(e: FormEvent) {
    e.preventDefault();
    // Retire les véhicules des activités décochées
    setVehicules(vehicules.filter((id) => activites.includes(categories.find((c) => c.id === id)?.activite as Activite)));
    aller(1, activites.length === 0 ? { activites: t("erreurs.activite") } : {});
  }

  // ---------- Étape 2 : véhicules ----------
  function validerVehicules(e: FormEvent) {
    e.preventDefault();
    const sansVehicule = activites.some((a) =>
      !categories.some((c) => c.activite === a && vehicules.includes(c.id)));
    aller(2, sansVehicule ? { vehicules: t("erreurs.vehicule") } : {});
  }

  // ---------- Étape 3 : informations professionnelles ----------
  function validerInfos(e: FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!form.prenom.trim()) err.prenom = t("erreurs.requis");
    if (!form.nom.trim()) err.nom = t("erreurs.requis");
    if (!form.adresse.trim()) err.adresse = t("erreurs.requis");
    if (!form.ville.trim()) err.ville = t("erreurs.requis");
    if (paysDesservis.length === 0) err.zones = t("erreurs.zones");
    if (form.societe) {
      if (!form.raisonSociale.trim()) err.raisonSociale = t("erreurs.requis");
      if (!valide.identifiantFiscal(form.identifiantFiscal, pays, paysAdresse?.ue ?? false)) {
        err.identifiantFiscal = t("erreurs.identifiantFiscal");
      }
    }
    if (!form.telephone) setPaysTel(pays);
    aller(3, err);
  }

  // ---------- Étape 4 : identifiants et envoi ----------
  async function envoyer(e: FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    const e164 = telephoneE164(form.telephone, paysTel);
    if (!e164) err.telephone = t("erreurs.telephone");
    if (form.email && !valide.email(form.email)) err.email = t("erreurs.email");
    if (!valide.motDePasse(form.motDePasse)) err.motDePasse = t("erreurs.motDePasse");
    if (form.confirmation !== form.motDePasse) err.confirmation = t("erreurs.confirmation");
    setErreurs(err);
    if (Object.keys(err).length > 0) return;

    setErreur(null);
    setEnvoi(true);
    try {
      const { confirmation: _confirmation, ...donnees } = form;
      setCodeEnvoye(await authApi.inscriptionTransporteur({
        ...donnees, telephone: e164!, activites, categories: vehicules,
        pays, paysDesservis,
        // Seules les régions des pays encore cochés sont envoyées
        regions: regionsChoisies.filter((c) => paysDesservis.includes(regions.find((r) => r.code === c)?.paysCode ?? "")),
      }));
      setTelephone(e164!);
      setEtape(4);
    } catch (er) {
      // Une erreur sur une étape précédente renvoie l'utilisateur sur cette étape
      if (codeErreur(er) === "IDENTIFIANT_FISCAL_INVALIDE") {
        setEtape(2);
        setErreurs({ identifiantFiscal: messageErreur(er) });
      } else {
        setErreur(messageErreur(er));
      }
    } finally {
      setEnvoi(false);
    }
  }

  const paysAdresse = listePays.find((p) => p.code === pays);
  const typeFiscal = typeIdentifiantFiscal(pays, paysAdresse?.ue ?? false);
  const libelleFiscal = typeFiscal === "matricule" ? t("champs.matriculeFiscal")
    : typeFiscal === "tva" ? t("champs.tva") : t("champs.identifiantFiscal");
  const exempleFiscal = typeFiscal === "matricule" ? t("placeholders.matriculeFiscal")
    : typeFiscal === "tva" ? t("placeholders.tva", { prefixe: pays === "GR" ? "EL" : pays }) : t("placeholders.identifiantFiscal");
  // Tunisie d'abord, puis l'ordre alphabétique dans la langue de l'interface
  const paysTries = [...listePays].sort((a, b) =>
    a.code === "TN" ? -1 : b.code === "TN" ? 1 : nom(a).localeCompare(nom(b)));

  /** Rappel des activités choisies, en tête des étapes suivantes. */
  const pastilles = activites.length > 0 && (
    <div className="mb-4 flex flex-wrap justify-center gap-2">
      {activites.map((a) => <Pastille key={a} icone={iconeActivite[a]}>{t(`activites.${a}`)}</Pastille>)}
    </div>
  );

  return (
    <AuthLayout titre={t("inscriptionTransporteur.titre")} etapes={etapes} courant={etape} icone={Truck}
                iconesEtapes={[Truck, Car, Building2, Lock, BadgeCheck]}>

      {erreurReferentiel && <div className="mb-4"><ErreurFormulaire>Serveur injoignable. Vérifiez que le backend est démarré.</ErreurFormulaire></div>}

      {/* Étape 1 : activités */}
      {etape === 0 && (
        <form onSubmit={validerActivites}>
          <BandeauOffre />
          <TitreEtape titre={t("inscriptionTransporteur.activiteTitre")} aide={t("inscriptionTransporteur.activiteAide")} />
          <div className="grid grid-cols-2 gap-3">
            {ACTIVITES.map((a) => (
              <TuileChoix key={a} icone={iconeActivite[a]} titre={t(`activites.${a}`)}
                          choisi={activites.includes(a)}
                          onClick={() => { setActivites(basculer(activites, a)); setErreurs({}); }} />
            ))}
          </div>
          {erreurs.activites && <div className="mt-4"><ErreurFormulaire>{erreurs.activites}</ErreurFormulaire></div>}
          <BarreActions>
            <BoutonContinuer>{t("commun.continuer")}</BoutonContinuer>
          </BarreActions>
        </form>
      )}

      {/* Étape 2 : véhicule(s) principal(aux), regroupés par activité */}
      {etape === 1 && (
        <form onSubmit={validerVehicules} className="space-y-6">
          {pastilles}
          <TitreEtape titre={t("inscriptionTransporteur.vehiculeTitre")} aide={t("inscriptionTransporteur.vehiculeAide")} />
          {activites.map((a) => (
            <section key={a}>
              {activites.length > 1 && (
                <h3 className="mb-2.5 text-sm font-bold uppercase tracking-wide text-slate-700">{t(`activites.${a}`)}</h3>
              )}
              <div className="grid grid-cols-2 gap-3">
                {categories.filter((c) => c.activite === a).map((c) => (
                  <TuileChoix key={c.id} icone={iconeVehicule(c.icone)}
                              titre={libelle(c)}
                              sousTitre={capacite(c)}
                              choisi={vehicules.includes(c.id)}
                              onClick={() => { setVehicules(basculer(vehicules, c.id)); setErreurs({}); }} />
                ))}
              </div>
            </section>
          ))}
          {erreurs.vehicules && <ErreurFormulaire>{erreurs.vehicules}</ErreurFormulaire>}
          <BarreActions>
            <BoutonRetour onClick={() => setEtape(0)} />
            <BoutonContinuer>{t("commun.continuer")}</BoutonContinuer>
          </BarreActions>
        </form>
      )}

      {/* Étape 3 : informations professionnelles */}
      {etape === 2 && (
        <form onSubmit={validerInfos} className="space-y-5">
          <TitreEtape titre={t("inscriptionTransporteur.infosTitre")} aide={t("inscriptionTransporteur.infosAide")} />
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
            <Champ label={t("champs.prenom")} icone={UserRound} requis autoComplete="given-name"
                   placeholder={t("placeholders.prenom")} value={form.prenom} onChange={maj("prenom")} erreur={erreurs.prenom} />
            <Champ label={t("champs.nom")} icone={UserRound} requis autoComplete="family-name"
                   placeholder={t("placeholders.nom")} value={form.nom} onChange={maj("nom")} erreur={erreurs.nom} />
          </div>
          <Champ label={t("champs.adresse")} icone={MapPin} requis autoComplete="street-address"
                 placeholder={t("placeholders.adresse")} value={form.adresse} onChange={maj("adresse")} erreur={erreurs.adresse} />
          <div className="grid grid-cols-[3fr_2fr] gap-3">
            <Champ label={t("champs.ville")} icone={Building2} requis autoComplete="address-level2"
                   placeholder={t("placeholders.ville")} value={form.ville} onChange={maj("ville")} erreur={erreurs.ville} />
            <Champ label={t("champs.codePostal")} icone={Hash} maxLength={10} autoComplete="postal-code"
                   placeholder={t("placeholders.codePostal")} value={form.codePostal} onChange={maj("codePostal")} />
          </div>
          <ChampPays label={t("champs.pays")} requis valeur={pays} listePays={listePays}
                     onChange={(code) => {
                       setPays(code);
                       setErreurs({ ...erreurs, identifiantFiscal: "" });
                       if (!paysDesservis.includes(code)) setPaysDesservis([...paysDesservis, code]);
                     }} />

          {/* Zones desservies : des pays, et pour ceux qui en ont, des régions facultatives */}
          <div>
            <p className="mb-1 text-[13px] font-bold uppercase tracking-wide text-slate-700">
              {t("inscriptionTransporteur.zones")}<span className="text-red-500" aria-hidden="true"> *</span>
            </p>
            <p className="mb-2 text-sm text-slate-500">{t("inscriptionTransporteur.zonesAide")}</p>
            <div className="flex flex-wrap gap-1.5">
              {(() => {
                const ue = listePays.filter((p) => p.ue).map((p) => p.code);
                const toutUe = ue.length > 0 && ue.every((c) => paysDesservis.includes(c));
                return (
                  <button type="button" aria-pressed={toutUe}
                          onClick={() => {
                            setPaysDesservis(toutUe
                              ? paysDesservis.filter((c) => !ue.includes(c))
                              : [...new Set([...paysDesservis, ...ue])]);
                            setErreurs({ ...erreurs, zones: "" });
                          }}
                          className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors ${
                            toutUe ? "border-navy-900 bg-navy-900 text-white" : "border-navy-800 bg-white text-navy-900 hover:bg-blue-50"
                          }`}>
                    <span aria-hidden="true">🇪🇺</span> {t("inscriptionTransporteur.toutesUe")}
                  </button>
                );
              })()}
              {paysTries.map((p) => {
                const choisi = paysDesservis.includes(p.code);
                return (
                  <button key={p.code} type="button" aria-pressed={choisi}
                          onClick={() => { setPaysDesservis(basculer(paysDesservis, p.code)); setErreurs({ ...erreurs, zones: "" }); }}
                          className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                            choisi ? "border-blue-600 bg-blue-600 font-medium text-white" : "border-slate-200 bg-white text-slate-700 hover:border-blue-300"
                          }`}>
                    <span aria-hidden="true">{drapeau(p.code)}</span> {nom(p)}
                  </button>
                );
              })}
            </div>
            {erreurs.zones && <p className="mt-1 text-sm text-red-600">{erreurs.zones}</p>}

            {paysTries.filter((p) => paysDesservis.includes(p.code) && regions.some((r) => r.paysCode === p.code)).map((p) => (
              <div key={p.code} className="mt-4 rounded-xl border border-slate-200 p-3">
                <p className="text-sm font-semibold text-slate-700">
                  {t("inscriptionTransporteur.regions", { pays: nom(p) })}
                </p>
                <p className="mb-2 text-xs text-slate-500">{t("inscriptionTransporteur.regionsAide")}</p>
                <div className="flex flex-wrap gap-1.5">
                  {regions.filter((r) => r.paysCode === p.code).map((r) => {
                    const choisi = regionsChoisies.includes(r.code);
                    return (
                      <button key={r.code} type="button" aria-pressed={choisi}
                              onClick={() => setRegionsChoisies(basculer(regionsChoisies, r.code))}
                              className={`rounded-full border px-3 py-1 text-[13px] transition-colors ${
                                choisi ? "border-navy-900 bg-navy-900 font-medium text-white" : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"
                              }`}>
                        {nom(r)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Société */}
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-slate-800 has-checked:border-blue-500 has-checked:ring-1 has-checked:ring-blue-500">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-blue-600" checked={form.societe}
                   onChange={(e) => setForm({ ...form, societe: e.target.checked })} />
            {t("inscriptionTransporteur.societe")}
          </label>
          {form.societe && (
            <div className="space-y-4">
              <Champ label={t("champs.raisonSociale")} icone={Building2} requis autoComplete="organization"
                     placeholder={t("placeholders.raisonSociale")} value={form.raisonSociale} onChange={maj("raisonSociale")}
                     erreur={erreurs.raisonSociale} />
              <Champ label={libelleFiscal} icone={FileText} requis dir="ltr"
                     placeholder={exempleFiscal} value={form.identifiantFiscal}
                     onChange={maj("identifiantFiscal")} erreur={erreurs.identifiantFiscal} />
            </div>
          )}

          {/* Informations facultatives */}
          <button type="button" onClick={() => setOptionnelOuvert(!optionnelOuvert)} aria-expanded={optionnelOuvert}
                  className="flex items-center gap-1.5 text-sm font-semibold text-blue-700">
            {t("inscriptionTransporteur.optionnel")}
            <ChevronDown size={16} className={`transition ${optionnelOuvert ? "rotate-180" : ""}`} />
          </button>
          {optionnelOuvert && (
            <div className="space-y-4">
              <Champ label={t("champs.fax")} icone={Printer} type="tel" dir="ltr"
                     placeholder={t("placeholders.fax")} value={form.fax} onChange={maj("fax")} />
              <Champ label={t("champs.registreCommerce")} icone={FileText}
                     placeholder={t("placeholders.registreCommerce")} value={form.registreCommerce} onChange={maj("registreCommerce")} />
              <Champ label={t("champs.responsable")} icone={UserRoundCog}
                     placeholder={t("placeholders.responsable")} value={form.responsableAdministratif}
                     onChange={maj("responsableAdministratif")} />
            </div>
          )}

          <BarreActions>
            <BoutonRetour onClick={() => setEtape(1)} />
            <BoutonContinuer>{t("commun.continuer")}</BoutonContinuer>
          </BarreActions>
        </form>
      )}

      {/* Étape 4 : identifiants */}
      {etape === 3 && (
        <form onSubmit={envoyer} className="space-y-5">
          {pastilles}
          <TitreEtape titre={t("inscriptionTransporteur.identifiantsTitre")} aide={t("inscriptionTransporteur.identifiantsAide")} />
          <ChampTelephone label={t("champs.telephone")} requis autoFocus placeholder={t("placeholders.telephone")}
                          pays={paysTel} onPays={setPaysTel} listePays={listePays}
                          value={form.telephone} onChange={maj("telephone")} erreur={erreurs.telephone} />
          <Champ label={`${t("champs.email")} (${t("commun.facultatif")})`} icone={Mail} type="email" autoComplete="email"
                 dir="ltr" placeholder={t("placeholders.email")} value={form.email} onChange={maj("email")} erreur={erreurs.email} />
          <ChampMotDePasse label={t("champs.motDePasse")} icone={Lock} requis autoComplete="new-password"
                           placeholder={t("placeholders.motDePasse")} value={form.motDePasse} onChange={maj("motDePasse")}
                           erreur={erreurs.motDePasse} />
          <ChampMotDePasse label={t("champs.confirmation")} icone={ShieldCheck} requis autoComplete="new-password"
                           value={form.confirmation} onChange={maj("confirmation")} erreur={erreurs.confirmation} />
          <MessageInfo icone={Info}>{t("inscriptionTransporteur.securiteSms")}</MessageInfo>
          {erreur && <ErreurFormulaire>{erreur}</ErreurFormulaire>}
          <BarreActions>
            <BoutonRetour onClick={() => setEtape(2)} />
            <BoutonContinuer disabled={envoi} icone={MessageSquareText}>
              {envoi ? t("commun.envoiEnCours") : t("inscriptionTransporteur.bouton")}
            </BoutonContinuer>
          </BarreActions>
        </form>
      )}

      {/* Étape 5 : code SMS */}
      {etape === 4 && codeEnvoye && (
        <>
        <TitreEtape titre={t("code.titre")} />
        <EtapeCode
          telephone={codeEnvoye.telephone}
          delaiRenvoi={codeEnvoye.delaiRenvoi}
          libelleBouton={t("inscriptionTransporteur.finaliser")}
          onRenvoyer={async () => (await authApi.renvoyerCode(telephone)).delaiRenvoi}
          onVerifier={async (code) => {
            ouvrirSession(await authApi.verifier(telephone, code));
            navigate("/transporteur/dossier", { replace: true, state: { bienvenue: true } });
          }}
          onRetour={() => setEtape(3)}
        />
        </>
      )}

      <LiensBas autre="client" />
    </AuthLayout>
  );
}
