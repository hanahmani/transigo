export type Role = "ADMIN" | "CLIENT" | "TRANSPORTEUR";

export interface Utilisateur {
  id: number;
  nom: string;
  email: string;
  telephone: string | null;
  entreprise: string | null;
  role: Role;
  actif: boolean;
  creeLe: string;
}

export interface AuthResponse {
  token: string | null;
  utilisateur: Utilisateur;
  message: string | null;
}

/** Page d'accueil de chaque rôle après connexion. */
export const accueilParRole: Record<Role, string> = {
  ADMIN: "/admin",
  CLIENT: "/client",
  TRANSPORTEUR: "/transporteur",
};

export const libelleRole: Record<Role, string> = {
  ADMIN: "Administrateur",
  CLIENT: "Expéditeur",
  TRANSPORTEUR: "Transporteur",
};
