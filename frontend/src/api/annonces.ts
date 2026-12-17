import { api } from "./client";
import type {
  Activite, Annonce, DetailsDemenagement, DetailsBus, DetailsMarchandise, DetailsRemorquage, FilInfo,
  OngletAnnonces, Page,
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
  categorieId: number | null;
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
};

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
