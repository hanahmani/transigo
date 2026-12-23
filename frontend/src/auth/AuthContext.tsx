import { createContext, Fragment, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { oublierAnnonce } from "../api/annonceEnAttente";
import { api, rafraichirSession, SESSION_CHANGEE, SESSION_EXPIREE, setSession } from "../api/client";
import { accueil, type AuthResponse, type Utilisateur } from "../types";
import { ecouterSession, type MessageSession } from "./canalSession";

interface AuthContextValue {
  utilisateur: Utilisateur | null;
  chargement: boolean;
  /** Vrai quand un autre compte, connecté dans un autre onglet, vient de remplacer celui de cet onglet. */
  compteChange: boolean;
  fermerAvis: () => void;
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
  const navigate = useNavigate();
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null);
  const [chargement, setChargement] = useState(true);
  const [compteChange, setCompteChange] = useState(false);
  // Augmente quand le compte est remplacé : les pages sont recréées et oublient les données de l'ancien compte
  const [generation, setGeneration] = useState(0);
  const envoyer = useRef<(m: MessageSession) => void>(() => undefined);
  const affiche = useRef<Utilisateur | null>(null);
  affiche.current = utilisateur;

  const fermer = useCallback(() => {
    setSession(null);
    setUtilisateur(null);
    setCompteChange(false);
  }, []);

  // Au chargement de la page : le cookie de refresh permet de restaurer la session sans se reconnecter
  useEffect(() => {
    rafraichirSession()
      .then((session) => setUtilisateur(session?.utilisateur ?? null))
      .finally(() => setChargement(false));
  }, []);

  useEffect(() => {
    // Le renouvellement a rendu un autre compte : on affiche son espace, avec un message
    const surChangement = (e: Event) => {
      const { utilisateur: nouveau } = (e as CustomEvent<AuthResponse>).detail;
      oublierAnnonce();
      setUtilisateur(nouveau);
      setCompteChange(true);
      setGeneration((n) => n + 1);
      navigate(accueil(nouveau), { replace: true });
    };
    window.addEventListener(SESSION_CHANGEE, surChangement);
    // Si le renouvellement échoue pendant l'utilisation, on déconnecte proprement
    window.addEventListener(SESSION_EXPIREE, fermer);
    return () => {
      window.removeEventListener(SESSION_CHANGEE, surChangement);
      window.removeEventListener(SESSION_EXPIREE, fermer);
    };
  }, [fermer, navigate]);

  // Autres onglets : même déconnexion, et prise en compte immédiate d'un nouveau compte
  useEffect(() => {
    const canal = ecouterSession((m) => {
      if (!affiche.current) return;
      if (m.type === "deconnexion") fermer();
      else if (m.utilisateurId !== affiche.current.id) void rafraichirSession();
    });
    envoyer.current = canal.envoyer;
    return canal.fermer;
  }, [fermer]);

  const ouvrirSession = useCallback((data: AuthResponse) => {
    setSession(data);
    setUtilisateur(data.utilisateur);
    setCompteChange(false);
    envoyer.current({ type: "connexion", utilisateurId: data.utilisateur.id });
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
    fermer();
    envoyer.current({ type: "deconnexion" });
  }, [fermer]);

  return (
    <AuthContext.Provider value={{
      utilisateur, chargement, compteChange, fermerAvis: () => setCompteChange(false),
      connexion, ouvrirSession, recharger, deconnexion,
    }}>
      <Fragment key={generation}>{children}</Fragment>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return ctx;
}
