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
  return new Date(iso).toLocaleDateString("fr-TN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatTaille(octets: number) {
  return octets < 1024 * 1024 ? `${Math.round(octets / 1024)} Ko` : `${(octets / 1024 / 1024).toFixed(1)} Mo`;
}

/** "+21622353574" devient "+216 22 353 574". */
export function formatTelephone(tel: string | null) {
  if (!tel) return "—";
  const n = tel.replace("+216", "");
  return n.length === 8 ? `+216 ${n.slice(0, 2)} ${n.slice(2, 5)} ${n.slice(5)}` : tel;
}

// ---------- Badges de la flotte ----------

const etatsDocument: Record<EtatDocument, { libelle: string; couleur: Couleur }> = {
  MANQUANT: { libelle: "Manquant", couleur: "gris" },
  EN_ATTENTE: { libelle: "En vérification", couleur: "bleu" },
  REFUSE: { libelle: "Refusé", couleur: "rouge" },
  EXPIRE: { libelle: "Expiré", couleur: "rouge" },
  EXPIRE_BIENTOT: { libelle: "Expire bientôt", couleur: "orange" },
  VALIDE: { libelle: "Valide", couleur: "vert" },
};

const etatsVehicule: Record<EtatVehicule, { libelle: string; couleur: Couleur }> = {
  CONFORME: { libelle: "Conforme", couleur: "vert" },
  EXPIRE_BIENTOT: { libelle: "Document à renouveler", couleur: "orange" },
  A_COMPLETER: { libelle: "Dossier incomplet", couleur: "gris" },
  NON_CONFORME: { libelle: "Non conforme", couleur: "rouge" },
};

export function BadgeDocument({ etat }: { etat: EtatDocument }) {
  const e = etatsDocument[etat];
  return <Badge couleur={e.couleur}>{e.libelle}</Badge>;
}

export function BadgeVehicule({ etat }: { etat: EtatVehicule }) {
  const e = etatsVehicule[etat];
  return <Badge couleur={e.couleur}>{e.libelle}</Badge>;
}
