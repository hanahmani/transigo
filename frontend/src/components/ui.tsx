import i18n from "../i18n";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import type { EtatDocument, EtatVehicule } from "../types";

// ---------- Classes communes ----------

export const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none transition focus:border-navy-600 focus:ring-2 focus:ring-navy-100";

export const bouton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2 font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60";

export const boutonNavy =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-navy-800 px-4 py-2 font-semibold text-white transition hover:bg-navy-700 disabled:cursor-not-allowed disabled:opacity-60";

export const boutonSecondaire =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60";

export const boutonDanger =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-60";

export const carte = "rounded-xl border border-slate-200 bg-white";

// ---------- Badges ----------

export type Couleur = "vert" | "orange" | "rouge" | "gris" | "bleu";

const couleurs: Record<Couleur, string> = {
  vert: "bg-green-50 text-green-700 ring-green-600/20",
  orange: "bg-amber-50 text-amber-700 ring-amber-600/20",
  rouge: "bg-red-50 text-red-700 ring-red-600/20",
  gris: "bg-slate-100 text-slate-600 ring-slate-500/20",
  bleu: "bg-navy-50 text-navy-700 ring-navy-600/20",
};

export function Badge({ couleur, children }: { couleur: Couleur; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${couleurs[couleur]}`}>
      {children}
    </span>
  );
}

// ---------- Messages ----------

export function MessageErreur({ children }: { children: ReactNode }) {
  return <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{children}</p>;
}

export function MessageSucces({ children }: { children: ReactNode }) {
  return <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{children}</p>;
}

// ---------- Formatage ----------

export function formatDate(iso: string | null) {
  if (!iso) return "—";
  // En anglais, le mois en lettres évite de confondre 03/04 et 04/03
  return i18n.language === "en"
    ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : new Date(iso).toLocaleDateString("fr-TN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/**
 * Tableau de l'admin : sous 1024 px, chaque ligne devient une fiche et les actions restent visibles sans défilement.
 * `cellule` et `intitule` : une information de la fiche et son nom (caché dans le tableau, qui a ses en-têtes).
 */
export const fiche = {
  table: "block w-full text-left text-sm lg:table",
  entete: "hidden bg-slate-50 text-slate-500 lg:table-header-group",
  corps: "block divide-y divide-slate-100 lg:table-row-group",
  ligne: "block p-4 lg:table-row",
  cellule: "flex gap-3 py-1 lg:table-cell lg:px-4 lg:py-3",
  intitule: "w-28 shrink-0 text-slate-500 lg:hidden",
};

/** « 12,5 » en français, « 12.5 » en anglais. */
export function formatNombre(n: number, decimales = 2) {
  return n.toLocaleString(i18n.language, { maximumFractionDigits: decimales });
}

export function formatTaille(octets: number) {
  const [ko, mo] = i18n.language === "en" ? ["KB", "MB"] : ["Ko", "Mo"];
  return octets < 1024 * 1024 ? `${Math.round(octets / 1024)} ${ko}` : `${formatNombre(octets / 1024 / 1024, 1)} ${mo}`;
}

/** "+21622353574" devient "+216 22 353 574". */
export function formatTelephone(tel: string | null) {
  if (!tel) return "—";
  const n = tel.replace("+216", "");
  return n.length === 8 ? `+216 ${n.slice(0, 2)} ${n.slice(2, 5)} ${n.slice(5)}` : tel;
}

// ---------- Badges de la flotte ----------

const couleursDocument: Record<EtatDocument, Couleur> = {
  MANQUANT: "gris",
  EN_ATTENTE: "bleu",
  REFUSE: "rouge",
  EXPIRE: "rouge",
  EXPIRE_BIENTOT: "orange",
  VALIDE: "vert",
};

const couleursVehicule: Record<EtatVehicule, Couleur> = {
  CONFORME: "vert",
  EXPIRE_BIENTOT: "orange",
  EN_VERIFICATION: "bleu",
  A_COMPLETER: "gris",
  NON_CONFORME: "rouge",
};

export function BadgeDocument({ etat }: { etat: EtatDocument }) {
  const { t } = useTranslation();
  return <Badge couleur={couleursDocument[etat]}>{t(`flotte.etatsDocument.${etat}`)}</Badge>;
}

export function BadgeVehicule({ etat }: { etat: EtatVehicule }) {
  const { t } = useTranslation();
  return <Badge couleur={couleursVehicule[etat]}>{t(`flotte.etatsVehicule.${etat}`)}</Badge>;
}
