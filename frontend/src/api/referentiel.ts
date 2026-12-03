import { useEffect, useState } from "react";
import { api } from "./client";
import type { CategorieVehicule, Gouvernorat } from "../types";

// Les listes de référence changent rarement : on les garde en mémoire pendant la visite
let gouvernoratsCache: Promise<Gouvernorat[]> | null = null;
let categoriesCache: Promise<CategorieVehicule[]> | null = null;

export function chargerGouvernorats() {
  gouvernoratsCache ??= api.get<Gouvernorat[]>("/referentiel/gouvernorats").then((r) => r.data)
    .catch((e) => { gouvernoratsCache = null; throw e; });
  return gouvernoratsCache;
}

export function chargerCategories() {
  categoriesCache ??= api.get<CategorieVehicule[]>("/referentiel/categories-vehicule").then((r) => r.data)
    .catch((e) => { categoriesCache = null; throw e; });
  return categoriesCache;
}

export function useReferentiel() {
  const [gouvernorats, setGouvernorats] = useState<Gouvernorat[]>([]);
  const [categories, setCategories] = useState<CategorieVehicule[]>([]);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    Promise.all([chargerGouvernorats(), chargerCategories()])
      .then(([g, c]) => {
        setGouvernorats(g);
        setCategories(c);
      })
      .catch(() => setErreur(true));
  }, []);

  return { gouvernorats, categories, erreur };
}
