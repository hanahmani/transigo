import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, rafraichirSession, SESSION_EXPIREE, setAccessToken } from "../api/client";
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
  deconnexion: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null);
  const [chargement, setChargement] = useState(true);

  // Au chargement de la page : le cookie de refresh permet de restaurer la session sans se reconnecter
  useEffect(() => {
    rafraichirSession()
      .then((session) => setUtilisateur(session?.utilisateur ?? null))
      .finally(() => setChargement(false));
  }, []);

  // Si le renouvellement échoue pendant l'utilisation, on déconnecte proprement
  useEffect(() => {
    const surExpiration = () => {
      setAccessToken(null);
      setUtilisateur(null);
    };
    window.addEventListener(SESSION_EXPIREE, surExpiration);
    return () => window.removeEventListener(SESSION_EXPIREE, surExpiration);
  }, []);

  const connexion = useCallback(async (email: string, motDePasse: string) => {
    const { data } = await api.post<AuthResponse>("/auth/connexion", { email, motDePasse });
    setAccessToken(data.token);
    setUtilisateur(data.utilisateur);
    return data.utilisateur;
  }, []);

  const inscription = useCallback(async (form: InscriptionData) => {
    const { data } = await api.post<AuthResponse>("/auth/inscription", form);
    if (data.token) {
      setAccessToken(data.token);
      setUtilisateur(data.utilisateur);
    }
    return data;
  }, []);

  const deconnexion = useCallback(async () => {
    try {
      await api.post("/auth/deconnexion"); // révoque le refresh token côté serveur
    } catch {
      // même si le serveur ne répond pas, on déconnecte localement
    }
    setAccessToken(null);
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
