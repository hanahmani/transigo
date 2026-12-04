import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, rafraichirSession, SESSION_EXPIREE, setAccessToken } from "../api/client";
import type { AuthResponse, Utilisateur } from "../types";

interface AuthContextValue {
  utilisateur: Utilisateur | null;
  chargement: boolean;
  /** identifiant = numéro de téléphone ou email */
  connexion: (identifiant: string, motDePasse: string, espace?: "CLIENT" | "TRANSPORTEUR") => Promise<Utilisateur>;
  /** Ouvre la session reçue après la vérification du code SMS. */
  ouvrirSession: (data: AuthResponse) => void;
  /** Relit le profil (ex. après la validation du compte par l'administrateur). */
  recharger: () => Promise<void>;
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

  const ouvrirSession = useCallback((data: AuthResponse) => {
    setAccessToken(data.token);
    setUtilisateur(data.utilisateur);
  }, []);

  const connexion = useCallback(async (identifiant: string, motDePasse: string, espace?: "CLIENT" | "TRANSPORTEUR") => {
    const { data } = await api.post<AuthResponse>("/auth/connexion", { identifiant, motDePasse, espace });
    ouvrirSession(data);
    return data.utilisateur;
  }, [ouvrirSession]);

  const recharger = useCallback(async () => {
    const { data } = await api.get<Utilisateur>("/utilisateurs/moi");
    setUtilisateur(data);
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
    <AuthContext.Provider value={{ utilisateur, chargement, connexion, ouvrirSession, recharger, deconnexion }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return ctx;
}
