import { Fragment, useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { formatNombre } from "../ui";
import { cleTaux, useTauxCommission } from "../../api/referentiel";
import { Link } from "react-router-dom";
import {
  Anchor, Archive, ArrowLeft, ArrowRight, ArrowUpFromLine, Building2, Bus, BusFront, Car, CarFront, Check, CircleAlert,
  ChevronDown, Construction, Container, Crown, Droplets, Eye, EyeOff, Gift, Globe, Package, Snowflake, Sofa, Truck, Wrench,
  type LucideIcon,
} from "lucide-react";
import { drapeau, type Activite, type Pays } from "../../types";

// =====================================================================
// Mise en page : fond bleu nuit en dégradé, barre du haut, carte blanche centrée.
// En tête de carte : icône, titre, "Étape n / N" et la frise des étapes.
// =====================================================================

export function AuthLayout({ titre, accroche, etapes, iconesEtapes, courant = 0, icone: Icone = Truck, children }: {
  titre: string;
  accroche?: string;
  etapes?: string[];
  /** Une icône par étape (même ordre que `etapes`). */
  iconesEtapes?: LucideIcon[];
  courant?: number;
  /** Icône affichée en haut de la carte. */
  icone?: LucideIcon;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="min-h-dvh bg-gradient-to-br from-navy-950 via-navy-800 to-blue-700">
      <BarreHaut />
      <main className="px-3 pb-10 pt-6 sm:px-6 sm:pt-10">
        <div className="mx-auto w-full max-w-md rounded-[28px] border border-white/60 bg-slate-50 p-5 shadow-2xl shadow-navy-950/40 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-blue-700 shadow-sm">
              <Icone size={30} strokeWidth={2.2} />
            </span>
            <h1 className="mt-4 text-[1.45rem] font-bold leading-tight text-navy-950">{titre}</h1>
            {etapes ? (
              <p className="mt-1.5 text-sm text-slate-500">{t("commun.etape", { n: courant + 1, total: etapes.length })}</p>
            ) : (
              accroche && <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{accroche}</p>
            )}
          </div>

          {etapes && <FriseEtapes etapes={etapes} icones={iconesEtapes} courant={courant} />}

          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  );
}

/** Barre du haut : logo et changement de langue. */
function BarreHaut() {
  return (
    <header className="sticky top-0 z-20 bg-gradient-to-r from-navy-950 via-navy-900 to-blue-700 shadow-lg shadow-navy-950/30">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2.5">
        <Link to="/connexion" className="flex items-center gap-2.5">
          <img src="/logo.png" alt="" className="h-9 w-9 rounded-lg bg-white p-0.5" />
          <span className="text-lg font-bold text-white">
            Transig<span className="text-brand-500">o</span>
          </span>
        </Link>
        <BoutonLangue />
      </div>
    </header>
  );
}

/** Frise : étapes terminées en orange, étape en cours en bleu avec halo, étapes à venir en gris. */
function FriseEtapes({ etapes, icones, courant }: { etapes: string[]; icones?: LucideIcon[]; courant: number }) {
  return (
    <ol className="mt-5 flex items-center" aria-label={etapes[courant]}>
      {etapes.map((nom, i) => {
        const Icone = icones?.[i];
        const etat = i < courant ? "fait" : i === courant ? "courant" : "avenir";
        return (
          <Fragment key={nom}>
            {i > 0 && (
              <li aria-hidden="true" className={`h-0.5 flex-1 rounded-full transition-colors ${
                i <= courant ? "bg-navy-800" : "bg-slate-200"
              }`} />
            )}
            <li title={nom} aria-current={etat === "courant" ? "step" : undefined}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all ${
                  etat === "fait" ? "bg-brand-500 text-white"
                    : etat === "courant" ? "h-11 w-11 bg-blue-600 text-white ring-4 ring-blue-200"
                      : "border-2 border-slate-300 bg-white text-slate-400"
                }`}>
              {Icone ? <Icone size={etat === "courant" ? 19 : 16} strokeWidth={2.4} />
                : etat === "fait" ? <Check size={16} strokeWidth={3} />
                  : <span className="text-sm font-semibold tabular-nums">{i + 1}</span>}
              <span className="sr-only">{nom}</span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}

export function BoutonLangue() {
  const { t, i18n } = useTranslation();
  return (
    <button type="button" onClick={() => i18n.changeLanguage(i18n.language === "en" ? "fr" : "en")}
            lang={i18n.language === "en" ? "fr" : "en"}
            className="flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-white/20">
      <Globe size={16} aria-hidden="true" />
      {t("commun.autreLangue")}
    </button>
  );
}

// =====================================================================
// Contenu du formulaire
// =====================================================================

/** Consigne de l'étape, centrée sous la frise. */
export function TitreEtape({ titre, aide }: { titre: string; aide?: string }) {
  return (
    <div className="mb-5 text-center">
      <h2 className="text-[15px] font-medium text-slate-600">{titre}</h2>
      {aide && <p className="mt-1 text-sm leading-relaxed text-slate-500">{aide}</p>}
    </div>
  );
}

/** Pastille de l'activité choisie (ex. "Transport de marchandise"). */
export function Pastille({ icone: Icone, children }: { icone?: LucideIcon; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-sm font-semibold text-blue-800">
      {Icone && <Icone size={16} aria-hidden="true" />}
      {children}
    </span>
  );
}

export function BandeauOffre() {
  const { t } = useTranslation();
  const taux = useTauxCommission();
  return (
    <div className="mb-5 flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3.5 text-sm font-semibold leading-snug text-brand-800">
      <Gift size={22} className="mt-0.5 shrink-0 text-brand-600" aria-hidden="true" />
      <span>{t(`offre.${cleTaux(taux)}`, { taux: formatNombre(taux ?? 0) })}</span>
    </div>
  );
}

export function MessageInfo({ icone: Icone, children, couleur = "neutre" }: {
  icone: LucideIcon; children: ReactNode; couleur?: "neutre" | "succes";
}) {
  const style = couleur === "succes"
    ? "border-brand-200 bg-brand-50 text-brand-800"
    : "border-blue-100 bg-blue-50 text-slate-700";
  const couleurIcone = couleur === "succes" ? "text-brand-600" : "text-blue-600";
  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm ${style}`}>
      <Icone size={18} className={`mt-0.5 shrink-0 ${couleurIcone}`} />
      <span>{children}</span>
    </div>
  );
}

export function ErreurFormulaire({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-1.5 text-sm font-medium text-red-600">
      <CircleAlert size={17} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

// =====================================================================
// Actions
// =====================================================================

export function BarreActions({ children }: { children: ReactNode }) {
  return <div className="mt-6 flex items-stretch gap-3">{children}</div>;
}

/** Classes du bouton principal (dégradé bleu nuit → bleu), réutilisables sur un lien. */
export const classeBoutonPrincipal =
  "flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-navy-900 to-blue-600 px-5 py-3.5 font-bold text-white shadow-lg shadow-blue-900/25 transition hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none";

export function BoutonContinuer({ children, disabled, type = "submit", onClick, icone: Icone = ArrowRight }: {
  children: ReactNode; disabled?: boolean; type?: "submit" | "button"; onClick?: () => void; icone?: LucideIcon | null;
}) {
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={classeBoutonPrincipal}>
      {children}
      {Icone && <Icone size={18} className="shrink-0 rtl:rotate-180" aria-hidden="true" />}
    </button>
  );
}

export function BoutonRetour({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <button type="button" onClick={onClick}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-4 py-3.5 font-medium text-slate-700 transition hover:bg-slate-200">
      <ArrowLeft size={18} className="rtl:rotate-180" />
      {t("commun.retour")}
    </button>
  );
}

const classeLien = "font-semibold text-blue-700 hover:underline underline-offset-4";

/** Liens sous le formulaire : l'autre type d'inscription, ou la connexion. */
export function LiensBas({ autre }: { autre: "client" | "transporteur" }) {
  const { t } = useTranslation();
  return (
    <div className="mt-7 space-y-1.5 border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
      <p>
        {autre === "client" ? t("commun.vousEtesClient") : t("commun.vousEtesTransporteur")}{" "}
        <Link to={autre === "client" ? "/inscription/client" : "/inscription/transporteur"} className={classeLien}>
          {autre === "client" ? t("commun.inscriptionClient") : t("commun.inscriptionTransporteur")}
        </Link>
      </p>
      <p>
        {t("commun.dejaCompte")}{" "}
        <Link to="/connexion" className={classeLien}>{t("commun.seConnecter")}</Link>
      </p>
    </div>
  );
}

// =====================================================================
// Champs : libellé en capitales, icône dans une case à gauche, contour bleu à la saisie
// =====================================================================

interface ChampProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icone: LucideIcon;
  requis?: boolean;
  erreur?: string | null;
  prefixe?: string;
  suffixe?: ReactNode;
}

export function Champ({ label, icone: Icone, requis, erreur, prefixe, suffixe, id, ...input }: ChampProps) {
  const idAuto = useId();
  const champId = id ?? idAuto;
  return (
    <div className="min-w-0">
      <label htmlFor={champId} className="mb-1.5 block text-[13px] font-bold uppercase tracking-wide text-slate-700">
        {label}
        {requis && <span className="text-red-500" aria-hidden="true"> *</span>}
      </label>
      <div className={`flex items-stretch overflow-hidden rounded-xl border bg-white transition ${
        erreur
          ? "border-red-400 ring-2 ring-red-100"
          : "border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100"
      }`}>
        <span className="flex w-11 shrink-0 items-center justify-center border-e border-slate-200 bg-slate-50 text-slate-400">
          <Icone size={18} aria-hidden="true" />
        </span>
        {prefixe && <span className="flex items-center ps-3 font-medium text-slate-600" dir="ltr">{prefixe}</span>}
        <input {...input} id={champId} required={requis || input.required} aria-invalid={!!erreur}
               className="min-w-0 flex-1 bg-transparent px-3 py-3 text-[15px] text-slate-900 outline-none placeholder:text-slate-400" />
        {suffixe}
      </div>
      {erreur && <p className="mt-1.5 text-sm text-red-600">{erreur}</p>}
    </div>
  );
}

/**
 * Téléphone mobile international : choix du pays (drapeau + indicatif) puis numéro national.
 * La page convertit ensuite la saisie au format E.164 avec telephoneE164(numero, pays).
 */
export function ChampTelephone({ label, requis, erreur, pays, onPays, listePays, ...input }:
  Omit<ChampProps, "icone" | "prefixe" | "suffixe"> & { pays: string; onPays: (code: string) => void; listePays: Pays[] }) {
  const idAuto = useId();
  const champId = input.id ?? idAuto;
  const { i18n } = useTranslation();
  const en = i18n.language === "en";
  return (
    <div className="min-w-0">
      <label htmlFor={champId} className="mb-1.5 block text-[13px] font-bold uppercase tracking-wide text-slate-700">
        {label}
        {requis && <span className="text-red-500" aria-hidden="true"> *</span>}
      </label>
      <div className={`flex items-stretch overflow-hidden rounded-xl border bg-white transition ${
        erreur
          ? "border-red-400 ring-2 ring-red-100"
          : "border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100"
      }`}>
        <span className="relative flex shrink-0 items-center border-e border-slate-200 bg-slate-50">
          <select value={pays} onChange={(e) => onPays(e.target.value)} aria-label={en ? "Country code" : "Indicatif du pays"}
                  className="h-full appearance-none bg-transparent py-3 ps-3 pe-7 text-[15px] font-medium text-slate-700 outline-none">
            {(listePays.length > 0 ? listePays : [{ code: "TN", indicatif: "+216", nomFr: "Tunisie", nomEn: "Tunisia" } as Pays]).map((p) => (
              <option key={p.code} value={p.code}>{drapeau(p.code)} {p.indicatif} · {en ? p.nomEn : p.nomFr}</option>
            ))}
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute end-2 text-slate-400" aria-hidden="true" />
        </span>
        <input {...input} id={champId} required={requis || input.required} aria-invalid={!!erreur}
               type="tel" inputMode="tel" autoComplete="tel-national" dir="ltr"
               className="min-w-0 flex-1 bg-transparent px-3 py-3 text-[15px] text-slate-900 outline-none placeholder:text-slate-400" />
      </div>
      {erreur && <p className="mt-1.5 text-sm text-red-600">{erreur}</p>}
    </div>
  );
}

/** Liste déroulante de pays (pays de résidence, pays de l'adresse). */
export function ChampPays({ label, requis, valeur, onChange, listePays }: {
  label: string; requis?: boolean; valeur: string; onChange: (code: string) => void; listePays: Pays[];
}) {
  const id = useId();
  const { i18n } = useTranslation();
  const en = i18n.language === "en";
  const tries = [...listePays].sort((a, b) =>
    a.code === "TN" ? -1 : b.code === "TN" ? 1 : (en ? a.nomEn : a.nomFr).localeCompare(en ? b.nomEn : b.nomFr));
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-bold uppercase tracking-wide text-slate-700">
        {label}
        {requis && <span className="text-red-500" aria-hidden="true"> *</span>}
      </label>
      <div className="relative flex items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
        <span className="flex w-11 shrink-0 items-center justify-center border-e border-slate-200 bg-slate-50 text-slate-400">
          <Globe size={18} aria-hidden="true" />
        </span>
        <select id={id} value={valeur} onChange={(e) => onChange(e.target.value)} required={requis}
                className="min-w-0 flex-1 appearance-none bg-transparent px-3 py-3 pe-9 text-[15px] text-slate-900 outline-none">
          {tries.map((p) => (
            <option key={p.code} value={p.code}>{drapeau(p.code)} {en ? p.nomEn : p.nomFr}</option>
          ))}
        </select>
        <ChevronDown size={16} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      </div>
    </div>
  );
}

export function ChampMotDePasse(props: Omit<ChampProps, "type" | "suffixe">) {
  const [visible, setVisible] = useState(false);
  return (
    <Champ {...props} type={visible ? "text" : "password"}
           suffixe={
             <button type="button" onClick={() => setVisible(!visible)}
                     aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                     className="me-1.5 rounded-md p-2 text-slate-400 hover:text-blue-700">
               {visible ? <EyeOff size={18} /> : <Eye size={18} />}
             </button>
           } />
  );
}

// =====================================================================
// Tuiles de choix (activités, véhicules) : grille de 2, tuile choisie en bleu clair
// =====================================================================

export function TuileChoix({ icone: Icone, titre, sousTitre, choisi, onClick }: {
  icone: LucideIcon; titre: string; sousTitre?: string | null; choisi: boolean; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={choisi}
            className={`relative flex min-h-32 flex-col items-center justify-center gap-2.5 rounded-2xl border bg-white px-3 py-4 text-center transition ${
              choisi
                ? "border-blue-500 bg-blue-50/70 shadow-md shadow-blue-900/10 ring-1 ring-blue-500"
                : "border-slate-200 hover:border-blue-300 hover:shadow-sm"
            }`}>
      {choisi && (
        <span className="absolute end-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-brand-500 text-white">
          <Check size={12} strokeWidth={3.5} />
        </span>
      )}
      <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${
        choisi ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-700"
      }`}>
        <Icone size={24} />
      </span>
      <span>
        <span className="block text-[15px] font-semibold leading-snug text-navy-950">{titre}</span>
        {sousTitre && <span className="mt-0.5 block text-xs text-slate-500">{sousTitre}</span>}
      </span>
    </button>
  );
}

export const iconeActivite: Record<Activite, LucideIcon> = {
  MARCHANDISE: Truck,
  REMORQUAGE: Wrench,
  DEMENAGEMENT: Sofa,
  BUS: BusFront,
};

/** Icône de chaque catégorie de véhicule (champ "icone" de la liste de référence). */
const iconesVehicule: Record<string, LucideIcon> = {
  fourgonnette: Package,
  pickup: CarFront,
  camion: Truck,
  porteur: Truck,
  semi: Container,
  frigo: Snowflake,
  citerne: Droplets,
  engins: Construction,
  depanneuse: Wrench,
  grue: Anchor,
  porte_voitures: Car,
  poids_lourd: Truck,
  fourgon: Archive,
  demenagement: Sofa,
  hayon: ArrowUpFromLine,
  monte_meuble: Building2,
  minibus: Bus,
  midibus: Bus,
  autocar: BusFront,
  vip: Crown,
};

export function iconeVehicule(code: string): LucideIcon {
  return iconesVehicule[code] ?? Truck;
}
