import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ArrowDown, CalendarDays, ChevronRight, Route } from "lucide-react";
import { useLibelle } from "../../api/referentiel";
import { iconeActivite } from "../auth/AuthUI";
import { Badge, carte, formatNombre, type Couleur } from "../ui";
import type { Annonce, StatutAnnonce, StatutOffre } from "../../types";

const couleurStatut: Record<StatutAnnonce, Couleur> = {
  BROUILLON: "gris",
  PUBLIEE: "bleu",
  OFFRES_RECUES: "orange",
  CONFIRMEE: "vert",
  EN_COURS: "vert",
  LIVREE: "vert",
  CLOTUREE: "gris",
  ANNULEE: "gris",
  EXPIREE: "gris",
};

const couleurOffre: Record<StatutOffre, Couleur> = {
  ENVOYEE: "bleu",
  ACCEPTEE: "vert",
  REFUSEE: "gris",
  RETIREE: "gris",
  EXPIREE: "gris",
  ANNULEE: "rouge",
};

export function BadgeStatutOffre({ statut }: { statut: StatutOffre }) {
  const { t } = useTranslation();
  return <Badge couleur={couleurOffre[statut]}>{t(`offres.statuts.${statut}`)}</Badge>;
}

/** « DT », « € », ou le code de la devise. */
export const symboleDevise = (devise: string) => ({ TND: "DT", EUR: "€" } as Record<string, string>)[devise] ?? devise;

/** « 450 DT », « 1 200,50 € » selon la langue. */
export function formatPrix(montant: number, devise: string, langue: string) {
  const n = montant.toLocaleString(langue, { minimumFractionDigits: montant % 1 ? 2 : 0, maximumFractionDigits: 2 });
  return `${n} ${symboleDevise(devise)}`;
}

export function BadgeStatutAnnonce({ statut }: { statut: StatutAnnonce }) {
  const { t } = useTranslation();
  return <Badge couleur={couleurStatut[statut]}>{t(`annonces.statuts.${statut}`)}</Badge>;
}

/** « mer. 9 déc. » ; avec l'heure si elle est connue. */
export function formatJour(iso: string, langue: string, heure?: string | null) {
  const jour = new Date(`${iso}T00:00:00`).toLocaleDateString(langue, { weekday: "short", day: "numeric", month: "short" });
  return heure ? `${jour} · ${heure.slice(0, 5)}` : jour;
}

/** « 26/12 » en français, « 26 Dec » en anglais. */
export function formatJourCourt(iso: string, langue: string) {
  const d = new Date(`${iso}T00:00:00`);
  return langue === "en" ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })
    : d.toLocaleDateString(langue, { day: "2-digit", month: "2-digit" });
}

