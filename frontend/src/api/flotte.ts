import { api } from "./client";
import type { DocumentEnAttente, DocumentVehicule, TypeDocument, TypeVehicule, Vehicule } from "../types";

export interface VehiculeData {
  typeVehiculeId: number;
  immatriculation: string;
  marque: string;
  modele: string;
  annee: number | null;
  capaciteTonnes: number;
  volumeM3: number | null;
}

export interface TypeVehiculeData {
  libelle: string;
  description: string;
  actif?: boolean;
}

/** Espace transporteur */
export const flotteApi = {
  typesActifs: () => api.get<TypeVehicule[]>("/types-vehicule").then((r) => r.data),

  mesVehicules: () => api.get<Vehicule[]>("/transporteur/vehicules").then((r) => r.data),

  vehicule: (id: number) => api.get<Vehicule>(`/transporteur/vehicules/${id}`).then((r) => r.data),

  creer: (data: VehiculeData) => api.post<Vehicule>("/transporteur/vehicules", data).then((r) => r.data),

  modifier: (id: number, data: VehiculeData) =>
    api.put<Vehicule>(`/transporteur/vehicules/${id}`, data).then((r) => r.data),

  supprimer: (id: number) => api.delete(`/transporteur/vehicules/${id}`),

  disponibilite: (id: number, disponible: boolean) =>
    api.patch<Vehicule>(`/transporteur/vehicules/${id}/disponibilite`, { disponible }).then((r) => r.data),

  ajouterDocument: (id: number, type: TypeDocument, dateExpiration: string | null, fichier: File) => {
    const form = new FormData();
    form.append("type", type);
    if (dateExpiration) form.append("dateExpiration", dateExpiration);
    form.append("fichier", fichier);
    return api.post<DocumentVehicule>(`/transporteur/vehicules/${id}/documents`, form).then((r) => r.data);
  },

  supprimerDocument: (id: number, documentId: number) =>
    api.delete(`/transporteur/vehicules/${id}/documents/${documentId}`),
};

/** Espace administrateur */
export const adminFlotteApi = {
  tousTypes: () => api.get<TypeVehicule[]>("/admin/types-vehicule").then((r) => r.data),

  creerType: (data: TypeVehiculeData) =>
    api.post<TypeVehicule>("/admin/types-vehicule", data).then((r) => r.data),

  modifierType: (id: number, data: TypeVehiculeData) =>
    api.put<TypeVehicule>(`/admin/types-vehicule/${id}`, data).then((r) => r.data),

  documentsEnAttente: () => api.get<DocumentEnAttente[]>("/admin/documents/en-attente").then((r) => r.data),

  valider: (id: number) => api.put(`/admin/documents/${id}/valider`),

  refuser: (id: number, motif: string) => api.put(`/admin/documents/${id}/refuser`, { motif }),
};

/**
 * Ouvre un document dans un nouvel onglet.
 * Le fichier est protégé par le JWT : on le télécharge avec Axios puis on l'affiche.
 * L'onglet est ouvert avant la requête, sinon le navigateur le bloque comme pop-up.
 */
export async function ouvrirDocument(documentId: number) {
  const onglet = window.open("", "_blank");
  try {
    const res = await api.get<Blob>(`/documents/${documentId}/fichier`, { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    if (onglet) onglet.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (err) {
    onglet?.close();
    throw err;
  }
}
