import { api } from "./client";
import type { Dossier, DocumentTransporteur, Page, StatutCompte, TransporteurResume, TypeDocumentTransporteur } from "../types";

/** Espace transporteur : son dossier d'inscription. */
export const dossierApi = {
  dossier: () => api.get<Dossier>("/transporteur/dossier").then((r) => r.data),

  ajouterDocument: (type: TypeDocumentTransporteur, dateExpiration: string | null, fichier: File) => {
    const form = new FormData();
    form.append("type", type);
    if (dateExpiration) form.append("dateExpiration", dateExpiration);
    form.append("fichier", fichier);
    return api.post<DocumentTransporteur>("/transporteur/dossier/documents", form).then((r) => r.data);
  },

  supprimerDocument: (id: number) => api.delete(`/transporteur/dossier/documents/${id}`),
};

/** Espace administrateur : validation des transporteurs. */
export const adminApi = {
  transporteurs: (statut: StatutCompte, page = 0) =>
    api.get<Page<TransporteurResume>>("/admin/transporteurs", { params: { statut, page, taille: 20 } })
      .then((r) => r.data),

  transporteur: (id: number) => api.get<Dossier>(`/admin/transporteurs/${id}`).then((r) => r.data),

  valider: (id: number) => api.put<Dossier>(`/admin/transporteurs/${id}/valider`).then((r) => r.data),

  refuser: (id: number, motif: string) =>
    api.put<Dossier>(`/admin/transporteurs/${id}/refuser`, { motif }).then((r) => r.data),
};

/**
 * Ouvre un document dans un nouvel onglet. Le fichier est protégé par le JWT :
 * on le télécharge avec Axios puis on l'affiche. L'onglet est ouvert avant la requête,
 * sinon le navigateur le bloque comme une fenêtre pop-up.
 */
export async function ouvrirDocument(id: number) {
  const onglet = window.open("", "_blank");
  try {
    const res = await api.get<Blob>(`/documents-transporteur/${id}/fichier`, { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    if (onglet) onglet.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (err) {
    onglet?.close();
    throw err;
  }
}
