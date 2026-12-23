import { useState } from "react";
import { useTranslation } from "react-i18next";
import { lireNombre, type Limites } from "./nombre";

/** Erreurs affichées sous les champs d'un formulaire, qu'elles viennent du navigateur ou de l'API. */
export function useErreursChamps() {
  const { t, i18n } = useTranslation();
  const [erreurs, setErreurs] = useState<Record<string, string>>({});

  /** Lit un nombre et note l'éventuelle erreur dans `notees`, avec le nom du champ. */
  function lire(notees: Record<string, string>, champ: string, libelle: string, saisie: string, limites: Limites) {
    const { valeur, erreur } = lireNombre(saisie, limites);
    if (erreur) {
      const format = (n?: number) => n?.toLocaleString(i18n.language, { useGrouping: n >= 10000 });
      notees[champ] = t(`validation.${erreur}`, { champ: libelle, min: format(limites.min), max: format(limites.max) });
    }
    return valeur;
  }

  /** Affiche les erreurs et place le curseur sur le premier champ concerné. */
  function signaler(nouvelles: Record<string, string>) {
    setErreurs(nouvelles);
    if (Object.keys(nouvelles).length) {
      setTimeout(() => document.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus());
    }
  }

  return { erreurs, lire, signaler };
}
