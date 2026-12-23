/**
 * Coordonnées de l'éditeur de Transigo, affichées sur les pages Contact, Confidentialité et Conditions.
 * À COMPLÉTER avant la mise en ligne (raison sociale, identifiant fiscal, adresse, contact du support).
 */
export const EDITEUR = {
  nom: import.meta.env.VITE_EDITEUR_NOM ?? "Transigo",
  adresse: import.meta.env.VITE_EDITEUR_ADRESSE ?? "Adresse à compléter",
  email: import.meta.env.VITE_EDITEUR_EMAIL ?? "support@transigo.tn",
  telephone: import.meta.env.VITE_EDITEUR_TELEPHONE ?? "",
  /** Délai de réponse annoncé au support. */
  delaiReponse: "24 h ouvrables",
  miseAJour: "2026-12-23",
};
