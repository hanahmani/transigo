import { useTranslation } from "react-i18next";
import { Navigate, Outlet } from "react-router-dom";
import { accueil, type Role } from "../types";
import { useAuth } from "./AuthContext";

/**
 * Bloque l'accès si l'utilisateur n'est pas connecté ou n'a pas le bon rôle.
 * actif : la page exige un compte validé (un transporteur en attente est renvoyé vers son dossier).
 */
export function ProtectedRoute({ roles, actif = false }: { roles?: Role[]; actif?: boolean }) {
  const { utilisateur, chargement } = useAuth();
  const { t } = useTranslation();

  if (chargement) {
    return <div className="flex h-screen items-center justify-center text-slate-500">{t("app.chargement")}</div>;
  }
  if (!utilisateur) return <Navigate to="/connexion" replace />;
  if (roles && !roles.includes(utilisateur.role)) return <Navigate to={accueil(utilisateur)} replace />;
  if (actif && utilisateur.statut !== "ACTIF") return <Navigate to={accueil(utilisateur)} replace />;
  return <Outlet />;
}

/** Redirige "/" vers l'espace de l'utilisateur connecté. */
export function RedirectionAccueil() {
  const { utilisateur } = useAuth();
  return <Navigate to={utilisateur ? accueil(utilisateur) : "/connexion"} replace />;
}
