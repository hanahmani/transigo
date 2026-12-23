import type { AnnonceData } from "./annonces";

/**
 * Un visiteur peut remplir une demande avant d'avoir un compte : elle est gardée dans cet onglet
 * (sessionStorage, 2 heures au plus) puis publiée automatiquement dès qu'il est connecté comme client.
 */
const CLE = "transigo_annonce_en_attente";
const DUREE_MS = 2 * 60 * 60 * 1000;

export function garderAnnonce(data: AnnonceData) {
  try {
    sessionStorage.setItem(CLE, JSON.stringify({ data, le: Date.now() }));
  } catch {
    // stockage indisponible : le visiteur devra ressaisir sa demande
  }
}

export function annonceEnAttente(): AnnonceData | null {
  try {
    const brut = sessionStorage.getItem(CLE);
    if (!brut) return null;
    const { data, le } = JSON.parse(brut) as { data: AnnonceData; le: number };
    if (Date.now() - le > DUREE_MS) {
      sessionStorage.removeItem(CLE);
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function oublierAnnonce() {
  try {
    sessionStorage.removeItem(CLE);
  } catch {
    // rien à faire
  }
}
