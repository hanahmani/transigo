import { api } from "./client";
import type { MonPortefeuille, Page, TypeMouvement } from "../types";

export interface SoldeAdmin {
  transporteurId: number;
  transporteur: string;
  telephone: string | null;
  devise: string;
  solde: number;
}

/** Joint à l'erreur CONFIRMATION_SOLDE_NEGATIF : ce que l'administrateur doit confirmer. */
export interface SoldeAConfirmer {
  transporteur: string;
  devise: string;
  soldeActuel: number;
  montant: number;
  nouveauSolde: number;
}

export const portefeuilleApi = {
  monPortefeuille: (page = 0) => api.get<MonPortefeuille>("/transporteur/portefeuille", { params: { page } }).then((r) => r.data),
};

export const adminPortefeuilleApi = {
  soldes: (page = 0) => api.get<Page<SoldeAdmin>>("/admin/portefeuilles", { params: { page } }).then((r) => r.data),
  detail: (id: number, page = 0) => api.get<MonPortefeuille>(`/admin/portefeuilles/${id}`, { params: { page } }).then((r) => r.data),
  crediter: (id: number, data: { type: TypeMouvement; montant: number; devise: string; reference: string; motif: string; soldeNegatifConfirme?: number }) =>
    api.post(`/admin/portefeuilles/${id}/mouvements`, data).then((r) => r.data),
};
