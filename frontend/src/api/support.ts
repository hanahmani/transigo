import { api } from "./client";
import type { Page, SujetMessage } from "../types";

export interface MessageSupport {
  id: number;
  utilisateurId: number | null;
  nom: string;
  contact: string;
  sujet: SujetMessage;
  message: string;
  statut: "NOUVEAU" | "TRAITE";
  noteAdmin: string | null;
  creeLe: string;
  traiteLe: string | null;
}

export const supportApi = {
  contacter: (data: { nom: string; contact: string; sujet: SujetMessage; message: string; site: string }) =>
    api.post("/public/contact", data),
  supprimerMonCompte: (motDePasse: string) => api.post("/moi/suppression", { motDePasse }),
};

export const adminSupportApi = {
  lister: (statut: "NOUVEAU" | "TRAITE", page = 0) =>
    api.get<Page<MessageSupport>>("/admin/support", { params: { statut, page } }).then((r) => r.data),
  traiter: (id: number, note: string) => api.patch<MessageSupport>(`/admin/support/${id}/traiter`, { note }).then((r) => r.data),
};
