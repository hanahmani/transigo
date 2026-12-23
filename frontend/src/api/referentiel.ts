import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "./client";
import type { CategorieVehicule, Pays, Region } from "../types";

// Les listes de référence changent rarement : on les garde en mémoire pendant la visite
let paysCache: Promise<Pays[]> | null = null;
let regionsCache: Promise<Region[]> | null = null;
let tauxCache: Promise<{ taux: number }> | null = null;
let categoriesCache: Promise<CategorieVehicule[]> | null = null;

function charger<T>(url: string, cache: Promise<T> | null, maj: (p: Promise<T> | null) => void): Promise<T> {
  if (cache) return cache;
  const p = api.get<T>(url).then((r) => r.data).catch((e) => { maj(null); throw e; });
  maj(p);
  return p;
}

export const chargerPays = () => charger("/referentiel/pays", paysCache, (p) => { paysCache = p; });
export const chargerRegions = () => charger("/referentiel/regions", regionsCache, (p) => { regionsCache = p; });
export const chargerCategories = () =>
  charger("/referentiel/categories-vehicule", categoriesCache, (p) => { categoriesCache = p; });

export function useReferentiel() {
  const [pays, setPays] = useState<Pays[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [categories, setCategories] = useState<CategorieVehicule[]>([]);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    Promise.all([chargerPays(), chargerRegions(), chargerCategories()])
      .then(([p, r, c]) => {
        setPays(p);
        setRegions(r);
        setCategories(c);
      })
      .catch(() => setErreur(true));
  }, []);

  return { pays, regions, categories, erreur };
}

/** Taux de commission en vigueur, en %. null tant qu'il n'est pas connu : aucun taux n'est alors affiché. */
export function useTauxCommission(): number | null {
  const [taux, setTaux] = useState<number | null>(null);
  useEffect(() => {
    charger("/referentiel/commission", tauxCache, (p) => { tauxCache = p; }).then((r) => setTaux(Number(r.taux))).catch(() => undefined);
  }, []);
  return taux;
}

/** Texte à afficher selon le taux : `lancement` à 0 %, `commission` sinon, `neutre` si le taux est inconnu. */
export const cleTaux = (taux: number | null) => (taux === null ? "neutre" : taux === 0 ? "lancement" : "commission");

/** Choisit le libellé français ou anglais selon la langue de l'interface. */
export function useLibelle() {
  const { i18n } = useTranslation();
  const en = i18n.language === "en";
  return {
    en,
    nom: (o: { nomFr: string; nomEn: string }) => (en ? o.nomEn : o.nomFr),
    libelle: (o: { libelleFr: string; libelleEn: string }) => (en ? o.libelleEn : o.libelleFr),
    capacite: (o: { capaciteFr: string | null; capaciteEn: string | null }) => (en ? o.capaciteEn : o.capaciteFr),
  };
}
