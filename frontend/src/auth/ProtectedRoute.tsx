import { Navigate, Outlet } from "react-router-dom";
import { accueilParRole, type Role } from "../types";
import { useAuth } from "./AuthContext";

/** Bloque l'accès si l'utilisateur n'est pas connecté ou n'a pas le bon rôle. */
export function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const { utilisateur, chargement } = useAuth();

  if (chargement) {
    return (
      <div className="flex h-screen items-center justify-center text-slate-500">Chargement…</div>
    );
  }
  if (!utilisateur) return <Navigate to="/connexion" replace />;
  if (roles && !roles.includes(utilisateur.role)) {
    return <Navigate to={accueilParRole[utilisateur.role]} replace />;
  }
  return <Outlet />;
}

/** Redirige "/" vers le tableau de bord du rôle connecté. */
export function RedirectionAccueil() {
  const { utilisateur } = useAuth();
  return <Navigate to={utilisateur ? accueilParRole[utilisateur.role] : "/connexion"} replace />;
}