export function formatDuree(min: number | null) {
  if (min == null) return null;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`;
}

export function formatDistance(km: number, langue: string) {
  return `${km.toLocaleString(langue, { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;
}

/** Un dépannage sur place n'a qu'un lieu (l'API répète le départ dans l'arrivée). */
export const estSurPlace = (a: Annonce) => a.details.remorquage?.service === "DEPANNAGE_SUR_PLACE";

/** L'information la plus utile pour décider, selon le service. */
export function essentiel(a: Annonce, t: TFunction, langue: string): string {
  const d = a.details;
  if (d.marchandise) {
    const poids = d.marchandise.poidsKg >= 1000
      ? `${(d.marchandise.poidsKg / 1000).toLocaleString(langue, { maximumFractionDigits: 1 })} t`
      : `${d.marchandise.poidsKg} kg`;
    return `${t(`annonces.listes.nature.${d.marchandise.nature}`)} · ${poids}`;
  }
  if (d.demenagement) return t(`annonces.listes.biens.${d.demenagement.biens}`);
  if (d.remorquage)
    return `${t(`annonces.listes.vehiculeRemorque.${d.remorquage.vehicule}`)} · ${t(`annonces.listes.serviceRemorquage.${d.remorquage.service}`)}`;
  if (d.bus) return t("annonces.recap.passagers", { count: d.bus.nbPlaces });
  return "";
}

/** Carte d'une annonce dans une liste (client ou transporteur). */
export function CarteAnnonce({ annonce: a, lien, statut = true }: { annonce: Annonce; lien: string; statut?: boolean }) {
  const { t, i18n } = useTranslation();
  const Icone = iconeActivite[a.activite];
  const surPlace = estSurPlace(a);
  return (
    <Link to={lien} className={`${carte} flex gap-3 p-4 transition hover:border-navy-300 sm:gap-4 sm:p-5`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
        <Icone size={22} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-navy-900">{essentiel(a, t, i18n.language)}</span>
          {statut && <BadgeStatutAnnonce statut={a.statut} />}
          {statut && !!a.nbOffres && a.statut === "OFFRES_RECUES" && (
            <Badge couleur="orange">{t("offres.nbOffres", { count: a.nbOffres })}</Badge>
          )}
          {a.monOffre && <BadgeStatutOffre statut={a.monOffre} />}
        </span>
        <span className="mt-2 block space-y-0.5 text-sm text-slate-600">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-navy-800" aria-hidden="true" />
            <span className="truncate">{a.depart.adresse}</span>
          </span>
          {!surPlace && (
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
              <span className="truncate">{a.arrivee.adresse}</span>
            </span>
          )}
        </span>
        <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <CalendarDays size={14} aria-hidden="true" /> {formatJour(a.date, i18n.language, a.heure)}
          </span>
          {!surPlace && (
            <span className="inline-flex items-center gap-1">
              <Route size={14} aria-hidden="true" />
              {a.distanceEstimee && "≈ "}{formatDistance(a.distanceKm, i18n.language)}
            </span>
          )}
          {a.client && <span>{a.client}</span>}
        </span>
      </span>
      <ChevronRight size={20} className="mt-3 shrink-0 self-start text-slate-400 rtl:rotate-180" aria-hidden="true" />
    </Link>
  );
}

/** Départ, arrivée, date, distance et durée : en-tête des pages de détail. */
export function Trajet({ annonce: a }: { annonce: Annonce }) {
  const { t, i18n } = useTranslation();
  const surPlace = estSurPlace(a);
  const duree = formatDuree(a.dureeMin);
  return (
    <div className="space-y-3 text-sm">
      <div className="flex gap-3">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-white">A</span>
        <div className="min-w-0">
          <p className="text-xs text-slate-500">{t(`annonces.lieux.${a.activite}.depart`)}</p>
          <p className="font-medium text-navy-900">{a.depart.adresse}</p>
        </div>
      </div>
      {!surPlace && (
        <>
          <ArrowDown size={14} className="ms-1.5 text-slate-300" aria-hidden="true" />
          <div className="flex gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">B</span>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">{t(`annonces.lieux.${a.activite}.arrivee`)}</p>
              <p className="font-medium text-navy-900">{a.arrivee.adresse}</p>
            </div>
          </div>
        </>
      )}
      <dl className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-3">
        <Info label={t("annonces.recap.date")} valeur={formatJour(a.date, i18n.language, a.heure)} />
        {a.dateRetour && (
          <Info label={t("annonces.recap.retour")} valeur={formatJour(a.dateRetour, i18n.language, a.heureRetour)} />
        )}
        {!surPlace && (
          <Info label={t("annonces.recap.distance")}
                valeur={`${a.distanceEstimee ? "≈ " : ""}${formatDistance(a.distanceKm, i18n.language)}${duree ? ` · ${duree}` : ""}`} />
        )}
      </dl>
      {a.distanceEstimee && !surPlace && <p className="text-xs text-slate-500">{t("annonces.recap.distanceEstimee")}</p>}
    </div>
  );
}

/** Informations propres au service. */
export function DetailsService({ annonce: a }: { annonce: Annonce }) {
  const { t, i18n } = useTranslation();
  const { libelle } = useLibelle();
  const d = a.details;
  const lignes: [string, string][] = [];
  const oui = (v: boolean) => (v ? t("annonces.recap.oui") : t("annonces.recap.non"));
  const etage = (n: number) => (n === 0 ? t("annonces.recap.rdc") : t("annonces.recap.etage", { n }));
  const liste = (l: string, valeurs: string[]) => valeurs.map((v) => t(`annonces.listes.${l}.${v}`)).join(", ");

  if (d.marchandise) {
    const m = d.marchandise;
    lignes.push([t("annonces.form.nature"), t(`annonces.listes.nature.${m.nature}`)]);
    lignes.push([t("annonces.form.conditionnement"), t(`annonces.listes.conditionnement.${m.conditionnement}`)]);
    lignes.push([t("annonces.form.poids"), `${m.poidsKg.toLocaleString(i18n.language)} kg`]);
    if (m.volumeM3 != null) lignes.push([t("annonces.form.volume"), `${formatNombre(m.volumeM3)} m³`]);
    if (m.quantite != null) lignes.push([t("annonces.form.quantite"), formatNombre(m.quantite)]);
    if (m.options?.length) lignes.push([t("annonces.form.options"), liste("optionMarchandise", m.options)]);
  }
  if (d.demenagement) {
    const m = d.demenagement;
    lignes.push([t("annonces.form.biens"), t(`annonces.listes.biens.${m.biens}`)]);
    lignes.push([t("annonces.recap.auDepart"), `${etage(m.etageDepart)} · ${t("annonces.form.ascenseur")} : ${oui(m.ascenseurDepart)}`]);
    lignes.push([t("annonces.recap.aLArrivee"), `${etage(m.etageArrivee)} · ${t("annonces.form.ascenseur")} : ${oui(m.ascenseurArrivee)}`]);
    if (m.volumeM3 != null) lignes.push([t("annonces.form.volumeEstime"), `${formatNombre(m.volumeM3)} m³`]);
    if (m.contenu?.length) lignes.push([t("annonces.form.contenu"), liste("contenu", m.contenu)]);
    if (m.options?.length) lignes.push([t("annonces.form.options"), liste("optionDemenagement", m.options)]);
  }
  if (d.remorquage) {
    const m = d.remorquage;
    lignes.push([t("annonces.form.serviceRemorquage"), t(`annonces.listes.serviceRemorquage.${m.service}`)]);
    lignes.push([t("annonces.form.vehiculeRemorque"), t(`annonces.listes.vehiculeRemorque.${m.vehicule}`)]);
    if (m.contraintes?.length) lignes.push([t("annonces.form.contraintes"), liste("contrainte", m.contraintes)]);
    if (m.passagers) lignes.push([t("annonces.form.passagersRemorquage"), String(m.passagers)]);
  }
  if (d.bus) {
    const m = d.bus;
    lignes.push([t("annonces.form.nbPlaces"), String(m.nbPlaces)]);
    lignes.push([t("annonces.form.nbBus"), String(m.nbBus)]);
    lignes.push([t("annonces.form.voyage"), t(`annonces.listes.voyage.${m.voyage}`)]);
    lignes.push([t("annonces.form.allerRetour"), oui(m.allerRetour)]);
    if (m.options?.length) lignes.push([t("annonces.form.options"), liste("optionBus", m.options)]);
  }
  if (a.categories.length) lignes.push([t("annonces.form.vehiculeSouhaite"), a.categories.map(libelle).join(", ")]);

  return (
    <dl className="divide-y divide-slate-100 text-sm">
      {lignes.map(([cle, valeur]) => (
        <div key={cle} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 py-2.5">
          <dt className="text-slate-500">{cle}</dt>
          <dd className="font-medium text-navy-900">{valeur}</dd>
        </div>
      ))}
      {a.commentaire && (
        <div className="py-2.5">
          <dt className="text-slate-500">{t("annonces.form.commentaire")}</dt>
          <dd className="mt-1 whitespace-pre-line text-navy-900">{a.commentaire}</dd>
        </div>
      )}
    </dl>
  );
}

function Info({ label, valeur }: { label: string; valeur: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="font-medium text-navy-900">{valeur}</dd>
    </div>
  );
}

export const ETAPES_COURSE: StatutAnnonce[] = ["CONFIRMEE", "EN_COURS", "LIVREE", "CLOTUREE"];

/** Avancement de la course confirmée, avec son début et sa livraison réels (client et transporteur). */
export function SuiviCourse({ annonce: a }: { annonce: Annonce }) {
  const { t, i18n } = useTranslation();
  const courant = ETAPES_COURSE.indexOf(a.statut);
  const moment = (iso: string) => new Date(iso).toLocaleString(i18n.language === "en" ? "en-GB" : i18n.language,
    { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <div className="space-y-2">
      <ol className="grid grid-cols-4 gap-1 text-center text-[11px]">
        {ETAPES_COURSE.map((e, i) => (
          <li key={e} aria-current={i === courant ? "step" : undefined} className="space-y-1">
            <span className={`block h-1.5 rounded-full ${i <= courant ? "bg-green-500" : "bg-slate-200"}`} />
            <span className={i <= courant ? "font-medium text-navy-900" : "text-slate-400"}>{t(`annonces.statuts.${e}`)}</span>
          </li>
        ))}
      </ol>
      {a.demarreeLe && <p className="text-xs text-slate-500">{t("offres.suivi.demarreeLe", { date: moment(a.demarreeLe) })}</p>}
      {a.livreeLe && <p className="text-xs text-slate-500">{t("offres.suivi.livreeLe", { date: moment(a.livreeLe) })}</p>}
    </div>
  );
}
