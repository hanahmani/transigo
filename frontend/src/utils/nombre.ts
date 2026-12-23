/** Lecture d'un nombre saisi en texte libre : virgule ou point décimal, espaces acceptés (« 1 200,5 »). */

export interface Limites {
  min?: number;
  max?: number;
  entier?: boolean;
}

export interface NombreLu {
  /** null si le champ est vide ou invalide. */
  valeur: number | null;
  /** Clé du message : validation.<erreur>. */
  erreur: "nombre" | "entier" | "min" | "max" | null;
}

export function lireNombre(saisie: string, { min, max, entier }: Limites = {}): NombreLu {
  const texte = saisie.replace(/\s/g, "").replace(",", ".");
  if (!texte) return { valeur: null, erreur: null };
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(texte)) return { valeur: null, erreur: "nombre" };
  const n = Number(texte);
  if (entier && !Number.isInteger(n)) return { valeur: null, erreur: "entier" };
  if (min != null && n < min) return { valeur: null, erreur: "min" };
  if (max != null && n > max) return { valeur: null, erreur: "max" };
  return { valeur: n, erreur: null };
}

/** Année la plus récente acceptée pour un véhicule (même règle que le backend : année en cours + 1). */
export function anneeVehiculeMax(aujourdhui = new Date()) {
  return aujourdhui.getFullYear() + 1;
}
