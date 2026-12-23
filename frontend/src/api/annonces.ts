import { api } from "./client";
import type {
  Activite, Annonce, DetailsDemenagement, DetailsBus, DetailsMarchandise, DetailsRemorquage, FilInfo,
  MonOffre, Occupation, Offre, OngletAnnonces, OngletOffres, Page,
} from "../types";

export interface LieuData {
  adresse: string;
  pays: string;
  lat: number;
  lng: number;
}

export interface AnnonceData {
  activite: Activite;
  date: string;
  heure: string | null;
  dateRetour: string | null;
  heureRetour: string | null;
  depart: LieuData;
  arrivee: LieuData | null;
  categorieIds: number[];
  distanceKm: number | null;
  dureeMin: number | null;
  commentaire: string;
  marchandise?: DetailsMarchandise;
  demenagement?: DetailsDemenagement;
  remorquage?: DetailsRemorquage;
  bus?: DetailsBus;
}

/** Espace client */
export const annoncesApi = {
  publier: (data: AnnonceData) => api.post<Annonce>("/client/annonces", data).then((r) => r.data),
  mesAnnonces: (onglet: OngletAnnonces, page = 0) =>
    api.get<Page<Annonce>>("/client/annonces", { params: { onglet, page } }).then((r) => r.data),
  detail: (id: number) => api.get<Annonce>(`/client/annonces/${id}`).then((r) => r.data),
  annuler: (id: number) => api.patch<Annonce>(`/client/annonces/${id}/annuler`).then((r) => r.data),
  offres: (id: number) => api.get<Offre[]>(`/client/annonces/${id}/offres`).then((r) => r.data),
  accepter: (offreId: number) => api.patch<Offre>(`/client/offres/${offreId}/accepter`).then((r) => r.data),
  cloturer: (id: number) => api.patch(`/client/annonces/${id}/cloturer`),
};

export interface OffreData {
  prix: number;
  date: string;
  heure: string | null;
  vehiculeId: number;
  message: string;
}

export interface FiltresFil {
  activite?: Activite;
  dateMax?: string;
  distanceMax?: number;
}

/** Espace transporteur (compte validé) */
export const filApi = {
  info: () => api.get<FilInfo>("/transporteur/annonces/info").then((r) => r.data),
  lister: (filtres: FiltresFil, page = 0) =>
    api.get<Page<Annonce>>("/transporteur/annonces", { params: { ...filtres, page } }).then((r) => r.data),
  detail: (id: number) => api.get<Annonce>(`/transporteur/annonces/${id}`).then((r) => r.data),
};

/** Offres du transporteur */
export const offresApi = {
  envoyer: (annonceId: number, data: OffreData) =>
    api.put<Offre>(`/transporteur/annonces/${annonceId}/offre`, data).then((r) => r.data),
  monOffre: (annonceId: number) =>
    api.get<Offre | "">(`/transporteur/annonces/${annonceId}/offre`).then((r) => (r.status === 204 || !r.data ? null : r.data)),
  mesOffres: (onglet: OngletOffres, page = 0) =>
    api.get<Page<MonOffre>>("/transporteur/offres", { params: { onglet, page } }).then((r) => r.data),
  occupations: () => api.get<Occupation[]>("/transporteur/offres/occupations").then((r) => r.data),
  retirer: (id: number) => api.patch(`/transporteur/offres/${id}/retirer`),
  /** `departAnticipeConfirme` : le transporteur a accepté de commencer avant la date convenue. */
  demarrer: (id: number, departAnticipeConfirme: boolean) =>
    api.patch(`/transporteur/offres/${id}/demarrer`, null, { params: { departAnticipeConfirme } }),
  livrer: (id: number) => api.patch(`/transporteur/offres/${id}/livrer`),
};

/** Administration */
export const adminAnnoncesApi = {
  rechercher: (filtres: { statut?: string; activite?: string }, page = 0) =>
    api.get<Page<Annonce>>("/admin/annonces", { params: { ...filtres, page } }).then((r) => r.data),
  retirer: (id: number, motif: string) => api.patch<Annonce>(`/admin/annonces/${id}/retirer`, { motif }).then((r) => r.data),
};
