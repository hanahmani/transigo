import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, TOKEN_KEY } from "../api/client";
import type { AuthResponse, Role, Utilisateur } from "../types";

export interface InscriptionData {
  nom: string;
  email: string;
  telephone: string;
  entreprise: string;
  motDePasse: string;
  role: Exclude<Role, "ADMIN">;
}

interface AuthContextValue {
  utilisateur: Utilisateur | null;
  chargement: boolean;
  connexion: (email: string, motDePasse: string) => Promise<Utilisateur>;
  inscription: (data: InscriptionData) => Promise<AuthResponse>;
  deconnexion: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null);
  const [chargement, setChargement] = useState(true);

  // Au démarrage : si un token existe, on récupère le profil pour vérifier qu'il est toujours valide
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setChargement(false);
      return;
    }
    api
      .get<Utilisateur>("/utilisateurs/moi")
      .then((res) => setUtilisateur(res.data))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setChargement(false));
  }, []);

  const connexion = useCallback(async (email: string, motDePasse: string) => {
    const { data } = await api.post<AuthResponse>("/auth/connexion", { email, motDePasse });
    if (data.token) localStorage.setItem(TOKEN_KEY, data.token);
    setUtilisateur(data.utilisateur);
    return data.utilisateur;
  }, []);

  const inscription = useCallback(async (form: InscriptionData) => {
    const { data } = await api.post<AuthResponse>("/auth/inscription", form);
    if (data.token) {
      localStorage.setItem(TOKEN_KEY, data.token);
      setUtilisateur(data.utilisateur);
    }
    return data;
  }, []);

  const deconnexion = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUtilisateur(null);
  }, []);

  return (
    <AuthContext.Provider value={{ utilisateur, chargement, connexion, inscription, deconnexion }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return ctx;
}
