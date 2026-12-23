import { lazy, type ComponentType } from "react";

const CLE = "transigo_version_rechargee";

/** Nom du fichier principal de l'application : il change à chaque mise en ligne. */
export function scriptPrincipal(page: Document): string | null {
  return page.querySelector('script[type="module"][src*="index"]')?.getAttribute("src") ?? null;
}

/**
 * Vrai si le site en ligne n'est plus la version ouverte dans cet onglet (les anciens fichiers ont disparu).
 * Chaque nouvelle version n'est signalée qu'une fois : un second échec affiche l'écran d'erreur, sans boucle.
 */
export async function nouvelleVersionEnLigne(): Promise<boolean> {
  try {
    const reponse = await fetch("/", { cache: "no-store" });
    if (!reponse.ok) return false;
    const enLigne = scriptPrincipal(new DOMParser().parseFromString(await reponse.text(), "text/html"));
    const ouvert = scriptPrincipal(document);
    if (!enLigne || !ouvert || enLigne === ouvert || sessionStorage.getItem(CLE) === enLigne) return false;
    sessionStorage.setItem(CLE, enLigne);
    return true;
  } catch {
    return false; // serveur coupé ou stockage indisponible : l'écran d'erreur s'affiche
  }
}

/** Charge le code d'une page ; après une mise en ligne, recharge l'application au lieu d'échouer. */
export async function chargerPage<T>(importer: () => Promise<T>, recharger = () => window.location.reload()): Promise<T> {
  try {
    return await importer();
  } catch (err) {
    if (await nouvelleVersionEnLigne()) {
      recharger();
      return new Promise<T>(() => undefined); // la page est en train d'être remplacée
    }
    throw err;
  }
}

/** Page chargée à la demande. */
export const pageDifferee = (importer: () => Promise<{ default: ComponentType }>) => lazy(() => chargerPage(importer));
